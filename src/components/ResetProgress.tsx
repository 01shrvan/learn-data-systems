import { useEffect, useState } from 'preact/hooks';
import { getCompleted, onProgressChange, resetAll } from '../lib/progress';

/** Escape hatch in the footer. Hidden until there is something to clear. */
export default function ResetProgress() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const sync = () => setCount(Object.keys(getCompleted()).length);
    sync();
    return onProgressChange(sync);
  }, []);

  if (count === 0) return null;

  return (
    <button
      type="button"
      class="spec text-ink-dim underline decoration-rule-strong underline-offset-4 transition-colors duration-200 hover:text-fail"
      onClick={() => {
        if (
          window.confirm(`Clear all ${count} completed items and saved lab code on this device?`)
        ) {
          resetAll();
        }
      }}
    >
      Reset progress ({count})
    </button>
  );
}
