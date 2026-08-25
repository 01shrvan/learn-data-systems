import { useMemo, useState } from 'preact/hooks';
import Slider from './Slider';

/**
 * LSM-tree against B-tree, on the three amplifications that decide between
 * them.
 *
 * The numbers are a teaching model, not a benchmark — the point is the shape of
 * each curve and where the crossover sits, so a learner can predict which
 * engine suits a workload instead of memorising "LSM is for writes".
 */

interface Engine {
  name: string;
  writeAmp: number;
  readAmp: number;
  spaceAmp: number;
  note: string;
}

function model(writeShare: number, levels: number, fanout: number, bloom: boolean) {
  const readShare = 100 - writeShare;

  // LSM: every record is rewritten once per level it is compacted through.
  const lsmWriteAmp = levels;
  // A point read may probe every level. Bloom filters skip levels that cannot
  // hold the key, leaving roughly one real disk read plus the memtable check.
  const lsmReadAmp = bloom ? 1 + levels * 0.12 : levels * 0.6;
  // Superseded versions live on until compaction reclaims them; a bigger fanout
  // means more sits in the upper levels between merges.
  const lsmSpaceAmp = 1 + fanout / 22;

  // B-tree: a write touches the page and the write-ahead log, plus occasional
  // page splits. It does not grow with data size the way compaction does.
  const btreeWriteAmp = 2.4;
  // A read walks the tree, but the upper levels are cached, so in practice it
  // is close to a single page fetch.
  const btreeReadAmp = 1.05;
  // Pages are deliberately left part-empty so inserts have room.
  const btreeSpaceAmp = 1.35;

  // Weight each engine's cost by how the workload is actually split.
  const lsmCost = (writeShare / 100) * lsmWriteAmp + (readShare / 100) * lsmReadAmp * 3;
  const btreeCost = (writeShare / 100) * btreeWriteAmp + (readShare / 100) * btreeReadAmp * 3;

  const engines: Engine[] = [
    {
      name: 'LSM-tree',
      writeAmp: lsmWriteAmp,
      readAmp: lsmReadAmp,
      spaceAmp: lsmSpaceAmp,
      note: 'Sequential writes, merged in the background.',
    },
    {
      name: 'B-tree',
      writeAmp: btreeWriteAmp,
      readAmp: btreeReadAmp,
      spaceAmp: btreeSpaceAmp,
      note: 'Update in place, one authoritative page per key.',
    },
  ];

  const margin = Math.abs(lsmCost - btreeCost) / Math.max(lsmCost, btreeCost);

  return {
    engines,
    lsmCost,
    btreeCost,
    winner: margin < 0.08 ? null : lsmCost < btreeCost ? 'LSM-tree' : 'B-tree',
    readShare,
  };
}

