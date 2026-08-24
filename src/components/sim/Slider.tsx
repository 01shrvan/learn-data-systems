import type { JSX } from 'preact';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** Rendered next to the label, e.g. `120 ms`. */
  display: string;
  /** One line explaining what moving this dial means physically. */
  note?: string;
  onInput: (value: number) => void;
}

/** Shared control for every simulator, so they all read and behave the same. */
export default function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  display,
  note,
  onInput,
}: Props) {
  const id = `slider-${label.replace(/\W+/g, '-').toLowerCase()}`;
  const handle = (event: JSX.TargetedEvent<HTMLInputElement>) =>
    onInput(Number(event.currentTarget.value));

  return (
    <div class="slider">
      <div class="slider__head">
        <label class="slider__label" for={id}>
          {label}
        </label>
        <output class="slider__value" for={id}>
          {display}
        </output>
      </div>
      <input
        id={id}
        class="slider__input"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={handle}
      />
      {note && <p class="slider__note">{note}</p>}
    </div>
  );
}
