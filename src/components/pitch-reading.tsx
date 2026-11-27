import { cn } from '@/lib/cn';
import { morae, pitchHigh } from '@/lib/pitch';

/**
 * Cách đọc kèm đường trọng âm màu cam (gạch trên: cao, gạch dưới: thấp, gạch dọc: chỗ đổi giọng).
 * Chưa có dữ liệu trọng âm thì chỉ hiện kana. `mark` là đoạn cần tô đậm (âm của chữ đang xem).
 */
export function PitchReading({ reading, pitch, mark, markClass, className }: {
  reading: string; pitch?: number[]; mark?: [number, number] | null; markClass?: string; className?: string;
}) {
  const ms = morae(reading);
  const n = pitch?.[0];
  const high = n === undefined ? null : pitchHigh(ms.length, n);
  return (
    <span lang="ja" className={cn('font-jp whitespace-nowrap', className)} title={n === undefined ? undefined : `Trọng âm ${pitch!.join(', ')}`}>
      {ms.map((m, i) => {
        const marked = mark && m.at >= mark[0] && m.at < mark[1];
        const drop = high && i === ms.length - 1 && n === ms.length && high[i]; // odaka: rớt ở trợ từ theo sau
        return (
          <span
            key={i}
            className={cn(
              'inline-block',
              marked && markClass,
              high && 'border-orange-mark leading-[1.3]',
              high && (high[i] ? 'border-t' : 'border-b'),
              high && i > 0 && high[i] !== high[i - 1] && 'border-l',
              drop && 'border-r',
            )}
          >
            {m.text}
          </span>
        );
      })}
    </span>
  );
}
