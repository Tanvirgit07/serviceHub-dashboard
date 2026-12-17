"use client";

import { useEffect, useState } from "react";

export type CurrencyCode = "USD" | "BDT" | "INR" | "EUR" | "GBP" | "AED";

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  locale: string;
  perUsd: number;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: "USD", symbol: "$", name: "US Dollar", locale: "en-US", perUsd: 1 },
  BDT: { code: "BDT", symbol: "৳", name: "Bangladeshi Taka", locale: "en-BD", perUsd: 120 },
  INR: { code: "INR", symbol: "₹", name: "Indian Rupee", locale: "en-IN", perUsd: 85 },
  EUR: { code: "EUR", symbol: "€", name: "Euro", locale: "en-IE", perUsd: 0.92 },
  GBP: { code: "GBP", symbol: "£", name: "British Pound", locale: "en-GB", perUsd: 0.79 },
  AED: { code: "AED", symbol: "AED ", name: "UAE Dirham", locale: "en-AE", perUsd: 3.67 },
};

export const CURRENCY_LIST = Object.values(CURRENCIES);

const COUNTRY_TO_CURRENCY: Record<string, CurrencyCode> = {
  BD: "BDT",
  IN: "INR",
  US: "USD",
  CA: "USD",
  AU: "USD",
  GB: "GBP",
  UK: "GBP",
  AE: "AED",
  DE: "EUR",
  FR: "EUR",
  IT: "EUR",
  ES: "EUR",
  NL: "EUR",
  BE: "EUR",
  AT: "EUR",
  PT: "EUR",
  IE: "EUR",
  FI: "EUR",
  GR: "EUR",
};

const PREF_KEY = "servicehub_currency_pref_v1";
const GEO_KEY = "servicehub_geo_country_v1";
const CHANGE_EVENT = "servicehub:currency-change";

interface StoredPref {
  currency: CurrencyCode;
  manual: boolean;
}

interface StoredGeo {
  countryCode: string;
  countryName: string;
  ts: number;
}

let baseCurrency: CurrencyCode = "USD";
let activeCurrency: CurrencyCode = "USD";
let isManual = false;
let detectedCountry: { code: string; name: string } | null = null;
let initialized = false;
let geoFetchStarted = false;

function isCurrencyCode(v: unknown): v is CurrencyCode {
  return typeof v === "string" && v in CURRENCIES;
}

function detectFromTimezone(): CurrencyCode {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (tz === "Asia/Dhaka") return "BDT";
    if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") return "INR";
    if (tz === "Europe/London") return "GBP";
    if (tz === "Asia/Dubai") return "AED";
    if (tz.startsWith("Europe/")) return "EUR";
    if (tz.startsWith("America/")) return "USD";
  } catch {
    // ignore
  }
  return "USD";
}

function notify() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: activeCurrency }));
  }
}

export function setBaseCurrency(code: string | undefined) {
  if (isCurrencyCode(code) && code !== baseCurrency) {
    baseCurrency = code;
    notify();
  }
}

export function getActiveCurrency(): CurrencyCode {
  if (!initialized && typeof window !== "undefined") {
    initCurrencySync();
  }
  return activeCurrency;
}

export function isManualCurrency(): boolean {
  return isManual;
}

export function getDetectedCountry() {
  return detectedCountry;
}

export function setDisplayCurrency(code: CurrencyCode, manual = true) {
  activeCurrency = code;
  isManual = manual;
  if (typeof window !== "undefined") {
    try {
      const payload: StoredPref = { currency: code, manual };
      window.localStorage.setItem(PREF_KEY, JSON.stringify(payload));
    } catch {
      // ignore
    }
  }
  notify();
}

export function resetToAutoCurrency() {
  isManual = false;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(PREF_KEY);
    } catch {
      // ignore
    }
  }
  const fromGeo = detectedCountry ? COUNTRY_TO_CURRENCY[detectedCountry.code] : undefined;
  activeCurrency = fromGeo ?? detectFromTimezone();
  notify();
}

