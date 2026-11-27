'use client';

import { Volume2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { speak } from '@/lib/speak';

/** Đọc một từ / câu bằng giọng tiếng Nhật của trình duyệt. */
export function SpeakButton({ text, label, className }: { text: string; label: string; className?: string }) {
  return (
    <button type="button" onClick={() => speak(text)} aria-label={`Nghe ${label}`} className={cn('grid size-8 place-items-center rounded-md text-text-subtle hover:bg-surface-muted hover:text-accent', className)}>
      <Volume2 className="size-4" aria-hidden />
    </button>
  );
}
