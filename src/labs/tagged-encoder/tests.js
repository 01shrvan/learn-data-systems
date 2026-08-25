// v1 knows three fields. v2 adds a fourth. The pair is what makes the
// compatibility tests possible.
const schemaV1 = {
  id: { tag: 1, type: 'int' },
  customer: { tag: 2, type: 'string' },
  total: { tag: 3, type: 'int' },
};

const schemaV2 = {
  ...schemaV1,
  currency: { tag: 4, type: 'string' },
};

test('writeVarint stores a small number in one byte', () => {
  const out = [];
  writeVarint(out, 1);
  assert.deepEqual(out, [1]);
});

test('writeVarint stores 127 in one byte and 128 in two', () => {
  const a = [];
  writeVarint(a, 127);
  assert.deepEqual(a, [127]);

  const b = [];
  writeVarint(b, 128);
  assert.deepEqual(b, [0x80, 0x01]);
}, {
  hint: 'Seven bits of data per byte. The high bit means "another byte follows", so 128 is [0x80, 0x01].',
});

test('writeVarint handles zero', () => {
  const out = [];
  writeVarint(out, 0);
  assert.deepEqual(out, [0]);
});

test('readVarint round-trips every size boundary', () => {
  for (const value of [0, 1, 127, 128, 300, 16383, 16384, 1000000, 1735689600]) {
    const out = [];
    writeVarint(out, value);
    const read = readVarint(out, 0);
    assert.equal(read.value, value, `round trip failed for ${value}`);
    assert.equal(read.next, out.length, `next offset wrong for ${value}`);
  }
});

test('readVarint reads from a non-zero offset', () => {
  const bytes = [0xff, 0xff, 0x80, 0x01];
  const read = readVarint(bytes, 2);
  assert.equal(read.value, 128);
  assert.equal(read.next, 4);
});

test('encode writes tag, wire type and value', () => {
  const bytes = encode({ id: 7 }, schemaV1);
  assert.deepEqual(bytes, [1, 0, 7]);
}, {
  hint: 'Tag 1 as a varint, then wire type 0 for an int, then the value as a varint.',
});

test('encode length-prefixes strings', () => {
  const bytes = encode({ customer: 'ada' }, schemaV1);
  // tag 2, wire type 1, length 3, then the UTF-8 bytes of "ada".
  assert.deepEqual(bytes, [2, 1, 3, 97, 100, 97]);
});

test('encode omits fields that are absent', () => {
  const bytes = encode({ id: 7 }, schemaV1);
  assert.equal(bytes.length, 3, 'only the one present field should be written');
});

test('encode emits fields in ascending tag order', () => {
  const bytes = encode({ total: 42, id: 7 }, schemaV1);
  assert.equal(bytes[0], 1, 'tag 1 must come before tag 3');
});

test('encode carries no field names on the wire', () => {
  const bytes = encode({ customer: 'ada' }, schemaV1);
  const text = new TextDecoder().decode(Uint8Array.from(bytes));
  assert.equal(text.includes('customer'), false, 'the name must exist only in the schema');
});

test('decode round-trips a full record', () => {
  const original = { id: 1001, customer: 'ada', total: 4200 };
  const { record } = decode(encode(original, schemaV1), schemaV1);
  assert.deepEqual(record, original);
});

test('decode handles multi-byte varints and unicode strings', () => {
  const original = { id: 1735689600, customer: 'åda ünicode', total: 300 };
  const { record } = decode(encode(original, schemaV1), schemaV1);
  assert.deepEqual(record, original);
});

test('a v1 reader skips a field written by v2', () => {
  const bytes = encode({ id: 1, customer: 'ada', total: 5, currency: 'GBP' }, schemaV2);
  const { record } = decode(bytes, schemaV1);
  assert.deepEqual(record, { id: 1, customer: 'ada', total: 5 });
}, {
  hint: 'Use the wire type to know how far to skip: type 0 is a varint, type 1 has a length prefix.',
});

test('a v1 reader collects unknown fields rather than discarding them', () => {
  const bytes = encode({ id: 1, currency: 'GBP' }, schemaV2);
  const { unknown } = decode(bytes, schemaV1);

  assert.equal(unknown.length, 1);
  assert.equal(unknown[0].tag, 4);
  assert.equal(unknown[0].wireType, 1);
});

test('a v2 reader tolerates a record written by v1', () => {
  const bytes = encode({ id: 1, customer: 'ada', total: 5 }, schemaV1);
  const { record, unknown } = decode(bytes, schemaV2);

  assert.deepEqual(record, { id: 1, customer: 'ada', total: 5 });
  assert.equal(record.currency, undefined, 'the new field is simply absent');
  assert.deepEqual(unknown, []);
});

test('update changes a known field', () => {
  const bytes = encode({ id: 1, customer: 'ada', total: 5 }, schemaV1);
  const updated = update(bytes, schemaV1, { total: 99 });
  const { record } = decode(updated, schemaV1);

  assert.equal(record.total, 99);
  assert.equal(record.customer, 'ada');
});

test('update preserves a field the writer does not understand', () => {
  // v2 wrote this. v1 reads it, changes the total, and writes it back.
  const written = encode({ id: 1, customer: 'ada', total: 5, currency: 'GBP' }, schemaV2);
  const rewritten = update(written, schemaV1, { total: 99 });

  // A v2 reader must still find the currency after v1 touched the record.
  const { record } = decode(rewritten, schemaV2);
  assert.equal(record.currency, 'GBP', 'v1 dropped a field it did not understand');
  assert.equal(record.total, 99);
}, {
  hint: 'This is the silent data-loss bug from lesson 4. Re-emit the unknown fields you collected in decode().',
});

test('update keeps the output in tag order', () => {
  const written = encode({ id: 1, customer: 'ada', total: 5, currency: 'GBP' }, schemaV2);
  const rewritten = update(written, schemaV1, { id: 2 });

  assert.deepEqual(rewritten, encode({ id: 2, customer: 'ada', total: 5, currency: 'GBP' }, schemaV2));
}, {
  hint: 'Merge the known and unknown fields, then sort by tag before emitting — the result should be byte-identical to a fresh encode.',
});

test('update can add a field that was previously absent', () => {
  const bytes = encode({ id: 1 }, schemaV1);
  const updated = update(bytes, schemaV1, { customer: 'grace' });
  const { record } = decode(updated, schemaV1);

  assert.deepEqual(record, { id: 1, customer: 'grace' });
});
