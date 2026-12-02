import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import type { OpenProject, CurrencyCode } from "@freelance/types";
import { getOpenProjects } from "@freelance/api";
import { Button, Badge, EmptyState } from "@freelance/ui";
import { supabase } from "../../shared/lib/supabaseClient";
import { useCategories } from "../../hooks/useCategories";
import { useCurrency } from "../../shared/context/CurrencyContext";
import { useAuth } from "../../shared/context/AuthContext";

export default function OpenProjectsPage() {
  const { user, isKycApproved, roles } = useAuth();
  const { categories } = useCategories();
  const { formatWithReference } = useCurrency();

  const [projects, setProjects] = useState<OpenProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [currency, setCurrency] = useState<CurrencyCode | "">("");
  const [language, setLanguage] = useState("");

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await getOpenProjects(supabase, {
      categorySlug: categorySlug || undefined,
      currency: (currency || undefined) as CurrencyCode | undefined,
      language: language || undefined,
      searchQuery: searchQuery.trim() || undefined,
    });
    if (err) setError(err.message);
    setProjects(data);
    setLoading(false);
  }, [categorySlug, currency, language, searchQuery]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const isFreelancer = roles.includes("freelancer");

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-10 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <Badge variant="emerald" size="sm" dot>
              Tablero de Proyectos Abiertos
            </Badge>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
              Proyectos buscando freelancers verificados
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Clientes de Bolivia y el exterior publican sus requerimientos con presupuesto en Bs. o USD.
              Postula con propuesta clara en pago único o por etapas con pago protegido.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/projects/new">
              <Button variant="emerald" size="md">
                + Publicar Proyecto
              </Button>
            </Link>
            <Link to="/categories">
              <Button
                variant="outline"
                size="md"
                className="bg-white/10 border-white/20 text-white hover:bg-white/15"
              >
                Ver Servicios Fijos
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Verification prompt for unverified freelancers */}
      {user && isFreelancer && !isKycApproved && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-amber-900">
            <strong>Verificación de identidad requerida para postular:</strong> Puedes explorar todos los encargos,
            pero necesitas verificar tu identidad para enviar propuestas formales.
          </p>
          <Link to="/profile?tab=kyc" className="shrink-0">
            <Button variant="emerald" size="sm">
              Verificar identidad →
            </Button>
          </Link>
        </div>
      )}

      {/* Filters bar */}
      <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-2xs grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Buscar por título o requerimiento..."
          className="lg:col-span-2 rounded-xl border border-slate-300 px-3.5 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
        />

        <select
          value={categorySlug}
          onChange={(e) => setCategorySlug(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>

        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value as CurrencyCode | "")}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="">Moneda: Todas</option>
          <option value="BOB">🇧🇴 BOB (Bs.)</option>
          <option value="USD">🇺🇸 USD ($)</option>
        </select>

        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="">Idioma: Todos</option>
          <option value="es">Español</option>
          <option value="en">English</option>
          <option value="pt">Português</option>
        </select>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-36 rounded-2xl bg-slate-200/60 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {error}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon="📋"
          title="No hay proyectos abiertos disponibles"
          description="Publica el primer requerimiento y recibe propuestas de profesionales verificados con pago protegido."
          action={
            <Link to="/projects/new">
              <Button variant="emerald" size="md">
                + Publicar Proyecto Abierto
              </Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {projects.map((proj) => {
            const minFmt =
              proj.budgetMin !== null
                ? formatWithReference(proj.budgetMin, proj.currency)
                : null;
            const maxFmt =
              proj.budgetMax !== null
                ? formatWithReference(proj.budgetMax, proj.currency)
                : null;

            return (
              <Link
                key={proj.id}
                to={`/projects/${proj.id}`}
                className="block rounded-2xl bg-white border border-slate-200/90 p-5 sm:p-6 hover:border-slate-300 hover:shadow-md transition-all"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {proj.category && (
                        <Badge variant="neutral" size="sm">
                          {proj.category.icon} {proj.category.name}
                        </Badge>
                      )}
                      <Badge variant="emerald" size="sm">
                        {proj.currency}
                      </Badge>
                      <span className="text-[11px] text-slate-400">
                        Publicado el{" "}
                        {new Date(proj.createdAt).toLocaleDateString("es-BO")}
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-bold text-slate-900">
                      {proj.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {proj.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 pt-1">
                      <span>
                        👤 Cliente:{" "}
                        <strong className="text-slate-800">
                          {proj.client?.fullName || "Cliente WorkIn"}
                        </strong>
                      </span>
                      <span>⏱️ Plazo ideal: {proj.deliveryDays} días</span>
                      <span>🌐 Idioma: {proj.preferredLanguage.toUpperCase()}</span>
                    </div>
                  </div>

                  <div className="md:text-right flex md:flex-col items-center md:items-end justify-between gap-3 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Presupuesto Ref.
                      </span>
                      <span className="text-base sm:text-lg font-extrabold text-slate-900 tabular-money block">
                        {minFmt && maxFmt
                          ? `${minFmt.primary} – ${maxFmt.primary}`
                          : maxFmt
                          ? `Hasta ${maxFmt.primary}`
                          : minFmt
                          ? `Desde ${minFmt.primary}`
                          : "A cotizar"}
                      </span>
                      {(maxFmt?.reference || minFmt?.reference) && (
                        <span className="text-[11px] text-slate-400 tabular-money block">
                          {maxFmt?.reference || minFmt?.reference}
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">
                      Ver y Postular →
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
