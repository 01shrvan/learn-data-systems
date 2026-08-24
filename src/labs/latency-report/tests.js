// Deterministic fixture: 100 samples, 96 fast and 4 slow. Chosen so the mean
// sits well above the median and the SLO arithmetic has exact answers.
const fast = Array.from({ length: 96 }, (_, i) => 100 + (i % 8));
const slow = [1500, 1800, 2400, 5000];
const mixed = [...fast, ...slow];

test('percentile returns the smallest value at p just above 0', () => {
  assert.equal(percentile([50, 10, 30, 20, 40], 1), 10);
});

test('percentile returns the largest value at p100', () => {
  assert.equal(percentile([50, 10, 30, 20, 40], 100), 50);
});

test('percentile uses nearest rank, not interpolation', () => {
  // n = 5, p50 -> ceil(0.5 * 5) = 3 -> index 2 -> the third smallest.
  assert.equal(percentile([10, 20, 30, 40, 50], 50), 30);
}, {
  hint: 'Nearest rank means ceil(p/100 * n) then subtract 1 for the index. No averaging of neighbours.',
});

test('percentile does not depend on input order', () => {
  const shuffled = [40, 10, 50, 30, 20];
  assert.equal(percentile(shuffled, 80), 40);
});

test('percentile does not mutate the caller array', () => {
  const input = [5, 3, 1, 4, 2];
  percentile(input, 50);
  assert.deepEqual(input, [5, 3, 1, 4, 2]);
}, {
  hint: 'Array.prototype.sort() sorts in place. Copy first: [...samples].sort(...).',
});

test('percentile sorts numerically, not as strings', () => {
  // The classic trap: default sort makes this [100, 25, 9] and returns 100.
  assert.equal(percentile([9, 100, 25], 1), 9);
}, {
  hint: 'sort() compares as strings by default, so 100 sorts before 9. Pass (a, b) => a - b.',
});

test('summarise reports the right count and worst case', () => {
  const report = summarise(mixed);
  assert.equal(report.count, 100);
  assert.equal(report.worst, 5000);
});

test('summarise separates a skewed mean from the median', () => {
  const report = summarise(mixed);
  // Four slow samples drag the mean above every ordinary request.
  assert.ok(report.mean > report.p50 + 50, 'mean should sit far above the median');
  assert.ok(report.p50 < 110, 'median should still describe a typical fast request');
}, {
  hint: 'If mean and p50 come out equal, the mean is probably being computed from the sorted-and-truncated set rather than every sample.',
});

test('summarise leaves the input untouched', () => {
  const input = [300, 100, 200];
  summarise(input);
  assert.deepEqual(input, [300, 100, 200]);
});

test('shareFasterThanMean shows most requests beat the average', () => {
  const share = shareFasterThanMean(mixed);
  assert.ok(share > 0.9, `expected over 90% below the mean, got ${(share * 100).toFixed(1)}%`);
}, {
  hint: 'Count samples strictly less than the mean, then divide by the total number of samples.',
});

test('shareFasterThanMean is 0 when every sample is identical', () => {
  // Nothing is strictly faster than the mean when the spread is zero.
  assert.equal(shareFasterThanMean([200, 200, 200, 200]), 0);
});

test('checkSlo passes when enough requests are inside the threshold', () => {
  const result = checkSlo(mixed, 1000, 95);
  assert.equal(result.met, true);
  assert.close(result.achieved, 96, 1e-9);
});

test('checkSlo fails when too many requests are slow', () => {
  const result = checkSlo(mixed, 1000, 99);
  assert.equal(result.met, false);
});

test('checkSlo reports the unspent share of the error budget', () => {
  // 96 of 100 within threshold -> 4% slow. A 95% target allows 5% slow,
  // so one fifth of the budget is still unspent.
  const result = checkSlo(mixed, 1000, 95);
  assert.close(result.budgetRemaining, 0.2, 1e-9);
}, {
  hint: 'budgetRemaining = 1 - (actual failure rate / allowed failure rate), where allowed = (100 - target) / 100.',
});

test('checkSlo clamps a blown budget to zero rather than going negative', () => {
  const result = checkSlo(mixed, 1000, 99);
  assert.equal(result.budgetRemaining, 0);
}, {
  hint: 'A team that has spent 4x its budget has 0 left, not -3. Clamp with Math.max(0, ...).',
});

test('checkSlo handles a perfect run against a 100% target', () => {
  const result = checkSlo([10, 20, 30], 100, 100);
  assert.equal(result.met, true);
  assert.equal(result.budgetRemaining, 1);
}, {
  hint: 'A 100% target allows zero failures, so the usual division is by zero. Handle that case explicitly.',
});
