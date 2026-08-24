---
term: Load parameter
aka: [load]
short: A number describing the pressure on a system, chosen so that doubling it would force a change in design.
seeAlso: [Percentile]
---

Requests per second, reads per write, followers per account, rows per tenant.
Which one matters is specific to the system, and picking the wrong one sends a
team optimising something that was never the constraint.

The test is the doubling question: if this number doubled and nothing else
changed, would the design have to change? If the answer is "no, we would add a
machine," it is not your load parameter.

State it as a distribution rather than an average. Systems fail at their peaks.
