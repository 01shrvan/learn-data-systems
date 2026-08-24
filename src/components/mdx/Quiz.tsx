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
 * Every choice carries its own explanation, and all of them are revealed after
 * answering. A learner who guessed right for the wrong reason should still
 * find out why the distractor was tempting.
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

  return (
    <section class="quiz" data-answered={answered} aria-labelledby={`${id}-q`}>
      <p class="quiz__eyebrow eyebrow">Check yourself</p>
      <p class="quiz__question" id={`${id}-q`}>
        {question}
      </p>

      <ul class="quiz__choices" role="list">
        {choices.map((choice, index) => {
          const isAnswer = index === answer;
          const isPicked = index === picked;
          const state = !answered ? '' : isAnswer ? 'is-correct' : isPicked ? 'is-wrong' : 'is-muted';
          return (
            <li key={choice.text}>
              <button
                type="button"
                class={`quiz__choice ${state}`}
                onClick={() => choose(index)}
                disabled={answered}
                aria-pressed={isPicked}
              >
                <span class="quiz__marker" aria-hidden="true">
                  {answered ? (isAnswer ? '✓' : isPicked ? '✕' : '') : String.fromCharCode(65 + index)}
                </span>
                <span class="quiz__text">{choice.text}</span>
              </button>
              {answered && (
                <p class="quiz__why">
                  {choice.why}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      {answered && (
        <p class={`quiz__verdict ${correct ? 'is-correct' : 'is-wrong'}`}>
          {correct ? 'Correct.' : 'Not quite — read the explanations above.'}
          <button type="button" class="linkish" onClick={() => setPicked(null)}>
            Try again
          </button>
        </p>
      )}
    </section>
  );
}
