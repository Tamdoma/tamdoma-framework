# Map D: repair-loop-closure

Slot D, 2026-11-20. Framework main at 0fcd620852. Buffalo Exterminators read at f772a0b07 plus its working tree. Korvat has no local clone (N8), so its shapes come from the seed text and from main's `ecommerce-website` blueprint.

Evidence tiers used: operator (lock text), better-than-training (file inspected today, path and function named), model-knowledge (marked where used).

## 1. The loop as a system

Stock: entries in the gate run's `repairs.json`, plus failed dispatch records for the phase. The phase closes only when both are empty (`checkGateRule` in `.claude/workflow/scripts/advance-phase.ts`).

Inflows:
- I1. Script-check findings (`failing_checks`) from render, image, meta, nav and contrast coverage.
- I2. Model-judged findings (`rendered_review`) from `finished-site-review.md`.
- I3. Failed repair-batch records (`failure_evidence` on a `dev-assemble-batch` record).

Drains, and who can use each inside `development-render-verify`:
- X1. `dev-assemble-batch` repair of a page file. Admitted by `phaseAdmitsSkill` (`.claude/hooks/infrastructure/phase-actor.ts`), which admits the phase skill and `repairs_with` only.
- X2. Direct `dev-build-astro` route `apply-change` on a file in the Astro project, then rebuild and gate rerun. Direct mode is outside the phase guard.
- X3. Sanctions register. `test-verify/SKILL.md` Step 3 runs `sanctions-register/index.js check --rule-id <subroutine> --scope <cited artifact>` per finding. A match downgrades the finding to WARN before emit, so it never reaches `repairs[]`. Register: `.spec/workspaces/<workspace>/sanctions.yaml` (`.claude/workflow/orchestrator/verification.md`, `## Sanctions`).
- X4. `operator_dispositions`. `mapFindings` in `.claude/skills/_shared/scripts/gate-repairs.ts` moves a `rendered_review` finding with `producer: operator` out of `repairs[]`. It never blocks close.
- X5. Supersede or acceptance of a failed record (`recordSuperseded`, `recordExcusedByAcceptance`).

Stuck points on main today:
- S1. Template pages have no unit, so emit stops on `UNMAPPABLE_FINDING` and writes no file. No drain can start. Lock #777 removes it.
- S2. Shared-file causes go to X1, which cannot edit the file. The worker adds route branches. Lock #778 sends them to X2.
- S3. `write-batch` and `design-compose-batch` entries sit in `repairs[]` with no admitted producer. Lock #779 moves them to X4.
- S4. A failed repair record never drains through X5 when the fix landed through X2, and the prescribed recheck moves `completed_at` past the passing gate. Lock #792 fixes both.
- S5. A proven checker false positive has a drain (X3) that no refusal or runbook names. This is #772.
- S6 (new, see M1). `rendered_review` units on shared components still go to X1 with no rule.
- S7 (new, see M4). X4 has no outlet on a passing gate. The list is written and nothing prints it.

## 2. Per lock: what main lacks and whether the Buffalo hunk applies

### #777 (page-unit derivation)

- Main lacks all of it. Six one-line prose hunks: `render-coverage.md` (the derivation sentence), `image-coverage.md`, `nav-render-coverage.md`, `meta-content-coverage.md`, `text-contrast-measurement.md`, and the `dev-assemble-batch` bullet in `finished-site-review.md` Step 4.
- Hunks apply as written. `diff` main against Buffalo shows only those lines differ in the five coverage files.
- `finished-site-review.md` in Buffalo also carries #793 hunks (`capture_id`, `reused`, `prior_review`). Drop them here. They belong to browser-gate-cost.
- Main-side mechanics: none. The page map shape is the same on main (`PageMapEntry` in `.claude/skills/_shared/libraries/page-map/index.ts`: `route`, `unit_id`, `data_file`, `template`, `sources`).
- Evidence: Buffalo `website/.page-map.json` has 134 entries, each with exactly one `src/pages/` source. The three status pages carry `unit_id: null` and a `src/pages/` source that no manifest unit owns. Tier better-than-training, 2026-11-20.

### #778 (shared-file causes)

