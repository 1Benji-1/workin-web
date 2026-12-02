import React, { type ButtonHTMLAttributes } from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "emerald" | "secondary" | "dark" | "outline" | "ghost" | "danger";
  size?: "xs" | "sm" | "md" | "lg";
  loading?: boolean;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const variantStyles = {
    primary:
      "bg-slate-900 text-white hover:bg-slate-800 border border-slate-900 shadow-xs",
    emerald:
      "bg-emerald-600 text-white hover:bg-emerald-700 border border-emerald-600 shadow-xs",
    secondary:
      "bg-slate-100 text-slate-900 hover:bg-slate-200/80 border border-slate-200/80",
    dark:
      "bg-slate-950 text-white hover:bg-slate-800 border border-slate-950 shadow-xs",
    outline:
      "bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-[0_1px_2px_rgba(15,23,42,0.03)]",
    ghost:
      "bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 border border-transparent",
    danger:
      "bg-rose-600 text-white hover:bg-rose-700 border border-rose-600 shadow-xs",
  }[variant];

  const sizeStyles = {
    xs: "px-2.5 py-1 text-xs rounded-lg font-medium gap-1",
    sm: "px-3.5 py-1.5 text-xs rounded-lg font-semibold gap-1.5",
    md: "px-4 py-2 text-sm rounded-xl font-semibold gap-2",
    lg: "px-5 py-2.5 text-sm rounded-xl font-semibold gap-2",
  }[size];

  return (
    <button
      {...props}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-slate-900/15 disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.985] cursor-pointer ${variantStyles} ${sizeStyles} ${className}`}
    >
      {loading && (
        <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin flex-shrink-0" />
      )}
      {children}
    </button>
  );
}
