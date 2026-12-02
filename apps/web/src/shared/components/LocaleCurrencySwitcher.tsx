import React from "react";
import { useLocale } from "../context/LocaleContext";
import { useCurrency } from "../context/CurrencyContext";

interface LocaleCurrencySwitcherProps {
  compact?: boolean;
}

export function LocaleCurrencySwitcher({ compact = false }: LocaleCurrencySwitcherProps) {
  const { locale, setLocale } = useLocale();
  const { currency, setCurrency } = useCurrency();

  return (
    <div className="inline-flex items-center gap-1.5">
      {/* Selector Idioma ES / EN */}
      <div
        className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50/80 p-0.5 text-[11px] font-semibold"
        role="group"
        aria-label="Language"
      >
        <button
          type="button"
          onClick={() => setLocale("es")}
          className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
            locale === "es"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          ES
        </button>
        <button
          type="button"
          onClick={() => setLocale("en")}
          className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
            locale === "en"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          EN
        </button>
      </div>

      {/* Selector Moneda BOB / USD */}
      <div
        className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50/80 p-0.5 text-[11px] font-semibold font-mono"
        role="group"
        aria-label="Currency"
      >
        <button
          type="button"
          onClick={() => setCurrency("BOB")}
          className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
            currency === "BOB"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          {compact ? "Bs" : "BOB"}
        </button>
        <button
          type="button"
          onClick={() => setCurrency("USD")}
          className={`px-2 py-1 rounded-md transition-all cursor-pointer ${
            currency === "USD"
              ? "bg-white text-slate-900 shadow-2xs"
              : "text-slate-500 hover:text-slate-800"
          }`}
        >
          USD
        </button>
      </div>
    </div>
  );
}