- Main lacks the one paragraph at the end of `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md`. The hunk applies as written.
- `dev-assemble-batch/SKILL.md` and `phase-actor.ts` are identical on main and Buffalo. `REPAIR_OWNERS.component` exists on main (`gate-repairs.ts`).
- Buffalo's `gate-repairs.ts` adds `composition: { skill: 'design-create-compositions', route: 'apply-change' }` to `REPAIR_OWNERS`. Main never had it (`git log -S` empty). It belongs to another seed. Do not port it here.
- The lock has no parent-facing hunk. See M3.

### #779 (upstream producers)

- Main lacks one paragraph in `finished-site-review.md` Step 4. The hunk applies as written.
- No code is needed. `mapFindings` on main already routes `producer: operator` plus `kind: rendered_review` to `operator_dispositions`, and `batch-lane.ts repair` prints `OPERATOR_DISPOSITION` lines.
- `parallel.md` has no #779 hunk in Buffalo. Its only diff is line 114, where Buffalo is older than main. Drop it.

### #792 (rerun supersede, recheck stamp)

Main lacks all of it. The Buffalo hunks do not apply as written to `advance-phase.ts`. They apply to `hook-state-tracking.ts` and to both test files.

Mechanics the port must adapt to:
- A1. `PhaseRecord.handoff` is nullable on main and every reader goes through `viewOf(entry)` (`HandoffView`). Buffalo reads `entry.handoff.skill`, `.phase`, `.blueprint` directly.
- A2. `isRepairRecord` on main takes the view, and the parsed envelope is already cached as `view.repairs_envelope`. `repairAcceptedByGateRerun` should read it from there. Buffalo re-parses the file.
- A3. `HandoffView` and `WorkIdentity` (`hook-state-core.ts`) carry `route` and `handoff_id` but no `scope`. Read `scope` from the parsed handoff file. Pick: skip any candidate whose `handoff` is null, because `boundGateRepairs` needs the file anyway for `outputs` and `inputs.phase_handoff_path`. Rejected: adding `scope` to `WorkIdentity`, which changes stored state for a field one rule reads.
- A4. `checkGateRule` on main refuses when `latest.handoff === null` before the repairs lookup. Keep that guard and give `boundGateRepairs` a non-null handoff.
- A5. `recordSuperseded` has four callers on main (manifest rule, gate rule, `triageRefusals`, plain-phase close in `decide`). All four get the new rule. It only fires when the origin gate record sits in the same phase's records, so non-gate phases are unaffected.
- A6. `finalizeDispatch` on main is the same shape as Buffalo's pre-image. The three-line hunk applies. Buffalo's other diffs in that file are Buffalo being older (`queueSuspensionNotice`, `renderHeldPrint`, `work_identity` on replacement). Drop them.
- A7. `close-attempt-records.test.ts` on main has the helpers the new case uses (`writeHandoff`, `blueprintHandoff`, `openDeclaredOutputWindow`). The Buffalo line-448 hunk is a stale typing difference. Drop it.
- `gate-input-scope` is not on this chart's surface. No file here names it.

## 3. Findings against the locks

Each is a fact with evidence and a consequence if built as written. A decides whether each is a dated correction.

### M1. #778 D1 covers `failing_checks` only. `rendered_review` units have the same hole.

- Fact: `dev-assemble-batch/SKILL.md` maps two repair kinds for this gate, `failing_checks: targeted/failing-checks` and `rendered_review: targeted/rendered-review`. `targeted/rendered-review.md` says "Fix only the defects named" and "Change nothing else", with no rule for a cause outside `path`. It is byte-identical on main and Buffalo.
- Fact: `finished-site-review.md` routes `colors`, `product-first-screen`, `image-delivery` and `card-navigation` defects to `dev-assemble-batch`. On an ecommerce site those causes sit in shared card and image components.
- Consequence: on Korvat, a `rendered_review` unit whose cause is a shared component gets the same page-only worker with no rule. It adds a per-route branch or returns `done` unchanged. That is the outcome the lock's done-when forbids for "a render-verify repair round", not for one kind.
- Buffalo's proof did not cover it. Its 11 units were render-coverage `failing_checks`.
- Pick: the same paragraph in `rendered-review.md`. Cost: one paragraph. Each targeted doc is injected alone, so a pointer to the other file does not reach the worker.
- Tier: better-than-training, 2026-11-20.

