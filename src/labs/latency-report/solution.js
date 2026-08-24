function percentile(samples, p) {
  if (samples.length === 0) throw new Error('percentile of an empty sample set is undefined');
  const sorted = [...samples].sort((a, b) => a - b);
  const rank = Math.ceil((p / 100) * sorted.length);
  // Clamp: p at or below 0 would give index -1, p of exactly 100 gives n.
  const index = Math.min(sorted.length - 1, Math.max(0, rank - 1));
  return sorted[index];
}

function summarise(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const total = sorted.reduce((sum, value) => sum + value, 0);
  return {
    mean: total / sorted.length,
    p50: percentile(sorted, 50),
    p95: percentile(sorted, 95),
    p99: percentile(sorted, 99),
    worst: sorted[sorted.length - 1],
    count: sorted.length,
  };
}

function shareFasterThanMean(samples) {
  const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  return samples.filter((value) => value < mean).length / samples.length;
}

function checkSlo(samples, thresholdMs, target) {
  const within = samples.filter((value) => value <= thresholdMs).length;
  const achieved = (within / samples.length) * 100;

  // The budget is the share of requests allowed to miss the threshold.
  const allowedFailureRate = (100 - target) / 100;
  const actualFailureRate = 1 - within / samples.length;

  const budgetRemaining =
    allowedFailureRate === 0
      ? actualFailureRate === 0
        ? 1
        : 0
      : Math.max(0, 1 - actualFailureRate / allowedFailureRate);

  return { met: achieved >= target, achieved, budgetRemaining };
}
