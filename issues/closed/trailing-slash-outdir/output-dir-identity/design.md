# Design: output-dir-identity

## Binding decisions, verbatim

From chart `issues/chart/mockup-lane-false-stops`, fork `path-identity`, picked by A under autopilot on 2026-10-25 (operator values: simplicity, function over form, removing over adding, systems thinking, speed and price).

### Taken (path-identity)

A's pick under autopilot (2026-10-25, operator values: simplicity, removing over adding, systems thinking), round 1 answer `1a`:

- One exported output_dir resolver lives in `.claude/skills/_shared/scripts/unit-outcomes.ts`, which `batch-lane.ts` and `batch-size-fit.ts` already import (importing the other way closes a cycle, C). `batch-lane.ts` deletes `resolveOutdir`'s rule and uses it. The result has no `//` and no trailing slash for a repo-absolute or relative key.
- Reader detection in `unitPathOf` and `resolveDeclaredPath` compares resolved paths, never spelling, so an already written `//` handoff resolves.
- `requestIdFor` hashes the normalized output_dir, so slash and no-slash spellings of one manifest are one request and completions carry across (C). A no-slash manifest's id is unchanged.
- The two `repoRoot` sources (`hooks/infrastructure/paths` vs `libraries/repo-paths`) must be confirmed equal or unified: Open for the plan.
- Proof: a trailing-slash manifest through `create` writes no handoff path containing `//`, and its units read `complete` after synthetic done outputs; relative, empty and repo-absolute keys and an old `//` handoff keep working. Local bun test, no model run.
- Rejected: two copies bound by a test matrix (drift stays possible); strip slash only (next spelling fails the same way); refuse trailing slash (refuses an input with one obvious meaning).
- Standing dissent: none.

Excluded: the other two G1 forks (visible-measurement, review-verdict) belong to their own standalone issues and bind nothing here.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: the bug fix shows its tests failing on current main and passing after. Every criterion is deterministic path logic, so the cheapest sufficient proof is bun tests at the CLI and module boundary of `batch-lane.ts create` and the unit-outcome reader, using temporary directories inside the test (not machinery). No model run, no browser, no outside call. Existing tests that assert `//`-tolerant or spelling-dependent behaviour are corrected with their reason, not duplicated.

## Leaf architecture

- Owned surfaces: `.claude/skills/_shared/scripts/unit-outcomes.ts` (new exported output_dir resolver; `unitPathOf`, `resolveDeclaredPath`, `requestIdFor`), `.claude/skills/_shared/scripts/batch-lane.ts` (`resolveOutdir` delegates to the resolver, its own rule deleted), `.claude/skills/_shared/scripts/batch-size-fit.ts` (`batchItems`, `batchHandoffJson`, `siblingHeroes` joins), and their tests under `.claude/hooks/tests/` (`batch-lane-fixtures.test.ts`, `unit-outcomes.test.ts`).
- Interface (A,C): two exported functions in `unit-outcomes.ts`. A key normalizer takes the as-written `output_dir` and returns it with trailing slashes stripped and repeated slashes collapsed, repo-absolute spelling kept; `requestIdFor` hashes this, so ids stay machine-independent and a no-slash manifest's id is unchanged. A folder resolver built on it takes the key and the envelope directory: empty key gives the envelope directory, a leading `/` key is repo-absolute, anything else is relative to the envelope directory.
- Host-absolute keys (A,C): the producer's rule binds, a leading `/` key is repo-absolute. `batch-lane.ts create` already re-roots every leading-slash key under the repo, so a host-absolute key never produced a working round. Tests in `.claude/hooks/tests/unit-outcomes.test.ts` that use host temp-dir keys move to a temporary repo root or relative keys, with that reason. Open for the plan: which of the two keeps their coverage. `batch-lane.ts` already imports from `unit-outcomes.ts`; the reverse import closes a cycle and is excluded.
- Consumers relying on changed state: `loadDeclaredBatches` (create, rewrite, fit) and the `repair` subcommand in `batch-lane.ts` call `resolveOutdir`; `unfinishedUnits` keys on `requestIdFor`, as do `.claude/hooks/posttool/skill-completion.ts`, `residue-triage.ts` and `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (which writes `output_dir: '/' + relBase`) (C); `rewriteBatchItems` in `batch-size-fit.ts` writes `sibling_heroes` (C); `unitStatus` and the caller of `unitPathOf` in `unit-outcomes.ts` compare unit paths. Open for the plan: whether `unitPathOf`'s leading-slash repo-relative return form or the absolute form its caller uses is the one the resolver returns, keeping every caller's comparison on one form.
- Open for the plan: `unit-outcomes.ts` takes `repoRoot` from `.claude/hooks/infrastructure/paths` and `batch-lane.ts` from `.claude/skills/_shared/libraries/repo-paths`; confirm they return the same root for every caller or use one.
- Exclusions: no refusal of a trailing slash at create or plan time; no change to manifest schemas or planners.
