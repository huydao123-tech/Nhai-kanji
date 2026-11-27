export const LOCALES = [
  { id: 'vi', label: 'Tiếng Việt' },
  { id: 'en', label: 'English' },
  { id: 'th', label: 'ไทย' },
  { id: 'id', label: 'Bahasa Indonesia' },
  { id: 'ko', label: '한국어' },
  { id: 'fil', label: 'Filipino' },
  { id: 'ne', label: 'नेपाली' },
  { id: 'my', label: 'မြန်မာ' },
] as const;
export type Locale = (typeof LOCALES)[number]['id'];
