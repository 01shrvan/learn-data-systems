---
term: Service level objective
aka: [SLO]
short: A target for a measurable property of a service, stated precisely enough that you can tell whether it was met.
seeAlso: [Error budget, Percentile]
---

A usable SLO names four things: the percentile, the threshold, where the
measurement is taken, and over what window.

> 99% of `GET /orders` responses complete within 800ms, measured at the edge
> load balancer, over a rolling 28-day window.

Drop any clause and it stops being checkable. "Fast page loads" is a sentiment;
this is a claim someone can be wrong about.
