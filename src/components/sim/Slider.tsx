import type { JSX } from 'preact';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;

  display: string;

  note?: string;
  onInput: (value: number) => void;
}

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
  const id = `dial-${label.replace(/\W+/g, '-').toLowerCase()}`;
  const handle = (event: JSX.TargetedEvent<HTMLInputElement>) =>
    onInput(Number(event.currentTarget.value));

  return (
    <div>
      <div class="mb-2 flex items-baseline justify-between gap-3">
        <label for={id} class="text-step--1 font-medium text-ink">
          {label}
        </label>
        <output for={id} class="spec whitespace-nowrap text-live">
          {display}
        </output>
      </div>

      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onInput={handle}
        class="dial w-full"
      />

      {note && <p class="mt-2 text-[0.75rem] leading-snug text-ink-dim">{note}</p>}
    </div>
  );
}
