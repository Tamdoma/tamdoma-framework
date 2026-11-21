# Brief: provision-pause-halt-codes

## What

dev-lens-connector's provision subroutine ends each of its three planned operator pauses (Step 2 id-paste, Step 4 CNAME, Step 5 `promoted: false` propagation wait) with its own typed halt code. Each code is added to `scripts/libraries/connector-halt-codes.ts` and the SKILL.md Halt Codes table with its meaning and next operator action. provision.md states the pause log shape: `result: PARTIAL`, residue naming the steps not run, and a reply that starts `HALT: <CODE>`. With leaf halt-outranks-residue's reorder, such a run reports `blocked: HALT <CODE>` instead of `LOG_RESIDUE`; this leaf does not depend on it to build or prove its own criteria. (A,B)

## Why

#739: Step 2 says "HALT in a wait state" and "the pause is a first-class contract step, not an error" but names no code; the worker logged residue and the hook reported LOG_RESIDUE, reading as broken work. The skill's doctor already ends its DNS wait with a typed HALT (`MOCKUP_HOST_UNREACHABLE`).

## Done-criteria

1. `connector-halt-codes.ts` and the SKILL.md Halt Codes table each list the three new pause codes with matching names, and the existing halt-code inventory check (`verify-connector-fixtures.ts` halt-code-inventory, run by `bun run test:lens-connector`) passes with them; Step 5's code is not `MOCKUP_HOST_UNREACHABLE`. (A,B,C)
2. provision.md Steps 2, 4 and 5 each name their code and the pause log shape (PARTIAL, residue naming the unrun steps, reply starting `HALT: <CODE>`), and the Final Step and the Return section state the same shape for a pause, keeping `DONE` / `Log:` for a completed run. (A,C)
