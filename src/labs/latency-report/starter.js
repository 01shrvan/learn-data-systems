/**
 * Lab: the latency report
 *
 * You are given an array of response times in milliseconds. Build the summary
 * an on-call engineer actually needs, and the SLO verdict that follows from it.
 *
 * Implement the four functions below. Nothing here needs to be fast — it needs
 * to be right at the edges.
 */

/**
 * Return the value at the given percentile using the nearest-rank method:
 * sort ascending, then take the element at index ceil(p/100 * n) - 1.
 *
 * @param {number[]} samples  unsorted response times
 * @param {number} p          percentile in (0, 100]
 * @returns {number}
 */
function percentile(samples, p) {
  // TODO
}

/**
 * Return { mean, p50, p95, p99, worst, count }.
 * Do not mutate the caller's array.
 */
function summarise(samples) {
  // TODO
}

/**
 * Share of samples strictly faster than the mean, as a fraction 0..1.
 * This is the number that shows why the mean is a poor summary.
 */
function shareFasterThanMean(samples) {
  // TODO
}

/**
 * An SLO is met when at least `target` percent of requests complete within
 * `thresholdMs`.
 *
 * Return { met, achieved, budgetRemaining } where:
 *   achieved        = percent of requests within the threshold (0..100)
 *   budgetRemaining = fraction of the allowed failures still unspent (0..1),
 *                     clamped to 0 when the SLO is already broken.
 *
 * Example: target 99 allows 1% slow. If 0.4% were slow, 60% of the budget
 * remains, so budgetRemaining is 0.6.
 */
function checkSlo(samples, thresholdMs, target) {
  // TODO
}
