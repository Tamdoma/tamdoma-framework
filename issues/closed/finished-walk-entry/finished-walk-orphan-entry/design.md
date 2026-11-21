# Design: finished-walk-orphan-entry

## Binding decisions, verbatim

### Signposts (forks/signposts.md, Taken; A's picks under full autopilot, not operator words)

Questions:
4. Where fixes sit. 4a fix the producer of the wrong state or the false check itself; no new acceptance path, gate or fallback unless a lock names it or nothing else catches the failure. 4b add an acceptance path per false positive. Steers #772, #762 and every checker leaf.
5. Proof and split. 5a recordings and synthetic fixtures; recorded evidence stays tied to the inputs it captured and changed behavior is proven separately; a paid re-record only when a leaf changes a model-facing input, under an operator-approved grant, one re-record leaf per recording family when several leaves change its inputs; deterministic work split from re-record work; one leaf per independently checkable outcome; blocked-by only on consumed output. 5b fresh live runs, one leaf per seed. Steers grants, the needs sheet and leaf split.
6. Consumers. 6a consumer repos are evidence, never edited; no migration of deployed sites; a producer that changes a field makes its consumer fail loud with no old-shape fallback, and a kit-file change's finding line names the re-copy. 6b leaves carry migrations. Steers every producer and kit leaf.

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

Excluded here: signposts 1, 2, 3 and 7 (chart order, locks, lead-agent headings, new capabilities); this chart has no seed lock.

### Taken: left-walk-entry.md

A's picks under full autopilot (signposts: A), 2026-11-20, not operator words:

- 1a, narrowed by B F5: skip only records whose handoff names the leaving blueprint (same identity check as `deleteBlueprintPhaseRecords`) and whose phase is history of that walk; every other unfinished blueprint record still refuses. Reason: makes the final advance match every mid-walk advance; `residue-triage.md` already says a completed walk leaves every walk phase quiet; one filter (signpost 4a, removing over adding). Rejected 1b: its recovery refuses in the seed's own case and writes an unacceptable hard break into the next walk. Rejected: auto-advance refusing on unfinished siblings (forces reruns), deleting at the final advance (loses receipt evidence), an age clause (a guess), a record-only recheck close (cannot resolve `shell-running`). Standing dissent: B (a later success cannot prove the old worker stopped; F3).
- 2a. Reason: the walk unsticks without it; the producer needs the consumer's `.hook-state.json` backup to read `suspended_stop.conditions`. Recorded under Off route.
- Binding avoidance mechanisms: refusal stays for an unfinished record in the leaving walk's current slot and for another blueprint's record; the receipt lists the skipped record without `completed_at` and its readers skip it; recheck on a left-phase unfinished record prints a reason naming the left phase, and passed-record cases keep "completion already passed". Cost accepted: a worker still writing when the next blueprint is entered is not caught, as at every mid-walk advance today.

Correction, A's, 2026-11-20, after the final-shape check (../slots/final-check-B.md [C]2, ../slots/final-check-D.md K4): the skip no longer uses `phaseIsHistory`, which ignores slot order (B) and goes false when the finished blueprint stops resolving after an update (D K4). `enterBlueprintChecked` skips an unfinished record only when its handoff names the leaving blueprint and the leaving walk's saved `phase` is `completed` (the test `buildWalkReceipt` uses for `finished`); every mid-walk entry refuses on any unfinished blueprint record as today, which is right because departed-phase records were already swept. Recheck's diagnostic: an unfinished record whose walk has left its phase (completed walk) gets a reason naming that, for inline and deferred records (B: deferred records reach `replayDeferred` before `eligibility`), and a member of the current parallel slot is never told its phase was left (slot membership, B).

### Taken: split.md

A's pick under full autopilot (signposts: A), 2026-11-20, not operator words: 1a. Issues `accepted-deliverable-close` (leaf `deliverable-acceptance-close`, #763), `finished-walk-entry` (leaf `finished-walk-orphan-entry`, #765), `top-level-phase-write` (leaf `progression-field-write`, #773). Reason: one completion owner per seed, each closes as soon as its leaf lands (speed, signpost 5a one leaf per outcome). Rejected 1b: all seeds wait for the slowest leaf.

