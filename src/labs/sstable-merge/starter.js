/**
 * Lab: SSTables — sparse lookup and k-way merge
 *
 * An SSTable here is a plain array of { key, value } entries sorted ascending
 * by key, where a tombstone is { key, deleted: true }.
 *
 * You will build the two operations that make log-structured storage work: a
 * lookup that uses a sparse index instead of a per-key one, and a merge that
 * streams several sorted tables into one.
 */

/**
 * Build a sparse index over a sorted table: one entry every `every` records.
 *
 * Return an array of { key, offset } in ascending key order, always including
 * the first record so that any key at or after the start is bounded below.
 */
function buildSparseIndex(table, every) {
  // TODO
}

/**
 * Find a key using the sparse index.
 *
 * Locate the last index entry whose key is <= the target — that record is the
 * earliest place the key could be — then scan forward until you find it or pass
 * where it would have been.
 *
 * Return the value, or undefined when absent or deleted.
 *
 * Must not scan the whole table: stop as soon as you read a key greater than
 * the target.
 */
function sparseGet(table, index, key) {
  // TODO
}

/**
 * Merge sorted tables into one sorted table.
 *
 * `tables` is ordered oldest first, so when the same key appears in more than
 * one table the entry from the LATER table wins.
 *
 * When `dropTombstones` is true, deleted keys are omitted from the output
 * entirely. When false, the winning tombstone is kept.
 *
 * Merge by streaming: hold one cursor per table and repeatedly take the
 * smallest key. Do not concatenate everything and sort.
 */
function mergeTables(tables, dropTombstones) {
  // TODO
}

/**
 * The keys in [startKey, endKey), in order, skipping deleted ones.
 * Use the sparse index to find where to begin rather than scanning from 0.
 */
function rangeScan(table, index, startKey, endKey) {
  // TODO
}
