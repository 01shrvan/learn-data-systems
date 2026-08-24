import { useEffect, useState } from 'preact/hooks';
import { getQuizAnswer, saveQuizAnswer } from '../../lib/progress';

interface Choice {
  text: string;
  /** Shown after answering, whether or not this choice was picked. */
  why: string;
}

interface Props {
  /** Stable id — changing it resets everyone's saved answer. */
  id: string;
  question: string;
  choices: Choice[];
  /** 0-based index of the correct choice. */
  answer: number;
}

/**
 * A single check-your-understanding question.
 *
 * Every choice carries its own explanation and all of them are revealed after
 * answering. Someone who guessed right for the wrong reason should still find
 * out why the distractor was tempting.
 */
export default function Quiz({ id, question, choices, answer }: Props) {
  const [picked, setPicked] = useState<number | null>(null);

  useEffect(() => {
    setPicked(getQuizAnswer(id));
  }, [id]);

  const answered = picked !== null;
  const correct = picked === answer;

  const choose = (index: number) => {
    if (answered) return;
    setPicked(index);
    saveQuizAnswer(id, index);
  };

  const stateClass = (index: number) => {
    if (!answered) return 'border-rule bg-plate hover:border-live hover:text-ink';
    if (index === answer) return 'border-pass bg-plate text-ink';
    if (index === picked) return 'border-fail bg-plate text-ink';
    return 'border-rule opacity-55';
  };

  const markerClass = (index: number) => {
    if (!answered) return 'border-rule-strong text-ink-dim';
    if (index === answer) return 'border-pass bg-pass text-stock';
    if (index === picked) return 'border-fail bg-fail text-stock';
    return 'border-rule text-ink-dim';
  };

  return (
    <section class="not-prose my-8 border border-rule-strong p-6" aria-labelledby={`${id}-q`}>
      <p class="spec text-live">Check yourself</p>
      <p id={`${id}-q`} class="mt-3 mb-5 text-step-1 leading-snug text-ink">
        {question}
      </p>

      <ul class="space-y-2.5">
        {choices.map((choice, index) => (
          <li key={choice.text}>
            <button
              type="button"
              onClick={() => choose(index)}
              disabled={answered}
              aria-pressed={index === picked}
              class={`flex w-full items-start gap-3 border p-3 text-left text-step--1 leading-relaxed text-ink-soft transition-colors duration-200 ${stateClass(
                index,
              )} ${answered ? 'cursor-default' : ''}`}
            >
              <span
                class={`spec grid size-5 shrink-0 place-items-center border ${markerClass(index)}`}
                aria-hidden="true"
              >
                {answered
                  ? index === answer
                    ? '✓'
                    : index === picked
                      ? '✕'
                      : ''
                  : String.fromCharCode(65 + index)}
              </span>
              <span>{choice.text}</span>
            </button>

            {answered && (
              <p class="mt-1.5 pl-8 text-step--1 leading-relaxed text-ink-dim">{choice.why}</p>
            )}
          </li>
        ))}
      </ul>

      {answered && (
        <p class="mt-5 flex flex-wrap items-center gap-4 border-t border-rule pt-4">
          <span class={`spec ${correct ? 'text-pass' : 'text-fail'}`}>
            {correct ? 'Correct' : 'Not quite — read the explanations'}
          </span>
          <button
            type="button"
            class="spec text-ink-dim underline decoration-rule-strong underline-offset-4 transition-colors hover:text-ink"
            onClick={() => setPicked(null)}
          >
            try again
          </button>
        </p>
      )}
    </section>
  );
}
