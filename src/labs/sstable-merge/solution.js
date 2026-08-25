function buildSparseIndex(table, every) {
  const index = [];
  for (let offset = 0; offset < table.length; offset += every) {
    index.push({ key: table[offset].key, offset });
  }
  return index;
}

/** Offset of the last index entry whose key is <= target, or 0. */
function floorOffset(index, key) {
  let low = 0;
  let high = index.length - 1;
  let best = 0;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (index[mid].key <= key) {
      best = index[mid].offset;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return best;
}

function sparseGet(table, index, key) {
  for (let offset = floorOffset(index, key); offset < table.length; offset += 1) {
    const entry = table[offset];
    if (entry.key === key) return entry.deleted ? undefined : entry.value;
    // Sorted order means we have passed where the key would have been.
    if (entry.key > key) return undefined;
  }
  return undefined;
}

function mergeTables(tables, dropTombstones) {
  const cursors = tables.map(() => 0);
  const out = [];

  for (;;) {
    // Smallest key across every cursor; ties resolved later by table order.
    let smallest = null;
    for (let t = 0; t < tables.length; t += 1) {
      const entry = tables[t][cursors[t]];
      if (entry === undefined) continue;
      if (smallest === null || entry.key < smallest) smallest = entry.key;
    }
    if (smallest === null) break;

    // Advance every cursor sitting on that key, keeping the last table's entry
    // because `tables` runs oldest to newest.
    let winner = null;
    for (let t = 0; t < tables.length; t += 1) {
      const entry = tables[t][cursors[t]];
      if (entry !== undefined && entry.key === smallest) {
        winner = entry;
        cursors[t] += 1;
      }
    }

    if (winner.deleted && dropTombstones) continue;
    out.push(winner);
  }

  return out;
}

function rangeScan(table, index, startKey, endKey) {
  const keys = [];
  for (let offset = floorOffset(index, startKey); offset < table.length; offset += 1) {
    const entry = table[offset];
    if (entry.key < startKey) continue;
    if (entry.key >= endKey) break;
    if (!entry.deleted) keys.push(entry.key);
  }
  return keys;
}
