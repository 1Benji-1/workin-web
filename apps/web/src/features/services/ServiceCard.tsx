import React from "react";
import { Link } from "react-router-dom";
import type { ServiceWithFreelancer, CurrencyCode } from "@freelance/types";
import { Badge } from "@freelance/ui";
import { useCurrency } from "../../shared/context/CurrencyContext";

interface ServiceCardProps {
  service: ServiceWithFreelancer;
  isFavorite?: boolean;
  onToggleFavorite?: (serviceId: string) => void;
}

export function ServiceCard({
  service,
  isFavorite = false,
  onToggleFavorite,
}: ServiceCardProps) {
  const { formatWithReference } = useCurrency();
  const srvCurrency = (service.currency || "BOB") as CurrencyCode;

  const packagePrices = (service.packages || [])
    .map((p) => Number(p.price))
    .filter((p) => Number.isFinite(p) && p > 0);
  const hasPackages = packagePrices.length > 0;
  const displayPrice = hasPackages ? Math.min(...packagePrices) : service.price;
  const priceDisplay = formatWithReference(displayPrice, srvCurrency);

  return (
    <div className="group rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between">
      <div>
        {/* Cover Image */}
        <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
          <Link to={`/services/${service.id}`} className="block w-full h-full">
            {service.coverImage ? (
              <img
                src={service.coverImage}
                alt={service.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 text-slate-400">
                <span className="text-3xl">{service.category.icon || "💼"}</span>
                <span className="text-xs font-medium mt-1.5 text-slate-500">
                  {service.category.name}
                </span>
              </div>
            )}
          </Link>

          <span className="absolute top-2.5 left-2.5 pointer-events-none">
            <Badge variant="neutral" size="sm" className="bg-white/95 backdrop-blur-xs shadow-xs">
              {service.category.icon} {service.category.name}
            </Badge>
          </span>

          {onToggleFavorite && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleFavorite(service.id);
              }}
              aria-label={isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
              className="absolute top-2.5 right-2.5 h-8 w-8 rounded-full bg-white/95 hover:bg-white shadow-xs flex items-center justify-center text-sm transition-transform active:scale-90 cursor-pointer"
            >
              {isFavorite ? "❤️" : "🤍"}
            </button>
          )}
        </div>

        {/* Info Content */}
        <div className="p-4 space-y-3">
          {/* Freelancer Header -> links to Public Profile */}
          <Link
            to={`/freelancers/${service.freelancer.id}`}
            className="flex items-center gap-2.5 group/fl"
          >
            {service.freelancer.avatarUrl ? (
              <img
                src={service.freelancer.avatarUrl}
                alt={service.freelancer.fullName || "Freelancer"}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                {(service.freelancer.fullName || "F").charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <h4 className="text-xs font-semibold text-slate-900 group-hover/fl:text-emerald-700 transition-colors truncate">
                  {service.freelancer.fullName || "Freelancer"}
                </h4>
                {service.freelancer.isVerified && (
                  <span
                    title="Identidad verificada por WorkIn"
                    className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold shrink-0"
                  >
                    ✓
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 truncate">
                {service.freelancer.city
                  ? `${service.freelancer.city}, ${service.freelancer.country || "BO"}`
                  : service.freelancer.headline || "Talento digital WorkIn"}
              </p>
            </div>
          </Link>

          {/* Service Title */}
          <Link to={`/services/${service.id}`} className="block">
            <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors line-clamp-2 leading-snug">
              {service.title}
            </h3>
          </Link>

          {/* Stats */}
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="flex items-center gap-1 font-semibold text-slate-800">
              <span className="text-amber-500">★</span>
              <span>{service.rating > 0 ? service.rating.toFixed(1) : "Nuevo"}</span>
              {service.reviewsCount > 0 && (
                <span className="text-slate-400 font-normal">({service.reviewsCount})</span>
              )}
            </span>
            <span className="text-slate-300">•</span>
            <span>
              ⏱️ {service.deliveryDays} {service.deliveryDays === 1 ? "día" : "días"}
            </span>
            {hasPackages && service.packages && (
              <>
                <span className="text-slate-300">•</span>
                <span className="text-[11px] font-medium text-emerald-700">
                  {service.packages.length}{" "}
                  {service.packages.length === 1 ? "paquete" : "paquetes"}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer / Price & CTA */}
      <div className="border-t border-slate-100 px-4 py-3 bg-slate-50/70 flex items-center justify-between gap-2">
        <div>
          <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
            {hasPackages ? "Desde" : "Precio"}
          </span>
          <span className="text-base font-extrabold text-slate-900 tabular-money block leading-tight">
            {priceDisplay.primary}
          </span>
          {priceDisplay.reference && (
            <span className="text-[10px] text-slate-400 tabular-money block">
              {priceDisplay.reference}
            </span>
          )}
        </div>

        <Link
          to={`/services/${service.id}`}
          className="text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-emerald-300"
        >
          <span>Ver</span>
          <span>→</span>
        </Link>
      </div>
    </div>
  );
}