export default function StorageEngineSim() {
  const [writeShare, setWriteShare] = useState(50);
  const [levels, setLevels] = useState(6);
  const [fanout, setFanout] = useState(10);
  const [bloom, setBloom] = useState(true);

  const result = useMemo(
    () => model(writeShare, levels, fanout, bloom),
    [writeShare, levels, fanout, bloom],
  );

  const rows: { key: keyof Pick<Engine, 'writeAmp' | 'readAmp' | 'spaceAmp'>; label: string; caption: string }[] = [
    {
      key: 'writeAmp',
      label: 'Write amplification',
      caption: 'bytes written to disk per byte of data',
    },
    {
      key: 'readAmp',
      label: 'Read amplification',
      caption: 'disk reads per point lookup',
    },
    {
      key: 'spaceAmp',
      label: 'Space amplification',
      caption: 'bytes stored per byte of live data',
    },
  ];

  const worst = (key: 'writeAmp' | 'readAmp' | 'spaceAmp') =>
    Math.max(...result.engines.map((engine) => engine[key]));

  return (
    <div class="not-prose my-8 grid border border-rule-strong lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div class="space-y-6 border-b border-rule bg-plate p-6 lg:border-b-0 lg:border-r">
        <p class="spec text-live">Workload</p>

        <Slider
          label="Writes"
          value={writeShare}
          min={0}
          max={100}
          step={5}
          display={`${writeShare}% / ${result.readShare}% reads`}
          note="How the operations actually split. Most OLTP sits well to the read side."
          onInput={setWriteShare}
        />
        <Slider
          label="LSM levels"
          value={levels}
          min={2}
          max={10}
          display={String(levels)}
          note="More levels holds more data, and rewrites each record once more on its way down."
          onInput={setLevels}
        />
        <Slider
          label="Size ratio"
          value={fanout}
          min={2}
          max={20}
          display={`${fanout}×`}
          note="How much bigger each level is than the one above. Larger means rarer, heavier merges."
          onInput={setFanout}
        />

        <label class="flex cursor-pointer items-center gap-3 border-t border-rule pt-5">
          <input
            type="checkbox"
            checked={bloom}
            onChange={(event) => setBloom(event.currentTarget.checked)}
            class="size-4 accent-live"
          />
          <span class="text-step--1 text-ink">
            Bloom filters
            <span class="mt-1 block text-[0.75rem] leading-snug text-ink-dim">
              Skip levels that provably cannot hold the key.
            </span>
          </span>
        </label>
      </div>

      <div class="min-w-0 space-y-6 p-6">
        {rows.map((row) => (
          <div key={row.key}>
            <div class="mb-2 flex flex-wrap items-baseline justify-between gap-x-4">
              <span class="text-step--1 font-medium text-ink">{row.label}</span>
              <span class="spec text-ink-dim">{row.caption}</span>
            </div>

            <div class="space-y-1.5">
              {result.engines.map((engine) => {
                const value = engine[row.key];
                const share = (value / worst(row.key)) * 100;
                const best = value === Math.min(...result.engines.map((e) => e[row.key]));
                return (
                  <div key={engine.name} class="flex items-center gap-3">
                    <span class="spec w-20 shrink-0 text-ink-dim">
                      {engine.name === 'LSM-tree' ? 'lsm' : 'btree'}
                    </span>
                    <div class="h-4 flex-1 border border-rule bg-stock">
                      <div
                        class={`h-full ${best ? 'bg-live/30 border-r border-live' : 'bg-ink-dim/20 border-r border-rule-strong'}`}
                        style={{ width: `${Math.max(2, share)}%` }}
                      />
                    </div>
                    <span
                      class={`spec w-12 shrink-0 text-right ${best ? 'text-live' : 'text-ink-dim'}`}
                    >
                      {value.toFixed(2)}×
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div
          class={`border p-4 ${result.winner ? 'border-live' : 'border-rule-strong'}`}
        >
          <p class={`spec ${result.winner ? 'text-live' : 'text-ink'}`}>
            {result.winner ? `${result.winner} suits this workload` : 'Close enough to call it a tie'}
          </p>
          <p class="mt-2 text-step--1 leading-relaxed text-ink-soft">
            {result.winner === 'LSM-tree' &&
              'Writes dominate enough that turning them into sequential appends pays for the compaction work and the extra read probes.'}
            {result.winner === 'B-tree' &&
              'Reads dominate. One authoritative page per key beats probing several levels, and the write path never has to catch up on merges.'}
            {!result.winner &&
              'Neither wins on these numbers. Decide on the things this model does not capture: transactional guarantees, predictable latency, or the operational cost of tuning compaction.'}
          </p>
        </div>

        <p class="text-step--1 leading-relaxed text-ink-soft">
          Turn Bloom filters off and watch LSM read amplification climb with every level — that
          one checkbox is why LSM engines are usable for point lookups at all. Push writes to 100%
          and the ordering flips, which is the entire argument in one drag.
        </p>
      </div>
    </div>
  );
}
