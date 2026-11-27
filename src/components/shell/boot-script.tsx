'use client';

// Chạy trước khi vẽ để không nháy sáng / tối. Mặc định: sáng, hiện furigana.
const BOOT = `try{var d=document.documentElement,t=localStorage.getItem('nk_theme');if(t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches))d.classList.add('dark');if(localStorage.getItem('nk_furigana')==='off')d.dataset.furigana='off'}catch(e){}`;

/** Trình duyệt chạy script này từ HTML server; khi React dựng lại ở client thì để dạng không thực thi (React sẽ cảnh báo nếu là script thật). */
export function BootScript() {
  return <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: BOOT }} />;
}
