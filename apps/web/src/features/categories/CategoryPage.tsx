import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import type { CurrencyCode } from "@freelance/types";
import { getUserFavorites, toggleFavoriteService } from "@freelance/api";
import { useCategories } from "../../hooks/useCategories";
import { useServices } from "../../hooks/useServices";
import { ServiceCard } from "../services/ServiceCard";
import { FilterPanel, type FilterValues } from "../search/FilterPanel";
import { SearchBar } from "../search/SearchBar";
import { Button, Badge, EmptyState } from "@freelance/ui";
import { useAuth } from "../../shared/context/AuthContext";
import { supabase } from "../../shared/lib/supabaseClient";

const VALID_SORTS = new Set(["recent", "rating", "price_asc", "price_desc"]);

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useCategories();
  const { user, roles } = useAuth();

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const currentCategory = slug ? categories.find((c) => c.slug === slug) : undefined;

  // Derivar filtros desde URL (fuente única de verdad)
  const searchQuery = searchParams.get("q") || "";
  const rawSort = searchParams.get("sort") || "recent";
  const sortBy = (
    VALID_SORTS.has(rawSort) ? rawSort : "recent"
  ) as FilterValues["sortBy"];
  const rawCurrency = searchParams.get("currency");
  const currency =
    rawCurrency === "BOB" || rawCurrency === "USD"
      ? (rawCurrency as CurrencyCode)
      : undefined;
  const minPrice = searchParams.get("min") ? Number(searchParams.get("min")) : undefined;
  const maxPrice = searchParams.get("max") ? Number(searchParams.get("max")) : undefined;
  const maxDeliveryDays = searchParams.get("days")
    ? Number(searchParams.get("days"))
    : undefined;
  const minRating = searchParams.get("rating")
    ? Number(searchParams.get("rating"))
    : undefined;
  const language = searchParams.get("lang") || undefined;

  const filters: FilterValues = useMemo(
    () => ({
      categorySlug: slug,
      sortBy,
      currency,
      minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
      maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
      maxDeliveryDays: Number.isFinite(maxDeliveryDays) ? maxDeliveryDays : undefined,
      minRating: Number.isFinite(minRating) ? minRating : undefined,
      language,
    }),
    [slug, sortBy, currency, minPrice, maxPrice, maxDeliveryDays, minRating, language]
  );

  useEffect(() => {
    if (!user) {
      setFavoriteIds(new Set());
      return;
    }
    getUserFavorites(supabase, user.id).then(({ data }) => {
      setFavoriteIds(new Set(data.filter((f) => f.serviceId).map((f) => f.serviceId!)));
    });
  }, [user]);

  const {
    services,
    loading,
    loadingMore,
    error,
    totalCount,
    hasMore,
    loadMore,
  } = useServices({
    ...filters,
    categorySlug: slug,
    searchQuery: searchQuery || undefined,
    page: 1,
    pageSize: 12,
  });

  const updateUrlParams = useCallback(
    (
      updates: Partial<FilterValues> & { searchQuery?: string },
      nextSlug?: string | null
    ) => {
      const next = new URLSearchParams(searchParams);

      if (updates.searchQuery !== undefined) {
        if (updates.searchQuery.trim()) next.set("q", updates.searchQuery.trim());
        else next.delete("q");
      }
      if ("sortBy" in updates) {
        if (updates.sortBy && updates.sortBy !== "recent") next.set("sort", updates.sortBy);
        else next.delete("sort");
      }
      if ("currency" in updates) {
        if (updates.currency) next.set("currency", updates.currency);
        else next.delete("currency");
      }
      if ("minPrice" in updates) {
        if (updates.minPrice !== undefined && Number.isFinite(updates.minPrice)) {
          next.set("min", String(updates.minPrice));
        } else {
          next.delete("min");
        }
      }
      if ("maxPrice" in updates) {
        if (updates.maxPrice !== undefined && Number.isFinite(updates.maxPrice)) {
          next.set("max", String(updates.maxPrice));
        } else {
          next.delete("max");
        }
      }
      if ("maxDeliveryDays" in updates) {
        if (updates.maxDeliveryDays !== undefined) {
          next.set("days", String(updates.maxDeliveryDays));
        } else {
          next.delete("days");
        }
      }
      if ("minRating" in updates) {
        if (updates.minRating !== undefined) {
          next.set("rating", String(updates.minRating));
        } else {
          next.delete("rating");
        }
      }
      if ("language" in updates) {
        if (updates.language) next.set("lang", updates.language);
        else next.delete("lang");
      }

      const qs = next.toString();
      if (nextSlug !== undefined) {
        const base = nextSlug ? `/categories/${nextSlug}` : "/categories";
        navigate(qs ? `${base}?${qs}` : base);
      } else {
        setSearchParams(next);
      }
    },
    [navigate, searchParams, setSearchParams]
  );

  const handleFilterChange = (updates: Partial<FilterValues>) => {
    if ("categorySlug" in updates && updates.categorySlug !== slug) {
      const { categorySlug, ...rest } = updates;
      updateUrlParams(rest, categorySlug || null);
    } else {
      updateUrlParams(updates);
    }
  };

  const handleClearFilters = () => {
    setSearchParams(new URLSearchParams());
    if (slug) {
      navigate("/categories");
    }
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

  // Chips de filtros activos
  const activeChips: Array<{ key: string; label: string; onRemove: () => void }> = [];
  if (searchQuery) {
    activeChips.push({
      key: "q",
      label: `Búsqueda: "${searchQuery}"`,
      onRemove: () => updateUrlParams({ searchQuery: "" }),
    });
  }
  if (currentCategory) {
    activeChips.push({
      key: "cat",
      label: `${currentCategory.icon || "📁"} ${currentCategory.name}`,
      onRemove: () => updateUrlParams({}, null),
    });
  }
  if (currency) {
    activeChips.push({
      key: "currency",
      label: `Moneda: ${currency}`,
      onRemove: () => updateUrlParams({ currency: undefined }),
    });
  }
  if (filters.minPrice !== undefined) {
    activeChips.push({
      key: "min",
      label: `Mín: ${filters.minPrice}`,
      onRemove: () => updateUrlParams({ minPrice: undefined }),
    });
  }
  if (filters.maxPrice !== undefined) {
    activeChips.push({
      key: "max",
      label: `Máx: ${filters.maxPrice}`,
      onRemove: () => updateUrlParams({ maxPrice: undefined }),
    });
  }
  if (filters.maxDeliveryDays !== undefined) {
    activeChips.push({
      key: "days",
      label: `Hasta ${filters.maxDeliveryDays} ${filters.maxDeliveryDays === 1 ? "día" : "días"}`,
      onRemove: () => updateUrlParams({ maxDeliveryDays: undefined }),
    });
  }
  if (filters.minRating !== undefined) {
    activeChips.push({
      key: "rating",
      label: `★ ${filters.minRating}+`,
      onRemove: () => updateUrlParams({ minRating: undefined }),
    });
  }
  if (filters.language) {
    activeChips.push({
      key: "lang",
      label: `Idioma: ${filters.language.toUpperCase()}`,
      onRemove: () => updateUrlParams({ language: undefined }),
    });
  }

  const activeFilterCount = activeChips.filter((c) => c.key !== "q").length;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Cabecera del Catálogo */}
      <div className="rounded-3xl bg-slate-900 text-white p-6 sm:p-8 shadow-sm relative overflow-hidden space-y-5">
        <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="max-w-2xl space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Link to="/" className="hover:text-white transition-colors">
                Marketplace
              </Link>
              <span>/</span>
              <span className="text-emerald-400 font-semibold">
                {currentCategory?.name || "Catálogo de Servicios"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-3">
              <span>{currentCategory?.icon || "💼"}</span>
              <span>{currentCategory?.name || "Servicios Digitales Verificados"}</span>
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {currentCategory?.description ||
                "Contrata servicios en Bs. o USD con profesionales verificados y pago protegido hasta tu aprobación."}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <Link to="/projects/new">
              <Button variant="emerald" size="sm">
                Publicar Encargo Abierto →
              </Button>
            </Link>
            <Link to="/projects">
              <Button
                variant="outline"
                size="sm"
                className="bg-white/10 border-white/20 text-white hover:bg-white/15"
              >
                Ver Encargos Abiertos
              </Button>
            </Link>
          </div>
        </div>

        {/* Buscador inline conectado a ?q= */}
        <div className="relative z-10 max-w-2xl">
          <SearchBar
            initialValue={searchQuery}
            onSearch={(q) => updateUrlParams({ searchQuery: q })}
            placeholder="Buscar por palabra clave, especialidad o servicio..."
          />
        </div>
      </div>

      {/* Contenido principal */}
      <div className="grid lg:grid-cols-4 gap-7 items-start">
        {/* Sidebar de Filtros (solo Desktop) */}
        <div className="hidden lg:block lg:col-span-1">
          <FilterPanel
            categories={categories}
            filters={filters}
            onChange={handleFilterChange}
            onClear={handleClearFilters}
            hideSort
          />
        </div>

        {/* Grid y Barra de Resultados */}
        <div className="lg:col-span-3 space-y-4">
          {/* Barra superior de resultados */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-200/90 px-4 py-3 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">
                {totalCount} {totalCount === 1 ? "servicio disponible" : "servicios disponibles"}
              </span>
              {searchQuery && (
                <Badge variant="emerald" size="sm">
                  para "{searchQuery}"
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Botón de Drawer móvil */}
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                <span>
                  Filtros {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}
                </span>
              </button>

              {/* Selector Ordenar por */}
              <div className="flex items-center gap-1.5">
                <label htmlFor="catalog-sort" className="text-xs text-slate-500 hidden sm:inline">
                  Ordenar por:
                </label>
                <select
                  id="catalog-sort"
                  value={filters.sortBy || "recent"}
                  onChange={(e) =>
                    handleFilterChange({
                      sortBy: e.target.value as FilterValues["sortBy"],
                    })
                  }
                  className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-slate-900 focus:outline-none"
                >
                  <option value="recent">Más recientes</option>
                  <option value="rating">Mejor valorados</option>
                  <option value="price_asc">Menor precio</option>
                  <option value="price_desc">Mayor precio</option>
                </select>
              </div>

              {roles.includes("freelancer") && (
                <Link to="/services/new" className="hidden sm:inline-block">
                  <Button size="sm" variant="primary">
                    + Publicar Servicio
                  </Button>
                </Link>
              )}
            </div>
          </div>

          {/* Chips de filtros activos */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-800"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onRemove}
                    aria-label={`Quitar filtro ${chip.label}`}
                    className="text-slate-400 hover:text-slate-900 font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </span>
              ))}
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-semibold text-emerald-700 hover:underline ml-1 cursor-pointer"
              >
                Limpiar todo
              </button>
            </div>
          )}

          {/* Lista / Grid de servicios */}
          {loading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-72 rounded-2xl bg-slate-200/60 animate-pulse" />
              ))}
            </div>
          ) : error ? (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          ) : services.length > 0 ? (
            <>
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {services.map((service) => (
                  <ServiceCard
                    key={service.id}
                    service={service}
                    isFavorite={favoriteIds.has(service.id)}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>

              {/* Paginación progresiva */}
              <div className="pt-4 flex flex-col items-center gap-2">
                <p className="text-xs text-slate-500">
                  Mostrando {services.length} de {totalCount} servicios
                </p>
                {hasMore && (
                  <Button
                    variant="outline"
                    size="md"
                    loading={loadingMore}
                    onClick={loadMore}
                  >
                    Cargar más servicios
                  </Button>
                )}
              </div>
            </>
          ) : (
            <EmptyState
              icon="🔍"
              title="No se encontraron servicios con estos filtros"
              description="Prueba ajustando tu búsqueda o publica un Encargo Abierto para recibir propuestas a medida de profesionales verificados."
              action={
                <div className="flex flex-wrap justify-center gap-2.5">
                  <Button variant="outline" size="sm" onClick={handleClearFilters}>
                    Limpiar filtros
                  </Button>
                  <Link to="/projects/new">
                    <Button variant="emerald" size="sm">
                      Publicar Encargo Abierto
                    </Button>
                  </Link>
                </div>
              }
            />
          )}
        </div>
      </div>

      {/* Drawer móvil de filtros */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm bg-white h-full overflow-y-auto p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <h3 className="font-bold text-slate-900 text-base">Filtrar servicios</h3>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Cerrar filtros"
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <FilterPanel
                categories={categories}
                filters={filters}
                onChange={handleFilterChange}
                onClear={handleClearFilters}
                hideSort
                className="border-0 shadow-none p-0"
              />
            </div>

            <div className="pt-4 mt-4 border-t border-slate-200 flex gap-2 sticky bottom-0 bg-white pb-2">
              <Button
                variant="outline"
                size="md"
                className="flex-1"
                onClick={() => {
                  handleClearFilters();
                  setMobileFiltersOpen(false);
                }}
              >
                Limpiar
              </Button>
              <Button
                variant="primary"
                size="md"
                className="flex-1"
                onClick={() => setMobileFiltersOpen(false)}
              >
                Ver {totalCount} resultados
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
