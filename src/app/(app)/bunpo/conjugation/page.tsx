import type { Metadata } from 'next';
import { Conjugation } from '@/components/bunpo/conjugation';

export const metadata: Metadata = { title: 'Chia thể động từ', description: 'Luyện chia 12 thể động từ tiếng Nhật: て, ない, た, khả năng, bị động, sai khiến…' };

export default function ConjugationPage() {
  return <Conjugation />;
}
