import React, { type HTMLAttributes } from "react";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: "primary" | "accent" | "emerald" | "indigo" | "neutral" | "warning" | "danger";
  size?: "sm" | "md";
  dot?: boolean;
}

export function Badge({
  variant = "neutral",
  size = "md",
  dot = false,
  children,
  className = "",
  ...props
}: BadgeProps) {
  const variantStyles = {
    primary: "bg-slate-900 text-white border border-slate-900",
    accent: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
    emerald: "bg-emerald-50 text-emerald-700 border border-emerald-200/80",
    indigo: "bg-indigo-50 text-indigo-700 border border-indigo-200/80",
    neutral: "bg-slate-100 text-slate-700 border border-slate-200/80",
    warning: "bg-amber-50 text-amber-800 border border-amber-200/80",
    danger: "bg-rose-50 text-rose-700 border border-rose-200/80",
  }[variant];

  const dotColor = {
    primary: "bg-white",
    accent: "bg-emerald-500",
    emerald: "bg-emerald-500",
    indigo: "bg-indigo-500",
    neutral: "bg-slate-400",
    warning: "bg-amber-500",
    danger: "bg-rose-500",
  }[variant];

  const sizeStyles = {
    sm: "text-[11px] px-2 py-0.5",
    md: "text-xs px-2.5 py-0.5",
  }[size];

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition-colors whitespace-nowrap ${variantStyles} ${sizeStyles} ${className}`}
      {...props}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotColor}`} />}
      {children}
    </span>
  );
}
