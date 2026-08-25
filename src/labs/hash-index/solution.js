class LogStore {
  constructor() {
    this.log = [];
    this.index = new Map();
  }

  set(key, value) {
    const offset = this.log.length;
    this.log.push({ key, value });
    this.index.set(key, offset);
  }

  get(key) {
    const offset = this.index.get(key);
    if (offset === undefined) return undefined;
    const record = this.log[offset];
    // A tombstone is present in the index but means "absent" to a reader.
    return record.deleted ? undefined : record.value;
  }

  delete(key) {
    const offset = this.log.length;
    this.log.push({ key, deleted: true });
    this.index.set(key, offset);
  }

  keys() {
    const live = [];
    for (const [key, offset] of this.index) {
      if (!this.log[offset].deleted) live.push(key);
    }
    return live.sort();
  }

  deadRecords() {
    let dead = 0;
    for (let offset = 0; offset < this.log.length; offset += 1) {
      const record = this.log[offset];
      const newest = this.index.get(record.key);
      // Superseded by a later record, or a tombstone that is itself dead weight.
      if (offset !== newest || record.deleted) dead += 1;
    }
    return dead;
  }

  compact() {
    const before = this.log.length;

    const survivors = this.keys().map((key) => this.log[this.index.get(key)]);

    this.log = survivors;
    this.index = new Map(survivors.map((record, offset) => [record.key, offset]));

    return before - this.log.length;
  }

  static recover(log) {
    const store = new LogStore();
    store.log = log;
    // Replay in order so later records overwrite earlier ones, tombstones included.
    for (let offset = 0; offset < log.length; offset += 1) {
      store.index.set(log[offset].key, offset);
    }
    return store;
  }
}
