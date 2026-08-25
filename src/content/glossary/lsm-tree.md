---
term: "LSM-tree"
aka: ["log-structured merge-tree"]
short: "A storage engine that buffers writes in a sorted in-memory table, flushes them as immutable sorted files, and merges those files in the background."
seeAlso: ["SSTable", "Compaction", "Write amplification", "B-tree"]
---
Writes go to a memtable and a write-ahead log, then out to disk in bulk as an
SSTable. Reads check the memtable, then each level of SSTables, usually skipping
most of them via Bloom filters.

The trade: excellent write throughput, because every disk write is sequential,
paid for with read amplification and background compaction competing with live
traffic. Underneath RocksDB, LevelDB, Cassandra and most time-series databases.