### M2. #778 D1 sends a checker cause to a lane that cannot reach the checker.

- Fact: the Buffalo paragraph lists "the checker itself" as a cause, then says the parent "repairs that file once through `dev-build-astro` route `apply-change` (kind `component`)".
- Fact: `dev-build-astro/subroutines/targeted/apply-change.md` uses `output_path` as the Astro project root and `repair.path` relative to it. The checker lives under `.claude/skills/test-verify/`.
- Consequence: for a checker false positive the worker reports `failed` and the parent has no lane. This is #772's case.
- Pick: keep "report the unit failed, name the checker". Split the remedy sentence: files in the project go to `apply-change`, a checker cause goes to the exit in section 5. Cost: a few words.

### M3. #778 D2 and D3 have no text the parent reads.

- Fact: the only #778 hunk is in `failing-checks.md`, which `inject-context` delivers to the batch worker. `parallel.md` Repair Lane, the parent's runbook, names the direct `apply-change` lane only for `development-foundation-component-verify`. The seed's own "Suspected cause" says so.
- Fact: the close refusal for a failed record appends `recordReplayHint`, which points at replaying the same batch.
- Consequence: a fresh orchestrator session gets `failed` units, a replay hint, and no instruction to dispatch `apply-change`, revert workarounds (D3), rebuild and rerun. Replaying the batch fails the same way.
- Pick: one parent-facing paragraph in `parallel.md` Repair Lane. It is the same paragraph #772 needs (section 5). Cost: one paragraph, written once.

### M4. #779 D2 turns a blocking finding into one that nothing surfaces on a pass.

- Fact: Step 4 of `finished-site-review.md` says the verdict is `pass` "when every finding carries `producer: operator`". The lock sets the producer before the verdict.
- Fact: `OPERATOR_DISPOSITION` lines are printed only by `batch-lane.ts repair`. `parallel.md` Repair Lane step 4 runs that print inside the repair flow. `advance-phase.ts` never reads `operator_dispositions`. The phase has `checkpoint: false` in all three website blueprints.
- Consequence: when the only findings are upstream-producer ones, the gate passes with `repairs: []`, the parent goes straight to `advance-phase`, and the phase closes. A real `missing-action` or `shape-fit` defect ships unless the parent chooses to read the log. D3 assumes the operator saw the line.
- This weakness exists on main for status-page findings. The lock widens it from layout nits to real content and composition defects.
- O1 (pick): `advance-phase.ts` prints the bound envelope's `operator_dispositions` when the gate rule passes. It already holds `found.envelope`, and `parseRepairsEnvelope` already returns the list. It prints, it does not refuse. Cost: a few lines and one test. It drains every repairs gate, including satellite `cross_site_copy_review`.
- O2: a sentence in Repair Lane telling the parent to run the operator print on a pass too. Cheaper, model-dependent.
- O3 (rejected): keep verdict `fail` for these findings. `repairs: []` on a failed verdict breaks "`repairs: []` only on acceptance".

### M5. #779's paragraph names a lane that cannot fix a composition finding.

- Fact: the Buffalo paragraph tells the operator, for both producers, to rerun "through the selected-page rewrite lane". `parallel.md` Selected-page rewrite starts at write-content prep with `rewrite_unit_ids`, and its extraction step selects rows "whose `spec_path` is a changed writer page". No step changes a composition map.
- Fact: `finished-site-review.md` routes `missing-action` (composition never declares it) and `card-navigation` (link the composition never declared) to `design-compose-batch`.
- Consequence: for a composition finding the named lane changes nothing and the finding returns on the next gate run. Buffalo's proof had one `write-batch` finding only. Korvat's product cards make the composition case likely.
- Pick: name the lane per original producer. `write-batch`: selected-page rewrite. `design-compose-batch`: `design-create-compositions` route `apply-change` (exists on main, `SKILL.md` route table), then extraction of the affected units, finalize, approved save and build. The evidence already names the admitting phase per D2. Cost: one sentence.
- Not proposed: a scoped rewind mode. The lock rules it out.

