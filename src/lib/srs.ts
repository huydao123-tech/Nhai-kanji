// FSRS dùng chung server (chấm thật, có fuzz) và client (xem trước khoảng cách, không fuzz).
import { fsrs, Rating, State, type Card, type Grade } from 'ts-fsrs';

export { Rating, State };
export type { Grade };

export const scheduler = fsrs({ enable_fuzz: true });
export const previewScheduler = fsrs({ enable_fuzz: false });

/** Dạng thẻ truyền qua ranh giới server → client (ngày là ISO string). */
export type CardFields = {
  due: string;
  stability: number;
  difficulty: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number;
  lastReview: string | null;
};

export function toFsrs(c: CardFields | (Omit<CardFields, 'due' | 'lastReview'> & { due: Date; lastReview: Date | null })): Card {
  return {
    due: new Date(c.due),
    stability: c.stability,
    difficulty: c.difficulty,
    scheduled_days: c.scheduledDays,
    learning_steps: c.learningSteps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state as State,
    last_review: c.lastReview ? new Date(c.lastReview) : undefined,
  };
}

export const GRADES: { grade: Grade; label: string; key: string; variant: 'danger' | 'outline' | 'primary' | 'cta' }[] = [
  { grade: Rating.Again, label: 'Quên', key: '1', variant: 'danger' },
  { grade: Rating.Hard, label: 'Khó', key: '2', variant: 'outline' },
  { grade: Rating.Good, label: 'Nhớ', key: '3', variant: 'primary' },
  { grade: Rating.Easy, label: 'Dễ', key: '4', variant: 'cta' },
];

/** "10 phút", "3 ngày", "2 tháng"… */
export function formatInterval(from: Date, to: Date): string {
  const min = Math.max(1, Math.round((to.getTime() - from.getTime()) / 60000));
  if (min < 60) return `${min} phút`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} giờ`;
  const d = Math.round(h / 24);
  if (d < 30) return `${d} ngày`;
  const m = Math.round(d / 30);
  if (m < 12) return `${m} tháng`;
  return `${(d / 365).toFixed(1).replace('.0', '')} năm`;
}
