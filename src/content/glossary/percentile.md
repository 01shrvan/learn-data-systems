---
term: Percentile
aka: [p50, p95, p99, tail latency]
short: The value below which a given share of measurements fall — p99 is the number 99% of requests came in under.
seeAlso: [Service level objective, Coordinated omission]
---

Sort your measurements and read off the value at a position. p50 is the median,
the typical request. p99 is what your unluckiest one-in-a-hundred experienced.

Percentiles are reported instead of means because response-time distributions
are right-skewed: a handful of very slow requests move the mean a long way while
changing nothing about what most users saw.

They do not add up. The p95 of a request that calls two services is not the sum
of each service's p95, because those are usually different requests. To get a
percentile for a composite, measure the composite.
