# Map C: fix rounds and failed leaves (blind, independent)

Window: 2026-10-14 to 2026-10-25, framework repo, unless stated.
Sources: `issues/log.jsonl` (2,143 transitions), `issues/merge-attempts.jsonl` (443 attempts), `issues/verify-runs.jsonl` (1,219 runs), `issues/timings.jsonl`, closed-leaf `review-*.md` samples, akrogon `check-issue`/`merge-issue` skills, the 11 named lock charts.

Brief numbers reproduce exactly: 265 merged leaves, 321 `check.fix` entries (mean 1.21; 93 leaves 0, 93 leaves 1, 79 leaves 2+), 86 leaves with 2+ merge entries (111 extra entries), 78 transitions to `failed` over 37 leaves. All 37 failed leaves later merged. `failed` is a cost, not a death rate.

## Findings

### F1. Where `check.fix` entries come from

321 entries: 185 from `check.repair` (58%), 106 from `merge` (33%), 30 from `failed` (9%).

1. Repair-to-fix (185). Slot B repaired in pass and went straight to merge only 62 of 259 repair visits. Sample of 25 handed-off leaves, reason coded from review B:
   - 40% test-expectation correction. The skill reserves any expectation change for A.
   - 40% missing case, capture, or recording that an existing runner can produce. The skill routes this to A by rule.
   - 10% plan or design correction, 5% live or paid rerun, 5% merge residue.
2. Review findings (sample: 44 Fix findings, 21 fix-verdict leaves in `issues/closed/`):
   - 43% concrete code or behavior defect, reproduced by the reviewer.
   - 25% missing or weak proof. Test asserts the wrong thing, or no test would catch criterion failure.
   - 25% doc or contract drift. Stale catalog rows, enums, skill counts, STATUS command lists.
   - One reviewer false positive in 44. The fix bar is not the problem.
3. Merge-to-fix (106) is F2.

Lost time: `check.fix` phase check execution totals 44.7h in `timings.jsonl`. Phase dwell sums to 116h, but dwell includes seat idle time (median visit 6 min), so use the 44.7h figure.

### F2. Why leaves bounce from merge

443 merge attempts: 260 merged, 176 red, 7 ejected. Split by shape:

1. Stack attempts (members listed): 72 red of 76, 8.0h. All before 2026-10-20. Stacks were deleted 2026-10-19 (akrogon chart `merge-stacks`, fork `stack-fate`). Closed cause, do not count it as current waste.
2. Solo attempts: 104 red of 367 (28%), 22.1h of attempt time. Post-stack solo red rate is unchanged (45 of 146 since 2026-10-20).

All 84 solo-red holders classified from their review B merge sections (dominant cause per holder):

1. About 62 leaf-caused, found only at merge scope. Leaf checks run leaf tests plus cheap. Merge runs global meta-tests for the first time on the integrated diff: `verify-aliases`, `gate-route-binding-replay`, `validate-handoff-schema`, `recording-replay` census, stale baselines and recordings. The leaf changed a shared contract and an expectation elsewhere still asserts the old world.
2. About 8 sibling-merge conflicts. New main changed a shared surface between review and merge.
3. About 9 flake or load timeouts, green on unchanged rerun. About 7 more unresolved flakes that never went green and could not be absorbed by the known-red base comparison, so they bounced to `check.fix` with nothing to fix.
4. About 3 environment: GitHub auth, 48 GiB admission gate, host load.

Merge-scope verify fails 49% of runs (246 of 507) against 4% for leaf-scope cheap (25 of 702). The first run of the global suite happens at the most expensive point in the leaf's life.

### F3. Why leaves go to `failed`

78 transitions, all `cause: blocked`. Coded by the primary resume ask in `failure.reason` (categories overlap, one code per row):

