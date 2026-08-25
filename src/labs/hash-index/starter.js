/**
 * Lab: a log-structured store with a hash index
 *
 * Build the database from lessons 1 and 2: an append-only log of records, an
 * in-memory map from key to position, tombstones for deletion, and compaction
 * that reclaims dead records without ever mutating existing entries.
 *
 * The log is an array standing in for a file. `log[i]` is one record and `i` is
 * its offset. Records look like:
 *
 *     { key: 'k1', value: 'alpha' }        a write
 *     { key: 'k1', deleted: true }         a tombstone
 *
 * Rules that make this a real log, not a Map with extra steps:
 *   - never modify or remove an entry of this.log; only push
 *   - get() must not scan the log; use the index
 */
class LogStore {
  constructor() {
    /** Append-only. Push only — never splice, never assign to an index. */
    this.log = [];
    /** key -> offset of that key's newest record in the log */
    this.index = new Map();
  }

  /** Append a record and update the index. */
  set(key, value) {
    // TODO
  }

  /**
   * The current value for a key, or undefined when absent or deleted.
   * Must be O(1): one index lookup, one log access.
   */
  get(key) {
    // TODO
  }

  /** Append a tombstone so the key reads as absent. */
  delete(key) {
    // TODO
  }

  /** Live keys, in ascending sort order. Deleted keys must not appear. */
  keys() {
    // TODO
  }

  /** How many records in the log are dead: superseded values and tombstones. */
  deadRecords() {
    // TODO
  }

  /**
   * Rebuild the log with only the newest surviving record per live key, in
   * ascending key order, and rebuild the index to match.
   *
   * Tombstones are dropped entirely — after compaction nothing records that the
   * key ever existed. Returns the number of records reclaimed.
   */
  compact() {
    // TODO
  }

  /**
   * Rebuild the index by replaying the log from the beginning, exactly as a
   * real store does on restart. Later records win over earlier ones.
   */
  static recover(log) {
    // TODO — return a LogStore whose log is `log` and whose index is rebuilt
  }
}