export function initCurrencySync() {
  if (initialized || typeof window === "undefined") return;
  initialized = true;

  try {
    const rawGeo = window.localStorage.getItem(GEO_KEY);
    if (rawGeo) {
      const geo = JSON.parse(rawGeo) as StoredGeo;
      if (geo?.countryCode) {
        detectedCountry = { code: geo.countryCode, name: geo.countryName || geo.countryCode };
      }
    }
  } catch {
    // ignore
  }

  try {
    const rawPref = window.localStorage.getItem(PREF_KEY);
    if (rawPref) {
      const pref = JSON.parse(rawPref) as StoredPref;
      if (isCurrencyCode(pref?.currency)) {
        activeCurrency = pref.currency;
        isManual = Boolean(pref.manual);
        return;
      }
    }
  } catch {
    // ignore
  }

  const fromGeo = detectedCountry ? COUNTRY_TO_CURRENCY[detectedCountry.code] : undefined;
  activeCurrency = fromGeo ?? detectFromTimezone();
}

export async function detectCountryCurrency() {
  initCurrencySync();
  if (typeof window === "undefined" || geoFetchStarted) return;
  geoFetchStarted = true;

  try {
    const rawGeo = window.localStorage.getItem(GEO_KEY);
    if (rawGeo) {
      const geo = JSON.parse(rawGeo) as StoredGeo;
      if (geo?.countryCode && Date.now() - geo.ts < 86_400_000) return;
    }
  } catch {
    // ignore
  }

  try {
    const res = await fetch("https://ipwho.is/", { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return;
    const data = (await res.json()) as { success?: boolean; country_code?: string; country?: string };
    if (!data?.success || !data.country_code) return;

    const code = data.country_code.toUpperCase();
    const name = data.country || code;
    detectedCountry = { code, name };
    try {
      window.localStorage.setItem(GEO_KEY, JSON.stringify({ countryCode: code, countryName: name, ts: Date.now() } satisfies StoredGeo));
    } catch {
      // ignore
    }

    if (!isManual) {
      const mapped = COUNTRY_TO_CURRENCY[code] ?? "USD";
      if (mapped !== activeCurrency) {
        activeCurrency = mapped;
        notify();
      }
    } else {
      notify();
    }
  } catch {
    // ignore
  }
}

export function convertAmount(amount: number, from: CurrencyCode = baseCurrency, to: CurrencyCode = getActiveCurrency()): number {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 0;
  if (from === to) return n;
  const fromRate = CURRENCIES[from]?.perUsd ?? 1;
  const toRate = CURRENCIES[to]?.perUsd ?? 1;
  return (n / fromRate) * toRate;
}

export function formatMoney(
  amount: number,
  opts?: { minimumFractionDigits?: number; maximumFractionDigits?: number; fromCurrency?: CurrencyCode },
): string {
  const target = getActiveCurrency();
  const meta = CURRENCIES[target] ?? CURRENCIES.USD;
  const converted = convertAmount(amount, opts?.fromCurrency ?? baseCurrency, target);
  const minD = opts?.minimumFractionDigits ?? 2;
  const maxD = opts?.maximumFractionDigits ?? 2;
  return `${meta.symbol}${converted.toLocaleString("en-US", { minimumFractionDigits: minD, maximumFractionDigits: maxD })}`;
}

export function formatShortMoney(amount: number, fromCurrency: CurrencyCode = baseCurrency): string {
  const target = getActiveCurrency();
  const meta = CURRENCIES[target] ?? CURRENCIES.USD;
  const converted = convertAmount(amount, fromCurrency, target);
  if (Math.abs(converted) >= 1000) return `${meta.symbol}${(converted / 1000).toFixed(converted % 1000 === 0 ? 0 : 1)}k`;
  return `${meta.symbol}${Math.round(converted)}`;
}

export function useCurrency() {
  const [currency, setCurrencyState] = useState<CurrencyCode>(() => getActiveCurrency());
  const [manual, setManualState] = useState<boolean>(() => isManualCurrency());
  const [country, setCountryState] = useState(() => getDetectedCountry());

  useEffect(() => {
    initCurrencySync();
    setCurrencyState(getActiveCurrency());
    setManualState(isManualCurrency());
    setCountryState(getDetectedCountry());

    const onChange = () => {
      setCurrencyState(getActiveCurrency());
      setManualState(isManualCurrency());
      setCountryState(getDetectedCountry());
    };
    window.addEventListener(CHANGE_EVENT, onChange);
    return () => window.removeEventListener(CHANGE_EVENT, onChange);
  }, []);

  return {
    currency,
    meta: CURRENCIES[currency],
    manual,
    country,
    setCurrency: (c: CurrencyCode) => setDisplayCurrency(c, true),
    resetAuto: () => resetToAutoCurrency(),
    format: formatMoney,
  };
}
