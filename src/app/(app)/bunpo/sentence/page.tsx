import type { Metadata } from 'next';
import { SentenceAnalyzer } from '@/components/bunpo/sentence-analyzer';

export const metadata: Metadata = { title: 'Phân tích câu tiếng Nhật', description: 'Tách từ, cách đọc, từ loại và dạng từ điển của từng từ trong câu.' };

export default function SentencePage() {
  return <SentenceAnalyzer />;
}
