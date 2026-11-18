---
slug: serp-wireframe-e2e
slot: A
phase: implement
mode: serial-solo (every plan wave holds one unit)
base: d7797f48acdb6e4e0058dd5237e7d25f1629b242
head: 27d00880397b34e250006a66b526b8d3cc1b7179
---

# Implementation report: serp-wireframe-e2e

## Refresh

| Step | Prior base | New base | Prior head | New head |
|---|---|---|---|---|
| Rebase onto `origin/main` before U2 | `90ce3d5eb9` | `d7797f48ac` | `cad40ec1f9` | `a00803b1c6` |

Main moved by one commit, `d7797f48ac` (`chore: narrow serp-wireframe-e2e criteria 2 and 3`). It touches only `issues/`, so the rebase had no conflict.

## Changed files

| Commit | File | Reason |
|---|---|---|
| `a00803b1c6` (plan.synthesis, rebased) | `.claude/hooks/tests/ia-spine.test.ts` | the planned cases `[e2e-c2]`, `[e2e-c3]` and `[e2e-c4]` (U1). `Test-Change` trailer present. |
| `27d0088039` | `.claude/hooks/tests/fixtures/ia-spine/README.md` | Stage 9 joined-run section (plan Docs) |
| `27d0088039` | `.claude/hooks/tests/fixtures/ia-spine/stages.json` | stage 9 "joined run" row, mode `real` (plan Docs) |

No product code changed. All three criterion cases pass at base, so U2 had no fix to make. This leaf removed no test, check or gate, and wrote no reproduction test.

## Proof

| Criterion | Test | Command | Commit | Result |
|---|---|---|---|---|
| 1 | whole IA spine | `akrogon run-check --name spine-final -- bun test --isolate ./.claude/hooks/tests/ia-spine.test.ts` | `27d0088039` | `check spine-final: 0 .../implementation/check-spine-final-1794946829763-2376178.log`: 126 pass, 0 fail. Wall time 15 s. |
| 2 | `[e2e-c2]` | same run | `27d0088039` | pass |
| 3 | `[e2e-c3]` | same run | `27d0088039` | pass |
| 4 | `[e2e-c4]` | same run | `27d0088039` | pass |
| checks | `cheap` via `akrogon verify` | `akrogon verify` | `27d0088039` | `verify leaf 27d00880397b34e250006a66b526b8d3cc1b7179: green`. Wall time 23 s. |

The red output for each case (C2 a/b/c, C3, C4) is recorded in `plan.md` under Test record, shown at plan.synthesis by temporary edits that were discarded.

Grant count lines: no launch. This leaf makes 0 paid model calls and 0 DataForSEO calls. `readiness.yaml` grants[0] (8 recorded capture cases) was not drawn on.

## Known limitations

- D4: criterion 2 builds its round-2 assembly from the recorded round-2 cards, not hand-written cards. `plan-units.ts` writes unit inputs equal to the recorded ones, which is the recorded-output input check. The brief's wording is "hand topic card set", and this is noted for review in the plan.
- D9: criterion 4 uses a hand split set. No recording holds a split stem. Whether real finalize runs split stems when they should is a model choice and stays unproven.
- Which pages an add changes is the finalize model's choice. `[e2e-c2]` compares the voided set to the pages whose carried reader view changed, not to a fixed list.
- No criterion is left unverified.