### No finding against #777 or #792

Both hold on the shapes I could check. Section 4 covers #792's two open items. Pitfalls R1 to R3 cover #777.

## 4. #792's two "Not verified" items

### NV1. Does anything rely on a same-outcome restamp? No.

- The cited lines are `closeSessionEndedAttempt` (`hook-state-tracking.ts`). Its guard compares `completed_at` with a snapshot. Its only caller, `stop-excluded-worker.ts`, snapshots `completed_at: undefined` for an unfinished attempt. A first completion still stamps under the fix, so the guard still rejects.
- `bindAndClaimDispatchAttempt` has the same guard for the recheck route. A concurrent recheck still trips it, because the first one moves `claimed_at`.
- A re-dispatch never inherits an old stamp. `openDeclaredOutputWindow` and the replacement branch of `bindDispatchAgentInState` both build a fresh record and preserve the old one as an attempt record.
- `hardBreakReplaced` (`residue-triage.ts`) needs a later `completed_at` only when a record goes from blocked to passed. That is an outcome change, which still restamps.
- One side effect: `skillDispatchExpired` counts the TTL from `completed_at`, so a same-outcome recheck no longer extends a direct-mode record's life. The record is preserved as an attempt record on prune. Blueprint records in the current phase are exempt. No reader breaks.
- No test on main asserts a moved stamp. `fork-terminal-stop.test.ts` already asserts "completed_at unchanged" in one case.

### NV2. Can a rerun under the same scope and route cover fewer routes? No.

- `test-verify/SKILL.md` route `render` lists six subroutines. Each declares `coverage_basis: scope=census` over every route in `.build-origin.json`. No input selects pages.
- The blueprint phase fixes `scope: render` and `route: render` in all three website blueprints.
- `render-minimal` runs four of the six checks. It is a different route name, so the lock's route match excludes it. This is the case the scope and route condition protects.
- #793's capture reuse keeps census coverage. A reused route must have passed before with identical bytes, so a failed unit's routes are never reused.

### What the Buffalo tests do not cover

- Buffalo's three cases give each gate run its own `reportDir`. Real runs share one. Handoffs 7c935e59 and 60c61783 both declare the same `outputs.deliverable_dir`, so `gateRunDir` resolves both to `<deliverable_dir>/_variant-review/` and the rerun overwrites `repairs.json`.
- Layout T1, split file: the repair record's `manifest_path` is `repairs.dev-assemble-batch.json`, which keeps the first gate's id. The origin lookup works. This is what ran live on Buffalo.
- Layout T2, no `producer` field: Repair Lane step 4 says such an envelope dispatches unsplit, so `manifest_path` is the gate's own `repairs.json`. After the rerun it parses as the rerun's envelope. `origin` is then the rerun itself and the rule passes. The outcome is right. The scope and route comparison compares the rerun with itself.
- Pick: add T1 and T2 as cases on main, with both runs sharing one run directory. Cost: two tests.
- Keep refused: `write-satellite-content/test/phase-close.test.ts` Arm B, where an unrelated failed record in a gate phase must still refuse. It should hold, because that record has no repairs manifest.

## 5. #772: what is left

Nothing beyond a documented exit, plus M4's print if A takes O1.

Reasons:
- The acceptance path the seed asks for already exists and acts before emit (X3). A sanction entry for the subroutine's `rule_id` and the cited artifact, then a gate rerun, yields `repairs: []`. The Korvat agent read `checkGateRule` only and did not find it.
- #771 and #774 remove the false-positive inflow in render-coverage-truth.
- #779 D2 covers findings the phase cannot repair. #792 covers failed records after a fix through another skill.
- A close-time acceptance for `repairs[]` would be a second acceptance authority beside the gate verdict. Signposts 4a rejects it.

