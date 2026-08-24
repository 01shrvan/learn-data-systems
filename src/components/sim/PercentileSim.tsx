import { useMemo, useState } from 'preact/hooks';
import Slider from './Slider';

/**
 * Why the mean is a bad summary of response time, and what tail latency costs
 * once a single page makes several backend calls.
 *
 * Samples come from a seeded PRNG so the numbers are stable across renders —
 * dragging a dial back where it was should show the same figures, otherwise the
 * learner reads the noise as signal.
 */

const SAMPLE_COUNT = 4000;
const BUCKETS = 44;

/** Mulberry32 — small, fast, and good enough for a shaped distribution. */
function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generate(median: number, spread: number, stallRate: number): number[] {
  const rng = makeRng(0x5eed);
  const sigma = spread / 100;
  const out: number[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i += 1) {
    // Box-Muller into a lognormal: response times are right-skewed, never negative.
    const u1 = Math.max(rng(), 1e-9);
    const u2 = rng();
    const normal = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    let value = median * Math.exp(sigma * normal);
    // A slice of requests hit a stalled collector, a cold cache, or a retry.
    if (rng() * 100 < stallRate) value *= 4 + rng() * 20;
    out.push(value);
  }
  return out.sort((a, b) => a - b);
}

function percentile(sorted: number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[index];
}

const ms = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.round(value)} ms`;

export default function PercentileSim() {
  const [median, setMedian] = useState(120);
  const [spread, setSpread] = useState(45);
  const [stallRate, setStallRate] = useState(2);
  const [fanout, setFanout] = useState(6);

  const stats = useMemo(() => {
    const samples = generate(median, spread, stallRate);
    const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;

    // Probability that a page needing `fanout` independent calls waits on at
    // least one call in its service's slowest 1%. This is the whole argument
    // for caring about the tail rather than the average.
    const anySlow = 1 - Math.pow(0.99, fanout);

    // Histogram over a log scale, because the tail is the interesting part.
    const min = samples[0];
    const max = samples[samples.length - 1];
    const logMin = Math.log(min);
    const logSpan = Math.log(max) - logMin || 1;

    const buckets = new Array(BUCKETS).fill(0);
    for (const value of samples) {
      const t = (Math.log(value) - logMin) / logSpan;
      buckets[Math.min(BUCKETS - 1, Math.max(0, Math.floor(t * BUCKETS)))] += 1;
    }
    const peak = Math.max(...buckets);
    const positionOf = (value: number) => ((Math.log(value) - logMin) / logSpan) * 100;

    return {
      mean,
      p50: percentile(samples, 50),
      p95: percentile(samples, 95),
      p99: percentile(samples, 99),
      p999: percentile(samples, 99.9),
      max,
      anySlow,
      buckets,
      peak,
      positionOf,
      // Share of requests faster than the mean — the punchline.
      belowMean: samples.filter((value) => value < mean).length / samples.length,
    };
  }, [median, spread, stallRate, fanout]);

  const readouts: { label: string; value: string; hero?: boolean }[] = [
    { label: 'mean', value: ms(stats.mean) },
    { label: 'p50', value: ms(stats.p50) },
    { label: 'p95', value: ms(stats.p95) },
    { label: 'p99', value: ms(stats.p99), hero: true },
    { label: 'p99.9', value: ms(stats.p999) },
    { label: 'worst', value: ms(stats.max) },
  ];

  return (
    <div class="not-prose my-8 grid border border-rule-strong lg:grid-cols-[17rem_minmax(0,1fr)]">
      <div class="space-y-6 border-b border-rule bg-plate p-6 lg:border-b-0 lg:border-r">
        <p class="spec text-live">Dials</p>
        <Slider
          label="Typical response"
          value={median}
          min={20}
          max={600}
          step={10}
          display={ms(median)}
          note="What the service does when nothing is in its way."
          onInput={setMedian}
        />
        <Slider
          label="Variability"
          value={spread}
          min={5}
          max={110}
          step={5}
          display={`${spread}%`}
          note="How much requests differ: cache misses, contention, cold paths."
          onInput={setSpread}
        />
        <Slider
          label="Stall rate"
          value={stallRate}
          min={0}
          max={10}
          step={0.5}
          display={`${stallRate}%`}
          note="Requests that hit a pause, a lock, or a retry and take many times longer."
          onInput={setStallRate}
        />
        <Slider
          label="Calls per page"
          value={fanout}
          min={1}
          max={40}
          display={`${fanout}`}
          note="A page is only as fast as its slowest dependency."
          onInput={setFanout}
        />
      </div>

      <div class="min-w-0 space-y-5 p-6">
        <div
          class="relative h-40 border-b border-rule-strong"
          role="img"
          aria-label={`Response time distribution. Median ${ms(stats.p50)}, 99th percentile ${ms(
            stats.p99,
          )}.`}
        >
          <div class="absolute inset-0 flex items-end gap-px">
            {stats.buckets.map((count, index) => (
              <span
                key={index}
                class="min-h-px flex-1 bg-rule-strong"
                style={{ height: `${(count / stats.peak) * 100}%` }}
              />
            ))}
          </div>

          <span
            class="absolute inset-y-0 w-px bg-ink-dim"
            style={{ left: `${stats.positionOf(stats.mean)}%` }}
          >
            <span class="spec absolute -top-0.5 left-1.5 whitespace-nowrap text-ink-dim">mean</span>
          </span>
          <span
            class="absolute inset-y-0 w-px bg-live"
            style={{ left: `${stats.positionOf(stats.p99)}%` }}
          >
            <span class="spec absolute -top-0.5 left-1.5 whitespace-nowrap text-live">p99</span>
          </span>
        </div>

        <p class="spec flex justify-between text-ink-dim">
          <span>fast</span>
          <span>response time · log scale</span>
          <span>slow</span>
        </p>

        <dl class="grid grid-cols-3 gap-px border border-rule bg-rule sm:grid-cols-6">
          {readouts.map((item) => (
            <div key={item.label} class={item.hero ? 'bg-plate-hi p-3' : 'bg-plate p-3'}>
              <dt class="spec text-ink-dim">{item.label}</dt>
              <dd
                class={`mt-1 font-mono text-step--1 tabular-nums ${
                  item.hero ? 'text-live' : 'text-ink'
                }`}
              >
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        <div class="space-y-3 text-step--1 leading-relaxed text-ink-soft">
          <p>
            <strong class="text-ink">{Math.round(stats.belowMean * 100)}%</strong> of requests
            finish faster than the mean. The mean is not a typical request — it is dragged around
            by the slow ones.
          </p>
          <p>
            With <strong class="text-ink">{fanout}</strong> backend calls per page,{' '}
            <strong class="text-live">{(stats.anySlow * 100).toFixed(1)}%</strong> of page loads
            wait on at least one call in its service&rsquo;s slowest 1%. Tail latency at the bottom
            becomes typical latency at the top.
          </p>
        </div>
      </div>
    </div>
  );
}
