---
term: "Tombstone"
short: "A record marking a key as deleted, used because nothing can be removed from an append-only file."
seeAlso: ["Compaction", "LSM-tree"]
---
Reads that hit a tombstone report the key as absent. Compaction eventually
discards the tombstone along with every older record for that key.

The dangerous part is when. Drop a tombstone while an older segment still holds
a value, and the next read finds that value — the deleted record comes back to
life. "Deleted data reappears" is a real and famous class of bug in
log-structured stores.
