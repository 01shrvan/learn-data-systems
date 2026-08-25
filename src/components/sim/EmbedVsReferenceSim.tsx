import { useMemo, useState } from 'preact/hooks';
import Slider from './Slider';

/**
 * Embed the related data, or reference it?
 *
 * The trade is legible once you put numbers on it: embedding buys a single read
 * and pays for it on every edit of the shared thing, multiplied by how many
 * copies exist. Referencing inverts that. The dials let a learner find the
 * crossover rather than being told a rule of thumb.
 */

interface Verdict {
  label: string;
  detail: string;
  tone: 'embed' | 'reference' | 'close';
}

function decide(embedCost: number, referenceCost: number, copies: number): Verdict {
  const ratio = embedCost / referenceCost;

  if (ratio > 1.6) {
    return {
      label: 'Reference it',
      detail:
        'Edits to the shared entity dominate. Keeping one copy and joining on read costs far less than rewriting every embedded duplicate.',
      tone: 'reference',
    };
  }
  if (ratio < 0.625) {
    return {
      label: 'Embed it',
      detail:
        'Reads dominate and the shared entity barely changes. One document fetch beats a join, and the duplication rarely has to be reconciled.',
      tone: 'embed',
    };
  }
  return {
    label: 'Too close to call on cost alone',
    detail:
      copies > 500
        ? 'Costs are comparable, so decide on correctness: with this many copies, a partial update failure leaves visible disagreement between documents.'
        : 'Costs are comparable. Decide on which direction your queries run and how much you mind stale copies.',
    tone: 'close',
  };
}

export default function EmbedVsReferenceSim() {
  const [reads, setReads] = useState(1000);
  const [entityEdits, setEntityEdits] = useState(5);
  const [copies, setCopies] = useState(200);

  const model = useMemo(() => {
    // Embedded: a read touches one document. An edit of the shared entity must
    // rewrite every document holding a copy of it.
    const embedReadOps = reads * 1;
    const embedWriteOps = entityEdits * copies;
    const embedCost = embedReadOps + embedWriteOps;

    // Referenced: a read touches the document plus the referenced entity. An
    // edit touches exactly one row, however many documents point at it.
    const referenceReadOps = reads * 2;
    const referenceWriteOps = entityEdits * 1;
    const referenceCost = referenceReadOps + referenceWriteOps;

    const max = Math.max(embedCost, referenceCost, 1);

    return {
      embedReadOps,
      embedWriteOps,
      embedCost,
      referenceReadOps,
      referenceWriteOps,
      referenceCost,
      embedShare: (embedCost / max) * 100,
      referenceShare: (referenceCost / max) * 100,
      verdict: decide(embedCost, referenceCost, copies),
    };
  }, [reads, entityEdits, copies]);

  const compact = (value: number) =>
    value >= 1_000_000
      ? `${(value / 1_000_000).toFixed(1)}M`
      : value >= 1000
        ? `${(value / 1000).toFixed(1)}k`
        : String(Math.round(value));

  const toneClass =
    model.verdict.tone === 'close'
      ? 'border-rule-strong text-ink'
      : 'border-live text-live';

  return (
    <div class="not-prose my-8 grid border border-rule-strong lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div class="space-y-6 border-b border-rule bg-plate p-6 lg:border-b-0 lg:border-r">
        <p class="spec text-live">Dials</p>
        <Slider
          label="Reads per hour"
          value={reads}
          min={10}
          max={5000}
          step={10}
          display={compact(reads)}
          note="How often something fetches a document that includes the shared entity."
          onInput={setReads}
        />
        <Slider
          label="Edits per hour"
          value={entityEdits}
          min={0}
          max={200}
          display={compact(entityEdits)}
          note="How often the shared entity itself changes — a company renames, a tag is recoloured."
          onInput={setEntityEdits}
        />
        <Slider
          label="Documents holding a copy"
          value={copies}
          min={1}
          max={5000}
          step={10}
          display={compact(copies)}
          note="How many documents would embed their own copy of that entity."
          onInput={setCopies}
        />
      </div>

      <div class="min-w-0 space-y-5 p-6">
        <div class="space-y-4">
          {[
            {
              name: 'Embed a copy',
              share: model.embedShare,
              total: model.embedCost,
              reads: model.embedReadOps,
              writes: model.embedWriteOps,
              readNote: '1 op per read',
              writeNote: `${compact(copies)} ops per edit`,
            },
            {
              name: 'Reference by id',
              share: model.referenceShare,
              total: model.referenceCost,
              reads: model.referenceReadOps,
              writes: model.referenceWriteOps,
              readNote: '2 ops per read',
              writeNote: '1 op per edit',
            },
          ].map((row) => (
            <div key={row.name}>
              <div class="mb-1.5 flex items-baseline justify-between gap-4">
                <span class="text-step--1 font-medium text-ink">{row.name}</span>
                <span class="spec text-ink-dim">{compact(row.total)} ops/hr</span>
              </div>
              <div class="h-6 w-full border border-rule bg-stock">
                <div
                  class="h-full bg-live/25 border-r border-live"
                  style={{ width: `${Math.max(1, row.share)}%` }}
                />
              </div>
              <p class="spec mt-1.5 flex flex-wrap gap-x-4 text-ink-dim">
                <span>
                  read {compact(row.reads)} · {row.readNote}
                </span>
                <span>
                  write {compact(row.writes)} · {row.writeNote}
                </span>
              </p>
            </div>
          ))}
        </div>

        <div class={`border p-4 ${toneClass}`}>
          <p class="spec">{model.verdict.label}</p>
          <p class="mt-2 text-step--1 leading-relaxed text-ink-soft">{model.verdict.detail}</p>
        </div>

        <p class="text-step--1 leading-relaxed text-ink-soft">
          The op counts are a deliberate simplification — a real join is not exactly two reads,
          and a bulk update is cheaper than{' '}
          <span class="font-medium text-ink">{compact(copies)}</span> separate writes. The shape of
          the trade is what matters: embedding multiplies the cost of change by the number of
          copies, and referencing multiplies the cost of reading by the number of hops.
        </p>
      </div>
    </div>
  );
}
