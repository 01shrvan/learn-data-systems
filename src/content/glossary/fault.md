---
term: Fault
aka: [fault vs failure]
short: One component deviating from its specification — as distinct from a failure, where the system as a whole stops serving the user.
seeAlso: [Chaos engineering]
---

A disk returning corrupt bytes is a fault. A user unable to load their invoice
is a failure. Fault tolerance is the practice of breaking the causal chain
between the two.

The distinction matters because it sets a reachable goal. You cannot prevent
faults — hardware ages, networks partition, people are tired at 4pm on a Friday.
You can prevent most faults from becoming failures.
