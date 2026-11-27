/** Chỉ nhận đường dẫn nội bộ ("/..."), chặn chuyển hướng sang site khác ("//evil", "/\\evil"). */
export function safeNext(v?: unknown): string {
  const s = typeof v === 'string' ? v : '';
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/\\') ? s : '/';
}
