---
term: "Query planner"
aka: ["optimiser"]
short: "The component that decides how to execute a declarative query — which index, which join order, whether to sort at all."
seeAlso: ["N+1 query"]
---
It re-decides on every execution using current statistics, which is why adding
an index makes existing queries faster with no code change — and why a query
unchanged for a year can suddenly become 40× slower when the data distribution
shifts enough to flip the chosen plan.

That is the price of declarative execution. You gave up direct control in
exchange for the system improving underneath you, and occasionally it changes
its mind in a direction you did not want.
