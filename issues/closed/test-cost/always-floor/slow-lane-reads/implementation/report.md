# Implementation report: slow-lane-reads

Seat A (chart A on operator order, leaf stopped). Worktree `/home/ivan/.akrogon/worktrees/framework/slow-lane-reads`, base `38ef05f8d`, head `c2a0fa8f9`.

## Commits
- `0cd7a4b93` red-first tests (27 pass, 6 fail at this commit), Test-Change trailer.
- `b1b77b969` scanner fixes in `.claude/workflow/scripts/test-changed-reads.ts`, plus one exact-path test with a Test-Change trailer.
- `c2a0fa8f9` owned paths for three lanes in `test-changed-ownership.json`, regenerated `test-changed-paths.json`.

## Lanes
| Lane | Result |
| --- | --- |
| playback-probe | Converted. Already bounded, config only. |
| variant-parity | Converted. The return type annotation at `verify-variant-parity.ts:57` hid the function body from the scanner. |
| variant-review | Converted. The scanner now skips `}` inside strings and regex literals, and resolves a function-local const (`summaryPath`, `check-refine-freshness.ts:82`). |
| satellite-content, satellite-network, audit-satellite-network | Stay always. They read repo-wide (`validate-photo-intake.ts:200`, `handoff.ts:54`). |
| render-satellite | Stays always. Criterion 2 is not met for this lane: all 75 remaining reads build paths from bases the scanner cannot resolve, mostly `fileURLToPath` self-dirs, which the plan's design excludes. |

## Plan deviations
- D1c and D1d not built. No converted lane needs them, and render-satellite would stay repo-wide without a design change.
- Added scanner rules not in the plan: a function-local const wins over a same-named const elsewhere in the file; a read in nested functions belongs to the innermost function whose parameters it uses; exact paths passed to a helper are recorded as files, not their common directory.
- No owned lane became repo-wide. Each narrowed lane was checked by hand.

## Pre-existing reds
`run-test-changed.test.ts` "the six de-always lanes resolve bounded" and "de-always lanes select on their owned paths" already fail on base `38ef05f8d`, which made `e2e:emdash-kit` always without updating them. Left unchanged. The file is in no blocking check.

## Checks (logs in this folder)
| Check | Exit | Log |
| --- | --- | --- |
| slow-lane-red at `0cd7a4b93` | 1 (intended red) | `check-slow-lane-red-1791969535437-3010664.log` |
| slow-lane-green | 1 (32 pass; only the 2 pre-existing reds fail) | `check-slow-lane-green-1791969766186-3326620.log` |
| changed-reads | 0 | `check-changed-reads-1791969768315-3333195.log` |
| cheap | 0 | `check-cheap-1791969817671-3344300.log` |
| test_changed (96 of 143 lanes) | 0 | `check-test_changed-1791970498592-3344299.log` |
| selftest, first | 1 | `check-selftest-1791969983657-3419011.log` |
| selftest, retry alone | 0 | `check-selftest-1791970689926-95213.log` |

The first selftest failed 3 tests, all from `.temp/homepage-variant-process/` appearing mid-run. `review-variants.mjs`, run by the parallel test_changed in the same worktree, wrote it. Retried alone after removing the folder: 0 failures. That script writes into the checkout `.temp` even when run alone, so it can break any neighbouring check.

## Done-criteria
- C1 met.
- C2 met for 6 of 7 lanes; render-satellite narrowed out by the operator's 2026-10-14 decision (brief.md criterion 2).
- C3 met.
- C4 met.

## check.fix after red merge (2026-10-14, slot A)

Merge attempt `1cb3bbcb` rejected run `82b28f7c` on `test:changed-reads`: the map generated before the rebase missed `.claude/skills/test-audit-design-impeccable/test/variant-review-fixtures/playback-content/` (new read root from `e00af5c7a`).

