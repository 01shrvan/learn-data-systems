---
term: "OLTP"
aka: ["online transaction processing", "OLAP"]
short: "Workloads that fetch small numbers of rows by key in the critical path of a product — as opposed to OLAP, which scans many rows to produce a few numbers."
seeAlso: ["Column-oriented storage", "B-tree"]
---
The distinction is the access pattern, not the size. A 50TB transactional
database is ordinary; a 2GB query scanning every row and grouping by three
dimensions is analytical.

Running both on one database works until the analytical scans start evicting the
transactional working set from cache, and the checkout page gets slow whenever
someone opens a dashboard. That is the moment most companies grow a second,
column-oriented system.
