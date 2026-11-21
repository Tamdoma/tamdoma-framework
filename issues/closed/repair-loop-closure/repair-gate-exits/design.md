# Design: repair-gate-exits

## Binding decisions, verbatim

Chart: issues/chart/repair-loop-closure.

### Seed decision #778: Render-verify repair batches work around shared-file causes with per-route page branches, so the def (forks/decision-778.md)

#### Operator decision (Ivan Juras, 2026-11-20)

The consulted fix below is the solution (AGY Neon and Claude Fable 5.2 high consulted, both agreed).

- D1. A `failing_checks` repair never works around a cause outside its page file. `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` now says: when a flagged check's cause sits in a shared component, util or layout under `src/`, in approved data, or in the checker, change nothing for that check and report the unit `failed`, naming the file, the line and the missing behavior. A route- or unit-specific branch, prop override or layout swap is not a repair.
- D2. The parent repairs that file once through the existing direct lane: `dev-build-astro` route `apply-change`, kind `component` (`REPAIR_OWNERS` in `.claude/skills/_shared/scripts/gate-repairs.ts`). Direct-mode apply-change already dispatches inside a gate phase. Then rebuild and rerun the gate. No new guard admission or `repairs_with` list is needed.
- D3. Revert the workarounds a repair round already made, in the same apply-change that fixes the shared file.

Verification: one `dev-build-astro` apply-change (handoff 0da32ab4) fixed `remainingBlocks`/`blockMarkdown` (a block keeps a heading not yet shown, and prints only what is not shown) and `joinLead` (no separator before a body starting with punctuation), and restored the six page files (three equal commit 5cbadc068, three equal HEAD). The next render-verify (handoff 9733ff29, 134 routes) matched 13981 paragraphs with 0 missing, and emit wrote 0 batch units. `hooks:verify` exit 0 (5499 pass, 0 fail). Not yet exercised: a repair round under the new D1 rule.

Not in scope: moving the site's typed-or-blocks picker (`section-content.ts` lines past the 93-line kit copy) into the kit with fixtures. Fable flagged it as the larger fix, since every project now writes its own.

Done when: a render-verify repair round whose cause is a shared file ends with the unit failed and the cause named, never a per-route branch in a page file.

seed decision from Tamdoma/tamdoma-framework#778, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Seed decision #792: A passing gate rerun cannot supersede failed repair-batch records, and recheck restamps completed_at (forks/decision-792.md)

#### Operator decision (Ivan Juras, 2026-11-20)

1. A failed repair-lane record (`isRepairRecord`: `inputs.manifest_path` parses as a repairs envelope) is superseded by a later clean run of the gate that wrote its repairs. The gate is the record whose handoff id equals the envelope's `gate_handoff_id`. The later run must have the same skill, scope and route, the same phase and blueprint, must open after the failed record's `completed_at`, must be `candidateClear`, and must have a bound `repairs.json` with `repairs: []`. It is implemented as `repairAcceptedByGateRerun` in `.claude/workflow/scripts/advance-phase.ts`, called from `recordSuperseded`. Both readers get it: the gate-rule loop and the leftover filter in `triageRefusals`, so the batch's leftovers go stale with no operator answer. The repairs.json lookup moved out of `checkGateRule` into `boundGateRepairs`, which both callers use.
2. `finalizeDispatch` (`.claude/hooks/infrastructure/hook-state-tracking.ts`) stamps `completed_at` only when the record has none, or when the outcome changes. A same-outcome recheck keeps the original stamp, because recheck never reruns the worker. Re-stamping on an outcome change stays, because `residue-triage.ts:779` needs it.
3. Kept as they are:
   - An operator acceptance still voids when its bound artifact changes (`residueDisposition`).
   - The ordering stays "gate opened after the repair closed", not "after it opened", so a gate that read files while a worker was still writing never counts.
   - Hard breaks still need unit proof.
   - A different producer's success still never supersedes.

Rejected:
- Recording shared-file units as `not_run`. That hides a real failed attempt and leaves every other cross-skill repair stuck.
- An apply-change record naming the units it repaired. That is a second ledger, and the gate is already the acceptance authority (parallel.md:197).

