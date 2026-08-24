import { useEffect, useState } from 'preact/hooks';
import { isComplete, onProgressChange, toggleComplete } from '../lib/progress';

interface Props {
  progressKey: string;
  /** Where to send the learner once they mark this done. */
  nextHref?: string;
  nextLabel?: string;
}

/**
 * The end-of-lesson control. Marking complete and moving on is one action for
 * a learner, so it is one button here — with an undo affordance once set,
 * because mis-clicks on a progress tracker are annoying to recover from.
 */
export default function CompleteToggle({ progressKey, nextHref, nextLabel }: Props) {
  const [done, setDone] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const sync = () => setDone(isComplete(progressKey));
    sync();
    setHydrated(true);
    return onProgressChange(sync);
  }, [progressKey]);

  const markAndGo = () => {
    if (!isComplete(progressKey)) toggleComplete(progressKey);
    if (nextHref) window.location.href = nextHref;
  };

  return (
    <div class="finish" data-done={done}>
      {done ? (
        <>
          <p class="finish__state">
            <span class="finish__tick" aria-hidden="true">
              ✓
            </span>
            Marked complete.
            <button type="button" class="linkish" onClick={() => toggleComplete(progressKey)}>
              Undo
            </button>
          </p>
          {nextHref && (
            <a class="btn btn--primary" href={nextHref}>
              {nextLabel ?? 'Next'} →
            </a>
          )}
        </>
      ) : (
        <>
          <p class="finish__prompt">Finished this one?</p>
          <div class="finish__actions">
            <button
              type="button"
              class="btn btn--primary"
              onClick={markAndGo}
              disabled={!hydrated}
            >
              {nextHref ? `Complete and continue` : 'Mark complete'}
              {nextHref ? ' →' : ''}
            </button>
            {nextHref && (
              <a class="linkish" href={nextHref}>
                Skip for now
              </a>
            )}
          </div>
        </>
      )}
    </div>
  );
}
