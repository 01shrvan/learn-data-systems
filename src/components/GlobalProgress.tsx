import { useEffect, useState } from 'preact/hooks';
import { completionRatio, onProgressChange } from '../lib/progress';

interface Props {
  /** Every trackable step key in the course. */
  keys: string[];
}

const SEGMENTS = 12;

/**
 * Course-wide completion in the header, drawn as a segmented bar rather than a
 * ring — it reads as an instrument gauge, which is the register the rest of the
 * site is in.
 *
 * Renders nothing until the learner has actually started: an empty gauge on a
 * first visit is noise, and it would flash on every load before localStorage is
 * read.
 */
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
