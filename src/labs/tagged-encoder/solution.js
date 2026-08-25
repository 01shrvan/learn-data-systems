const WIRE_VARINT = 0;
const WIRE_BYTES = 1;

function writeVarint(out, value) {
  let remaining = value;
  // Seven bits per byte; the high bit says "another byte follows".
  while (remaining > 0x7f) {
    out.push((remaining & 0x7f) | 0x80);
    remaining = Math.floor(remaining / 128);
  }
  out.push(remaining);
}

function readVarint(bytes, offset) {
  let value = 0;
  let shift = 1;
  let cursor = offset;

  for (;;) {
    const byte = bytes[cursor];
    cursor += 1;
    value += (byte & 0x7f) * shift;
    if ((byte & 0x80) === 0) break;
    shift *= 128;
  }

  return { value, next: cursor };
}

function utf8Bytes(text) {
  return [...new TextEncoder().encode(text)];
}

function utf8String(bytes) {
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

function encode(record, schema) {
  const fields = Object.entries(schema)
    .filter(([name]) => record[name] !== undefined)
    .sort((a, b) => a[1].tag - b[1].tag);

  const out = [];
  for (const [name, field] of fields) {
    writeVarint(out, field.tag);
    if (field.type === 'int') {
      out.push(WIRE_VARINT);
      writeVarint(out, record[name]);
    } else {
      out.push(WIRE_BYTES);
      const payload = utf8Bytes(String(record[name]));
      writeVarint(out, payload.length);
      out.push(...payload);
    }
  }
  return out;
}

function decode(bytes, schema) {
  const byTag = new Map(
    Object.entries(schema).map(([name, field]) => [field.tag, { name, ...field }]),
  );

  const record = {};
  const unknown = [];
  let offset = 0;

  while (offset < bytes.length) {
    const tagRead = readVarint(bytes, offset);
    const tag = tagRead.value;
    offset = tagRead.next;

    const wireType = bytes[offset];
    offset += 1;

    let payload;
    let value;

    if (wireType === WIRE_VARINT) {
      const read = readVarint(bytes, offset);
      payload = bytes.slice(offset, read.next);
      value = read.value;
      offset = read.next;
    } else {
      const lengthRead = readVarint(bytes, offset);
      const start = lengthRead.next;
      const end = start + lengthRead.value;
      // Keep the length prefix in the payload so it can be re-emitted verbatim.
      payload = bytes.slice(offset, end);
      value = utf8String(bytes.slice(start, end));
      offset = end;
    }

    const field = byTag.get(tag);
    if (field) record[field.name] = value;
    else unknown.push({ tag, wireType, payload });
  }

  return { record, unknown };
}

function update(bytes, schema, changes) {
  const { record, unknown } = decode(bytes, schema);
  const merged = { ...record, ...changes };

  const known = decodeToEntries(merged, schema);
  const carried = unknown.map((field) => ({ tag: field.tag, bytes: emitUnknown(field) }));

  // Re-emit everything in tag order so the result is byte-identical to a fresh
  // encode of the same logical record.
  const all = [...known, ...carried].sort((a, b) => a.tag - b.tag);
  return all.flatMap((entry) => entry.bytes);
}

function decodeToEntries(record, schema) {
  return Object.entries(schema)
    .filter(([name]) => record[name] !== undefined)
    .map(([name, field]) => ({
      tag: field.tag,
      bytes: encode({ [name]: record[name] }, { [name]: field }),
    }));
}

function emitUnknown(field) {
  const out = [];
  writeVarint(out, field.tag);
  out.push(field.wireType);
  out.push(...field.payload);
  return out;
}
