---
term: "Column-oriented storage"
aka: ["columnar"]
short: "Storing each column in its own file rather than keeping each row together, so a query reads only the columns it needs."
seeAlso: ["OLTP", "Materialised view"]
---
A query touching 3 of 40 columns reads 3 files instead of pulling whole rows
through memory. Values in a column share a type and a domain, so they compress
far better than a row's mixture of types.

Sorting the table by a low-cardinality column turns bitmap encodings into long
runs that collapse to almost nothing — which is why the choice of sort key is
the highest-leverage decision in an analytical schema, and why column stores are
mostly append-only.
