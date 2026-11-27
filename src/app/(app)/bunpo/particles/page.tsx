import type { Metadata } from 'next';
import { ParticleQuiz } from '@/components/bunpo/particle-quiz';
import { Furigana } from '@/components/tango/furigana';
import { Card } from '@/components/ui/card';
import { PARTICLES } from '@/config/particles';

export const metadata: Metadata = { title: 'Trợ từ tiếng Nhật', description: 'Các trợ từ cơ bản N5–N4: cách dùng, ví dụ có furigana và bài luyện.' };

export default function ParticlesPage() {
  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-3">
        <h1 className="text-xl">Trợ từ</h1>
        <p className="text-sm text-text-muted">{PARTICLES.length} trợ từ cơ bản N5–N4. Bấm vào trợ từ để tới phần giải thích.</p>
        <nav className="flex flex-wrap gap-1.5">
          {PARTICLES.map((p, i) => <a key={p.p} href={`#p${i}`} lang="ja" className="rounded-md border border-border px-3 py-1 font-jp text-lg hover:bg-accent-soft">{p.p}</a>)}
        </nav>
        <ParticleQuiz />
      </Card>
      <div className="grid gap-3 md:grid-cols-2">
        {PARTICLES.map((p, i) => (
          <Card key={p.p} id={`p${i}`} className="flex scroll-mt-20 flex-col gap-3">
            <h2 className="flex items-baseline gap-3"><span lang="ja" className="font-jp text-3xl text-accent">{p.p}</span><span className="text-sm font-normal text-text-muted">{p.name}</span></h2>
            <ol className="flex flex-col gap-2">
              {p.uses.map((u, k) => (
                <li key={k} className="rounded-md bg-surface-muted px-3 py-2">
                  <p className="text-sm font-semibold">{u.use}</p>
                  <Furigana text={u.jp} className="font-jp text-lg leading-loose" />
                  <p className="text-sm text-text-muted">{u.vi}</p>
                </li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
    </div>
  );
}
