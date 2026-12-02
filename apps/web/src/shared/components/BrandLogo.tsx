import React from "react";

interface BrandLogoProps {
  inverted?: boolean;
  size?: "sm" | "md" | "lg";
}

export function BrandLogo({ inverted = false, size = "md" }: BrandLogoProps) {
  const boxSize = {
    sm: "w-7 h-7 rounded-lg",
    md: "w-8 h-8 rounded-xl",
    lg: "w-10 h-10 rounded-xl",
  }[size];

  const textSize = {
    sm: "text-lg",
    md: "text-xl",
    lg: "text-2xl",
  }[size];

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className={`${boxSize} flex items-center justify-center flex-shrink-0 ${
          inverted
            ? "bg-emerald-500 text-slate-950 shadow-sm"
            : "bg-slate-900 text-white shadow-xs"
        }`}
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 4v5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V7l7-4z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4" className={inverted ? "stroke-slate-950" : "stroke-emerald-400"} />
        </svg>
      </span>
      <span
        className={`font-display font-extrabold tracking-tight leading-none ${textSize} ${
          inverted ? "text-white" : "text-slate-900"
        }`}
      >
        Work<span className={inverted ? "text-emerald-400" : "text-emerald-600"}>In</span>
      </span>
    </span>
  );
}
