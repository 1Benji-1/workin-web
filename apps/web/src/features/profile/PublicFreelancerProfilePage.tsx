import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import type {
  PublicFreelancerProfile,
  ReviewWithDetails,
  CurrencyCode,
  ServiceWithFreelancer,
  ServicePackage,
  PortfolioItem,
} from "@freelance/types";
import {
  getPublicFreelancerProfile,
  getServices,
  getReviewsByFreelancer,
  getOrCreateConversation,
  getUserFavorites,
  toggleFavoriteFreelancer,
  toggleFavoriteService,
} from "@freelance/api";
import { calculateAverageRating } from "@freelance/core";
import { Card, Button, Badge, EmptyState, Modal } from "@freelance/ui";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";
import { useCurrency } from "../../shared/context/CurrencyContext";
import { useLocale } from "../../shared/context/LocaleContext";
import { RatingSummaryCard, ReviewsList } from "../reviews";
import { ServiceCard } from "../services/ServiceCard";

const LANGUAGE_LABELS: Record<string, string> = {
  es: "Español",
  en: "English",
  pt: "Português",
  qu: "Quechua",
  ay: "Aymara",
};

const AVAILABILITY_META = {
  available: { labelEs: "Disponible ahora", labelEn: "Available now", variant: "emerald" as const },
  busy: { labelEs: "Disponibilidad limitada", labelEn: "Limited availability", variant: "warning" as const },
  unavailable: { labelEs: "No disponible", labelEn: "Unavailable", variant: "neutral" as const },
};

const TIER_ORDER: Record<string, number> = {
  basico: 0,
  estandar: 1,
  premium: 2,
};

