import React from "react";

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center flex flex-col items-center justify-center gap-3 ${className}`}
    >
      {icon && (
        <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-center text-slate-500 text-xl">
          {icon}
        </div>
      )}
      <div className="space-y-1 max-w-md">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        {description && (
          <p className="text-xs text-slate-500 leading-relaxed">{description}</p>
        )}
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function Skeleton({ className = "h-4 w-full" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;
}

export interface StatCardProps {
  label: string;
  value: React.ReactNode;
  subtitle?: string;
  icon?: React.ReactNode;
  tone?: "default" | "emerald" | "amber" | "indigo" | "rose";
  badge?: React.ReactNode;
}

export function StatCard({
  label,
  value,
  subtitle,
  icon,
  tone = "default",
  badge,
}: StatCardProps) {
  const iconTone = {
    default: "bg-slate-100 text-slate-700 border-slate-200/70",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    amber: "bg-amber-50 text-amber-700 border-amber-200/70",
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
    rose: "bg-rose-50 text-rose-700 border-rose-200/70",
  }[tone];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300/80 transition-colors flex flex-col justify-between min-w-0">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 truncate">
          {label}
        </span>
        {icon && (
          <div
            className={`w-8 h-8 rounded-xl border flex items-center justify-center flex-shrink-0 ${iconTone}`}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-baseline gap-2 min-w-0">
        <span className="text-2xl font-bold text-slate-900 tracking-tight truncate tabular-money">
          {value}
        </span>
        {badge}
      </div>

      {subtitle && (
        <p className="mt-1.5 text-xs text-slate-500 truncate">{subtitle}</p>
      )}
    </div>
  );
}
