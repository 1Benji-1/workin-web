import React, { useState, useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  getUserFavorites,
  toggleFavoriteService,
  getFeaturedFreelancers,
} from "@freelance/api";
import type { PublicFreelancerProfile } from "@freelance/types";
import { Button, Badge } from "@freelance/ui";
import { useAuth } from "../../shared/context/AuthContext";
import { useLocale } from "../../shared/context/LocaleContext";
import { useCurrency } from "../../shared/context/CurrencyContext";
import { useCategories } from "../../hooks/useCategories";
import { useServices } from "../../hooks/useServices";
import { ServiceCard } from "../services/ServiceCard";
import { SearchBar } from "../search/SearchBar";
import { FreelancerHighlightCard } from "./FreelancerHighlightCard";
import { supabase } from "../../shared/lib/supabaseClient";

const POPULAR_SEARCHES_ES = [
  "Desarrollo web",
  "Diseño UI/UX",
  "Logo y marca",
  "App móvil",
  "Edición de video",
  "Marketing",
];

const POPULAR_SEARCHES_EN = [
  "Web development",
  "UI/UX Design",
  "Logo & branding",
  "Mobile app",
  "Video editing",
  "Marketing",
];

export default function HomePage() {
  const { user, profile, roles, activeMode } = useAuth();
  const { locale, t } = useLocale();
  const { exchangeRate } = useCurrency();
  const { categories, loading: categoriesLoading } = useCategories();
  const location = useLocation();
  const navigate = useNavigate();
  const isEn = locale === "en";

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [featuredFreelancers, setFeaturedFreelancers] = useState<PublicFreelancerProfile[]>([]);
  const [freelancersLoading, setFreelancersLoading] = useState(true);

  const {
    services: popularServices,
    loading: popularLoading,
    error: popularError,
  } = useServices({
    sortBy: "rating",
    page: 1,
    pageSize: 8,
  });

  const {
    services: recentServices,
    loading: recentLoading,
  } = useServices({
    sortBy: "recent",
    page: 1,
    pageSize: 8,
  });

  const isUnauthorizedRedirect = (location.state as { unauthorizedRole?: boolean })
    ?.unauthorizedRole;
  const isFreelancer = roles.includes("freelancer");
  const dashboardUrl =
    activeMode === "freelancer" ? "/freelancer/dashboard" : "/client/dashboard";

  useEffect(() => {
    let active = true;
    setFreelancersLoading(true);
    getFeaturedFreelancers(supabase, 6).then(({ data }) => {
      if (!active) return;
      setFeaturedFreelancers(data || []);
      setFreelancersLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    getUserFavorites(supabase, user.id).then(({ data }) => {
      setFavoriteIds(new Set(data.filter((f) => f.serviceId).map((f) => f.serviceId!)));
    });
  }, [user]);

  // Evitar repetir exactamente las mismas tarjetas si la BD aún tiene pocos servicios
  const deduplicatedRecentServices = useMemo(() => {
    if (popularServices.length > 4) {
      return recentServices;
    }
    const topPopularIds = new Set(popularServices.slice(0, 4).map((s) => s.id));
    return recentServices.filter((s) => !topPopularIds.has(s.id));
  }, [popularServices, recentServices]);

  const handleHeroSearch = (query: string) => {
    const q = query.trim();
    if (!q) {
      navigate("/categories");
      return;
    }
    navigate(`/categories?q=${encodeURIComponent(q)}`);
  };

  const handleToggleFavorite = async (serviceId: string) => {
    if (!user) {
      navigate("/login");
      return;
    }
    const res = await toggleFavoriteService(supabase, user.id, serviceId);
    if (!res.error) {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (res.isFavorite) next.add(serviceId);
        else next.delete(serviceId);
        return next;
      });
    }
  };

  const popularChips = isEn ? POPULAR_SEARCHES_EN : POPULAR_SEARCHES_ES;

  return (
    <main className="bg-[#F8FAFC] text-slate-900 pb-12">
      {isUnauthorizedRedirect && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <strong className="font-bold block">Acceso exclusivo para Freelancers</strong>
              <span className="text-xs">
                Activa el modo Freelancer desde tu perfil para publicar servicios y gestionar encargos.
              </span>
            </div>
            <Link to="/profile">
              <Button size="sm" variant="outline">
                Ir a Mi Perfil
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* ═══════════════════════════════════════════════
          BARRA CONTEXTUAL PARA USUARIOS AUTENTICADOS
          ═══════════════════════════════════════════════ */}
      {user && (
        <section className="bg-slate-900 text-white border-b border-slate-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span className="font-semibold">
                {isEn
                  ? `Welcome back, ${profile?.fullName || "friend"}`
                  : `Hola, ${profile?.fullName || "bienvenido"}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={dashboardUrl}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
              >
                {t.nav.dashboard}
              </Link>
              <Link
                to="/orders"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
              >
                {isEn ? "My Orders" : "Mis Pedidos"}
              </Link>
              <Link
                to="/favorites"
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-200 hover:bg-white/10 transition-colors"
              >
                {t.nav.favorites}
              </Link>
              <Link to={isFreelancer && activeMode === "freelancer" ? "/services/new" : "/projects/new"}>
                <Button variant="emerald" size="sm">
                  {isFreelancer && activeMode === "freelancer"
                    ? isEn
                      ? "+ Publish Service"
                      : "+ Publicar Servicio"
                    : isEn
                    ? "+ Post a Project"
                    : "+ Publicar Encargo"}
                </Button>
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          HERO — Marketplace Search & Trust
          ═══════════════════════════════════════════════ */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200/80">
        <div
          className="absolute inset-0 opacity-[0.35] pointer-events-none"
          style={{
            backgroundImage: "radial-gradient(#CBD5E1 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 relative z-10">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3.5 py-1 text-xs font-semibold text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{t.brand.escrowBadge}</span>
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[3.2rem] font-extrabold text-slate-900 tracking-tight leading-[1.08]">
                {isEn ? (
                  <>
                    Hire verified digital talent with{" "}
                    <span className="text-emerald-600">100% protected payments</span>
                  </>
                ) : (
                  <>
                    Encuentra talento digital verificado con{" "}
                    <span className="text-emerald-600">pago 100% protegido</span>
                  </>
                )}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                {isEn
                  ? "Connect with verified professionals from Bolivia & LATAM. Pay safely in USDT: your money is released only when you approve the delivery."
                  : "Conecta con profesionales verificados de Bolivia y LATAM. Paga de forma segura en USDT: tu dinero solo se libera cuando apruebes la entrega."}
              </p>

              {/* Buscador principal conectado al catálogo */}
              <div className="max-w-xl pt-1">
                <SearchBar
                  onSearch={handleHeroSearch}
                  placeholder={
                    isEn
                      ? "e.g. Web development, UI/UX design, logo, video editing..."
                      : "Ej: Desarrollo web, diseño UI/UX, logo, edición de video..."
                  }
                  buttonLabel={isEn ? "Search" : "Buscar"}
                />
              </div>

              {/* Chips de búsquedas rápidas */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="text-xs font-semibold text-slate-500">
                  {isEn ? "Popular:" : "Populares:"}
                </span>
                {popularChips.map((term) => (
                  <Link
                    key={term}
                    to={`/categories?q=${encodeURIComponent(term)}`}
                    className="rounded-full border border-slate-200 bg-slate-50 hover:bg-slate-900 hover:text-white hover:border-slate-900 px-3 py-1 text-xs font-medium text-slate-700 transition-colors"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </div>

            {/* Tarjeta clara: Cómo protegemos tu contratación */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl bg-slate-900 text-white p-6 space-y-4 shadow-xl border border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-bold text-white tracking-tight">
                    {isEn ? "How we protect your order" : "Cómo protegemos tu contratación"}
                  </h2>
                  <Badge variant="emerald" size="sm" dot>
                    {isEn ? "Protected Payment" : "Pago Protegido"}
                  </Badge>
                </div>

                <ol className="space-y-3">
                  {[
                    {
                      num: "1",
                      title: isEn
                        ? "Choose a service or request a proposal"
                        : "Elige un servicio o solicita propuesta",
                      desc: isEn
                        ? "Compare packages, timelines, and verified reviews."
                        : "Compara paquetes, plazos y reseñas verificadas.",
                    },
                    {
                      num: "2",
                      title: isEn
                        ? "Your payment stays safeguarded"
                        : "Tu pago queda resguardado",
                      desc: isEn
                        ? "Pay safely in USDT. WorkIn safeguards your funds while the project progresses."
                        : "Paga de forma segura en USDT. WorkIn cuida tu dinero mientras avanza el proyecto.",
                    },
                    {
                      num: "3",
                      title: isEn
                        ? "Approve and release the payment"
                        : "Aprueba y libera el pago",
                      desc: isEn
                        ? "The professional gets paid only when you receive and approve your delivery."
                        : "El profesional cobra solo cuando recibes y apruebas tu entrega.",
                    },
                  ].map((step) => (
                    <li
                      key={step.num}
                      className="flex items-start gap-3 rounded-2xl bg-slate-950/60 border border-slate-800/90 p-3.5"
                    >
                      <span className="h-6 w-6 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        {step.num}
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-xs font-bold text-white">{step.title}</p>
                        <p className="text-[11px] text-slate-400 leading-relaxed">{step.desc}</p>
                      </div>
                    </li>
                  ))}
                </ol>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    {isEn ? "Active payment method: USDT" : "Método de pago activo: USDT"}
                  </span>
                  <span className="font-mono text-slate-300">
                    1 USD ≈ {exchangeRate.toFixed(2)} BOB
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          CÓMO FUNCIONA — 3 Pilares en lenguaje cotidiano
          ═══════════════════════════════════════════════ */}
      <section
        id="como-funciona"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10"
      >
        <div id="nosotros" className="grid md:grid-cols-3 gap-5">
          {[
            {
              step: "01",
              icon: "🪪",
              title: isEn
                ? "Verified identity professionals"
                : "Profesionales con identidad verificada",
              desc: isEn
                ? "We verify each freelancer's identity before they can publish services or send project proposals."
                : "Validamos la identidad de cada profesional antes de que pueda publicar servicios o enviar propuestas.",
            },
            {
              step: "02",
              icon: "🔒",
              title: isEn
                ? "Safe payments & milestone deliveries"
                : "Pago seguro y entregas por etapas",
              desc: isEn
                ? "Pay safely in USDT in one step or by milestones. Funds are released only after you approve the delivery."
                : "Paga de forma segura en USDT en un solo pago o por etapas. El dinero solo se entrega cuando apruebas el resultado.",
            },
            {
              step: "03",
              icon: "🤝",
              title: isEn
                ? "Human support & real guarantee"
                : "Soporte humano y garantía real",
              desc: isEn
                ? "Review deliveries calmly with 5-day protection, verified mutual ratings, and real human mediation if you need help."
                : "Revisa tus entregas con tranquilidad, comparte opiniones reales y cuenta con soporte humano ante cualquier desacuerdo.",
            },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-2xl bg-white border border-slate-200/90 p-6 shadow-2xs space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{item.icon}</span>
                <span className="font-mono text-xs font-bold text-emerald-600">{item.step}</span>
              </div>
              <h3 className="font-bold text-slate-900 text-base">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════════════════════════════════════
          EXPLORA POR CATEGORÍA
          ═══════════════════════════════════════════════ */}
      <section id="categorias" className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? "Explore by Category" : "Explora por Categoría"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {isEn
                ? "100% digital remote services from verified specialists"
                : "Servicios 100% digitales y remotos con especialistas verificados"}
            </p>
          </div>
          <Link to="/categories" className="text-xs font-semibold text-emerald-700 hover:underline shrink-0">
            {isEn ? "View full catalog →" : "Ver catálogo completo →"}
          </Link>
        </div>

        {categoriesLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-24 rounded-2xl bg-slate-200/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/categories/${cat.slug}`}
                className="group flex flex-col items-center justify-center p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-900 hover:shadow-sm transition-all text-center"
              >
                <span className="text-2xl mb-2 group-hover:scale-110 transition-transform">
                  {cat.icon || "💼"}
                </span>
                <h3 className="font-semibold text-xs text-slate-800 group-hover:text-slate-950">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════
          ESTANTERÍA A — SERVICIOS DESTACADOS Y MEJOR VALORADOS
          ═══════════════════════════════════════════════ */}
      <section
        id="servicios"
        className="scroll-mt-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isEn ? "Featured & Top-Rated Services" : "Servicios Destacados y Mejor Valorados"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {isEn
                ? "Hire directly with protected payment or message any specialist for a custom quote"
                : "Contrata directamente con pago protegido o escribe al profesional para una cotización a medida"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/categories?sort=rating">
              <Button variant="outline" size="sm">
                {isEn ? "Filter Catalog" : "Explorar catálogo"}
              </Button>
            </Link>
            {isFreelancer && (
              <Link to="/services/new">
                <Button variant="emerald" size="sm">
                  + Publicar Servicio
                </Button>
              </Link>
            )}
          </div>
        </div>

        {popularLoading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 rounded-2xl bg-slate-200/60 animate-pulse" />
            ))}
          </div>
        ) : popularError ? (
          <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {popularError}
          </div>
        ) : popularServices.length > 0 ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {popularServices.slice(0, 8).map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                isFavorite={favoriteIds.has(service.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-4">
            <span className="text-4xl block">🚀</span>
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">
                {isEn
                  ? "The marketplace is ready for its first services"
                  : "El marketplace está listo para los primeros servicios"}
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                {isEn
                  ? "Publish a service with your verified account or post an open project to receive custom quotes."
                  : "Publica un servicio con tu cuenta verificada o crea un encargo abierto para recibir cotizaciones."}
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5 pt-1">
              <Link to="/projects/new">
                <Button variant="emerald" size="sm">
                  + Publicar Encargo Abierto
                </Button>
              </Link>
              <Link to={user ? "/services/new" : "/register/freelancer"}>
                <Button variant="outline" size="sm">
                  {user ? "Publicar Servicio" : "Ofrecer mis servicios"}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* ═══════════════════════════════════════════════
          ESTANTERÍA B — PROFESIONALES DESTACADOS (REALES)
          ═══════════════════════════════════════════════ */}
      {!freelancersLoading && featuredFreelancers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {isEn ? "Featured Professionals" : "Profesionales Destacados"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isEn
                  ? "Specialists with verified identity ready to help you with your next project"
                  : "Especialistas con identidad verificada listos para impulsar tu próximo proyecto"}
              </p>
            </div>
            <Link to="/categories" className="text-xs font-semibold text-emerald-700 hover:underline">
              {isEn ? "Explore services →" : "Explorar servicios →"}
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredFreelancers.map((fl) => (
              <FreelancerHighlightCard key={fl.id} freelancer={fl} />
            ))}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          ESTANTERÍA C — RECIÉN PUBLICADOS (DEDUPLICADOS)
          ═══════════════════════════════════════════════ */}
      {!recentLoading && deduplicatedRecentServices.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {isEn ? "Recently Published on WorkIn" : "Recién Publicados en WorkIn"}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {isEn
                  ? "Fresh services newly added by our community"
                  : "Nuevos servicios recién agregados por nuestra comunidad"}
              </p>
            </div>
            <Link to="/categories?sort=recent" className="text-xs font-semibold text-emerald-700 hover:underline">
              {isEn ? "See all recent →" : "Ver todos los recientes →"}
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {deduplicatedRecentServices.slice(0, 8).map((service) => (
              <ServiceCard
                key={service.id}
                service={service}
                isFavorite={favoriteIds.has(service.id)}
                onToggleFavorite={handleToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}

      {/* ═══════════════════════════════════════════════
          BANNER HÍBRIDO — ENCARGOS A MEDIDA
          ═══════════════════════════════════════════════ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="rounded-3xl bg-slate-900 text-white p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <Badge variant="emerald" size="sm">
              {isEn ? "Custom Projects" : "Encargos a medida"}
            </Badge>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {isEn
                ? "Need a custom project? Post your brief for free and receive proposals"
                : "¿Necesitas un proyecto a medida? Publica tu encargo gratis y recibe propuestas"}
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isEn
                ? "Describe your scope, budget in BOB or USD, and preferred deadline. Verified professionals send structured proposals with single payment or milestones."
                : "Describe lo que necesitas, tu presupuesto en Bs. o USD y el plazo ideal. Profesionales verificados te enviarán propuestas claras en pago único o por etapas."}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/projects/new">
              <Button variant="emerald" size="lg">
                {isEn ? "Post Project Free" : "Publicar Encargo Gratis"}
              </Button>
            </Link>
            <Link to="/projects">
              <Button
                variant="outline"
                size="lg"
                className="bg-white/10 border-white/20 text-white hover:bg-white/15"
              >
                {isEn ? "Browse Projects" : "Explorar Encargos"}
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
