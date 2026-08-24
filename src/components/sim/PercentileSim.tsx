import { useMemo, useState } from 'preact/hooks';
import Slider from './Slider';

/**
 * Why the mean is a bad summary of response time, and what tail latency costs
 * once a single page makes several backend calls.
 *
 * The sample set is generated from a seeded PRNG so the numbers are stable
 * across renders — a learner dragging a slider back to where it was should see
 * the same figures, otherwise they'd read the noise as signal.
 */

const SAMPLE_COUNT = 4000;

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

function generate(median: number, spread: number, spikeRate: number): number[] {
  const rng = makeRng(0x5eed);
  const sigma = spread / 100;
  const out: number[] = [];
  for (let i = 0; i < SAMPLE_COUNT; i += 1) {
    // Box-Muller into a lognormal: response times are right-skewed, never negative.
    const u1 = Math.max(rng(), 1e-9);
    const u2 = rng();
    const normal = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    let value = median * Math.exp(sigma * normal);
    // A slice of requests hit a stalled GC, a cold cache, or a retry.
    if (rng() * 100 < spikeRate) value *= 4 + rng() * 20;
    out.push(value);
  }
  return out.sort((a, b) => a - b);
}

function percentile(sorted: number[], p: number): number {
  const index = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[index];
}

const ms = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(2)} s` : `${Math.round(value)} ms`);

export default function PercentileSim() {
  const [median, setMedian] = useState(120);
  const [spread, setSpread] = useState(45);
  const [spikeRate, setSpikeRate] = useState(2);
  const [fanout, setFanout] = useState(6);

  const stats = useMemo(() => {
    const samples = generate(median, spread, spikeRate);
    const mean = samples.reduce((sum, v) => sum + v, 0) / samples.length;
    const p99 = percentile(samples, 99);

    // Probability that a page needing `fanout` independent calls waits on at
    // least one call slower than p99. This is the whole argument for caring
    // about the tail rather than the average.
    const anySlow = 1 - Math.pow(0.99, fanout);

    // Histogram over a log scale, because the tail is the interesting part.
    const min = samples[0];
    const max = samples[samples.length - 1];
    const buckets = new Array(40).fill(0);
    const logMin = Math.log(min);
    const logMax = Math.log(max);
    for (const value of samples) {
      const t = (Math.log(value) - logMin) / (logMax - logMin || 1);
      buckets[Math.min(39, Math.max(0, Math.floor(t * 40)))] += 1;
    }
    const peak = Math.max(...buckets);

    const positionOf = (value: number) =>
      ((Math.log(value) - logMin) / (logMax - logMin || 1)) * 100;

    return {
      mean,
      p50: percentile(samples, 50),
      p95: percentile(samples, 95),
      p99,
      p999: percentile(samples, 99.9),
      max,
      anySlow,
      buckets,
      peak,
      positionOf,
      // Share of requests that finish faster than the mean — the punchline.
      belowMean: samples.filter((v) => v < mean).length / samples.length,
    };
  }, [median, spread, spikeRate, fanout]);

  return (
    <div class="sim">
      <div class="sim__controls">
        <Slider
          label="Typical response time"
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
          note="How much requests differ from each other: cache misses, contention, cold paths."
          onInput={setSpread}
        />
        <Slider
          label="Stall rate"
          value={spikeRate}
          min={0}
          max={10}
          step={0.5}
          display={`${spikeRate}% of requests`}
          note="Requests that hit a GC pause, a lock, or a retry and take many times longer."
          onInput={setSpikeRate}
        />
        <Slider
          label="Backend calls per page"
          value={fanout}
          min={1}
          max={40}
          display={`${fanout} call${fanout === 1 ? '' : 's'}`}
          note="A page is only as fast as its slowest dependency."
          onInput={setFanout}
        />
      </div>

      <div class="sim__stage">
        <div class="histogram" role="img" aria-label={`Response time distribution: median ${ms(stats.p50)}, 99th percentile ${ms(stats.p99)}`}>
          <div class="histogram__bars">
            {stats.buckets.map((count, index) => (
              <span
                key={index}
                class="histogram__bar"
                style={{ height: `${(count / stats.peak) * 100}%` }}
              />
            ))}
          </div>
          <span
            class="histogram__mark histogram__mark--mean"
            style={{ left: `${stats.positionOf(stats.mean)}%` }}
          >
            <span class="histogram__mark-label">mean</span>
          </span>
          <span
            class="histogram__mark histogram__mark--p99"
            style={{ left: `${stats.positionOf(stats.p99)}%` }}
          >
            <span class="histogram__mark-label">p99</span>
          </span>
        </div>
        <p class="sim__axis">
          <span>fast</span>
          <span>response time (log scale)</span>
          <span>slow</span>
        </p>

        <dl class="readout">
          <div><dt>mean</dt><dd>{ms(stats.mean)}</dd></div>
          <div><dt>p50</dt><dd>{ms(stats.p50)}</dd></div>
          <div><dt>p95</dt><dd>{ms(stats.p95)}</dd></div>
          <div class="readout__hero"><dt>p99</dt><dd>{ms(stats.p99)}</dd></div>
          <div><dt>p99.9</dt><dd>{ms(stats.p999)}</dd></div>
          <div><dt>worst seen</dt><dd>{ms(stats.max)}</dd></div>
        </dl>

        <div class="sim__takeaways">
          <p>
            <strong>{Math.round(stats.belowMean * 100)}%</strong> of requests finish faster than the
            mean. The mean is not a typical request — it is dragged around by the slow ones.
          </p>
          <p>
            With <strong>{fanout}</strong> backend calls per page,{' '}
            <strong>{(stats.anySlow * 100).toFixed(1)}%</strong> of page loads wait on at least one
            call in its service&rsquo;s slowest 1%. Tail latency at the bottom becomes typical
            latency at the top.
          </p>
        </div>
      </div>
    </div>
  );
}
