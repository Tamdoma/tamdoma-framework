# Implementation report: rejects-swap-landed

Base: 925860536b820668133e6610f5d559eeded2c95a (freshened mid-pass from b3ea2a1b63896a34d164f9e673c0627acc233fbd after `shared-workflow-trim-area` landed; the rebase was a fast-forward of the leaf branch with no leaf commits at the time, recorded here with prior base b3ea2a1b and new base 925860536b).
Committed head: fc4e7ed61475b49959ed71c506bcae0cee687130 (one commit on the freshened base: the lesson line plus its history file).

## Outcome in one paragraph

No test in scope qualifies for the swap. Every test holding an `expect(<call>).rejects` site in the pool was solo-timed: 231 tests across 27 files, median 101 ms, p90 524 ms, p99 1185 ms, maximum 2032 ms — against a 5 s qualification floor. Zero tests reached even half the floor, so the median-of-three completion rule never engaged, no matcher was swapped, no test file was edited, and criteria 2, 3 and the per-file table rows of criterion 1 have no rows because their populations are empty. The deliverables are the measurement tables, the verify-stage wall-time record, the lesson, and this report.

## Pool construction (D1, D12)

Recomputed at implement time on the refreshed base:

- Part one: the four merged trim designs hold 179 unique entries total (deploy-trim-area 66, satellite-content-trim-area 38, site-build-trim-area 60, site-build-trim-1 15); 20 entries no longer exist at the leaf head; of the rest, 136 are `.test.ts`. The 23 non-`.test.ts` members (`.spec.ts`, `.test.mjs`, `.test.js`) were grep-verified to hold no `expect().rejects` sites, confirming D12 — the only `.rejects` in any of them is `assert.rejects` (node:assert) in `.claude/skills/design-bootstrap-image-slots/test/pipeline-contract.test.js`, out of scope per D2 and recorded here as observed-but-untouched.
- Part two: 259 tracked `.test.ts` files outside the union of all fourteen test-trim design lists and the two `emdash-shared-setup` owned folders — matches the plan-time count exactly.
- Union pool: 395 files, of which 27 hold `expect().rejects` sites, 222 sites total (plan-time counts were 28/227; same construction, counted at implement — drift is inside the noise of the plan's own estimate).

Site inventory: per-file counts and matcher forms in `/tmp`-built scan, reproduced in the tables below. Forms present in the pool at implement: `toThrow(string)` 117, `toThrow(regex)` 45, `toMatchObject(object)` 41, `toThrow(identifier)` 6, `toThrow()` bare 5, `.not.toThrow(string)` 4, `toBeInstanceOf(identifier)` 2, `toThrow(template-literal)` 2.

Dead code observation: workers `deploy-core.test.ts:1730` `expectPrepRegistryHalt` holds two `.rejects` sites and has no callers anywhere in the file — the sites execute in no test, cannot be timed or swapped meaningfully, and are excluded per D8's logic (no test exists to produce rows). Reported, not edited: removing dead code is outside this leaf's scope.

## Criterion 1 — the per-test table

**The table of tests solo-timing at 5 s or more is empty: zero rows.** Evidence is the complete discovery table of all 231 candidate tests at [`implementation/discovery-table.md`](discovery-table.md) — every row is one `akrogon run-check` invocation of `bun test ./<file> -t '^<exact title>$'` with the file's own script flags (D9), `./` path prefix, nonzero pass count, and the per-test `[Nms]` figure Bun prints. Distribution: median 101 ms, p90 524 ms, p99 1185 ms, max 2032 ms. The ten slowest rows:

| solo ms | file | test | log |
|---|---|---|---|
| 2032 | `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | missing env halts before external mutation | `check-d1-deploy-core-57508-1796566972649-2298330.log` |
| 1266 | same | a saved receipt is reused only with url smoke evidence | `check-d1-deploy-core-29651-1796566945525-2280018.log` |
| 1185 | same | wrangler deploy retry exhaustion uses deploy halt code | `check-d1-deploy-core-13717-1796566993108-2307810.log` |
| 1007 | `.claude/hooks/tests/satellite-live-replay-batch-phase.test.ts` | launchSkillSessionAsync done rejects when the session exits nonzero | `check-d1-satellite-live-replay-batch-phase-40806-1796566961548-2291243.log` |
| 940 | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | emdash go-live restores the deleted occupied record when the production build po[…] | `check-d1-deploy-core-12102-1796566969205-2296112.log` |
| 896 | same | public resolution fails certificate for expired and untrusted certs via real TLS | `check-d1-deploy-core-30970-1796567035475-2323124.log` |
| 842 | same | public resolution fails authoritative mismatch with valid TLS and HTTP | `check-d1-deploy-core-40536-1796567032991-2322761.log` |
| 776 | `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` | non-array scripts result halts deploy preflight | `check-d1-deploy-core-66822-1796566975097-2300048.log` |
| 751 | `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` | bring_up rejects drifted static media kit bytes before deployment | `check-d1-deploy-core-57598-1796566961140-2290920.log` |
| 741 | `.claude/skills/write-satellite-content/test/recorded-fit-pages.test.ts` | recorded-fit-pages criterion 5: a fresh plan refuses a fit bound to other pages | `check-d1-recorded-fit-pages-55407-1796566974433-2298575.log` |

Kept-swap column: not applicable for every row — no test qualified. Since the maximum is 2.4× below the 5 s floor, no plausible noise correction reverses the classification (the D4 model-choice reading of "at or near the line", 3.5 s, never engaged; recorded under `## Implementation notes` in plan.md). D4's under-threshold recording applies to all 231 as measured-under-threshold.

Measurement caveats, disclosed: two `test.each` families print duplicate titles (Bun prints `%s` literally, and `%j` collapses distinct values) so their `-t` runs executed both cases in one process — `skip liveness preserves an unavailable site's staged deploy (network=%s)` measured 108 ms for the pair and the malformed-pending-intent family 48 ms for the pair; both orders of magnitude under the floor. Dynamic-title loops (`apply-gtm-api` mismatch cases, record×tagType matrix, pages invalid-purchase-log cases, workers join-unrecorded cases, portal-push write-guard cases) were resolved to their expanded titles from the full-file logs before solo timing; expansion validity was cross-checked so that every one of the 231 rows is verified to hold at least one `.rejects` site.

## Criterion 2 — matcher-form scratch proofs

Vacuous: zero files changed, so the per-form-per-changed-file proof population is empty. No scratch copies exist; `git status` shows no test file modifications.

## Criterion 3 — unchanged test counts

Vacuous for the same reason. For the record, the full-file before runs (one `akrogon run-check` per candidate file, green, counts extracted) are in [`implementation/file-runs-before.md`](file-runs-before.md) — 27 files, all exit 0, e.g. workers `deploy-core.test.ts` 266 pass / 0 fail in 15.4 s wall, pages `deploy-core.test.ts` 70 pass / 0 fail. No after runs exist because nothing changed.

## Criterion 4 — summed solo times and verify-stage wall times

Summed solo time of the changed tests: **zero** — there are no changed tests. For scale, the summed solo time of *all 231 measured candidates* is ≈ 51 s (arithmetic over `discovery-table.md`), spread across verify lanes; the per-test `.rejects` share of that is unmeasurable because no test was slow enough to attribute inflation to.

Verify-stage wall times, one full `framework:verify` composition run through `akrogon run-check` per D10 (`check verify-wall2: 0 implementation/check-verify-wall2-1796568198381-2359294.log`):

| stage | wall time |
|---|---|
| `framework:verify:cheap` | 52.7 s |
| `framework:verify:core` | 880.3 s |

There is no pass line, per the criterion. There is no before/after pair: before = after because the diff is empty, so a second identical run was not bought. One earlier invocation (`check verify-wall: 143`) was discarded: it was launched orphaned by mistake, SIGTERMed mid-cheap-stage, and repeated correctly in the foreground per the plan's discard-and-repeat rule. Wall time recorded: ≈ 16.5 minutes for the verify-wall2 run.

## Criterion 5 — no new check, lint rule or test file

The branch diff contains zero test files, zero new files of any kind except `learnings/LESSONS.md` (one added line) and `learnings/history/2026-12-06-rejects-inflation-needs-a-heavy-promise.md` (new), both documentation the plan's Affected-docs section mandates. No `Test-Change:` trailers exist because no test file changed — the frozen-guard condition never triggers.

## Changed files and reasons

- `learnings/LESSONS.md` — one active lesson line per the plan's Affected docs.
- `learnings/history/2026-12-06-rejects-inflation-needs-a-heavy-promise.md` — the lesson's case/evidence/learning file.

No product or test files changed. No commits touch `src/test-files.ts`-matched paths.

## Commands run

| command | count | wall time | result |
|---|---|---|---|
| `bun install --frozen-lockfile --backend=copyfile` (under the install flock) | 2 | seconds | green |
| `akrogon run-check --name ffb-<file> -- bun test ./<file> <flags>` (full-file before runs) | 27 | ≤ 15.4 s each, parallel lanes | all exit 0, counts in `file-runs-before.md` |
| `akrogon run-check --name d1-<file>-<id> -- bun test ./<file> <flags> -t '^<title>$'` (discovery solo runs) | 231 (+2 calibration) | 119 s total driver wall, parallel lanes across files | all exit 0, one pass each (two rows ran duplicate-titled pairs), logs cited per row in `discovery-table.md` |
| `akrogon run-check --name verify-wall2 -- bun .claude/hooks/scripts/run-with-root-state-guard.ts -- -- bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core` | 1 (+1 discarded) | ≈ 16.5 min | exit 0; stage wall times above |
| `akrogon verify` (implement end, committed head) | 1 | ≈ 3.5 min | red through `cheap` exit 137 — `test:stop-census` case "a release tree ships no verification reference to the dropped scoreboard and its cheap lane executes" (`release-drop.test.ts:93`, child cheap lane SIGKILLed, status 137) |
| `akrogon run-check --name 'cheap'` (retry of the same command, same scope) | 1 | ≈ 4 min | red, exit 137, identical failure — `check cheap: 137 implementation/check-cheap-1796568799445-3255561.log` |
| `akrogon verify --known-red` (committed head) | 1 | ≈ 4 min | exit 0 (pass): the base at merge-base f956524bd7 fails the same real test title identically — base log `check-cheap-1796568977594-3386795.log` vs head log `check-cheap-1796568656244-3051964.log` |

No paid operations, no grants consumed, no env values touched. No `Missing:` inputs blocked anything (no live-input test was in the pool's measurement path — all fixture-driven).

## Red-check judgment record (lifecycle-rules)

The implement-end `akrogon verify` ran `cheap` red (exit 137) with no cause in the leaf's diff — the diff is one documentation line and one history file, touching nothing executable. Judgment path: one retry of the identical command, red again; `akrogon verify --known-red` on the committed head, exit 0. The two-log read agrees with the pass: the red name `release build drops the scoreboard folder > a release tree ships no verification reference to the dropped scoreboard and its cheap lane executes` is a real test title, and it fails identically on the base at the merge-base (f956524bd7) — same assertion `release-drop.test.ts:93`, same `Received: 137`, the spawned lane SIGKILLed. The head shows no failure the base lacks; the leaf's docs-only diff holds no plausible cause; both runs ended by the runner's own summary (`test:stop-census` reported `Exited with code 1` after printing its counts, and `framework:verify:cheap` propagated 137 as its own exit). Judgment: agrees with the pass. Filed as base red: https://github.com/Tamdoma/tamdoma-framework/issues/1026. Corroborating host fact: the same day's full `framework:verify` measurement (verify-wall2) ran the same cheap stage green in 52.7 s, so the red is load-dependent, consistent with the filing. The leaf's own done-criteria proofs are the measurement tables above, which stand on their own runs, not on this cover.

## Known limitations and unverified criteria

- Discovery solo times are single runs (not medians) for the 229 tests under the 3.5 s engagement line; this is the D4 design with the recorded model-choice reading, and the 2.4× margin to the floor makes the classification robust.
- Cross-lane measurement noise existed (other leaves' verify lanes shared the host). As argued in the implementation notes, noise inflates and therefore cannot manufacture an under-5s reading for a truly heavy test.
- The two duplicate-title `test.each` families were measured as case pairs rather than individually; both are two orders of magnitude under the floor.
- Criterion 4's before/after pairing degenerates to a single record because the diff is empty; the criterion's arithmetic object (changed tests) is empty.
- Two `toThrow(template-literal)` sites (formspark-provision:317, lens.test.ts:1046) interpolate env-var/command names — irrelevant at implement since nothing was swapped, recorded for `rejects-swap-rest` completeness.
