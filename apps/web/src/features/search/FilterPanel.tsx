import React from "react";
import type { Category, CurrencyCode } from "@freelance/types";

export interface FilterValues {
  categorySlug?: string;
  minPrice?: number;
  maxPrice?: number;
  currency?: CurrencyCode;
  maxDeliveryDays?: number;
  minRating?: number;
  language?: string;
  sortBy?: "recent" | "rating" | "price_asc" | "price_desc";
}

interface FilterPanelProps {
  categories: Category[];
  filters: FilterValues;
  onChange: (newFilters: Partial<FilterValues>) => void;
  onClear: () => void;
  className?: string;
  hideSort?: boolean;
}

export function FilterPanel({
  categories,
  filters,
  onChange,
  onClear,
  className = "",
  hideSort = false,
}: FilterPanelProps) {
  const hasActiveFilters =
    Boolean(filters.categorySlug) ||
    Boolean(filters.minPrice) ||
    Boolean(filters.maxPrice) ||
    Boolean(filters.currency) ||
    Boolean(filters.maxDeliveryDays) ||
    Boolean(filters.minRating) ||
    Boolean(filters.language) ||
    Boolean(filters.sortBy && filters.sortBy !== "recent");

  return (
    <aside className={`rounded-2xl border border-slate-200/90 bg-white p-5 space-y-5 shadow-2xs ${className}`}>
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="font-bold text-slate-900 text-sm">Filtros</h3>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-emerald-700 font-semibold hover:underline cursor-pointer"
          >
            Limpiar
          </button>
        )}
      </div>

      {/* Ordenar por */}
      {!hideSort && (
        <div className="space-y-1.5">
          <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Ordenar por
          </label>
          <select
            value={filters.sortBy || "recent"}
            onChange={(e) =>
              onChange({ sortBy: e.target.value as FilterValues["sortBy"] })
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
          >
            <option value="recent">Más recientes</option>
            <option value="rating">Mejor calificados</option>
            <option value="price_asc">Menor precio primero</option>
            <option value="price_desc">Mayor precio primero</option>
          </select>
        </div>
      )}

      {/* Categoría */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Categoría
        </label>
        <select
          value={filters.categorySlug || ""}
          onChange={(e) => onChange({ categorySlug: e.target.value || undefined })}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="">Todas las categorías</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Moneda y Rango de Precio */}
      <div className="space-y-2">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Moneda y Presupuesto
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: "Todas", value: undefined },
            { label: "BOB", value: "BOB" as CurrencyCode },
            { label: "USD", value: "USD" as CurrencyCode },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => onChange({ currency: opt.value })}
              className={`rounded-lg py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
                filters.currency === opt.value
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2 pt-1">
          <input
            type="number"
            min="0"
            placeholder="Mínimo"
            value={filters.minPrice ?? ""}
            onChange={(e) =>
              onChange({ minPrice: e.target.value ? Number(e.target.value) : undefined })
            }
            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
          <input
            type="number"
            min="0"
            placeholder="Máximo"
            value={filters.maxPrice ?? ""}
            onChange={(e) =>
              onChange({ maxPrice: e.target.value ? Number(e.target.value) : undefined })
            }
            className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Idioma del Freelancer */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Idioma del Freelancer
        </label>
        <select
          value={filters.language || ""}
          onChange={(e) => onChange({ language: e.target.value || undefined })}
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
        >
          <option value="">Cualquier idioma</option>
          <option value="es">Español</option>
          <option value="en">English (Bilingüe)</option>
          <option value="pt">Português</option>
        </select>
      </div>

      {/* Tiempo de entrega */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Plazo de Entrega
        </label>
        <div className="space-y-1.5 text-xs text-slate-600">
          {[
            { label: "Cualquier plazo", value: undefined },
            { label: "Hasta 24 horas", value: 1 },
            { label: "Hasta 3 días", value: 3 },
            { label: "Hasta 7 días", value: 7 },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="deliveryDays"
                checked={filters.maxDeliveryDays === opt.value}
                onChange={() => onChange({ maxDeliveryDays: opt.value })}
                className="accent-slate-900 h-3.5 w-3.5"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Rating Mínimo */}
      <div className="space-y-1.5">
        <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
          Calificación Mínima
        </label>
        <div className="space-y-1.5 text-xs text-slate-600">
          {[
            { label: "Todas", value: undefined },
            { label: "★ 4.5 o más", value: 4.5 },
            { label: "★ 4.0 o más", value: 4.0 },
          ].map((opt) => (
            <label key={opt.label} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="minRating"
                checked={filters.minRating === opt.value}
                onChange={() => onChange({ minRating: opt.value })}
                className="accent-slate-900 h-3.5 w-3.5"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>
    </aside>
  );
}
