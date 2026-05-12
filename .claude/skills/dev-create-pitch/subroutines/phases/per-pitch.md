# phases/per-pitch

Direct Mode whole-pitch execution is not supported inside `dev-create-pitch`.

Halt with:

```text
HALT: NEEDS_BLUEPRINT_DISPATCH
```

Tell the operator to invoke the `pitch/client-pitch-presentation` blueprint. That blueprint owns the required sibling-skill phases for `write-draft-pitch-copy` and `dev-cf-pages-deploy`; this subroutine must not absorb those responsibilities or dispatch those skills.
