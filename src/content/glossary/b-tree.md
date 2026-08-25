---
term: "B-tree"
short: "The classic index structure — a shallow, balanced tree of fixed-size pages, updated in place."
seeAlso: ["LSM-tree", "Write amplification"]
---
Keys are held in sorted order across pages of a few kilobytes. A branching
factor in the hundreds keeps the tree three or four levels deep for almost any
dataset, and the upper levels stay cached, so a lookup costs roughly one disk
read.

Inserting into a full page splits it, which touches several pages at once — the
reason B-trees keep a write-ahead log despite updating in place. The default
index in PostgreSQL, MySQL, SQLite and most transactional databases.