/home/ivan/.akrogon/releases/ceb444fa08d15c8f39ccbbe1bcf5edea0bae2b40/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: bug fixes proven red-before, green-after by the smallest test at the CLI and hook boundary (`enter-blueprint` via `enterBlueprintChecked`, `recheck-completion.ts`), with synthetic hook-state fixtures; each refusal case is a done-criterion with one right answer written at charting. No model or outside stage, no recording, no paid call, no machinery: `runEnter`, `seedRecord`, `runDecide` (`phase-advance-decisions.test.ts`), `seedSuspendedRecord`, `seedSuspendedShells` (`phase-advance-replays.test.ts`), `seedCloseFixture` (`stop-excluded-worker.test.ts`) and `walk-receipt.test.ts` build the states.

## Held disagreements

- not a decision, the decision stands: against forks/left-walk-entry.md 1a. Fact: a later passing attempt and a completed walk do not prove the old forked worker stopped writing (`checkedProgression` in `posttool-core.ts` advances on a passing sibling; `handleSubagentStop` judges live shells separately). Evidence: ../slots/forks-rebuttal-B.md F3. Consequence: a worker still writing when the next blueprint is entered is not caught. Raised by B; state: unanswered (A's pick under autopilot records it as an accepted cost, the same exposure as every mid-walk advance).

## Leaf architecture

Owned surfaces: `enterBlueprintChecked` (`.claude/hooks/infrastructure/hook-state-checkpoint.ts`); `buildWalkReceipt` and its receipt type (`.claude/hooks/infrastructure/walk-receipt.ts`); `eligibility`, the left-phase branch and the deferred route ahead of it in `main` (`.claude/hooks/scripts/recheck-completion.ts`); tests under `.claude/hooks/tests/`.

Interfaces: the skip predicate reads the record's handoff blueprint identity with the check `deleteBlueprintPhaseRecords` uses (`sameBlueprintIdentity`) and the leaving snapshot's saved `phase === 'completed'`; it does not resolve the blueprint's phase list and does not use `phaseIsHistory` (no slot order; false when the blueprint stops resolving). The receipt entry for an unfinished record omits `completed_at` (type optional, no invented stamp).

State the change alters and its consumers:
- the walk receipt file: written by `enterBlueprintChecked`; no code in the repo reads the saved file (`latestCompletedPhaseDispatch` reads live `skill_dispatches`) (D B1, B F6). Typing `completed_at` optional lets the compiler find every in-memory use, including entry's use of receipt opening times.
- `deferred_progressions`: entry today deletes dispatch records and the checkpoint gate but not deferrals (only `rewindChecked` prunes them); readers are recheck's kind test and `stillWaiting`, `effort-evidence-reconcile.ts`, and the take/replay helpers in `hook-state-tracking.ts` (D B3). Criterion 6 removes a deleted record's deferral.
- recheck refusal text: `lost-receipt-replay.test.ts` asserts "completion already passed" at passed-record sites, which keep it. Open for the plan: which assertions, if any, reach the new left-phase branch.
- deferred records: `main` sends non-inline deferred records to `replayDeferred` before `eligibility`. Open for the plan: where the completed-walk reason is decided so both routes give it. The reason keys only on the saved `phase: completed`; mid-walk refusal texts (including a current parallel-slot sibling refused "completion already passed" today) are unchanged and out of scope.

Exclusions: why the late SubagentHandback never completed the `shell-running` suspension (Off route, needs the consumer's `.hook-state.json`); auto-advance waiting on unfinished siblings; the TTL exemption of completed-walk records (D X4); triage problems or hard breaks outliving a walk (D Q5); `stop-excluded-worker.ts`; `#792` supersession (`advance-phase.ts`, repair-loop-closure leaves); consumer repos.

Dependencies: none.
