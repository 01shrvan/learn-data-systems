---
term: "Write amplification"
short: "Bytes physically written to disk per byte of data you asked to store."
seeAlso: ["LSM-tree", "B-tree", "Compaction"]
---
A B-tree writes the page plus a write-ahead log entry, plus occasional splits —
roughly 2-3×, and it does not grow with data size. An LSM-tree rewrites each
record once per compaction level it passes through, so its amplification grows
with the number of levels.

One of three amplifications that decide between storage engines, alongside read
amplification (disk reads per lookup) and space amplification (bytes stored per
byte of live data). No engine minimises all three.
