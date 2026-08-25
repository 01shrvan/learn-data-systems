import { useMemo, useState } from 'preact/hooks';

/**
 * What breaks when a new writer talks to an old reader, and vice versa.
 *
 * Rolling upgrades mean both directions run at once for the length of a deploy,
 * so the matrix — not a single arrow — is the thing to reason about. Each change
 * is evaluated against the rules of the encoding, and the verdict names the
 * mechanism rather than just colouring a cell.
 */

type Change =
  | 'add-optional'
  | 'add-required'
  | 'remove-optional'
  | 'remove-required'
  | 'rename'
  | 'change-type';

type Encoding = 'json' | 'tagged';

interface Verdict {
  ok: boolean;
  why: string;
}

const CHANGES: { id: Change; label: string; blurb: string }[] = [
  {
    id: 'add-optional',
    label: 'Add an optional field',
    blurb: 'New field with a default, old writers simply omit it.',
  },
  {
    id: 'add-required',
    label: 'Add a required field',
    blurb: 'New field with no default; readers must find a value.',
  },
  {
    id: 'remove-optional',
    label: 'Remove an optional field',
    blurb: 'Drop a field nobody was obliged to send.',
  },
  {
    id: 'remove-required',
    label: 'Remove a required field',
    blurb: 'Drop a field the other side insists on.',
  },
  { id: 'rename', label: 'Rename a field', blurb: 'Same data, different name.' },
  {
    id: 'change-type',
    label: 'Change a field type',
    blurb: 'string becomes int, or an int gets wider.',
  },
];

/** New code writes, old code reads. Survives an upgrade in progress. */
function backward(change: Change, encoding: Encoding): Verdict {
  switch (change) {
    case 'add-optional':
      return {
        ok: true,
        why:
          encoding === 'tagged'
            ? 'The old reader meets an unknown tag, uses the length prefix to skip it, and carries on.'
            : 'The old reader ignores the unrecognised key. Safe as long as it does not validate strictly.',
      };
    case 'add-required':
      return {
        ok: true,
        why: 'The old reader never knew to require it, so an extra field is harmless in this direction.',
      };
    case 'remove-optional':
      return { ok: true, why: 'The old reader treated it as optional and falls back to its default.' };
    case 'remove-required':
      return {
        ok: false,
        why: 'The old reader requires a field the new writer no longer sends. It fails on data written after the deploy.',
      };
    case 'rename':
      return {
        ok: false,
        why:
          encoding === 'tagged'
            ? 'Renaming the field but keeping its tag is safe — but changing the tag makes the old reader miss the value entirely and see a field it does not know.'
            : 'The old reader looks for the old key, does not find it, and reads null or throws.',
      };
    case 'change-type':
      return {
        ok: false,
        why: 'The old reader parses the bytes with the old type. Widening may survive; changing the kind loses or corrupts the value.',
      };
  }
}

/** Old code writes, new code reads. Needed for data already on disk. */
function forward(change: Change, encoding: Encoding): Verdict {
  switch (change) {
    case 'add-optional':
      return { ok: true, why: 'The new reader finds the field missing and applies its default.' };
    case 'add-required':
      return {
        ok: false,
        why: 'Old writers never sent it and there is no default, so the new reader has nothing to fall back on. This is the classic broken deploy.',
      };
    case 'remove-optional':
      return { ok: true, why: 'The new reader no longer cares about the field and ignores it.' };
    case 'remove-required':
      return {
        ok: true,
        why: 'The new reader has stopped requiring it; an old writer still sending it is merely redundant.',
      };
    case 'rename':
      return {
        ok: false,
        why:
          encoding === 'tagged'
            ? 'Only safe if the tag stayed the same — the tag is the identity, the name is a label for humans.'
            : 'The new reader looks for the new key in data that carries the old one.',
      };
    case 'change-type':
      return {
        ok: false,
        why: 'The new reader applies the new type to bytes written under the old one.',
      };
  }
}

