---
term: Coordinated omission
short: A measurement error where a load generator stops sending requests during exactly the stall it should be measuring, hiding the worst latencies.
seeAlso: [Percentile]
---

A naive load generator sends a request, waits for the response, then sends the
next. When the system stalls for two seconds, the generator also pauses — so the
requests that would have been issued during the stall, and would have recorded
terrible times, are never issued at all.

The result is a tail that can look an order of magnitude better than reality.
The fix is to send on a fixed schedule regardless of outstanding responses, and
to count the time a request *should* have been sent as part of its latency.