### Refresh and replay
- Branch reset to the merge's rebased stack top `3a6970a7` (range-diff vs `c2a0fa8f9` identical, no conflicts); `origin/main` still `4663085`, `AKROGON_BASE` refreshed to `4663085`.
- Replay 1, run `2fcd1375`, head `3a6970a7`: exit 1, `implementation/check-verify-1791976167797-3212893.log`. Same `playback-content` violation (line 118) plus one new red: `size-fit copies live under disjoint os.tmpdir roots removed by cleanup` timed out (34162 ms vs 30000 ms, lines 1667/7852) under three concurrent verify runs. No leaf cause in either; the map unit is the leaf-caused finding, size-fit is not in the diff.
- Comparison record `implementation/compare-verify-A.json` written before the single retry.
- Replay 2 (single retry, same command), run `18c5050b`: exit 1, `implementation/check-verify-1791976558714-3847012.log`. hooks:selftest fully green (3762/0); verify still red on the `playback-content` map entry only. size-fit classified `inconsistent`.

### Repair
- `bun run test:changed-paths:write` regenerated `test-changed-paths.json`: sole diff is the `playback-content/` entry listing `integrations:verify, test:canonical-section-coherence, test:local-business-coverage, test:playback-probe`, matching the checker's computed set. `bun run test:changed-reads` green.
- Commit `85ee8dc8e` on top of `3a6970a7`. Post-repair refresh: already on `origin/main` tip `4663085`, no rebase.

### Proofs and checks on `85ee8dc8e`
| Check | Exit | Log |
| --- | --- | --- |
| criterion selector proof (`bun test run-test-changed.test.ts`) | 1 (32 pass; only the 2 registered known-red emdash-kit units fail) | stdout |
| test:changed-reads | 0 | stdout |
| cheap | 0 | `check-cheap-1791976766709-220550.log` |
| cheap (unneeded repeat, flaked red on browser-owner SIGTERM under concurrent verify load; single retry) | 1 then 0 | `check-cheap-1791976795369-236663.log`, `check-cheap-1791976850785-293069.log`; record `compare-cheap-A.json` |
| selftest | 0 (3762 pass, 187 s) | `check-selftest-1791977054545-339378.log` |
| test_changed | 0 | `check-test_changed-1791977883906-821325.log` |
| verify replay (final, verbatim) | 0 (fast 247.5 s + core 316.4 s, run `b8edbc92`) | `check-verify-1791978619031-1539420.log` |

Replay accounting (required by the merge-repair rule): the rejected run `82b28f7c` ran the recorded verify command at base `4663085` / stack top `3a6970a7` and exited 1. The rerun after the repair ran the identical command (same args, scope and `AKROGON_BASE=4663085`) at base `4663085` / head `85ee8dc8e` and exited 0. Prior replays (runs `2fcd1375`, `18c5050b`) reproduced the recorded failure and the size-fit flake; records `compare-verify-A.json` and `compare-cheap-A.json` carry the per-unit outcomes. Both repairs' commits: before `3a6970a7` (merge rebased top), after `85ee8dc8e`.

## check.fix after red merge attempt b114c075 (2026-10-14, slot A)

Rejected verify at base `287d22b1d` / stack top `5f259ab1c`: first run red on a transient selftest fixture race; retry red in core on `variant-review-shared-browser.test.ts` launch count (`spawnedLaunches 20 vs 1`); base run at `287d22b1d` never reached core, so B left the unit `unverified`.

### Refresh and replay
- Leaf branch already sat at the rebased stack top `5f259ab1c`; `origin/main` unchanged (`287d22b1d`), `AKROGON_BASE` refreshed to `287d22b1d`. No rebase needed.
- Replay, run `5b578928`, verbatim command (same AKROGON_BASE): exit 1, `check-verify-1791980889225-1744350.log`. `framework:verify:fast` green (177.5 s, including the policy unit that flaked for B and `test:changed-reads` ok); `framework:verify:core` red on the same browser-count unit only.

