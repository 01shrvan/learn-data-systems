---
term: Error budget
short: The share of requests an SLO permits to fail or run slow — what makes an objective survivable, and therefore real.
seeAlso: [Service level objective, Percentile]
---

A 99.9% availability target permits 0.1% of requests to fail. That 0.1% is the
budget. Spend it on a bad deploy and there is less left for the rest of the
window.

Its usefulness is organisational as much as technical: it converts "should we
ship this risky change?" from an argument about temperament into an arithmetic
question about how much budget remains.

A target of 100% has no budget, which means every incident is a breach, which
means the objective gets quietly ignored within a month.