Consulted: AGY (Neon) and Claude Code Fable 5.2 high. Both proposed fix 1. Fable proposed the narrowed fix 2. AGY's alternative (`??=`, plus ordering by `opened_at`) was not adopted.

Verified on Buffalo Exterminators:
- `failure-path-close.test.ts` has 3 new cases: the gate rerun supersedes; a rerun that still lists repairs refuses; a rerun over a different scope refuses. The positive case fails without the fix.
- `close-attempt-records.test.ts` has 1 new case: a same-outcome recheck keeps the stamp, and an outcome change restamps.
- hooks:verify: 5503 pass, 0 fail.
- Live: render-verify was rerun once on the unchanged build (60c61783: PASS, `repairs: []`). `advance-phase.ts --from development-render-verify --gate-handoff <60c61783>` then advanced to seo-validation with no operator answer for the failed batch records.

Done when: a #778 shared-file repair round (repair batch reports failed, parent repairs via apply-change, rebuild, gate rerun passes with `repairs: []`) closes with `advance-phase.ts --gate-handoff <rerun>` and no operator answer, including after the failed record was rechecked.

seed decision from Tamdoma/tamdoma-framework#792, taken at import on 2026-11-20, not asked, decided by ivanjuras

### Repair-gate exits (#772) and mixed kinds (forks/gate-exits.md)

A's picks under full autopilot, 2026-11-20, not operator words:

- Q6 6a: one paragraph in `.claude/workflow/orchestrator/parallel.md` Repair Lane naming the exits by cause: page file → repair batch; shared project file → the unit reports `failed`, the parent dispatches `dev-build-astro` `apply-change` (kind `component`) that also reverts earlier workarounds, rebuilds and reruns the gate, and the clean rerun supersedes the failed record; upstream producer or data → operator disposition, pointing to `finished-site-review.md` Step 4 for the lane; proven checker mismatch → `/seed-issue`, the framework fix and a rerun, with a sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix; no close-time acceptance of a repairs list. `checkGateRule`'s "lists N repair unit(s)" refusal gains a suffix naming that section. Rejected 6b (no pointer): the refusal is what a stuck session reads. Standing dissent: B keeps the refusal unchanged.
- Q7 7a: for a unit carrying both kinds, the parent dispatches `failing_checks` first, rebuilds and reruns, and dispatches `rendered_review` only if the rerun still reports it. Rejected 7b.

