---
term: "Field tag"
short: "A number identifying a field on the wire, so its name never has to be transmitted and can be changed freely."
seeAlso: ["Schema evolution", "Backward compatibility"]
---
In Protobuf and Thrift a field is encoded as its tag, its wire type, and its
value. The name exists only in the schema file, for humans — so renaming a field
is free, and reusing a retired tag number is catastrophic, because old records
still carry the old field under that number.

The length prefix accompanying the tag is what makes forward compatibility
mechanical: a reader that has never heard of tag 7 knows exactly how many bytes
to skip.
