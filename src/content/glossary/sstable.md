---
term: "SSTable"
aka: ["sorted string table"]
short: "An immutable file of key-value records sorted by key, which is what makes a sparse index and a streaming merge possible."
seeAlso: ["LSM-tree", "Compaction", "Bloom filter"]
---
Sorting buys three things at once: the index can hold one entry every few
kilobytes instead of one per key, range scans become a seek followed by
sequential reading, and merging several tables is the merge step of merge sort —
streaming, with no need to hold a file in memory.

Immutability is what makes background compaction safe. Nothing rewrites a table;
a new one is produced beside it and swapped in.
