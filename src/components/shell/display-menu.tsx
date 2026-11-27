'use client';

import { useEffect, useState } from 'react';
import { saveLocale } from '@/app/actions/settings';
import { cn } from '@/lib/cn';
import { furiganaOn, onFuriganaChange, setFurigana } from '@/lib/furigana-pref';
import { useI18n } from '@/i18n/client';
import { LOCALES, type Locale } from '@/i18n/locales';

type Theme = 'light' | 'dark' | 'system';

const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } };
const applyTheme = (t: Theme) =>
  document.documentElement.classList.toggle('dark', t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches));

export function DisplayOptions() {
  const { t, locale, setLocale } = useI18n();
  const [theme, setTheme] = useState<Theme>('light');
  const [furi, setFuri] = useState(true);

  useEffect(() => {
    const s = read('nk_theme');
    if (s === 'dark' || s === 'system') setTheme(s);
    setFuri(furiganaOn());
    return onFuriganaChange(setFuri);
  }, []);

  // "Theo máy": đổi theo khi hệ điều hành đổi sáng / tối.
  useEffect(() => {
    if (theme !== 'system') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => applyTheme('system');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [theme]);

  const pickTheme = (v: Theme) => { setTheme(v); save('nk_theme', v); applyTheme(v); };
  const pickFuri = setFurigana;
  const pickLocale = (l: Locale) => { setLocale(l); void saveLocale(l).catch(() => {}); };

  const seg = (active: boolean) => cn('flex-1 rounded-md px-2 py-1.5 text-sm', active ? 'bg-accent text-on-accent font-semibold' : 'hover:bg-surface-muted');
  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-xs font-semibold text-text-muted">{t('disp.theme')}</legend>
        <div className="flex gap-1 rounded-lg border border-border p-1">
          {(['light', 'dark', 'system'] as const).map((v) => (
            <button key={v} type="button" aria-pressed={theme === v} onClick={() => pickTheme(v)} className={seg(theme === v)}>{t(`disp.${v}`)}</button>
          ))}
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-xs font-semibold text-text-muted">{t('disp.furigana')}</legend>
        <div className="flex gap-1 rounded-lg border border-border p-1">
          <button type="button" aria-pressed={furi} onClick={() => pickFuri(true)} className={seg(furi)}>{t('disp.on')}</button>
          <button type="button" aria-pressed={!furi} onClick={() => pickFuri(false)} className={seg(!furi)}>{t('disp.off')}</button>
        </div>
      </fieldset>
      <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
        {t('disp.language')}
        <select value={locale} onChange={(e) => pickLocale(e.target.value as Locale)} className="rounded-md border border-border-input bg-surface px-2 py-1.5 text-sm font-normal text-text">
          {LOCALES.map((l) => <option key={l.id} value={l.id} lang={l.id}>{l.label}</option>)}
        </select>
      </label>
    </div>
  );
}

/** Đóng <details> khi bấm ra ngoài hoặc nhấn Esc. */
export function useCloseOutside(ref: React.RefObject<HTMLDetailsElement | null>) {
  useEffect(() => {
    const close = (e: Event) => {
      const el = ref.current;
      if (el?.open && !(e.target instanceof Node && el.contains(e.target))) el.open = false;
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && ref.current) ref.current.open = false; };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', esc); };
  }, [ref]);
}
