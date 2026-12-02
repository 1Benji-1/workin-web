import React, { useEffect, useState, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import type { CurrencyCode, PortfolioItem } from "@freelance/types";
import {
  getServiceById,
  getOrCreateConversation,
  getUserFavorites,
  toggleFavoriteService,
  getPublicFreelancerProfile,
} from "@freelance/api";
import { calculateSplitFees, getServiceTierLabel } from "@freelance/core";
import { supabase } from "../../shared/lib/supabaseClient";
import { useAuth } from "../../shared/context/AuthContext";
import { useCurrency } from "../../shared/context/CurrencyContext";
import { useReviews } from "../../hooks/useReviews";
import { useServices } from "../../hooks/useServices";
import { RatingStars, RatingSummaryCard, ReviewsList } from "../reviews";
import { ServiceCard } from "./ServiceCard";
import { Badge, Button, Card, Modal } from "@freelance/ui";

type TierKey = "basico" | "estandar" | "premium";

interface RawServicePackage {
  id: string;
  tier: TierKey;
  title: string;
  description: string;
  price: number;
  delivery_days: number;
  revisions: number;
}

interface ServiceDetailData {
  id: string;
  title: string;
  description: string;
  price: number;
  currency?: CurrencyCode;
  delivery_days: number;
  cover_image: string | null;
  rating: number;
  reviews_count: number;
  packages?: RawServicePackage[] | null;
  freelancer?: {
    id: string;
    full_name: string | null;
    avatar_url: string | null;
    headline: string | null;
    bio: string | null;
    skills?: string[] | null;
    languages?: string[] | null;
    country?: string;
    city?: string | null;
    is_verified?: boolean;
    response_time_hours?: number;
    rating?: number | null;
  } | null;
  category?: {
    id: string;
    name: string;
    slug: string;
    icon: string | null;
  } | null;
}

const TIER_ORDER: Record<TierKey, number> = {
  basico: 0,
  estandar: 1,
  premium: 2,
};

const LANGUAGE_LABELS: Record<string, string> = {
  es: "Español",
  en: "English",
  pt: "Português",
  qu: "Quechua",
  ay: "Aymara",
};

export default function ServiceDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { formatWithReference, formatAmount } = useCurrency();

  const [service, setService] = useState<ServiceDetailData | null>(null);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [selectedTier, setSelectedTier] = useState<TierKey>("basico");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [contacting, setContacting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    reviews,
    summary,
    loading: reviewsLoading,
    handleReplyAdded,
  } = useReviews({ serviceId: id });

  const { services: similarServices } = useServices({
    categorySlug: service?.category?.slug,
    excludeServiceId: service?.id,
    page: 1,
    pageSize: 4,
  });

  useEffect(() => {
    let active = true;

    async function loadService() {
      if (!id) return;
      setLoading(true);
      setError(null);
      setActiveImageIdx(0);
      setPortfolioItems([]);

      try {
        const { data, error: sErr } = await getServiceById(supabase, id);
        if (!active) return;

        if (sErr) {
          setError(sErr.message);
        } else if (data) {
          const parsed = data as unknown as ServiceDetailData;
          setService(parsed);

          const pkgs = Array.isArray(parsed.packages)
            ? [...parsed.packages].sort(
                (a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9)
              )
            : [];
          if (pkgs.length > 0) {
            setSelectedTier(pkgs[0].tier);
          }

          if (parsed.freelancer?.id) {
            getPublicFreelancerProfile(supabase, parsed.freelancer.id).then(({ data: flData }) => {
              if (!active || !flData) return;
              setPortfolioItems(flData.portfolio || []);
            });
          }
        }

        if (user) {
          const { data: favs } = await getUserFavorites(supabase, user.id);
          if (active) {
            const ids = new Set(favs.filter((f) => f.serviceId).map((f) => f.serviceId!));
            setFavoriteIds(ids);
            setIsFavorite(ids.has(id));
          }
        }
      } catch (err: unknown) {
        if (active) {
          setError(err instanceof Error ? err.message : "Error al cargar servicio");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadService();
    return () => {
      active = false;
    };
  }, [id, user]);

  const sortedPackages = useMemo(() => {
    if (!service?.packages || !Array.isArray(service.packages)) return [];
    return [...service.packages].sort(
      (a, b) => (TIER_ORDER[a.tier] ?? 9) - (TIER_ORDER[b.tier] ?? 9)
    );
  }, [service?.packages]);

  const activePackage = useMemo(() => {
    if (sortedPackages.length === 0) return null;
    return sortedPackages.find((p) => p.tier === selectedTier) || sortedPackages[0];
  }, [sortedPackages, selectedTier]);

  const galleryImages = useMemo(() => {
    const imgs: Array<{ url: string; caption: string }> = [];
    if (service?.cover_image) {
      imgs.push({ url: service.cover_image, caption: service.title });
    }
    const seen = new Set(imgs.map((i) => i.url));
    for (const item of portfolioItems) {
      if (item.imageUrl && !seen.has(item.imageUrl) && imgs.length < 5) {
        seen.add(item.imageUrl);
        imgs.push({
          url: item.imageUrl,
          caption: item.title || service?.title || "Muestra de trabajo",
        });
      }
    }
    return imgs;
  }, [service?.cover_image, service?.title, portfolioItems]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto p-6 lg:p-8 space-y-6">
        <div className="h-8 w-48 bg-slate-200/70 rounded animate-pulse" />
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 h-96 bg-slate-200/60 rounded-2xl animate-pulse" />
          <div className="h-80 bg-slate-200/60 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !service) {
    return (
      <div className="max-w-4xl mx-auto p-8 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Servicio no encontrado</h2>
        <p className="text-sm text-slate-500">
          {error || "El servicio que buscas no existe o fue pausado."}
        </p>
        <Link to="/categories">
          <Button variant="outline">← Volver al Marketplace</Button>
        </Link>
      </div>
    );
  }

  const category = service.category || {
    id: "general",
    name: "General",
    slug: "general",
    icon: "💼",
  };

  const freelancer = service.freelancer || {
    id: "",
    full_name: "Profesional WorkIn",
    avatar_url: null,
    headline: "Especialista en WorkIn",
    bio: null,
    skills: [] as string[],
    languages: ["es"],
    is_verified: false,
    country: "BO",
    city: null,
    response_time_hours: 2,
  };

  const srvCurrency = (service.currency || "BOB") as CurrencyCode;
  const effectivePrice = activePackage ? Number(activePackage.price) : Number(service.price);
  const effectiveDeliveryDays = activePackage
    ? Number(activePackage.delivery_days)
    : Number(service.delivery_days);
  const effectiveRevisions = activePackage ? Number(activePackage.revisions) : null;

  const split = calculateSplitFees(effectivePrice);
  const priceDisplay = formatWithReference(split.subtotal, srvCurrency);
  const totalDisplay = formatWithReference(split.clientTotal, srvCurrency);
  const isOwner = user?.id === freelancer.id;

  const handleRequestService = (pkgId?: string) => {
    const targetPkgId = pkgId ?? activePackage?.id;
    const orderUrl = targetPkgId
      ? `/services/${service.id}/order?package=${encodeURIComponent(targetPkgId)}`
      : `/services/${service.id}/order`;

    if (!user) {
      navigate(`/login?next=${encodeURIComponent(orderUrl)}`);
      return;
    }
    navigate(orderUrl);
  };

  const handleContactFreelancer = async () => {
    if (!user) {
      navigate(`/login?next=/services/${service.id}`);
      return;
    }
    if (!freelancer.id || freelancer.id === user.id) return;
    setContacting(true);
    const res = await getOrCreateConversation(supabase, user.id, freelancer.id, null);
    setContacting(false);
    if (res.data) {
      navigate(`/messages/${res.data.id}`);
    }
  };

  const handleToggleFav = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    const res = await toggleFavoriteService(supabase, user.id, service.id);
    if (!res.error) {
      setIsFavorite(res.isFavorite);
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res.isFavorite) next.add(service.id);
        else next.delete(service.id);
        return next;
      });
    }
  };

  const handleToggleSimilarFav = async (similarId: string) => {
    if (!user) {
      navigate("/login");
      return;
    }
    const res = await toggleFavoriteService(supabase, user.id, similarId);
    if (!res.error) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res.isFavorite) next.add(similarId);
        else next.delete(similarId);
        return next;
      });
    }
  };

  const currentGalleryItem = galleryImages[activeImageIdx] || galleryImages[0] || null;
  const visibleSimilarServices = service.category?.slug ? similarServices : [];

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 space-y-8">
      {/* Breadcrumbs */}
      <nav className="flex items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-2 min-w-0">
          <Link to="/" className="hover:text-slate-900 transition-colors">
            Inicio
          </Link>
          <span>/</span>
          <Link
            to={`/categories/${category.slug}`}
            className="hover:text-slate-900 transition-colors"
          >
            {category.name}
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-medium truncate max-w-xs sm:max-w-md">
            {service.title}
          </span>
        </div>

        <button
          type="button"
          onClick={handleToggleFav}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-slate-300 cursor-pointer shrink-0"
        >
          <span>{isFavorite ? "❤️" : "🤍"}</span>
          <span>{isFavorite ? "Guardado" : "Guardar"}</span>
        </button>
      </nav>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-2 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
              <Badge variant="neutral" size="sm">
                {category.icon} {category.name}
              </Badge>
              <Badge variant="emerald" size="sm">
                🛡️ Pago Protegido
              </Badge>
              <RatingStars
                rating={summary.count > 0 ? summary.average : Number(service.rating)}
                size="sm"
                showValue
                showCount
                count={summary.count > 0 ? summary.count : service.reviews_count}
              />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight tracking-tight">
              {service.title}
            </h1>
          </div>

          {/* Galería multimedia interactiva */}
          <div className="space-y-3">
            <div className="rounded-2xl overflow-hidden border border-slate-200 aspect-video bg-slate-100 flex items-center justify-center relative group">
              {currentGalleryItem ? (
                <>
                  <button
                    type="button"
                    onClick={() => setLightboxOpen(true)}
                    className="w-full h-full block cursor-zoom-in focus:outline-none"
                    aria-label="Ampliar imagen del servicio"
                  >
                    <img
                      src={currentGalleryItem.url}
                      alt={currentGalleryItem.caption}
                      className="w-full h-full object-cover"
                    />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-lg bg-slate-900/75 text-white text-[11px] font-medium px-2.5 py-1 pointer-events-none">
                    🔍 Ampliar
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400">
                  <span className="text-5xl">{category.icon || "💼"}</span>
                  <span className="text-sm font-medium mt-2 text-slate-500">
                    {category.name}
                  </span>
                </div>
              )}
            </div>

            {galleryImages.length >= 2 && (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`relative h-16 w-24 rounded-xl overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      idx === activeImageIdx
                        ? "border-emerald-600 ring-2 ring-emerald-500/20"
                        : "border-slate-200 opacity-75 hover:opacity-100"
                    }`}
                    aria-label={`Ver imagen ${idx + 1}`}
                  >
                    <img
                      src={img.url}
                      alt={img.caption}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <Card title="Alcance y Entregables">
            <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {service.description}
            </div>
          </Card>

          {/* Tabla comparativa de paquetes */}
          {sortedPackages.length >= 2 && (
            <Card title="Comparar paquetes">
              <div className="overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200">
                      <th className="py-3 pr-4 text-slate-400 uppercase font-bold tracking-wider w-28">
                        Característica
                      </th>
                      {sortedPackages.map((pkg) => {
                        const isSelected = activePackage?.id === pkg.id;
                        return (
                          <th
                            key={pkg.id}
                            className={`py-3 px-3 align-top ${
                              isSelected ? "bg-emerald-50/50 rounded-t-xl" : ""
                            }`}
                          >
                            <span className="block text-[10px] uppercase font-bold text-emerald-700 tracking-wider">
                              {getServiceTierLabel(pkg.tier)}
                            </span>
                            <span className="block text-base font-extrabold text-slate-900 tabular-money mt-0.5">
                              {formatAmount(Number(pkg.price), srvCurrency)}
                            </span>
                            <span className="block text-xs font-semibold text-slate-700 mt-0.5">
                              {pkg.title}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-slate-500 align-top">
                        Qué incluye
                      </td>
                      {sortedPackages.map((pkg) => (
                        <td
                          key={pkg.id}
                          className={`py-3 px-3 text-slate-600 align-top leading-relaxed ${
                            activePackage?.id === pkg.id ? "bg-emerald-50/30" : ""
                          }`}
                        >
                          {pkg.description}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-slate-500">Entrega</td>
                      {sortedPackages.map((pkg) => (
                        <td
                          key={pkg.id}
                          className={`py-3 px-3 font-semibold text-slate-900 ${
                            activePackage?.id === pkg.id ? "bg-emerald-50/30" : ""
                          }`}
                        >
                          ⏱️ {pkg.delivery_days} {pkg.delivery_days === 1 ? "día" : "días"}
                        </td>
                      ))}
                    </tr>
                    <tr>
                      <td className="py-3 pr-4 font-semibold text-slate-500">Revisiones</td>
                      {sortedPackages.map((pkg) => (
                        <td
                          key={pkg.id}
                          className={`py-3 px-3 font-semibold text-slate-900 ${
                            activePackage?.id === pkg.id ? "bg-emerald-50/30" : ""
                          }`}
                        >
                          🔄 {pkg.revisions} {pkg.revisions === 1 ? "revisión" : "revisiones"}
                        </td>
                      ))}
                    </tr>
                    {!isOwner && (
                      <tr>
                        <td className="py-3 pr-4" />
                        {sortedPackages.map((pkg) => (
                          <td
                            key={pkg.id}
                            className={`py-3 px-3 ${
                              activePackage?.id === pkg.id ? "bg-emerald-50/30 rounded-b-xl" : ""
                            }`}
                          >
                            <Button
                              size="sm"
                              variant={activePackage?.id === pkg.id ? "emerald" : "outline"}
                              className="w-full"
                              onClick={() => {
                                setSelectedTier(pkg.tier);
                                handleRequestService(pkg.id);
                              }}
                            >
                              Elegir
                            </Button>
                          </td>
                        ))}
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {/* Sobre el profesional */}
          <Card title="Sobre el profesional">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <Link to={`/freelancers/${freelancer.id}`} className="shrink-0">
                {freelancer.avatar_url ? (
                  <img
                    src={freelancer.avatar_url}
                    alt={freelancer.full_name || "Profesional"}
                    className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white font-bold text-xl flex items-center justify-center">
                    {(freelancer.full_name || "P").charAt(0).toUpperCase()}
                  </div>
                )}
              </Link>

              <div className="space-y-2.5 flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/freelancers/${freelancer.id}`}
                      className="font-bold text-base text-slate-900 hover:text-emerald-700 transition-colors"
                    >
                      {freelancer.full_name || "Profesional WorkIn"}
                    </Link>
                    {freelancer.is_verified && (
                      <Badge variant="emerald" size="sm" dot>
                        Identidad verificada
                      </Badge>
                    )}
                  </div>
                  <Link
                    to={`/freelancers/${freelancer.id}`}
                    className="text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Ver perfil público →
                  </Link>
                </div>

                <p className="text-xs text-slate-600 font-medium">
                  {freelancer.headline || "Especialista verificado en WorkIn"}
                </p>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  {freelancer.city && (
                    <span>
                      📍 {freelancer.city}, {freelancer.country || "BO"}
                    </span>
                  )}
                  <span>⏱️ Responde en ~{freelancer.response_time_hours || 2}h</span>
                  {freelancer.languages && freelancer.languages.length > 0 && (
                    <span>
                      🌐{" "}
                      {freelancer.languages
                        .map((l) => LANGUAGE_LABELS[l] || l.toUpperCase())
                        .join(", ")}
                    </span>
                  )}
                </div>

                {freelancer.bio && (
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">
                    {freelancer.bio}
                  </p>
                )}

                {freelancer.skills && freelancer.skills.length > 0 && (
                  <div className="pt-1 flex flex-wrap gap-1.5">
                    {freelancer.skills.slice(0, 8).map((skill: string) => (
                      <Badge key={skill} variant="neutral" size="sm">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>

          {/* Reviews */}
          <div className="space-y-5">
            <RatingSummaryCard summary={summary} title="Calificaciones del Servicio" />
            <div className="space-y-3">
              <h3 className="text-base font-bold text-slate-900">
                Reseñas Verificadas ({summary.count})
              </h3>
              <ReviewsList
                reviews={reviews}
                loading={reviewsLoading}
                currentUserId={user?.id}
                onReplySuccess={handleReplyAdded}
                emptyMessage="Este servicio aún no tiene reseñas publicadas."
              />
            </div>
          </div>
        </div>

        {/* Right Sticky Package / Checkout Card */}
        <div className="space-y-5 lg:sticky lg:top-24">
          <div className="rounded-2xl bg-white border border-slate-200/90 shadow-md overflow-hidden">
            {/* Pestañas de paquetes si existen */}
            {sortedPackages.length > 0 && (
              <div
                className={`grid border-b border-slate-200 bg-slate-50 ${
                  sortedPackages.length === 3
                    ? "grid-cols-3"
                    : sortedPackages.length === 2
                    ? "grid-cols-2"
                    : "grid-cols-1"
                }`}
              >
                {sortedPackages.map((pkg) => {
                  const isActive = activePackage?.id === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedTier(pkg.tier)}
                      className={`py-3 px-2 text-xs font-bold transition-colors border-b-2 cursor-pointer ${
                        isActive
                          ? "bg-white text-emerald-700 border-emerald-600"
                          : "text-slate-500 border-transparent hover:text-slate-900 hover:bg-white/60"
                      }`}
                    >
                      {getServiceTierLabel(pkg.tier)}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-5 sm:p-6 space-y-5">
              {/* Cabecera de precio y paquete */}
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] uppercase font-bold text-slate-400 block tracking-wider">
                      {activePackage
                        ? `Paquete ${getServiceTierLabel(activePackage.tier)}`
                        : `Precio del servicio (${srvCurrency})`}
                    </span>
                    {activePackage && (
                      <h2 className="text-sm font-bold text-slate-900 mt-0.5">
                        {activePackage.title}
                      </h2>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-2xl font-extrabold text-slate-900 tabular-money block leading-none">
                      {priceDisplay.primary}
                    </span>
                    {priceDisplay.reference && (
                      <span className="text-[11px] font-medium text-slate-400 tabular-money block mt-0.5">
                        {priceDisplay.reference}
                      </span>
                    )}
                  </div>
                </div>

                {activePackage && (
                  <p className="text-xs text-slate-600 leading-relaxed pt-1">
                    {activePackage.description}
                  </p>
                )}
              </div>

              {/* Entregables clave */}
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700 bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100">
                <span>
                  ⏱️ Entrega en {effectiveDeliveryDays}{" "}
                  {effectiveDeliveryDays === 1 ? "día" : "días"}
                </span>
                {effectiveRevisions !== null && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>
                      🔄 {effectiveRevisions}{" "}
                      {effectiveRevisions === 1 ? "revisión incluida" : "revisiones incluidas"}
                    </span>
                  </>
                )}
              </div>

              {/* Desglose transparente */}
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>
                    {activePackage
                      ? `Servicio (${getServiceTierLabel(activePackage.tier)})`
                      : "Servicio"}
                  </span>
                  <span className="font-semibold tabular-money">
                    {formatAmount(split.subtotal, srvCurrency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Garantía de Pago Seguro (5%)</span>
                  <span className="font-medium tabular-money">
                    + {formatAmount(split.clientFee, srvCurrency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                  <span>Total con pago protegido</span>
                  <span className="tabular-money">{totalDisplay.primary}</span>
                </div>
              </div>

              <div className="text-xs text-slate-600 space-y-2">
                <div className="flex items-center gap-2">
                  <span>💳</span>
                  <span>Pago protegido en USDT</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>⚖️</span>
                  <span>Soporte humano y garantía real ante desacuerdos</span>
                </div>
              </div>

              {isOwner ? (
                <Link to={`/services/${service.id}/edit`} className="block">
                  <Button variant="outline" size="lg" className="w-full">
                    Editar Mi Servicio
                  </Button>
                </Link>
              ) : (
                <div className="space-y-2.5">
                  <Button
                    onClick={() => handleRequestService()}
                    variant="emerald"
                    size="lg"
                    className="w-full"
                  >
                    Continuar ({totalDisplay.primary})
                  </Button>
                  <Button
                    onClick={handleContactFreelancer}
                    variant="outline"
                    size="md"
                    loading={contacting}
                    className="w-full"
                  >
                    💬 Contactar al profesional
                  </Button>
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                  <span>🔒</span>
                  <span>Tu pago está seguro</span>
                </div>
                <p className="text-[11px] text-emerald-800/80 leading-relaxed">
                  WorkIn resguarda tu dinero en USDT y solo se entrega al profesional cuando
                  apruebes el trabajo final. Incluye soporte humano ante cualquier inconveniente.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Servicios similares */}
      {visibleSimilarServices.length > 0 && (
        <section className="pt-4 border-t border-slate-200/80 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
              Otros servicios en {category.name}
            </h2>
            <Link
              to={`/categories/${category.slug}`}
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Ver más en {category.name} →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {visibleSimilarServices.map((sim) => (
              <ServiceCard
                key={sim.id}
                service={sim}
                isFavorite={favoriteIds.has(sim.id)}
                onToggleFavorite={handleToggleSimilarFav}
              />
            ))}
          </div>
        </section>
      )}

      {/* Barra fija móvil (encima de MobileBottomNav) */}
      {!isOwner && (
        <div className="lg:hidden fixed bottom-16 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2.5 flex items-center justify-between gap-3 shadow-lg">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              {activePackage ? getServiceTierLabel(activePackage.tier) : "Total protegido"}
            </span>
            <span className="text-base font-extrabold text-slate-900 tabular-money block leading-tight">
              {totalDisplay.primary}
            </span>
          </div>
          <Button
            variant="emerald"
            size="md"
            onClick={() => handleRequestService()}
            className="shrink-0"
          >
            Continuar →
          </Button>
        </div>
      )}

      {/* Lightbox Modal para galería */}
      <Modal
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        title={currentGalleryItem?.caption || service.title}
        maxWidth="2xl"
      >
        {currentGalleryItem && (
          <div className="space-y-4">
            <div className="rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
              <img
                src={currentGalleryItem.url}
                alt={currentGalleryItem.caption}
                className="w-full max-h-[60vh] object-contain mx-auto"
              />
            </div>
            {galleryImages.length >= 2 && (
              <div className="flex items-center justify-center gap-2 overflow-x-auto pb-1">
                {galleryImages.map((img, idx) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`h-14 w-20 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                      idx === activeImageIdx ? "border-emerald-600" : "border-slate-200 opacity-70"
                    }`}
                  >
                    <img src={img.url} alt={img.caption} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
