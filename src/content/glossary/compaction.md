---
term: "Compaction"
short: "Background merging of storage segments that discards superseded values and tombstones, reclaiming space and reducing how many places a read must check."
seeAlso: ["LSM-tree", "SSTable", "Tombstone", "Write amplification"]
---
The work is never avoided, only deferred to a moment the engine chooses — which
is why a database can be fast for hours and then develop latency spikes when a
large compaction starts competing for I/O.

The characteristic failure is sustained writes outrunning compaction: levels
accumulate, reads slow, disk fills, and eventually the engine stalls writes to
let it catch up. Watch pending compaction bytes rather than write latency; the
second is the late warning.
