'use client';

import { useEffect, useState, useTransition } from 'react';
import { Check } from 'lucide-react';
import { grammarLearnedStatus, setGrammarLearned } from '@/app/actions/marks';
import { Button } from '@/components/ui/button';

/** Nút "Đã thuộc" cho một mẫu; trạng thái hỏi sau khi tải (trang mẫu dựng chung cho mọi người). */
export function LearnedToggle({ pointId, learnedSignal }: { pointId: string; learnedSignal?: number }) {
  const [state, setState] = useState<{ loggedIn: boolean; learned: boolean } | null>(null);
  const [pending, start] = useTransition();

  useEffect(() => {
    let live = true;
    grammarLearnedStatus(pointId).then((s) => live && setState(s)).catch(() => live && setState({ loggedIn: false, learned: false }));
    return () => { live = false; };
  }, [pointId, learnedSignal]);

  if (!state?.loggedIn) return null;
  const toggle = () =>
    start(async () => {
      const r = await setGrammarLearned([pointId], !state.learned);
      if (r.ok) setState({ ...state, learned: !state.learned });
    });
  return (
    <Button size="sm" variant={state.learned ? 'outline' : 'primary'} onClick={toggle} loading={pending} aria-pressed={state.learned}>
      {!pending && state.learned && <Check aria-hidden />} {state.learned ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
    </Button>
  );
}