1. 40 paid or live run grant exhaustion (51%). One leaf, `homepage-chain-recording`, is 19 of 78. Each paid run failing costs one `failed` stop plus one operator re-grant, by contract design.
2. 15 host or environment: verify admission memory gate, idle-host windows for CPU proof, load timeouts, GitHub auth (2).
3. 13 criterion red as written: numeric cap unreachable in leaf scope (`playback-one-browser` 44.1s against a 25s cap, `render-fixture-once`, `selftest-no-copies`), or missing replay machinery the criterion assumed.
4. 6 flake or base-red not caused by the leaf, 3 operator decision on criterion meaning, 1 other.

Most `failed` stops are written into the contract before implementation starts. The seat discovers them late because nothing checks feasibility at plan time.

### F4. Loops have no owner

`fix_rounds` cap (framework 8) binds only the chart door direct route. Nothing in akrogon source enforces it in the lifecycle. Two lock charts (`realistic-fix-bar`, `reviewer-repair`) put the cap off-route. Tail: 39 leaves took 3+ `check.fix` entries, 70 entries happened beyond a leaf's second, max 7. Every tailed leaf eventually merged.

## Candidates

### I1. Run merge-only meta-tests at leaf scope when the diff touches their inputs

- Change: extend the existing `test_changed` shared-file mapping so a diff touching hooks, skill manifests, recordings, or generated registries selects the named global meta-test files at implement and review time. No new runner, no full verify per leaf.
- Where: framework `test_changed` mapping (open leaf `test-changed-shared-files` from the framework `leaf-speed` lock), read by akrogon `run-check`.
- Measured share: targets F2 cause 1, about 62 of 84 solo-red holders. Up to about 60% of solo reds (about 62 of 104 attempts, about 13h of the 22.1h solo-red attempt time) move to a cheap leaf-scope failure, plus their share of the 106 merge-to-fix entries.
- What it could break: mapped leaves pay minutes more per check run. A wrong mapping still misses, and merge verify remains the backstop, so a miss costs nothing extra. Risk removed by mapping only structured surfaces and measuring added leaf check time on the first leaves.
- Evidence tier: practitioner. Counts from logs plus all 84 holder review files.

### I2. Let slot B produce a missing case, capture, or recording in `check.repair`

- Change: remove one exception from the repair list. B may run an existing, unmodified runner to produce the missing proof artifact. Runner edits and expectation changes stay with A.
- Where: akrogon `check-issue` skill, `check.repair` section.
- Measured share: about 40% of the 25-leaf handoff sample. Applied to 185 repair-to-fix transitions, about 74 transitions (23% of all 321 `check.fix` entries) plus their re-review passes.
- What it could break: B creates evidence for a criterion B also judges. Remove that by requiring the runner unchanged, raw output committed, and slot A re-review limited to capture-backed criteria. This re-opens part of the `reviewer-repair` lock with new evidence: the exception list, not B's capacity, produces most handoffs.
- Evidence tier: practitioner for the share. The risk trade-off is an operator policy call (Q1).

### I3. Grant paid and live runs as one ceiling, not one stop per run

- Change: readiness grants name a total ceiling (dollars or run count) for a criterion's proof. The seat reports each run, repairs, and reruns inside the ceiling. `failed` fires only at the ceiling or on a defect class the grant excludes.
- Where: chart-door contract writing and leaf readiness grants. No code.
- Measured share: F3 cause 1, 40 of 78 `failed` transitions (51%). `homepage-chain-recording` alone would go from 19 stops to a small number of ceiling stops. Run cost is unchanged. Operator round-trips and seat restarts are what disappear.
- What it could break: spend runs away inside a badly set ceiling. Remove that with a dollar ceiling, per-run spend lines in the report, and the existing rule that a leaf-caused defect found by a run is reported before the next run starts.
- Evidence tier: practitioner for counts, operator for the ceiling shape (Q2).

### I4. Require base evidence for numeric caps and live-proof criteria at plan time

- Change: one line in the plan contract. A criterion naming a numeric cap quotes the measured base value. A criterion naming live or paid proof names the offline replay that stands in for it, or the I3 grant. Plan synthesis returns the leaf instead of guessing.
- Where: chart-door contract writing, checked in `plan-issue`.
- Measured share: F3 cause 3, 13 of 78 `failed` transitions, plus part of cause 4 where the criterion named a check already red at base (lesson in `learnings/LESSONS.md`, 2026-09-13).
- What it could break: charting gets slower for leaves with caps. The cost is one base measurement the plan seat usually runs anyway. Nothing downstream changes shape.
- Evidence tier: practitioner.

