---
term: "Property graph"
short: "A data model of vertices and edges where both carry properties, and edges are first-class objects with their own identity."
seeAlso: ["Query planner"]
---
Because edges are stored adjacent to their vertices, following one is a pointer
hop rather than an index lookup — so traversal cost depends on how many edges a
vertex has, not on how large the graph is.

Reach for it when the number of steps is part of the answer: transitive
dependency analysis, fraud rings, permissions flowing through nested groups.
Having relationships is not the trigger, since every model has those. Variable
traversal depth is.
