---
term: "N+1 query"
short: "Fetching a list, then issuing one more query per item in a loop — a join performed by application code that the database never gets to see."
seeAlso: ["Query planner"]
---
Characteristically invisible: every individual query is fast, so the slow-query
log shows nothing, and the loop looks like ordinary iteration in review.

The diagnostic is queries-per-request rather than query duration. The fix is to
express the whole request as one statement — a join, or an `IN` over collected
ids — so the planner can see the shape of what you want. Adding indexes does not
help; the queries were already fast, there are simply hundreds of them.
