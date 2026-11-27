'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LOCALES, type Locale } from './locales';
import { vi, type Dict, type Key } from './vi';

// Dịch ở client: trang nội dung vẫn dựng tĩnh (ISR) bằng tiếng Việt, chọn ngôn ngữ khác thì đổi sau khi tải.
const LOADERS: Record<Exclude<Locale, 'vi'>, () => Promise<Dict>> = {
  en: () => import('./en').then((m) => m.en),
  th: () => import('./th').then((m) => m.th),
  id: () => import('./id').then((m) => m.id),
  ko: () => import('./ko').then((m) => m.ko),
  fil: () => import('./fil').then((m) => m.fil),
  ne: () => import('./ne').then((m) => m.ne),
  my: () => import('./my').then((m) => m.my),
};

const STORE = 'nk_locale';
export type Vars = Record<string, string | number>;
type Ctx = { locale: Locale; setLocale: (l: Locale) => void; chosen: boolean; t: (k: Key, v?: Vars) => string };

const format = (s: string, v?: Vars) => (v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : s);
const I18n = createContext<Ctx>({ locale: 'vi', setLocale: () => {}, chosen: false, t: (k, v) => format(vi[k], v) });

const isLocale = (x: unknown): x is Locale => LOCALES.some((l) => l.id === x);
const stored = (): Locale | null => {
  try { const x = localStorage.getItem(STORE); return isLocale(x) ? x : null; } catch { return null; }
};

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLoc] = useState<Locale>('vi');
  const [chosen, setChosen] = useState(false);
  const [dict, setDict] = useState<Dict>(vi);

  useEffect(() => { const s = stored(); if (s) { setLoc(s); setChosen(true); } }, []);

  useEffect(() => {
    let live = true;
    (locale === 'vi' ? Promise.resolve(vi as Dict) : LOADERS[locale]())
      .then((d) => { if (live) { setDict(d); document.documentElement.lang = locale; } })
      .catch(() => {});
    return () => { live = false; };
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    setLoc(l); setChosen(true);
    try { localStorage.setItem(STORE, l); } catch { /* chế độ riêng tư: chỉ giữ trong phiên */ }
  }, []);
  const t = useCallback((k: Key, v?: Vars) => format(dict[k] ?? vi[k], v), [dict]);
  const value = useMemo(() => ({ locale, setLocale, chosen, t }), [locale, setLocale, chosen, t]);
  return <I18n.Provider value={value}>{children}</I18n.Provider>;
}

export const useI18n = () => useContext(I18n);
export const useT = () => useContext(I18n).t;

/** Chữ giao diện trong server component. */
export function T({ k, v }: { k: Key; v?: Vars }) {
  return <>{useT()(k, v)}</>;
}