export default function SchemaEvolutionSim() {
  const [change, setChange] = useState<Change>('add-required');
  const [encoding, setEncoding] = useState<Encoding>('tagged');

  const result = useMemo(
    () => ({
      backward: backward(change, encoding),
      forward: forward(change, encoding),
    }),
    [change, encoding],
  );

  const bothOk = result.backward.ok && result.forward.ok;
  const selected = CHANGES.find((item) => item.id === change)!;

  return (
    <div class="not-prose my-8 grid border border-rule-strong lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div class="space-y-6 border-b border-rule bg-plate p-6 lg:border-b-0 lg:border-r">
        <div>
          <p class="spec mb-3 text-live">The change</p>
          <div class="space-y-1.5">
            {CHANGES.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setChange(item.id)}
                class={`w-full border p-2.5 text-left text-step--1 leading-snug transition-colors duration-200 ${
                  change === item.id
                    ? 'border-live text-live'
                    : 'border-rule text-ink-soft hover:border-rule-strong hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div class="border-t border-rule pt-5">
          <p class="spec mb-3 text-live">The encoding</p>
          <div class="grid grid-cols-2 gap-1.5">
            {(
              [
                ['json', 'JSON'],
                ['tagged', 'Tagged binary'],
              ] as [Encoding, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setEncoding(id)}
                class={`spec border p-2 transition-colors duration-200 ${
                  encoding === id
                    ? 'border-live text-live'
                    : 'border-rule text-ink-dim hover:border-rule-strong hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p class="mt-3 text-[0.75rem] leading-snug text-ink-dim">
            {encoding === 'tagged'
              ? 'Fields identified by a numeric tag and length-prefixed, so unknown fields can be skipped byte-exactly.'
              : 'Fields identified by name, with no length information, so a reader must understand the structure to walk it.'}
          </p>
        </div>
      </div>

      <div class="min-w-0 space-y-5 p-6">
        <div>
          <p class="text-step-1 text-ink">{selected.label}</p>
          <p class="mt-1.5 text-step--1 text-ink-soft">{selected.blurb}</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          {[
            {
              title: 'Backward compatible',
              subtitle: 'new writer → old reader',
              verdict: result.backward,
            },
            {
              title: 'Forward compatible',
              subtitle: 'old writer → new reader',
              verdict: result.forward,
            },
          ].map((panel) => (
            <div
              key={panel.title}
              class={`border p-4 ${panel.verdict.ok ? 'border-pass' : 'border-fail'}`}
            >
              <div class="flex items-baseline justify-between gap-3">
                <p class="text-step--1 font-medium text-ink">{panel.title}</p>
                <span class={`spec ${panel.verdict.ok ? 'text-pass' : 'text-fail'}`}>
                  {panel.verdict.ok ? 'safe' : 'breaks'}
                </span>
              </div>
              <p class="spec mt-1 text-ink-dim">{panel.subtitle}</p>
              <p class="mt-3 text-step--1 leading-relaxed text-ink-soft">{panel.verdict.why}</p>
            </div>
          ))}
        </div>

        <div class={`border p-4 ${bothOk ? 'border-live' : 'border-rule-strong'}`}>
          <p class={`spec ${bothOk ? 'text-live' : 'text-ink'}`}>
            {bothOk ? 'Safe to deploy in one step' : 'Needs a multi-step rollout'}
          </p>
          <p class="mt-2 text-step--1 leading-relaxed text-ink-soft">
            {bothOk
              ? 'Both directions hold, so old and new code can run side by side for the length of the deploy without either side seeing data it cannot handle.'
              : 'One direction fails, so during a rolling deploy some instance will meet data it cannot handle. Split it: ship a version that tolerates both shapes, migrate the data, then ship the version that assumes the new shape.'}
          </p>
        </div>
      </div>
    </div>
  );
}
