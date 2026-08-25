/**
 * Lab: a tagged binary encoder
 *
 * Build the encoding from lesson 3: fields identified by tag number, values
 * length-prefixed so an unknown field can be skipped byte-exactly.
 *
 * Wire format, per field:
 *
 *     [tag varint][wire type byte][payload]
 *
 * wire type 0 -> varint payload, no length prefix
 * wire type 1 -> length varint, then that many bytes of UTF-8
 *
 * "Bytes" here are numbers 0-255 in a plain array, so you can inspect them.
 */

/** Append `value` (a non-negative integer) to `out` as a varint. */
function writeVarint(out, value) {
  // TODO
}

/**
 * Read a varint starting at `offset`.
 * Return { value, next } where `next` is the offset just past it.
 */
function readVarint(bytes, offset) {
  // TODO
}

/**
 * Encode a record.
 *
 * `schema` maps field name -> { tag, type } where type is 'int' or 'string'.
 * Fields absent from `record` are simply not written. Fields in `record` with
 * no schema entry are ignored.
 *
 * Emit fields in ascending tag order so the output is deterministic.
 */
function encode(record, schema) {
  // TODO
}

/**
 * Decode bytes using `schema`.
 *
 * Any field whose tag is not in the schema must be SKIPPED using its wire type
 * and length — not guessed at, and not treated as an error. Collect those into
 * `unknown` so a read-modify-write cycle can put them back.
 *
 * Return { record, unknown } where `unknown` is an array of
 * { tag, wireType, payload } with payload as the raw bytes of the value.
 */
function decode(bytes, schema) {
  // TODO
}

/**
 * Decode, apply `changes`, and re-encode — preserving unknown fields.
 *
 * This is the read-modify-write cycle from lesson 4. An implementation that
 * drops unknowns silently destroys data written by newer code.
 */
function update(bytes, schema, changes) {
  // TODO
}
