---
term: "Materialised view"
aka: ["data cube"]
short: "A query result stored on disk and refreshed when the underlying data changes, so a repeated aggregate becomes a lookup rather than a scan."
seeAlso: ["Column-oriented storage", "OLTP"]
---
Derived data, with the usual consequences: every write must eventually update
it, and it is stale between refreshes.

A data cube extends the idea to every combination of a few dimensions. Both make
the queries they anticipated fast and do nothing for the ones they did not,
which is why warehouses keep the raw data and treat cubes as a cache rather than
a source of truth.
