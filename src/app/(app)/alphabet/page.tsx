import type { Metadata } from 'next';
import { KanaTable } from '@/components/tango/kana-table';

export const metadata: Metadata = { title: 'Bảng chữ cái kana', description: 'Hiragana, katakana, âm đục, âm ghép: nghe phát âm và luyện nhận mặt chữ.' };

export default function AlphabetPage() {
  return <KanaTable />;
}
