export type PrintKind = 'kanji' | 'vocab' | 'text';
export type PrintTemplate = { id: string; kind: PrintKind; title: string; desc: string };

export const PRINT_GROUPS: { kind: PrintKind; label: string }[] = [
  { kind: 'kanji', label: 'Luyện kanji' },
  { kind: 'vocab', label: 'Từ vựng' },
  { kind: 'text', label: 'Đoạn văn & giấy luyện' },
];

export const PRINT_TEMPLATES: PrintTemplate[] = [
  { id: 'stroke-order', kind: 'kanji', title: 'Thứ tự nét', desc: 'Mỗi chữ: các bước viết, ô tô mờ và ô trống.' },
  { id: 'big-char', kind: 'kanji', title: 'Ô chữ lớn', desc: 'Ô to để tô và viết, hợp với người mới.' },
  { id: 'kanji-sheet', kind: 'kanji', title: 'Phiếu tổng hợp', desc: 'Chữ, Hán Việt, nghĩa, âm đọc và một hàng ô viết.' },
  { id: 'vocab', kind: 'vocab', title: 'Luyện viết từ', desc: 'Từ, cách đọc, nghĩa và ô viết lại.' },
  { id: 'vocab-check', kind: 'vocab', title: 'Bảng tự kiểm tra', desc: 'Che một cột để tự kiểm tra.' },
  { id: 'reading-to-kanji', kind: 'vocab', title: 'Nhìn cách đọc viết kanji', desc: 'Cho cách đọc và nghĩa, ô trống để viết chữ.' },
  { id: 'passage', kind: 'text', title: 'Chép đoạn văn', desc: 'Đoạn văn mờ trong ô để tô theo.' },
  { id: 'furigana', kind: 'text', title: 'Bài có furigana', desc: 'In đoạn văn kèm cách đọc trên chữ Hán.' },
  { id: 'genko', kind: 'text', title: 'Giấy ô vuông (genkō)', desc: 'Giấy viết văn 20 × 20, viết dọc.' },
];