### I5. Isolated rerun of red units before a solo merge goes red

- Change: on a solo merge verify red, rerun only the red units in isolation before the whole-suite unchanged rerun. Green isolated plus untouched paths plus a timeout or setup signature counts as inconsistent. Assertion failures never qualify.
- Where: akrogon `merge-issue` skill endings, using existing `--known-red` plumbing.
- Measured share: F2 causes 3, about 16 of 84 holders (19% of solo reds). Saves the whole-suite rerun (median 8.5 min per red solo attempt) and the nothing-to-fix `check.fix` bounce for the 7 unresolved-flake holders.
- What it could break: a real load-only or concurrency defect passes in isolation. Remove that by qualifying only timeout and setup-hook signatures on paths the diff does not touch, and recording the isolated result in the review file.
- Evidence tier: practitioner for the flake counts, better-than-training for the signature rule (matches how seats already argue these cases by hand).

### I6. Cross-check structured enumerations in the cheap check

- Change: extend `contracts:verify` or cheap with three structured cross-checks named by review findings: skill catalog input keys against subroutine manifests, schema enum against STATUS command list, published skill counts against the registry. Structured files only, never prose.
- Where: framework verify scripts.
- Measured share: F1 doc drift is 11 of 44 sampled findings (25%). Findings do not convert one-to-one into rounds, so claim only up to about 25% of first-review Fix findings in sampled leaves.
- What it could break: a brittle check that couples to wording. Remove that by parsing YAML, JSON, and frontmatter fields only, per the function-over-form rule already in force.
- Evidence tier: practitioner, small sample (44 findings).

## Rejected

- R1. Lower the fix bar or add a second reader. One false positive in 44 sampled findings, 43% concrete defects. The bar is producing real repairs. Also locked by `realistic-fix-bar` and `reviewer-repair`.
- R2. Run full `framework:verify` at implement on every leaf. At median 5.5 to 8 min across 265 leaves it adds about 35h to save at most 22.1h of solo-red time. I1 gets most of the gain on the touched subset only.
- R3. Hard `fix_rounds` cap in the lifecycle. 70 entries sit beyond a leaf's second round and every such leaf merged. A cap trades finished leaves for operator stops. If anything, this is an escalation question (Q4), not a cap.
- R4. Structured failure-cause field. Locked closed by the akrogon `failed-cause` chart. No new evidence of a watch misjudgment in this window. The dead `attempts` reader in `next.ts` is cleanup, not speed.
- R5. End stack merge attempts. Already done 2026-10-19. Zero stack attempts since 2026-10-20.
- R6. Speed up verify core by re-dealing waves. Measured unreachable in the framework `verify-core-waves` chart (`rest-d` alone is 73% of core).

## Questions

- Q1. May slot B produce missing captures with an unmodified runner if slot A re-reviews the capture-backed criteria (I2)?
- Q2. Paid-run ceilings: dollars, run count, or both, and who sets the number at chart time (I3)?
- Q3. What added leaf-scope check time is acceptable on mapped leaves to cut merge reds (I1)? Suggest a 2 minute budget, measured on the first leaves.
- Q4. At a leaf's third `check.fix` entry, should anything happen other than another round? Options are nothing, or an audit that may propose a split, which the akrogon `leaf-run-stalls` lock already allows.
- Q5. Who owns the list of timeout signatures that qualify for I5, and where does it live so it does not grow by anecdote?

## Top 3

1. I1. Biggest measured pool: about 60% of solo merge reds and their share of 106 merge-to-fix entries, removed by finishing a mapping leaf that already exists.
2. I2. About 74 of 321 `check.fix` entries removed by deleting one routing exception. Needs Q1 answered first.
3. I3. 40 of 78 `failed` stops are grant bookkeeping, not defects. Contract wording only, no code, biggest cut in operator round-trips.
