# path-identity

## Question

Q1: #390 Where does output_dir become one canonical path?

### Carries

- Operator values (autopilot switch-on, INTAKE.md): simplicity, function over form, removing over adding, systems thinking, speed and price.

## Findings

See [merged notes](../slots/g1-merged.md#path-identity), blind maps in ../slots/map-A.md, map-B.md, map-C.md.

Rebuttals: ../slots/g1-rebuttal-B.md (no disagreement), ../slots/g1-rebuttal-C.md (import cycle, requestIdFor framing, producer proof).

## Taken

A's pick under autopilot (2026-10-25, operator values: simplicity, removing over adding, systems thinking), round 1 answer `1a`:

- One exported output_dir resolver lives in `.claude/skills/_shared/scripts/unit-outcomes.ts`, which `batch-lane.ts` and `batch-size-fit.ts` already import (importing the other way closes a cycle, C). `batch-lane.ts` deletes `resolveOutdir`'s rule and uses it. The result has no `//` and no trailing slash for a repo-absolute or relative key.
- Reader detection in `unitPathOf` and `resolveDeclaredPath` compares resolved paths, never spelling, so an already written `//` handoff resolves.
- `requestIdFor` hashes the normalized output_dir, so slash and no-slash spellings of one manifest are one request and completions carry across (C). A no-slash manifest's id is unchanged.
- The two `repoRoot` sources (`hooks/infrastructure/paths` vs `libraries/repo-paths`) must be confirmed equal or unified: Open for the plan.
- Proof: a trailing-slash manifest through `create` writes no handoff path containing `//`, and its units read `complete` after synthetic done outputs; relative, empty and repo-absolute keys and an old `//` handoff keep working. Local bun test, no model run.
- Rejected: two copies bound by a test matrix (drift stays possible); strip slash only (next spelling fails the same way); refuse trailing slash (refuses an input with one obvious meaning).
- Standing dissent: none.

Clarification 2026-10-25 (A, from leaf review ../slots/g1-leaves-C.md): `requestIdFor` hashes the normalized key (slashes stripped and collapsed, spelling kept), not the resolved folder, so ids stay machine-independent. A leading `/` key is repo-absolute, as `create` already treats it; host temp-dir test keys move to a temp repo root or relative keys.
