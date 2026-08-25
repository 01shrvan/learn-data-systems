test('set then get returns the value', () => {
  const db = new LogStore();
  db.set('a', 'alpha');
  assert.equal(db.get('a'), 'alpha');
});

test('get returns undefined for a key never written', () => {
  const db = new LogStore();
  assert.equal(db.get('nope'), undefined);
});

test('a second set appends rather than overwriting the log entry', () => {
  const db = new LogStore();
  db.set('a', 'first');
  db.set('a', 'second');

  assert.equal(db.get('a'), 'second');
  assert.equal(db.log.length, 2, 'the log must keep both records');
  assert.equal(db.log[0].value, 'first', 'the original record must be untouched');
}, {
  hint: 'Push a new record and point the index at it. Do not modify log[0].',
});

test('the index points at the newest record, not the oldest', () => {
  const db = new LogStore();
  db.set('a', 'first');
  db.set('a', 'second');
  assert.equal(db.index.get('a'), 1);
});

test('get is O(1) — it must not scan the log', () => {
  const db = new LogStore();
  for (let i = 0; i < 2000; i += 1) db.set(`k${i}`, `v${i}`);

  // Trip any implementation that walks the log looking for the key.
  let reads = 0;
  const raw = db.log;
  db.log = new Proxy(raw, {
    get(target, prop) {
      if (typeof prop === 'string' && /^\d+$/.test(prop)) reads += 1;
      return target[prop];
    },
  });

  db.get('k1999');
  db.log = raw;

  assert.ok(reads <= 2, `expected at most 2 log accesses, got ${reads}`);
}, {
  hint: 'Look the offset up in this.index first, then read that one entry. Never iterate the log in get().',
});

test('delete makes a key read as absent', () => {
  const db = new LogStore();
  db.set('a', 'alpha');
  db.delete('a');
  assert.equal(db.get('a'), undefined);
});

test('delete appends a tombstone rather than removing the record', () => {
  const db = new LogStore();
  db.set('a', 'alpha');
  db.delete('a');

  assert.equal(db.log.length, 2, 'the tombstone is itself a record');
  assert.equal(db.log[1].deleted, true);
}, {
  hint: 'You cannot remove from an append-only log. Append { key, deleted: true }.',
});

test('a key can be written again after deletion', () => {
  const db = new LogStore();
  db.set('a', 'alpha');
  db.delete('a');
  db.set('a', 'revived');
  assert.equal(db.get('a'), 'revived');
});

test('keys returns live keys in sort order', () => {
  const db = new LogStore();
  db.set('pear', 1);
  db.set('apple', 2);
  db.set('mango', 3);
  assert.deepEqual(db.keys(), ['apple', 'mango', 'pear']);
});

test('keys excludes deleted keys', () => {
  const db = new LogStore();
  db.set('a', 1);
  db.set('b', 2);
  db.delete('a');
  assert.deepEqual(db.keys(), ['b']);
});

test('deadRecords counts superseded values', () => {
  const db = new LogStore();
  db.set('a', 1);
  db.set('a', 2);
  db.set('a', 3);
  db.set('b', 1);
  // Two superseded 'a' records; the newest 'a' and 'b' are live.
  assert.equal(db.deadRecords(), 2);
});

test('deadRecords counts a tombstone and the value it buried', () => {
  const db = new LogStore();
  db.set('a', 1);
  db.delete('a');
  // The value is superseded and the tombstone itself carries no live data.
  assert.equal(db.deadRecords(), 2);
}, {
  hint: 'A tombstone is dead weight too — after compaction it is gone along with the value it hid.',
});

test('compact keeps every live value', () => {
  const db = new LogStore();
  db.set('a', 1);
  db.set('b', 2);
  db.set('a', 3);
  db.set('c', 4);

  db.compact();

  assert.equal(db.get('a'), 3);
  assert.equal(db.get('b'), 2);
  assert.equal(db.get('c'), 4);
});

test('compact shrinks the log to one record per live key, in key order', () => {
  const db = new LogStore();
  db.set('b', 1);
  db.set('a', 1);
  db.set('b', 2);
  db.set('b', 3);

  const reclaimed = db.compact();

  assert.equal(db.log.length, 2);
  assert.deepEqual(db.log.map((r) => r.key), ['a', 'b']);
  assert.equal(reclaimed, 2);
});

test('compact removes tombstones entirely', () => {
  const db = new LogStore();
  db.set('a', 1);
  db.set('b', 2);
  db.delete('a');

  db.compact();

  assert.equal(db.log.length, 1, 'only b survives');
  assert.equal(db.log.some((r) => r.deleted), false, 'no tombstone may remain');
  assert.equal(db.get('a'), undefined);
});

test('compact rebuilds the index to match the new offsets', () => {
  const db = new LogStore();
  db.set('b', 1);
  db.set('a', 1);
  db.set('b', 2);

  db.compact();

  for (const [key, offset] of db.index) {
    assert.equal(db.log[offset].key, key, `index for ${key} points at the wrong record`);
  }
}, {
  hint: 'Offsets change when the log is rewritten. A stale index silently returns the wrong values.',
});

test('compacting twice is a no-op the second time', () => {
  const db = new LogStore();
  db.set('a', 1);
  db.set('a', 2);

  db.compact();
  assert.equal(db.compact(), 0);
  assert.equal(db.deadRecords(), 0);
});

test('recover rebuilds the index by replaying the log', () => {
  const log = [
    { key: 'a', value: 1 },
    { key: 'b', value: 2 },
    { key: 'a', value: 3 },
  ];
  const db = LogStore.recover(log);

  assert.equal(db.get('a'), 3);
  assert.equal(db.get('b'), 2);
}, {
  hint: 'Replay from offset 0 upward so later records overwrite earlier ones.',
});

test('recover honours tombstones in the replayed log', () => {
  const log = [
    { key: 'a', value: 1 },
    { key: 'a', deleted: true },
    { key: 'b', value: 2 },
  ];
  const db = LogStore.recover(log);

  assert.equal(db.get('a'), undefined);
  assert.deepEqual(db.keys(), ['b']);
});
