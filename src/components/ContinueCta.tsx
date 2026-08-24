import { useEffect, useState } from 'preact/hooks';
import { completionRatio, firstIncomplete, onProgressChange } from '../lib/progress';

interface Step {
  key: string;
  title: string;
  href: string;
}

interface Props {
  steps: Step[];
  /** Where a first-time visitor should go. */
  startHref: string;
}

/**
 * Swaps "Start the course" for "Resume: <lesson>" once there is progress to
 * pick up. Renders the start button during SSR and until localStorage has been
 * read, so the CTA is never missing on first paint.
 */
export default function ContinueCta({ steps, startHref }: Props) {
  const [resume, setResume] = useState<Step | null>(null);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    const sync = () => {
      const keys = steps.map((step) => step.key);
      const ratio = completionRatio(keys);
      setPercent(Math.round(ratio * 100));
      const nextKey = firstIncomplete(keys);
      setResume(ratio > 0 && nextKey ? (steps.find((s) => s.key === nextKey) ?? null) : null);
    };
    sync();
    return onProgressChange(sync);
  }, [steps]);

  if (!resume) {
    return (
      <a class="btn btn-live btn-lg" href={startHref}>
        Start the course
        <span aria-hidden="true">&rarr;</span>
      </a>
    );
  }

  return (
    <div class="flex flex-col items-start gap-2">
      <a class="btn btn-live btn-lg" href={resume.href}>
        Resume: {resume.title}
        <span aria-hidden="true">&rarr;</span>
      </a>
      <p class="spec text-ink-dim">{percent}% complete on this device</p>
    </div>
  );
}