Where the text lives:
- Pick: one paragraph in `.claude/workflow/orchestrator/parallel.md` Repair Lane, the runbook that already owns "the gate verdict is acceptance". It names four exits by cause:
  1. Page-file cause: the repair batch.
  2. Shared file in the project: the unit comes back `failed` naming the file. The parent dispatches direct `apply-change`, reverts any workaround in the same change, rebuilds and reruns the gate. The rerun's `repairs: []` supersedes the failed batch record.
  3. Upstream producer: operator disposition, with the lane per producer (M5).
  4. Proven checker mismatch: a sanction scoped to the cited artifact, a gate rerun, and a `/seed-issue` report. No close-time acceptance exists for a repairs list.
- Add a short pointer to that section on the `did not accept: ... lists N repair unit(s)` refusal in `checkGateRule`. The refusal is the one text every stuck session reads. Tests match it with `toContain`, so a suffix is safe.
- Rejected: `verification.md` `## Sanctions` as the home. It describes the register, not the loop.
- Rejected: restating the exits in `failing-checks.md` or `finished-site-review.md`. One home, pointers elsewhere.

## 6. Split and dependencies

- L1 `gate-rerun-supersede` (#792). `advance-phase.ts`, `hook-state-tracking.ts`, two test files. Deterministic. No model-facing input. No dependency.
- L2 `page-unit-from-page-map` (#777). Six prose lines in `test-verify/subroutines/verify/`. No dependency.
- L3 `shared-cause-repair-rule` (#778 D1 plus M1, M2). `failing-checks.md`, `rendered-review.md`. No dependency.
- L4 `upstream-findings-to-operator` (#779 plus M4, M5). `finished-site-review.md` Step 4. With O1, a print in `advance-phase.ts` and a test. No dependency.
- L5 `repair-gate-exits` (#772 plus M3). The Repair Lane paragraph and the refusal pointer. Blocked by L1, L3 and L4, because the text states behavior those leaves create.
- L6 `finished-site-review-rerecord`. One paid re-record of the family. Blocked by L2 and L4, and by the #793 leaf in browser-gate-cost. Needs an operator grant (N1).

File overlap that is not a dependency:
- `finished-site-review.md`: L2 (one bullet), L4 (one paragraph), #793.
- `advance-phase.ts`: L1, L5 (refusal suffix), L4 under O1.
- `parallel.md` Repair Lane: L5 only, if M3 and #772 share one paragraph.

Recording families:
- `finished-site-review` (`.claude/hooks/tests/fixtures/finished-site-review/recordings/`, two cases, captured 2026-10-16, route `render-minimal`). Its model-facing inputs change in L2 (`render-coverage.md`, the Step 4 bullet), L4 and #793. One re-record after all three.
- `finished-site-review.test.ts` pins the old contract from that recording. It expects recorded findings with producers `write-batch` and `design-compose-batch`, and it asserts the recorded `repairs[]` groups equal all three batch producers. After L4 the suite still passes on the old recording and proves the opposite of the lock's done-when. L6 flips those expectations with the new recording.
- The recording's fixture project already carries `.page-map.json`, so L2's rule has data to read at re-record. L6 readiness should confirm each fixture entry has one `src/pages/` source equal to a manifest unit `path`.
- `failing-checks.md` and `rendered-review.md` have no recording of a repair worker run. The hits in `context-delivery` and `internal-gate-function` recordings are route-table mentions. No re-record is owed for L3.
- `parallel.md` appears in three recorded transcripts. L5 should run `hooks:verify` to learn whether any test binds its text.

## 7. Proof without a paid or live run

- L1: the four Buffalo cases, plus T1 and T2. `bun run hooks:verify` and `hooks:typecheck`. The positive case must fail without the fix.
- L2: instruction review in the leaf report. The repo's rule (`repair-rule-text.test.ts` header) pins only literals that run as written. Pin `.page-map.json` and `src/pages/`. A synthetic check that every non-status route of a fixture page map resolves to one manifest unit proves the data, not the prose.
- L3: instruction review. Pin `apply-change`. Its behavior is "Not yet exercised" on Buffalo too. L1's cases model the record side with `LOG_RESIDUE: SHARED_FILE_REQUIRED`.
- L4: `operator-dispositions.test.ts` already proves the adapter side. Add a case with a writer-origin finding carried as `producer: operator`: `repairs: []`, one disposition. Under O1, a close test that prints the line and still advances.
- L5: a `toContain` on the refusal pointer. The paragraph is reviewed, not pinned.
- L6: the only paid step.

## 8. Pitfalls over the work's lifetime

- R1 (#777). `sources` in `.page-bindings.json` is written by page batches and finalize, and nothing checks its content. `verify-page-map.js` and `page-map-writer.cjs` check that it is a string array. A binding with no `src/pages/` source, or a path with a different root, becomes `UNMAPPABLE_FINDING` at a phase that cannot fix bindings. Buffalo had 134 of 134 correct. Removed by: a `sources` check in `verify-page-map.js` at the build gate, where the owner can repair. Pick: do not add it without a failing case (4a). Korvat's `.page-map.json` (N8) is the evidence that would decide it.
- R2 (#777 D2). One entry per template unit with every flagged route in `items` can exceed `batch-lane.ts fit` limits on a large family (`unit-over-limit`, `line-over-page`). The refusal is loud and goes to the operator. Buffalo's 123 template findings fit in 11 units. Nothing to change now.
- R3 (#777). The derivation sentence keeps `custom/<slug>.json` in its `spec_path` fallback after slugs are removed. Units carry `spec_path` on Buffalo, so the fallback was not exercised. Removed by naming the unit's `unit_id` there.
- R4 (#772 exit). A sanction with `scope: *` (allowed by `matchSanction`) silences a whole subroutine for the workspace and outlives the checker fix. Removed by the exit text naming the cited artifact as the scope and telling the operator to drop the entry after the framework update.
- R5 (#792). The rule trusts a model-judged gate. A rerun that misses a defect the first run saw supersedes the failed record. This is the existing rule that the gate verdict is acceptance. No change.
- R6 (#792). When a second round overwrites `repairs.<producer>.json`, a first-round failed record reads the second round's envelope. The rule still needs a later clean bound gate, so it stays safe. T1 covers it if the test overwrites the split file.
- R7 (#779). The rule is prose applied by the reviewer. If the model leaves `producer: write-batch`, the entry reaches `repairs[]`, the phase guard refuses the dispatch, and the fix costs a paid gate rerun. Removed by `mapFindings` routing any `rendered_review` finding whose producer is not the phase's `repairs_with`. Not picked: the lock keeps it in prose and emit does not know `repairs_with`.
- R8 (N10). Buffalo keeps 208 local framework files. After release, its `framework:update --overwrite` replaces the lock hunks with main's adapted versions. Any Buffalo-only behavior not ported here disappears then. The `composition` entry in `REPAIR_OWNERS` is one such line and belongs to another chart.

## 9. Questions the chart should ask

- Q1. Does A take M4 O1 (print dispositions at close) inside #779, or carry it as a separate seed? My pick: inside L4. The lock's stated path is "reaches the operator as an `OPERATOR_DISPOSITION` line".
- Q2. Is the composition lane in M5 one the operator accepts as written, or should the paragraph name only the admitting phase for `design-compose-batch` and leave the lane to the operator? My pick: name `design-create-compositions` `apply-change`, since it exists.
- Q3. Should L2 and L4 merge because they share a file and a re-record? My pick: keep them apart. Their done-whens are independent and L6 batches the paid step.
- Q4. Should the finalize-owned status pages get the same treatment for script checks as for the review? A contrast or image FAIL on `/404` is `kind: unmappable` in `text-contrast-measurement.md` and its siblings, which blocks emit for every other finding. The review sends the same page to the operator without blocking. Lock #777 D3 keeps this as is. On Korvat's project 404 the answer depends on whether the page is a manifest unit. Needs N8.

## 10. Bottom line

- #777 and #792 land as decided. #792 needs the port in A1 to A5 and two extra tests for the shared run directory.
- #778 and #779 have five gaps the Buffalo proof did not reach (M1 to M5). M1 and M4 matter most on Korvat: shared-component review findings still go to a page-only worker, and upstream defects pass the gate with nothing printing them.
- #772 needs no new acceptance path. It needs one Repair Lane paragraph naming the four exits and a pointer on the refusal. That same paragraph is the parent-facing half of #778.
- Six leaves. One paid re-record (`finished-site-review` family), shared with #793.
