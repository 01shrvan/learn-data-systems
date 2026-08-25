---
term: "Bloom filter"
short: "A small probabilistic structure that says with certainty when a key is absent, and only \"maybe\" when it is present."
seeAlso: ["LSM-tree", "SSTable"]
---
Each SSTable carries one. A read consults it first and skips any table that
provably cannot hold the key, so a lookup for a missing key usually touches no
disk at all.

False positives cost an unnecessary read. False negatives cannot happen, which
is the property that makes it safe to skip on. Without them a read for an absent
key must check every level before reporting absence — which is why they are not
an optimisation but the thing that makes LSM point lookups viable.
