'use client';

import { useEffect, useState } from 'react';

// Đọc tiếng Nhật bằng giọng có sẵn của trình duyệt (Web Speech API): không cần file âm thanh hay dịch vụ ngoài.
const jaVoice = () => speechSynthesis.getVoices().find((v) => v.lang.replace('_', '-').toLowerCase().startsWith('ja'));

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string, rate = 1, onEnd?: () => void) {
  if (!canSpeak()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = rate;
  const v = jaVoice();
  if (v) u.voice = v;
  if (onEnd) { u.onend = onEnd; u.onerror = onEnd; }
  speechSynthesis.speak(u);
}

export const stopSpeaking = () => { if (canSpeak()) speechSynthesis.cancel(); };

/** null: đang dò (danh sách giọng nạp chậm), true / false: có / không có giọng tiếng Nhật. */
export function useJapaneseVoice(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!canSpeak()) { setOk(false); return; }
    const check = () => { if (jaVoice()) setOk(true); };
    check();
    speechSynthesis.addEventListener('voiceschanged', check);
    const timer = setTimeout(() => setOk((v) => v ?? false), 2500);
    return () => { speechSynthesis.removeEventListener('voiceschanged', check); clearTimeout(timer); };
  }, []);
  return ok;
}
