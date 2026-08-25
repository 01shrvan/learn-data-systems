---
term: "Schema evolution"
short: "Changing the shape of stored or transmitted data without breaking the code that reads it, in either direction."
seeAlso: ["Backward compatibility", "Field tag"]
---
The safe changes are adding an optional field and removing an optional one.
Everything else — adding a required field, removing a required one, renaming,
changing a type — breaks at least one direction and needs a three-step rollout:
ship code that tolerates both shapes, migrate the data, then ship code that
assumes the new shape.

The middle step is the one people skip, and skipping it is the most common
broken deploy in the industry.
