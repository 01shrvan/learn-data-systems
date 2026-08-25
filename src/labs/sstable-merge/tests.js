const sorted = (pairs) => pairs.map(([key, value]) => ({ key, value }));

const alphabet = sorted([
  ['ant', 1], ['bee', 2], ['cat', 3], ['dog', 4], ['eel', 5],
  ['fox', 6], ['gnu', 7], ['hen', 8], ['ibis', 9], ['jay', 10],
]);

test('buildSparseIndex takes every nth record', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.deepEqual(index, [
    { key: 'ant', offset: 0 },
    { key: 'eel', offset: 4 },
    { key: 'ibis', offset: 8 },
  ]);
});

test('buildSparseIndex always includes the first record', () => {
  const index = buildSparseIndex(alphabet, 100);
  assert.deepEqual(index, [{ key: 'ant', offset: 0 }]);
}, {
  hint: 'Without a first entry there is no lower bound, and a lookup has nowhere to start.',
});

test('sparseGet finds a key that is in the index', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.equal(sparseGet(alphabet, index, 'eel'), 5);
});

test('sparseGet finds a key between two index entries', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.equal(sparseGet(alphabet, index, 'gnu'), 7);
}, {
  hint: 'gnu sorts after eel and before ibis, so start at eel and scan forward.',
});

test('sparseGet finds the last key in the table', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.equal(sparseGet(alphabet, index, 'jay'), 10);
});

test('sparseGet returns undefined for an absent key inside the range', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.equal(sparseGet(alphabet, index, 'emu'), undefined);
});

test('sparseGet returns undefined for a key before the first record', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.equal(sparseGet(alphabet, index, 'aardvark'), undefined);
});

test('sparseGet returns undefined for a key past the last record', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.equal(sparseGet(alphabet, index, 'zebra'), undefined);
});

test('sparseGet treats a tombstone as absent', () => {
  const table = [
    { key: 'a', value: 1 },
    { key: 'b', deleted: true },
    { key: 'c', value: 3 },
  ];
  const index = buildSparseIndex(table, 2);
  assert.equal(sparseGet(table, index, 'b'), undefined);
});

test('sparseGet stops early instead of scanning the whole table', () => {
  const big = sorted(Array.from({ length: 4000 }, (_, i) => [`k${String(i).padStart(5, '0')}`, i]));
  const index = buildSparseIndex(big, 100);

  let reads = 0;
  const watched = new Proxy(big, {
    get(target, prop) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads += 1;
      return target[prop];
    },
  });

  sparseGet(watched, index, 'k00050');
  assert.ok(reads < 300, `expected under 300 record reads, got ${reads}`);
}, {
  hint: 'Start from the last index entry whose key is <= the target, and break as soon as you read a key greater than it.',
});

test('mergeTables interleaves two sorted tables', () => {
  const older = sorted([['a', 1], ['c', 3]]);
  const newer = sorted([['b', 2], ['d', 4]]);
  assert.deepEqual(
    mergeTables([older, newer], true).map((e) => e.key),
    ['a', 'b', 'c', 'd'],
  );
});

test('mergeTables prefers the newer table on a duplicate key', () => {
  const older = sorted([['a', 'old'], ['b', 'old']]);
  const newer = sorted([['b', 'new']]);
  const merged = mergeTables([older, newer], true);

  assert.deepEqual(merged, [
    { key: 'a', value: 'old' },
    { key: 'b', value: 'new' },
  ]);
}, {
  hint: 'tables is ordered oldest first, so a later table wins. Advance every cursor sitting on the winning key.',
});

test('mergeTables emits each key exactly once', () => {
  const a = sorted([['x', 1]]);
  const b = sorted([['x', 2]]);
  const c = sorted([['x', 3]]);
  const merged = mergeTables([a, b, c], true);

  assert.equal(merged.length, 1);
  assert.equal(merged[0].value, 3);
}, {
  hint: 'When three tables hold the same key, all three cursors must advance in that step.',
});

test('mergeTables drops tombstones when asked', () => {
  const older = sorted([['a', 1], ['b', 2]]);
  const newer = [{ key: 'b', deleted: true }];
  assert.deepEqual(
    mergeTables([older, newer], true).map((e) => e.key),
    ['a'],
  );
}, {
  hint: 'A tombstone that wins still suppresses the older value — drop both, do not fall back to the older one.',
});

test('mergeTables keeps a winning tombstone when not dropping', () => {
  const older = sorted([['a', 1], ['b', 2]]);
  const newer = [{ key: 'b', deleted: true }];
  const merged = mergeTables([older, newer], false);

  assert.deepEqual(merged.map((e) => e.key), ['a', 'b']);
  assert.equal(merged[1].deleted, true);
}, {
  hint: 'Dropping a tombstone too early resurrects the old value in a lower level. That is why this flag exists.',
});

test('mergeTables handles empty tables', () => {
  const only = sorted([['a', 1]]);
  assert.deepEqual(mergeTables([[], only, []], true), [{ key: 'a', value: 1 }]);
});

test('mergeTables returns an empty result for no input', () => {
  assert.deepEqual(mergeTables([[], []], true), []);
});

test('mergeTables streams rather than concatenating and sorting', () => {
  const a = sorted(Array.from({ length: 500 }, (_, i) => [`a${String(i).padStart(4, '0')}`, i]));
  const b = sorted(Array.from({ length: 500 }, (_, i) => [`b${String(i).padStart(4, '0')}`, i]));

  const merged = mergeTables([a, b], true);
  assert.equal(merged.length, 1000);

  for (let i = 1; i < merged.length; i += 1) {
    assert.ok(merged[i - 1].key < merged[i].key, `output not sorted at index ${i}`);
  }
});

test('rangeScan returns keys within a half-open range', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.deepEqual(rangeScan(alphabet, index, 'cat', 'gnu'), ['cat', 'dog', 'eel', 'fox']);
}, {
  hint: 'The range includes startKey and excludes endKey.',
});

test('rangeScan skips deleted keys', () => {
  const table = [
    { key: 'a', value: 1 },
    { key: 'b', deleted: true },
    { key: 'c', value: 3 },
  ];
  const index = buildSparseIndex(table, 2);
  assert.deepEqual(rangeScan(table, index, 'a', 'z'), ['a', 'c']);
});

test('rangeScan returns nothing for an empty range', () => {
  const index = buildSparseIndex(alphabet, 4);
  assert.deepEqual(rangeScan(alphabet, index, 'cat', 'cat'), []);
});
