import { useEffect, useState } from 'preact/hooks';
import { completionRatio, onProgressChange } from '../lib/progress';

interface Props {
  keys: string[];
}

const SEGMENTS = 12;

export default function GlobalProgress({ keys }: Props) {
  const [ratio, setRatio] = useState<number | null>(null);

  useEffect(() => {
    const sync = () => setRatio(completionRatio(keys));
    sync();
    return onProgressChange(sync);
  }, [keys]);

  if (ratio === null || ratio === 0) return null;

  const percent = Math.round(ratio * 100);
  const lit = Math.round(ratio * SEGMENTS);

  return (
    <a
      href="/learn"
      class="hidden items-center gap-2 sm:flex"
      title={`${percent}% of the course complete`}
    >
      <span class="flex gap-px" aria-hidden="true">
        {Array.from({ length: SEGMENTS }, (_, index) => (
          <span
            key={index}
            class={`h-3 w-0.5 ${index < lit ? 'bg-live' : 'bg-rule-strong'}`}
          />
        ))}
      </span>
      <span class="spec text-ink-dim">{percent}%</span>
    </a>
  );
}
