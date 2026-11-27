'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';

/** Quay lại trang trước trong app; mở thẳng từ ngoài vào thì về trang chủ. */
export function BackButton() {
  const router = useRouter();
  return (
    <button type="button" aria-label="Quay lại" onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
      className="grid size-8 place-items-center rounded-md text-text-muted hover:bg-surface-muted">
      <ArrowLeft className="size-4.5" aria-hidden />
    </button>
  );
}