Corrections 2026-11-20 (A's picks after the final-shape check):
- Q6 shared project file (B F4): the parent's `apply-change` uses the objective-only form, covering the shared source plus the named workaround reversions, because a structured `repair` is bound to one `repair.path`.
- Q6 data cause: per forks/lock-corrections.md correction (failed unit, operator, Selected-page rewrite steps 3 to 5, rerun).
- Q7 (D F3): the parent derives a filtered envelope without the contested unit's `rendered_review` entries, the same way Repair Lane step 4 derives per producer, because `batch-lane.ts repair` has no kind filter.
- Split (D F4): `repair-gate-exits` is blocked by `gate-rerun-supersede`, `shared-cause-repair-rule` and `upstream-findings-to-operator`, because its text states the behavior of all three.

Corrections 2026-11-20 (A's picks after the second check):
- Q6 (D F1): the parent's `apply-change` is the objective-only form, with no kind.
- Q7 (B F3): before filtering kinds, the parent puts producerless rows into the declared `dev-assemble-batch` group (`mapFindings` keeps `failing_checks` producerless; review findings carry an explicit producer), so excluding a contested unit's review entry never drops a scripted repair. Done-criterion: a contested template unit plus an unrelated assembly review finding.

### Corrections to #778 and #779 (forks/lock-corrections.md)

A's picks under full autopilot, 2026-11-20, not operator words; dated corrections to the locks under the operator's door words (signposts 2a):

- Q1 1a: the #778 D1 paragraph also goes into `targeted/rendered-review.md`. Correction to #778 D1, 2026-11-20 (A). Rejected 1b: the done-when's failure stays live for review units.
- Q2 2a: correction to #778 D1/D2, 2026-11-20 (A): a cause in a project file under `src/` → `dev-build-astro` `apply-change` (kind `component`); a checker cause → the checker exit in forks/gate-exits.md; a data cause (`_approved` or extraction output) → reported for the operator as an upstream finding, fixed through Selected-page rewrite steps 3 to 5. The worker still reports `failed` naming file, line and missing behavior. Rejected 2b: two of three causes get a no-op fix.
- Q3 3a: correction to #779 D2/D3, 2026-11-20 (A): `write-batch` → Selected-page rewrite; `design-compose-batch` → `design-create-compositions` route `apply-change`, then the affected units' extraction, finalize, approved save, page assembly and build before the gate rerun; an unbound route's disposition cites the file that renders it (finalize-generated status page or project override). Rejected 3b (phase name only): render-verify cannot enter that phase.
- Q4 4a: correction to #779 D2, 2026-11-20 (A): when the gate rule passes, `advance-phase.ts` prints each `operator_dispositions` entry of the bound envelope, one line per entry, and still advances. Standing dissent: B prefers a Repair Lane sentence (4b). Rejected 4b: relies on the parent following prose.
- Q5 5a: no emit check. Rejected 5b (A's own raise): one reviewer slip would stop every admitted repair of the round; the phase guard already refuses loud (signposts 4a). The recorded-run proof of #779's Done when lands with the re-record leaf (forks/rerecord-placement.md).

Corrections 2026-11-20 (A's picks after the final-shape check, slots/final-check-B.md, final-check-D.md):
- Q1/Q2 worker report (B F2): the worker names the outside file, and the line when the supplied evidence shows it, otherwise the import and the missing behavior. The parent locates a line the worker could not read.
- Q2 data cause (B F3, D F1): a `failing_checks` data cause never becomes an operator disposition (`mapFindings` admits only `rendered_review`). The unit comes back `failed` naming the data file. The parent reports it to the operator, who runs Selected-page rewrite steps 3 to 5 for that unit, then the gate reruns and the clean rerun supersedes the failed record.
- Q3 composition tail (B F5, D F2): `design-create-compositions` route `apply-change`, then the composition checks that phase runs (`composition-maps-finalize`, `composition-maps-impeccable-audit`), then Selected-page rewrite steps 3 to 5 for the affected units, rebuild and gate rerun. "Page assembly" is dropped: a page still missing the section returns as an ordinary `dev-assemble-batch` repair.
- Q4 print (D F5): each printed line names the bound receipt path, so the operator can open the finding's evidence.

Corrections 2026-11-20 (A's picks after the second check, slots/final-check-2-B.md, final-check-2-D.md):
- Q2 (D F1): the #778 remedy sentence drops "(kind `component`)": the parent's `apply-change` is the objective-only form (shared source plus named workaround reversions); a structured `repair` is bound to one `repair.path`.
- Q2 data cause (B F2): the operator first establishes which input is wrong. A bad value in the writer artifact starts at that page's writer correction and review (Selected-page rewrite from its start); a bad value only in extraction output starts at step 3. Re-extracting unchanged bad input would approve the same defect again.
- Q3 selector (B F2): Selected-page rewrite step 3 selects rows by changed writer page, and a composition-only edit changes none. The composition tail resolves the affected units' member data paths to their extraction row ids and passes those ids to the rewrite and sync steps.

### Leaf split (forks/leaf-split.md)

A's pick under full autopilot, 2026-11-20, not operator words: 10a, one issue `repair-loop-closure` with five leaves: `gate-rerun-supersede` (#792, forks/supersede-cases.md), `page-unit-from-page-map` (#777), `shared-cause-repair-rule` (#778 D1, lock-corrections Q1, Q2 worker side), `upstream-findings-to-operator` (#779, lock-corrections Q3, Q4), `repair-gate-exits` (#772, gate-exits Q6, Q7, #778 D2/D3 parent side) blocked by `gate-rerun-supersede` because its text states that leaf's supersession. All five GitHub identities in every leaf's `sources` (one completion owner). Rejected 10b: bundles mix outcomes provable alone. Standing dissent: B (four leaves).

Correction 2026-11-20 (slots/final-check-D.md F4): `repair-gate-exits` is blocked by `gate-rerun-supersede`, `shared-cause-repair-rule` and `upstream-findings-to-operator`.

### Session signposts, applicable lines (forks/signposts.md, A's picks under full autopilot)

- 2a, adapting mechanics to main's contracts (C Q9 9a), and where the map finds a site shape a lock's proof did not cover that breaks on main or the consumer copy, the leaf carries that case as a done-criterion with one right answer and A records the fix as a dated correction (D Q1 O2, narrowed to found breaks). Reason: the consumer diff is two "add issues" commits over 208 files and carries hunks already on main (D P2); the operator asked for anticipated breakages. Rejected 2b, a live Korvat run (D O3).
- 4a. Reason: removing over adding; #772 and #762 both have a producer-side fix (D P4, C P4). Rejected 4b.
- 5a, with re-records batched per recording family behind the leaves that change its inputs (D Q2 O2, C Q8 8a), and recorded evidence tied to its captured inputs (B Q1 O1). Reason: price and speed; six earlier charts already wait on paid grants. Rejected 5b.
- 6a. Reason: consumer repos are outside the destination; migrations are unasked scope. Rejected 6b.
Hard limits: no edit in any consumer repo; no live mutating outside call (Cloudflare, registrars, Lens, hosting ledger) without a grant on a throwaway target; no paid DataForSEO call; paid model runs only inside an operator-approved leaf grant; recordings are re-recorded, never hand-patched; no real client review text or reviewer names in fixtures.

/home/ivan/.akrogon/releases/a52d3dad76ee78769b62a18c6798a84030a75a18/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf:
- The paragraph is instruction text for the parent session; the refusal suffix and the mixed-kind staging are deterministic and proven by one case each at their real boundary.
- No new acceptance path (signposts 4a): the sanctions register (`test-verify/SKILL.md` Step 3, `_shared/schemas/sanctions.md`) is the existing operator exit.
- Existing tests match the refusal with `toContain`, so a suffix keeps them green.

## Held disagreements

Not a decision, the decision stands as corrected: against lock #778 D2, "(kind `component`)" names a structured repair bound to one `repair.path`, which cannot revert workarounds in page files (D3); checker and data causes cannot be fixed through `apply-change`. Evidence: `targeted/apply-change.md` Domain Notes; final checks B F4, D F1 and second check D F1; better-than-training, framework main, 2026-11-20. Consequence: the parent follows a lane that violates the worker's contract or fixes nothing. Raised by B and D. State: fixed by A's dated corrections under the operator's door words 2026-11-20 (forks/lock-corrections.md, forks/gate-exits.md); unanswered by the operator. B keeps the refusal text unchanged (standing dissent on A's pick 6a).

## Leaf architecture

Owned surfaces (framework main):
- `.claude/workflow/orchestrator/parallel.md` `### Repair Lane`: one exits paragraph and the mixed-kind sentence next to step 4.
- `.claude/workflow/scripts/advance-phase.ts` `checkGateRule`: suffix on the "did not accept: ... lists N repair unit(s)" refusal.

Consumers that rely on the changed state:
- `batch-lane.ts repair` coalesces only equal `{producer, unit_id, kind}` and refuses repeated unit membership; `gate-repairs.ts` `mapFindings` keeps `failing_checks` producerless while review findings carry an explicit producer.
- `dev-build-astro/subroutines/targeted/apply-change.md`: a structured `repair` is bound to one `repair.path`; the objective-only form allows a bounded affected-file set.
- Tests that match the refusal text with `toContain`.

Exclusions:
- The supersession code: `gate-rerun-supersede`. The worker rule: `shared-cause-repair-rule`. Step 4 and the close print: `upstream-findings-to-operator`.
- A close-time acceptance of repairs units (signposts 4a).
- Korvat's checker defects (#771: render-coverage-truth chart).

Verification: `bun test` on the touched hook test files, then `bun run hooks:verify` and `bun run hooks:typecheck`.
