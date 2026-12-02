import React from "react";
import { Link } from "react-router-dom";
import type { PublicFreelancerProfile } from "@freelance/types";

interface FreelancerHighlightCardProps {
  freelancer: PublicFreelancerProfile;
}

const AVAILABILITY_META: Record<
  PublicFreelancerProfile["availability"],
  { label: string; className: string }
> = {
  available: {
    label: "Disponible",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  busy: {
    label: "Ocupado",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  unavailable: {
    label: "No disponible",
    className: "bg-slate-100 text-slate-500 border-slate-200",
  },
};

export function FreelancerHighlightCard({ freelancer }: FreelancerHighlightCardProps) {
  const displayName = freelancer.fullName || "Profesional WorkIn";
  const initial = displayName.charAt(0).toUpperCase();
  const availability =
    AVAILABILITY_META[freelancer.availability] || AVAILABILITY_META.available;
  const locationLabel = freelancer.city
    ? `${freelancer.city}, ${freelancer.country || "Bolivia"}`
    : freelancer.country || "Bolivia";

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between gap-4">
      <div className="space-y-3.5">
        {/* Cabecera */}
        <div className="flex items-start gap-3">
          <Link to={`/freelancers/${freelancer.id}`} className="shrink-0">
            {freelancer.avatarUrl ? (
              <img
                src={freelancer.avatarUrl}
                alt={displayName}
                className="w-12 h-12 rounded-full object-cover ring-1 ring-slate-200"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-slate-900 text-white font-bold text-base flex items-center justify-center">
                {initial}
              </div>
            )}
          </Link>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                to={`/freelancers/${freelancer.id}`}
                className="text-sm font-bold text-slate-900 hover:text-emerald-700 transition-colors truncate"
              >
                {displayName}
              </Link>
              {freelancer.isVerified && (
                <span
                  title="Identidad verificada por WorkIn"
                  className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700 shrink-0"
                >
                  ✓ Verificado
                </span>
              )}
            </div>
            <p className="text-xs text-slate-600 line-clamp-1">
              {freelancer.headline || "Profesional digital"}
            </p>
            <p className="text-[11px] text-slate-400 truncate">📍 {locationLabel}</p>
          </div>
        </div>

        {/* Estadísticas compactas */}
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
            <span className="text-amber-500">★</span>
            {freelancer.ratingAvg > 0 ? (
              <>
                <span>{freelancer.ratingAvg.toFixed(1)}</span>
                <span className="text-slate-400 font-normal">
                  ({freelancer.reviewsCount})
                </span>
              </>
            ) : (
              <span>Nuevo</span>
            )}
          </span>
          <span className="text-slate-300">•</span>
          <span className="text-[11px] text-slate-500">
            ⏱️ Responde en ~{freelancer.responseTimeHours || 24}h
          </span>
          <span
            className={`ml-auto inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${availability.className}`}
          >
            {availability.label}
          </span>
        </div>

        {/* Habilidades */}
        {freelancer.skills && freelancer.skills.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {freelancer.skills.slice(0, 3).map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Pie */}
      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
        <span className="text-[11px] text-slate-400">
          {freelancer.languages && freelancer.languages.length > 0
            ? freelancer.languages.slice(0, 2).join(" · ").toUpperCase()
            : "ES"}
        </span>
        <Link
          to={`/freelancers/${freelancer.id}`}
          className="text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors inline-flex items-center gap-1"
        >
          <span>Ver perfil</span>
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
