// Nhãn tiếng Việt cho dữ liệu ngữ pháp OpenJLPT: tag chủ đề và ký hiệu cấu trúc (N, V, Aい…).

export const TAG_VI: Record<string, string> = {
  particle: 'trợ từ', topic: 'chủ đề', time: 'thời gian', quantity: 'số lượng', means: 'phương tiện', addition: 'thêm vào',
  example: 'ví dụ', range: 'phạm vi', question: 'câu hỏi', emphasis: 'nhấn mạnh', comparison: 'so sánh', copula: 'hệ từ',
  politeness: 'lịch sự', casual: 'thân mật', negation: 'phủ định', tense: 'thì', conjugation: 'chia thể', invitation: 'rủ rê',
  suggestion: 'đề nghị', desire: 'mong muốn', request: 'nhờ vả', prohibition: 'cấm đoán', permission: 'cho phép',
  obligation: 'bắt buộc', necessity: 'cần thiết', state: 'trạng thái', sequence: 'trình tự', experience: 'kinh nghiệm',
  simultaneity: 'đồng thời', purpose: 'mục đích', emotion: 'cảm xúc', ability: 'khả năng', reason: 'lý do', contrast: 'đối lập',
  conjecture: 'phỏng đoán', change: 'biến đổi', decision: 'quyết định', completion: 'hoàn thành', degree: 'mức độ',
  limitation: 'giới hạn', demonstrative: 'chỉ thị', quotation: 'trích dẫn', 'giving-receiving': 'cho nhận', honorific: 'tôn kính',
  humble: 'khiêm nhường', regret: 'hối tiếc', attempt: 'thử', result: 'kết quả', appearance: 'vẻ bề ngoài', hearsay: 'nghe nói',
  manner: 'cách thức', nominalization: 'danh từ hoá', intention: 'ý định', possibility: 'khả năng xảy ra', voice: 'thể bị động / sai khiến',
  command: 'mệnh lệnh', condition: 'điều kiện', concession: 'nhượng bộ', criticism: 'phê phán', tendency: 'khuynh hướng',
  surprise: 'ngạc nhiên', formal: 'trang trọng', advice: 'khuyên', recollection: 'hồi tưởng', written: 'văn viết',
  relation: 'liên quan', standpoint: 'lập trường', wish: 'ước muốn', exclusion: 'loại trừ', exclamation: 'cảm thán',
};

/** Ký hiệu cấu trúc: mã OpenJLPT → nhãn ngắn + giải thích. Thứ tự dùng cho bảng ký hiệu. */
export const SYMBOLS: { code: string; label: string; desc: string; kind: 'noun' | 'verb' | 'adj' | 'sentence' }[] = [
  { code: 'Noun', label: 'N', desc: 'Danh từ', kind: 'noun' },
  { code: 'Verb-dict', label: 'Vる', desc: 'Động từ thể từ điển', kind: 'verb' },
  { code: 'Verb-stem', label: 'Vます', desc: 'Động từ thể ます bỏ ます', kind: 'verb' },
  { code: 'Verb-te', label: 'Vて', desc: 'Động từ thể て', kind: 'verb' },
  { code: 'Verb-ta', label: 'Vた', desc: 'Động từ thể た', kind: 'verb' },
  { code: 'Verb-nai', label: 'Vない', desc: 'Động từ thể ない (bỏ ない)', kind: 'verb' },
  { code: 'Verb-plain', label: 'V(TTT)', desc: 'Động từ thể thông thường', kind: 'verb' },
  { code: 'Verb-volitional', label: 'Vよう', desc: 'Động từ thể ý chí', kind: 'verb' },
  { code: 'Verb-ba', label: 'Vば', desc: 'Động từ thể điều kiện ば', kind: 'verb' },
  { code: 'i-Adj-ku', label: 'Aく', desc: 'Tính từ い đổi い → く', kind: 'adj' },
  { code: 'i-Adj', label: 'Aい', desc: 'Tính từ đuôi い', kind: 'adj' },
  { code: 'na-Adj', label: 'Aな', desc: 'Tính từ đuôi な', kind: 'adj' },
  { code: 'Sentence', label: 'S', desc: 'Câu / mệnh đề', kind: 'sentence' },
  { code: 'Question word', label: 'Từ hỏi', desc: 'Từ để hỏi (何, どこ…)', kind: 'sentence' },
];

const NOTE_VI: Record<string, string> = {
  'potential form': 'thể khả năng', 'plain form': 'thể thông thường', 'polite form': 'thể lịch sự', 'negative': 'phủ định',
  'past': 'quá khứ', 'non-past': 'không quá khứ', 'passive': 'bị động', 'causative': 'sai khiến', 'same verb': 'cùng động từ',
};

export type FormationPart = { type: 'symbol'; label: string; desc: string; kind: string; note?: string } | { type: 'text'; value: string };

/** "Verb-dict (potential form) + ものなら" → các phần: ký hiệu hoặc chữ. Mỗi phần có thể có lựa chọn "A / B". */
export function parseFormation(formation: string): FormationPart[][] {
  if (!formation.trim()) return [];
  return formation.split(/\s+\+\s+/).map((tok) =>
    tok.split(/\s+\/\s+/).map((alt): FormationPart => {
      const m = alt.trim().match(/^(.*?)\s*(?:\(([^)]*)\))?$/)!;
      const sym = SYMBOLS.find((s) => m[1] === s.code || m[1].toLowerCase() === s.code.toLowerCase());
      if (!sym) return { type: 'text', value: alt.trim() };
      const note = m[2] ? (NOTE_VI[m[2].toLowerCase()] ?? m[2]) : undefined;
      return { type: 'symbol', label: sym.label, desc: sym.desc, kind: sym.kind, ...(note && { note }) };
    }),
  );
}
