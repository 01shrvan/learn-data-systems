---
term: Chaos engineering
short: Deliberately injecting faults into a running system so that the code paths handling them are exercised routinely rather than for the first time during a real incident.
seeAlso: [Fault]
---

Killing a random production node during working hours, on purpose. The point is
not to prove the system survives — it is to be watching, with everyone awake,
when it doesn't.

The underlying claim is simple: a fault-tolerance mechanism that is never
exercised does not exist. It is untested code that you believe works, which is
the most expensive kind.
