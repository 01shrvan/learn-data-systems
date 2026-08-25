---
term: "Backward compatibility"
aka: ["forward compatibility"]
short: "New code can read data written by old code. Its mirror, forward compatibility, is old code reading data written by new code."
seeAlso: ["Schema evolution", "Field tag"]
---
Both are required at once during a rolling deploy, because you do not control
which instance handles which request.

Backward is the easy direction — the new version knows what the old one looked
like. Forward is harder, because the old version must tolerate something that
did not exist when it was written. The trick for remembering which is which: the
adjective describes what the *new* code can cope with.
