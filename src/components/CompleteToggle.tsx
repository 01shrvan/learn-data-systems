import { useEffect, useState } from 'preact/hooks';
import { isComplete, onProgressChange, toggleComplete } from '../lib/progress';

interface Props {
  progressKey: string;
  /** Where to send the learner once they mark this done. */
  nextHref?: string;
}

/**
 * The end-of-lesson control. Marking complete and moving on is one action for a
 * learner, so it is one button — with an undo once set, because a mis-click on
 * a progress tracker is annoying to recover from.
 */
export default function CompleteToggle({ progressKey, nextHref }: Props) {
  const [done, setDone] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const sync = () => setDone(isComplete(progressKey));
    sync();
    setReady(true);
    return onProgressChange(sync);
  }, [progressKey]);

  const markAndGo = () => {
    if (!isComplete(progressKey)) toggleComplete(progressKey);
    if (nextHref) window.location.href = nextHref;
  };

  return (
    <section
      class={`ticked mt-12 flex flex-wrap items-center justify-between gap-5 border p-6 ${
        done ? 'border-pass' : 'border-rule bg-plate'
      }`}
    >
      {done ? (
        <>
          <p class="flex items-center gap-3 text-step--1">
            <span class="spec border border-pass px-1.5 py-0.5 text-pass">complete</span>
            <button
              type="button"
              class="spec text-ink-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-ink"
              onClick={() => toggleComplete(progressKey)}
            >
              undo
            </button>
          </p>
          {nextHref && (
            <a class="btn btn-live" href={nextHref}>
              Next
              <span aria-hidden="true">&rarr;</span>
            </a>
          )}
        </>
      ) : (
        <>
          <p class="text-step--1 text-ink-soft">Finished this one?</p>
          <div class="flex flex-wrap items-center gap-4">
            <button type="button" class="btn btn-live" onClick={markAndGo} disabled={!ready}>
              {nextHref ? 'Complete and continue' : 'Mark complete'}
              {nextHref && <span aria-hidden="true">&rarr;</span>}
            </button>
            {nextHref && (
              <a
                class="spec text-ink-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-ink"
                href={nextHref}
              >
                skip for now
              </a>
            )}
          </div>
        </>
      )}
    </section>
  );
}
