import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { CurrencyCode, PlatformSettings } from "@freelance/types";
import {
  DEFAULT_USD_TO_BOB_RATE,
  DEFAULT_AUTO_APPROVE_DAYS,
  DEFAULT_REVIEW_REVEAL_DAYS,
  CLIENT_PROTECTION_FEE_RATE,
  FREELANCER_SERVICE_FEE_RATE,
  MIN_ORDER_SUBTOTAL_BOB,
  MIN_ORDER_SUBTOTAL_USD,
  convertCurrency,
  formatCurrency,
} from "@freelance/core";
import { getPlatformSettings } from "@freelance/api";
import { supabase } from "../lib/supabaseClient";
import { useLocale } from "./LocaleContext";

interface CurrencyContextType {
  currency: CurrencyCode;
  setCurrency: (next: CurrencyCode) => void;
  exchangeRate: number;
  settings: PlatformSettings;
  convert: (amount: number, from: CurrencyCode, to?: CurrencyCode) => number;
  formatAmount: (amount: number | string | null | undefined, sourceCurrency?: CurrencyCode) => string;
  formatWithReference: (
    amount: number,
    sourceCurrency: CurrencyCode
  ) => { primary: string; reference: string | null };
  refreshSettings: () => Promise<void>;
}

const STORAGE_KEY = "workin_currency";

const DEFAULT_SETTINGS: PlatformSettings = {
  id: "default",
  usdToBobRate: DEFAULT_USD_TO_BOB_RATE,
  clientFeeRate: CLIENT_PROTECTION_FEE_RATE,
  freelancerFeeRate: FREELANCER_SERVICE_FEE_RATE,
  autoApproveDays: DEFAULT_AUTO_APPROVE_DAYS,
  reviewRevealDays: DEFAULT_REVIEW_REVEAL_DAYS,
  minOrderBob: MIN_ORDER_SUBTOTAL_BOB,
  minOrderUsd: MIN_ORDER_SUBTOTAL_USD,
  updatedAt: new Date().toISOString(),
};

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

function getInitialCurrency(): CurrencyCode {
  if (typeof window === "undefined") return "BOB";
  const stored = window.localStorage.getItem(STORAGE_KEY);
  if (stored === "BOB" || stored === "USD") return stored;
  return "BOB";
}

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const { locale } = useLocale();
  const [currency, setCurrencyState] = useState<CurrencyCode>(getInitialCurrency);
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);

  const refreshSettings = useCallback(async () => {
    const { data } = await getPlatformSettings(supabase);
    if (data) {
      setSettings(data);
    }
  }, []);

  useEffect(() => {
    refreshSettings();
  }, [refreshSettings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  const setCurrency = useCallback((next: CurrencyCode) => {
    setCurrencyState(next);
  }, []);

  const convert = useCallback(
    (amount: number, from: CurrencyCode, to: CurrencyCode = currency) => {
      return convertCurrency(amount, from, to, settings.usdToBobRate);
    },
    [currency, settings.usdToBobRate]
  );

  const formatAmount = useCallback(
    (amount: number | string | null | undefined, sourceCurrency: CurrencyCode = currency) => {
      return formatCurrency(amount, sourceCurrency, locale);
    },
    [currency, locale]
  );

  const formatWithReference = useCallback(
    (amount: number, sourceCurrency: CurrencyCode) => {
      const primary = formatCurrency(amount, sourceCurrency, locale);
      if (sourceCurrency === currency) {
        return { primary, reference: null };
      }
      const converted = convertCurrency(amount, sourceCurrency, currency, settings.usdToBobRate);
      return {
        primary,
        reference: `≈ ${formatCurrency(converted, currency, locale)}`,
      };
    },
    [currency, locale, settings.usdToBobRate]
  );

  return (
    <CurrencyContext.Provider
      value={{
        currency,
        setCurrency,
        exchangeRate: settings.usdToBobRate,
        settings,
        convert,
        formatAmount,
        formatWithReference,
        refreshSettings,
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    throw new Error("useCurrency debe usarse dentro de CurrencyProvider");
  }
  return ctx;
}
