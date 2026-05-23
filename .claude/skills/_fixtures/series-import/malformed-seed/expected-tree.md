# Malformed Seed Expected Halt

Expected halt shape:

```text
Halt: `### Issue Series Breakdown` block missing required fields: `acceptance_independent` on phase 02. No scaffold created. Parent seed unchanged.
```

Expected filesystem state:

```text
issues/
  P-draft-fixture-malformed.md
```

No `issues/P-draft-fixture-malformed/` issue root is created. No `issues/fixture-malformed-series/` series folder is created.
