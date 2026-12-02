import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { AppLocale } from "@freelance/types";
import { translations, type TranslationDictionary } from "../i18n/translations";

interface LocaleContextType {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  t: TranslationDictionary;
}

const STORAGE_KEY = "workin_locale";

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

function getInitialLocale(): AppLocale {
  if (typeof window === "undefined") return "es";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "es" || stored === "en") return stored;
  return "es";
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>(getInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // ignore storage errors
    }
  }, [locale]);

  const setLocale = useCallback((next: AppLocale) => {
    setLocaleState(next);
  }, []);

  return (
    <LocaleContext.Provider
      value={{
        locale,
        setLocale,
        t: translations[locale],
      }}
    >
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale debe usarse dentro de LocaleProvider");
  }
  return ctx;
}
