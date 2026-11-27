'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Volume2 } from 'lucide-react';
import { Furigana } from '@/components/tango/furigana';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { inputClass } from '@/components/ui/field';
import type { AnalyzedToken } from '@/lib/analyze';
import { cn } from '@/lib/cn';
import { speak } from '@/lib/speak';

const SAMPLES = ['昨日、友達と新しい映画を見に行きました。', '雨が降っているので、傘を持って行ったほうがいいです。', '日本語を上手に話せるようになりたい。'];
const COLOR: Record<string, string> = {
  名詞: 'border-pos-noun text-pos-noun', 動詞: 'border-pos-verb text-pos-verb', 助動詞: 'border-pos-verb text-pos-verb', 形容詞: 'border-pos-adj text-pos-adj',
  副詞: 'border-pos-plain text-pos-plain', 助詞: 'border-cta text-cta', 記号: 'border-border text-text-subtle',
};

export function SentenceAnalyzer() {
  const [text, setText] = useState('');
  const [tokens, setTokens] = useState<AnalyzedToken[] | null>(null);
  const [shown, setShown] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (s: string) => {
    if (!s.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const res = await fetch('/api/sentence', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: s }) });
      if (!res.ok) throw new Error();
      setTokens(((await res.json()) as { tokens: AnalyzedToken[] }).tokens); setShown(s.trim());
    } catch { setError('Không phân tích được câu này. Câu tối đa 200 ký tự.'); }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <h1 className="text-xl">Phân tích câu</h1>
        <p className="text-sm text-text-muted">Tách từ, cách đọc, từ loại và dạng từ điển của từng từ.</p>
        <form onSubmit={(e) => { e.preventDefault(); void run(text); }} className="flex flex-col gap-2 sm:flex-row">
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={200} lang="ja" aria-label="Câu tiếng Nhật" placeholder="Nhập một câu tiếng Nhật" className={inputClass('font-jp text-lg')} />
          <Button loading={busy} disabled={!text.trim()}>Phân tích</Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {SAMPLES.map((s) => (
            <button key={s} type="button" lang="ja" onClick={() => { setText(s); void run(s); }} className="rounded-pill border border-border px-3 py-1 text-left font-jp text-sm hover:bg-surface-muted">{s}</button>
          ))}
        </div>
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      </Card>

      {tokens && (
        <>
          <Card className="flex items-start gap-3">
            <button type="button" onClick={() => speak(shown)} aria-label="Nghe câu" className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"><Volume2 className="size-5" aria-hidden /></button>
            <p className="font-jp text-2xl leading-loose">
              {tokens.map((t, i) => <span key={i} className={cn('mx-0.5 border-b-2', COLOR[t.kind] ?? 'border-border')}><Furigana text={t.furigana} className="text-text" /></span>)}
            </p>
          </Card>
          <Card className="overflow-x-auto p-0">
            <table className="w-full min-w-140 text-sm">
              <thead><tr className="border-b border-border text-left text-xs text-text-muted"><th className="p-3">Từ</th><th className="p-3">Dạng từ điển</th><th className="p-3">Từ loại</th><th className="p-3">Nghĩa</th><th className="p-3">Kanji</th></tr></thead>
              <tbody>
                {tokens.filter((t) => t.kind !== '記号').map((t, i) => (
                  <tr key={i} className="border-b border-border align-top last:border-0">
                    <td className="p-3"><Furigana text={t.furigana} className="font-jp text-lg" /></td>
                    <td className="p-3 font-jp" lang="ja">{t.base !== t.surface || t.baseReading ? <>{t.base}{t.baseReading && <span className="text-text-muted">（{t.baseReading}）</span>}</> : '—'}</td>
                    <td className="p-3"><span className={cn('font-semibold', COLOR[t.kind]?.split(' ')[1])}>{t.pos}</span>{t.detail && <span className="text-text-muted"> · {t.detail}</span>}</td>
                    <td className="max-w-64 p-3">{t.meaning || <span className="text-text-subtle">—</span>}</td>
                    <td className="p-3">{t.kanji.map((k) => <Link key={k} href={`/${encodeURIComponent(k)}`} lang="ja" className="mr-1 font-jp text-lg text-accent hover:underline">{k}</Link>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <p className="text-xs text-text-subtle">Tách từ bằng kuromoji.js (Apache-2.0) với từ điển IPADIC. Máy có thể tách sai ở câu dài hoặc tên riêng.</p>
        </>
      )}
    </div>
  );
}
