import { useEffect, useState } from 'preact/hooks';
import { completionRatio, onProgressChange } from '../lib/progress';

interface Props {
  /** Every trackable step key in the course. */
  keys: string[];
}

/**
 * Course-wide completion, shown in the header.
 *
 * Renders nothing until the learner has actually started: an empty progress
 * ring on a first visit is noise, and it would also flash on every page load
 * before localStorage is read.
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
  const circumference = 2 * Math.PI * 7;

  return (
    <a class="global-progress" href="/learn" title={`${percent}% of the course complete`}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill="none" stroke="var(--hairline-strong)" stroke-width="2" />
        <circle
          cx="9"
          cy="9"
          r="7"
          fill="none"
          stroke="var(--accent)"
          stroke-width="2"
          stroke-linecap="round"
          stroke-dasharray={circumference}
          stroke-dashoffset={circumference * (1 - ratio)}
          transform="rotate(-90 9 9)"
        />
      </svg>
      <span>{percent}%</span>
    </a>
  );
}