export default function PublicFreelancerProfilePage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatWithReference } = useCurrency();
  const { locale } = useLocale();
  const isEn = locale === "en";

  const [profile, setProfile] = useState<PublicFreelancerProfile | null>(null);
  const [services, setServices] = useState<ServiceWithFreelancer[]>([]);
  const [reviews, setReviews] = useState<ReviewWithDetails[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteServiceIds, setFavoriteServiceIds] = useState<Set<string>>(new Set());
  const [selectedPortfolio, setSelectedPortfolio] = useState<PortfolioItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function loadData() {
      setLoading(true);
      setErrorMsg(null);
      const [profRes, srvRes, revRes] = await Promise.all([
        getPublicFreelancerProfile(supabase, id!),
        getServices(supabase, { freelancerId: id! }),
        getReviewsByFreelancer(supabase, id!),
      ]);

      if (!active) return;

      if (profRes.error || !profRes.data) {
        setErrorMsg(
          isEn ? "Professional profile not found." : "No se encontró el perfil del profesional."
        );
        setLoading(false);
        return;
      }

      const loadedProfile = profRes.data;
      setProfile(loadedProfile);

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const activeServices: ServiceWithFreelancer[] = ((srvRes.data || []) as any[])
        .filter((s) => s.status === "active")
        .map((s) => {
          const cat = Array.isArray(s.category) ? s.category[0] : s.category;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const rawPkgs: any[] = Array.isArray(s.packages) ? s.packages : [];
          const packages: ServicePackage[] = rawPkgs
            .map((p) => ({
              id: p.id,
              serviceId: p.service_id || s.id,
              tier: p.tier,
              title: p.title,
              description: p.description,
              price: Number(p.price),
              deliveryDays: Number(p.delivery_days),
              revisions: Number(p.revisions),
            }))
            .sort((a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9));

          return {
            id: s.id,
            freelancerId: s.freelancer_id,
            categoryId: s.category_id,
            title: s.title,
            description: s.description,
            price: Number(s.price),
            currency: (s.currency || "BOB") as CurrencyCode,
            deliveryDays: Number(s.delivery_days),
            coverImage: s.cover_image || null,
            status: s.status,
            rating: s.rating ? Number(s.rating) : 0,
            reviewsCount: Number(s.reviews_count || 0),
            createdAt: s.created_at,
            updatedAt: s.updated_at,
            packages,
            freelancer: {
              id: loadedProfile.id,
              fullName: loadedProfile.fullName,
              avatarUrl: loadedProfile.avatarUrl,
              headline: loadedProfile.headline,
              skills: loadedProfile.skills,
              country: loadedProfile.country,
              city: loadedProfile.city,
              languages: loadedProfile.languages,
              isVerified: loadedProfile.isVerified,
            },
            category: cat
              ? {
                  id: cat.id,
                  name: cat.name,
                  slug: cat.slug,
                  icon: cat.icon,
                }
              : {
                  id: "general",
                  name: "General",
                  slug: "general",
                  icon: "💼",
                },
          };
        });

      setServices(activeServices);
      setReviews(revRes.data || []);

      if (user) {
        const { data: favs } = await getUserFavorites(supabase, user.id);
        if (active) {
          setIsFavorite(favs.some((f) => f.freelancerId === id));
          setFavoriteServiceIds(
            new Set(favs.filter((f) => f.serviceId).map((f) => f.serviceId!))
          );
        }
      }
      setLoading(false);
    }

    loadData();
    return () => {
      active = false;
    };
  }, [id, user, isEn]);

  const handleContact = async () => {
    if (!profile) return;
    if (!user) {
      navigate(`/login?next=/freelancers/${profile.id}`);
      return;
    }
    if (user.id === profile.id) {
      navigate("/profile");
      return;
    }

    setContacting(true);
    const { data: conv } = await getOrCreateConversation(supabase, user.id, profile.id, null);
    setContacting(false);
    if (conv) {
      navigate(`/messages/${conv.id}`);
    }
  };

  const handleToggleFav = async () => {
    if (!profile) return;
    if (!user) {
      navigate(`/login?next=/freelancers/${profile.id}`);
      return;
    }
    const res = await toggleFavoriteFreelancer(supabase, user.id, profile.id);
    if (!res.error) {
      setIsFavorite(res.isFavorite);
    }
  };

  const handleToggleServiceFav = async (serviceId: string) => {
    if (!user) {
      navigate(`/login?next=/freelancers/${id}`);
      return;
    }
    const res = await toggleFavoriteService(supabase, user.id, serviceId);
    if (!res.error) {
      setFavoriteServiceIds((prev) => {
        const next = new Set(prev);
        if (res.isFavorite) next.add(serviceId);
        else next.delete(serviceId);
        return next;
      });
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-44 rounded-2xl bg-slate-200/70 animate-pulse mb-6" />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse lg:col-span-2" />
          <div className="h-64 rounded-2xl bg-slate-200/60 animate-pulse" />
        </div>
      </div>
    );
  }

  if (errorMsg || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16">
        <EmptyState
          icon="🔍"
          title={isEn ? "Profile unavailable" : "Perfil no disponible"}
          description={
            errorMsg ||
            (isEn ? "This professional does not exist." : "Este profesional no existe.")
          }
          action={
            <Link to="/categories">
              <Button>{isEn ? "Explore Marketplace" : "Explorar Marketplace"}</Button>
            </Link>
          }
        />
      </div>
    );
  }

  const avail = AVAILABILITY_META[profile.availability] || AVAILABILITY_META.available;
  const ratingSummary = calculateAverageRating(reviews.map((r) => r.rating));
  const isOwner = user?.id === profile.id;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header Banner */}
      <div className="rounded-3xl bg-white border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="h-24 sm:h-28 bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-900" />
        <div className="px-6 sm:px-8 pb-7 -mt-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.fullName || "Profesional"}
                  className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl object-cover border-4 border-white shadow-md bg-white"
                />
              ) : (
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-slate-900 text-white border-4 border-white shadow-md flex items-center justify-center text-3xl font-bold">
                  {(profile.fullName || "P").charAt(0).toUpperCase()}
                </div>
              )}

              <div className="space-y-1.5 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
                    {profile.fullName}
                  </h1>
                  {profile.isVerified && (
                    <Badge variant="emerald" dot>
                      {isEn ? "Identity verified" : "Identidad verificada"}
                    </Badge>
                  )}
                  <Badge variant={avail.variant} size="sm">
                    {isEn ? avail.labelEn : avail.labelEs}
                  </Badge>
                </div>

                <p className="text-sm sm:text-base font-medium text-slate-700">
                  {profile.headline ||
                    (isEn ? "Digital Professional on WorkIn" : "Profesional Digital en WorkIn")}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-0.5">
                  <span>
                    📍 {profile.city ? `${profile.city}, ` : ""}
                    {profile.country === "BO" ? "Bolivia" : profile.country}
                  </span>
                  <span>
                    ⏱️ {isEn ? "Responds in" : "Responde en"} ~{profile.responseTimeHours}h
                  </span>
                  {profile.ratingAvg > 0 && (
                    <span className="font-semibold text-slate-800">
                      ★ {profile.ratingAvg.toFixed(1)} ({profile.reviewsCount}{" "}
                      {isEn ? "reviews" : "reseñas"})
                    </span>
                  )}
                  {profile.education && <span>🎓 {profile.education}</span>}
                </div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-2.5">
              {isOwner ? (
                <Link to="/profile">
                  <Button variant="outline" size="md">
                    {isEn ? "Edit My Profile" : "Editar Mi Perfil"}
                  </Button>
                </Link>
              ) : (
                <>
                  <Button
                    variant="emerald"
                    size="md"
                    onClick={handleContact}
                    loading={contacting}
                  >
                    💬 {isEn ? "Contact" : "Contactar"}
                  </Button>
                  <Button
                    variant="outline"
                    size="md"
                    onClick={handleToggleFav}
                    title={isEn ? "Save professional" : "Guardar profesional"}
                  >
                    {isFavorite ? "❤️" : "🤍"}{" "}
                    <span className="hidden sm:inline">
                      {isFavorite
                        ? isEn
                          ? "Saved"
                          : "Guardado"
                        : isEn
                        ? "Save"
                        : "Guardar"}
                    </span>
                  </Button>
                </>
              )}
              <Button variant="ghost" size="md" onClick={handleCopyLink}>
                {copied
                  ? "✓ " + (isEn ? "Copied" : "Copiado")
                  : "🔗 " + (isEn ? "Share" : "Compartir")}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-6 items-start">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Bio & Skills */}
          <Card title={isEn ? "About" : "Sobre mí"}>
            <div className="space-y-5">
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {profile.bio ||
                  (isEn
                    ? "This professional has not added a biography yet."
                    : "Este profesional aún no ha completado su biografía detallada.")}
              </p>

              {profile.skills.length > 0 && (
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                    {isEn ? "Skills & Tools" : "Habilidades y Tecnologías"}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-lg bg-slate-100 border border-slate-200/80 px-3 py-1 text-xs font-medium text-slate-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Active Services -> reusing ServiceCard */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                {isEn ? "Published Services" : "Servicios Publicados"} ({services.length})
              </h2>
            </div>

            {services.length === 0 ? (
              <Card>
                <p className="text-sm text-slate-500 text-center py-6">
                  {isEn
                    ? "No published services yet. You can still contact this professional for a custom proposal."
                    : "Aún no tiene servicios publicados. Puedes contactarlo directamente para solicitar una propuesta a medida."}
                </p>
              </Card>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {services.map((srv) => (
                  <ServiceCard
                    key={srv.id}
                    service={srv}
                    isFavorite={favoriteServiceIds.has(srv.id)}
                    onToggleFavorite={handleToggleServiceFav}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Visual Portfolio with Lightbox */}
          {profile.portfolio.length > 0 && (
            <Card title={isEn ? "Portfolio" : "Portafolio de Proyectos"}>
              <div className="grid sm:grid-cols-2 gap-4">
                {profile.portfolio.map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50 flex flex-col"
                  >
                    {item.imageUrl && (
                      <button
                        type="button"
                        onClick={() => setSelectedPortfolio(item)}
                        className="w-full h-40 overflow-hidden border-b border-slate-200 block cursor-zoom-in group relative focus:outline-none"
                        aria-label={`Ampliar ${item.title}`}
                      >
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <span className="absolute bottom-2 right-2 rounded-md bg-slate-900/75 text-white text-[10px] font-semibold px-2 py-0.5">
                          Ver detalle
                        </span>
                      </button>
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm text-slate-900">{item.title}</h4>
                        {item.description && (
                          <p className="text-xs text-slate-600 mt-1 line-clamp-3">
                            {item.description}
                          </p>
                        )}
                      </div>
                      {item.projectUrl && (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-emerald-700 hover:underline inline-flex items-center gap-1 pt-1"
                        >
                          {isEn ? "View project" : "Ver proyecto"} →
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Reviews */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              {isEn ? "Verified Client Reviews" : "Reseñas Verificadas"} ({reviews.length})
            </h2>
            <RatingSummaryCard
              summary={ratingSummary}
              title={isEn ? "Reputation Breakdown" : "Resumen de Reputación"}
            />
            <ReviewsList
              reviews={reviews}
              loading={false}
              currentUserId={user?.id}
              emptyMessage={
                isEn
                  ? "No published reviews yet."
                  : "Aún no tiene reseñas publicadas en WorkIn."
              }
            />
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-5">
          <Card title={isEn ? "Trust & Credentials" : "Confianza y Detalles"}>
            <div className="space-y-3.5 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">{isEn ? "Identity" : "Identidad"}</span>
                {profile.isVerified ? (
                  <Badge variant="emerald" size="sm">
                    ✓ {isEn ? "Verified" : "Verificada"}
                  </Badge>
                ) : (
                  <Badge variant="neutral" size="sm">
                    {isEn ? "Pending" : "Pendiente"}
                  </Badge>
                )}
              </div>

              {profile.hourlyRate && profile.hourlyRate > 0 && (
                <div className="flex items-center justify-between py-2 border-b border-slate-100">
                  <span className="text-slate-500">
                    {isEn ? "Ref. Hourly Rate" : "Tarifa ref. / hora"}
                  </span>
                  <span className="font-bold text-slate-900 tabular-money">
                    {formatWithReference(profile.hourlyRate, "BOB").primary}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">
                  {isEn ? "Avg. Response" : "Tiempo de respuesta"}
                </span>
                <span className="font-semibold text-slate-800">~{profile.responseTimeHours}h</span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">
                  {isEn ? "Member Since" : "Miembro desde"}
                </span>
                <span className="font-semibold text-slate-800">
                  {new Date(profile.createdAt).toLocaleDateString(isEn ? "en-US" : "es-BO", {
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>

              <div className="pt-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  {isEn ? "Languages" : "Idiomas"}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {profile.languages.map((lang) => (
                    <Badge key={lang} variant="neutral" size="sm">
                      {LANGUAGE_LABELS[lang] || lang.toUpperCase()}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Payment Protection Box */}
          <div className="rounded-2xl bg-slate-900 text-white p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
              <span>🛡️</span>
              <span>
                {isEn ? "Your order is protected" : "Tu contratación está protegida"}
              </span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {isEn
                ? "Pay safely in USDT. Your money stays safeguarded by WorkIn until you approve the deliverables, with human support if you need help."
                : "Paga seguro en USDT. Tu dinero permanece resguardado por WorkIn hasta que apruebes los entregables, con soporte humano si necesitas ayuda."}
            </p>
            {!isOwner && (
              <Button
                variant="emerald"
                size="sm"
                className="w-full mt-2"
                onClick={handleContact}
                loading={contacting}
              >
                {isEn ? "Request Custom Proposal" : "Solicitar Propuesta a Medida"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Lightbox Modal de Portafolio */}
      <Modal
        isOpen={Boolean(selectedPortfolio)}
        onClose={() => setSelectedPortfolio(null)}
        title={selectedPortfolio?.title || "Proyecto del portafolio"}
        maxWidth="2xl"
      >
        {selectedPortfolio && (
          <div className="space-y-4">
            {selectedPortfolio.imageUrl && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={selectedPortfolio.imageUrl}
                  alt={selectedPortfolio.title}
                  className="w-full max-h-[55vh] object-contain mx-auto"
                />
              </div>
            )}
            {selectedPortfolio.description && (
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedPortfolio.description}
              </p>
            )}
            {selectedPortfolio.projectUrl && (
              <div className="pt-2">
                <a
                  href={selectedPortfolio.projectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:underline"
                >
                  {isEn ? "Open external project →" : "Abrir proyecto externo →"}
                </a>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
