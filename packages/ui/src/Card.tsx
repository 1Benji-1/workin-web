import React, { type HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  headerAction?: React.ReactNode;
  padding?: "none" | "sm" | "md" | "lg";
}

export function Card({
  title,
  description,
  headerAction,
  padding = "md",
  children,
  className = "",
  ...props
}: CardProps) {
  const paddingClass = {
    none: "",
    sm: "p-4",
    md: "p-5 sm:p-6",
    lg: "p-6 sm:p-8",
  }[padding];

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${paddingClass} ${className}`}
      {...props}
    >
      {(title || description || headerAction) && (
        <div
          className={`flex items-start justify-between gap-4 border-b border-slate-100 pb-4 mb-5 ${
            padding === "none" ? "px-6 pt-5" : ""
          }`}
        >
          <div className="min-w-0">
            {title && (
              <h3 className="text-base font-bold text-slate-900 tracking-tight truncate">
                {title}
              </h3>
            )}
            {description && (
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{description}</p>
            )}
          </div>
          {headerAction && <div className="flex-shrink-0">{headerAction}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