### Investigation (F-browser-count, the unattributed red)
- Deterministic off-load: `bun test .claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts` alone fails identically (spawnedLaunches 20 vs 1).
- Root cause is pre-existing on main, outside this leaf's files: the test's `SELF_TEST_OUT` constant reads `REPO/.temp/homepage-variant-process/rendered-variant-review/self-test.log`, but `aa3697f03` moved `review-variants.mjs` selfTest output to `mkdtemp(tmpdir()) 'rendered-variant-review-*'`. The test therefore only ever reads stale leftovers. This worktree's `.temp/.../self-test.log` (41 `page-measure: runtime` lines) is a leftover of this morning's `test_changed`/verify runs at the pre-`aa3697f03` code path — those runs left `.temp` behind, matching the earlier selftest contamination note in this report.
- Base counterpart: `akrogon base-run --base 287d22b1d -- bun test ./.claude/skills/test-audit-design-impeccable/test/variant-review-shared-browser.test.ts`, run `9ec6a65f`, exit 1, `base-9ec6a65f-....log` — same test fails the same way (`existsSync` false, sparse base checkout has no stray `.temp`). Unit fails with and without the leaf and the diff touches none of its files: `known-red`. Validated record `compare-shared-browser-A.json` at single-file scope (leaf run and retry both `bun test` on that file at HEAD, red; base run red), superseding two earlier draft records. The phase move opened the repo red entry for this unit.
- The `.temp/homepage-variant-process` leftover was removed from this worktree as untracked scratch.

### Checks on `5f259ab1c`
| Check | Exit | Log |
| --- | --- | --- |
| criterion selector proof (`bun test run-test-changed.test.ts`) | 1 (32 pass; only the 2 registered known-red emdash-kit units fail) | stdout |
| test:changed-reads | 0 | stdout |
| cheap | 0 | `check-cheap-1791981767340-3577425.log` |
| selftest | 0 (3762 pass, 144.5 s) | `check-selftest-1791981924028-3618121.log` |
| test_changed | 1, then retry 1 — sole failing unit is the same proven known-red (`existsSync` mode after `.temp` cleanup) | `check-test_changed-1791982971458-3986242.log`, retry `check-test_changed-1791983921877-1037645.log`; unit registered via `compare-shared-browser-A.json` |

No code or test changes were made in this pass; the repair is the comparison evidence. The verify replay remains red only on the proven known-red unit, which the phase move accepts.

## check.fix after red merge attempt c07a285b (2026-10-14, slot A)

Rejected verify `6140167a` at base `f56003b9` / stack top `e9a17143`: `test:changed-reads` flagged map entry `emdash-kit/site/` listing `test:version-migration` after main's `45b02cf7c` removed the `.wrangler` purge read — the root is no longer read by any lane, so the writer drops the key.

### Replay, repair, proofs
- Leaf branch already at the tested top `e9a17143`; `origin/main` and `AKROGON_BASE` are `f56003b9`. Replay (verbatim, same AKROGON_BASE): exit 1, `check-verify-1791986378532-3330826.log` — same map violation at line 118; also the `test:browser-owner` SIGTERM flake under concurrent load.
- `bun run test:changed-paths:write` regenerated the map; sole diff removes the `emdash-kit/site/` entry (root no longer a read). `bun run test:changed-reads` green. Commit `40df78bd8`. Post-repair refresh: still on `origin/main` tip, no rebase.
- Removed this worktree's remaining stale `.temp` scratch (untracked leftovers from pre-`aa3697f03` runs).

### Checks on `40df78bd8`
| Check | Exit | Log |
| --- | --- | --- |
| criterion selector proof (`bun test run-test-changed.test.ts`) | 1 (32 pass; only the 2 registered known-red emdash-kit units fail) | stdout |
| test:changed-reads | 0 | stdout |
| cheap | 0 | `check-cheap-1791985017110-2467937.log` |
| selftest | 0 (3763 pass, 141.4 s) | `check-selftest-1791985162674-2483404.log` |
| test_changed | 0 (unit fixed on this base by `f56003b97`) | `check-test_changed-1791986125823-2685796.log` |
| verify replay, first | 1 (browser-owner SIGTERM flake only) | `check-verify-1791986378532-3330826.log` |
| verify replay, single retry | 0 (fast 166.3 s + core 378.9 s) | `check-verify-1791987050671-3641944.log`; record `compare-verify-replay-A.json` (inconsistent) |

Repair commits: before `e9a17143` (merge rebased top, rejected base `f56003b9` / head `e9a17143`), after `40df78bd8` (same base, rerun head `40df78bd8`, exit 0).
