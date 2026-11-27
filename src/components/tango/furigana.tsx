/** Hiển thị chuỗi furigana dạng "{漢字|かな}…" bằng <ruby>. Không có dấu ngoặc thì in nguyên văn. */
export function Furigana({ text, className }: { text: string; className?: string }) {
  const parts = text.split(/(\{[^|}]+\|[^}]+\})/g).filter(Boolean);
  return (
    <span lang="ja" className={className}>
      {parts.map((p, i) => {
        const m = p.match(/^\{([^|}]+)\|([^}]+)\}$/);
        return m ? (
          <ruby key={i}>
            {m[1]}
            <rp>(</rp><rt className="text-[0.6em] opacity-65">{m[2]}</rt><rp>)</rp>
          </ruby>
        ) : (
          <span key={i}>{p}</span>
        );
      })}
    </span>
  );
}
