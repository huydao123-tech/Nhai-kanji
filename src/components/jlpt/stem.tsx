/** Hiển thị câu hỏi / đoạn văn: xuống dòng giữ nguyên, [[chữ]] gạch chân. Không dùng HTML từ dữ liệu. */
export function Stem({ text, className }: { text: string; className?: string }) {
  return (
    <span lang="ja" className={className}>
      {text.split('\n').map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line.split(/(\[\[[^\]]+\]\])/g).map((part, k) => {
            const m = part.match(/^\[\[([^\]]+)\]\]$/);
            return m ? <u key={k} className="underline decoration-2 underline-offset-4">{m[1]}</u> : <span key={k}>{part}</span>;
          })}
        </span>
      ))}
    </span>
  );
}
