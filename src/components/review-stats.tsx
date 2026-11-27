'use client';

import { useEffect, useRef, useState } from 'react';
import { HEAT_WEEKS } from '@/lib/srs-constants';
import { Card } from '@/components/ui/card';
import type { SrsStats } from '@/lib/srs-stats';

const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const day = (s: string) => new Date(`${s}T00:00:00`);
const short = (s: string) => { const d = day(s); return `${d.getDate()}/${d.getMonth() + 1}`; };
const long = (s: string) => { const d = day(s); return `${WD[d.getDay()]}, ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`; };

/** Bậc màu cho bản đồ ngày học: một sắc độ (accent), nhạt → đậm. */
const STEPS = ['var(--surface-muted)', 'color-mix(in srgb, var(--accent) 25%, var(--surface))', 'color-mix(in srgb, var(--accent) 50%, var(--surface))', 'color-mix(in srgb, var(--accent) 75%, var(--surface))', 'var(--accent)'];
const step = (xp: number) => (xp <= 0 ? 0 : xp < 20 ? 1 : xp < 60 ? 2 : xp < 150 ? 3 : 4);
const STEP_LABEL = ['0', '1–19', '20–59', '60–149', '150+'];

function Forecast({ data }: { data: SrsStats['forecast'] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.map((d) => d.n));
  const top = Math.max(4, Math.ceil(max / 4) * 4); // trục chia đều 4 nấc tròn
  const H = 140, BAR = 18;
  const peak = data.reduce((b, d, i) => (d.n > data[b].n ? i : b), 0);
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="text-sm font-semibold">Thẻ đến hạn 14 ngày tới <span className="font-normal text-text-muted">· hôm nay gồm cả thẻ quá hạn</span></figcaption>
      <div className="relative flex gap-2">
        <div aria-hidden className="flex h-[140px] flex-col justify-between text-right text-2xs font-normal text-text-subtle tabular-nums">
          {[top, top * 0.75, top / 2, top / 4, 0].map((v) => <span key={v} className="-my-1.5 leading-3">{v}</span>)}
        </div>
        <div className="relative min-w-0 flex-1" onMouseLeave={() => setHover(null)}>
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-[140px] flex-col justify-between">
            {[0, 1, 2, 3, 4].map((i) => <span key={i} className="h-px bg-border" />)}
          </div>
          <div className="relative grid h-[140px] items-end" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
            {data.map((d, i) => {
              const h = (d.n / top) * H;
              return (
                // Vùng di chuột cao hết cột để dễ trúng hơn chính cái cột.
                <div key={d.day} className="relative flex h-full cursor-default items-end justify-center" onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0}
                  aria-label={`${long(d.day)}: ${d.n} thẻ`}>
                  {(i === peak || i === 0) && d.n > 0 && hover === null && (
                    <span className="absolute text-2xs font-semibold text-text tabular-nums" style={{ bottom: h + 3 }}>{d.n}</span>
                  )}
                  <span className="block rounded-t-[4px] bg-accent transition-opacity" style={{ width: BAR, height: Math.max(d.n ? 2 : 0, h), opacity: hover === null || hover === i ? 1 : 0.45 }} />
                </div>
              );
            })}
          </div>
          {hover !== null && (
            <div role="status" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs whitespace-nowrap shadow-pop"
              style={{ left: `${((hover + 0.5) / data.length) * 100}%`, top: H - (data[hover].n / top) * H - 6 }}>
              <div className="font-normal text-text-muted">{long(data[hover].day)}</div>
              <div className="font-semibold text-text">{data[hover].n} thẻ đến hạn</div>
            </div>
          )}
          <div aria-hidden className="mt-1 grid text-center text-2xs font-normal text-text-subtle" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
            {data.map((d, i) => <span key={d.day}>{i === 0 ? 'Nay' : i % 2 ? '' : short(d.day)}</span>)}
          </div>
        </div>
      </div>
    </figure>
  );
}

function Heat({ data }: { data: SrsStats['heat'] }) {
  const [hover, setHover] = useState<number | null>(null);
  // Màn hẹp: mở sẵn ở các tuần gần nhất (bên phải).
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = scroller.current; if (el) el.scrollLeft = el.scrollWidth; }, []);
  const weeks: SrsStats['heat'][] = [];
  data.forEach((d, i) => { (weeks[Math.floor(i / 7)] ??= []).push(d); });
  const active = data.filter((d) => d.xp > 0).length;
  const h = hover === null ? null : data[hover];
  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2 text-sm font-semibold">
        <span>Ngày học {HEAT_WEEKS} tuần qua <span className="font-normal text-text-muted">· {active} ngày có học</span></span>
        <span role="status" className="text-xs font-normal text-text-muted">{h ? `${long(h.day)}: ${h.xp} XP` : 'Di chuột lên ô để xem'}</span>
      </figcaption>
      <div ref={scroller} className="flex gap-1.5 overflow-x-auto pb-1" onMouseLeave={() => setHover(null)}>
        <div aria-hidden className="grid grid-rows-7 gap-[2px] text-2xs leading-3 font-normal text-text-subtle">
          {['T2', '', 'T4', '', 'T6', '', ''].map((x, i) => <span key={i} className="h-3">{x}</span>)}
        </div>
        {weeks.map((w, wi) => (
          <div key={wi} className="grid grid-rows-7 gap-[2px]">
            {w.map((d, di) => {
              const i = wi * 7 + di;
              return <span key={d.day} onMouseEnter={() => setHover(i)} aria-label={`${long(d.day)}: ${d.xp} XP`} role="img"
                className="size-3 rounded-[3px]" style={{ background: STEPS[step(d.xp)], outline: hover === i ? '1px solid var(--text)' : undefined }} />;
            })}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1.5 text-2xs font-normal text-text-subtle">
        Ít {STEPS.map((c, i) => <span key={i} title={`${STEP_LABEL[i]} XP`} className="size-3 rounded-[3px]" style={{ background: c }} />)} Nhiều
      </div>
    </figure>
  );
}

/** Thống kê ôn tập: lịch đến hạn và bản đồ ngày học, kèm bảng số cho trình đọc màn hình. */
export function ReviewStats({ stats }: { stats: SrsStats }) {
  return (
    <Card className="flex flex-col gap-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg">Thống kê</h2>
        <span className="text-sm text-text-muted">{stats.reviews30} lượt ôn trong 30 ngày</span>
      </div>
      <Forecast data={stats.forecast} />
      <Heat data={stats.heat} />
      <details className="text-sm">
        <summary className="cursor-pointer text-text-muted">Xem dạng bảng</summary>
        <table className="mt-2 w-full max-w-sm text-left">
          <thead><tr className="text-xs text-text-muted"><th className="py-1">Ngày</th><th className="py-1 text-right">Thẻ đến hạn</th></tr></thead>
          <tbody>{stats.forecast.map((d) => <tr key={d.day} className="border-t border-border"><td className="py-1">{long(d.day)}</td><td className="py-1 text-right tabular-nums">{d.n}</td></tr>)}</tbody>
        </table>
      </details>
    </Card>
  );
}
