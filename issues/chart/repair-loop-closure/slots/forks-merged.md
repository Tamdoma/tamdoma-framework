# Merged notes: repair-loop-closure forks (2026-11-20)

Sources: slots/map-A.md, map-B.md, map-D.md (blind). Tags name the slots that wrote the line. Evidence is better-than-training (framework main 0fcd620852, Buffalo f772a0b07 plus working tree) unless marked operator.

## Settled by the maps (no fork)

- #777 lands as written: six prose hunks; drop Buffalo's #793 hunks (capture_id, reused, prior_review) from `finished-site-review.md` (A,B,D).
- #792 ports adapted to main: `viewOf`/`HandoffView`, `isRepairRecord(view)` with cached `view.repairs_envelope`, scope read from the parsed handoff, null handoff never matches; `boundGateRepairs` extracted from `checkGateRule`; new case inside `recordSuperseded` so the gate loop and `triageRefusals` both get it; not in `recordSupersededByRerun` (A,B,D). `finalizeDispatch` hunk applies; Buffalo's other diffs in that file are Buffalo being older (D).
- #792 Not verified 1: nothing relies on a same-outcome restamp; `closeSessionEndedAttempt` snapshots `completed_at: undefined` (A,B,D).
- #792 Not verified 2: no route subset on the `render` route; `render-minimal` is a different route the route match excludes (A,B,D).
- Buffalo's `REPAIR_OWNERS.composition` line belongs to another seed; not ported (A,D).
- #772: the operator exit already exists (sanctions register, test-verify Step 3); no close-time acceptance path (A,B,D, signposts 4a).
- No paid or live run at charting; no outside call; no grant for this chart's deterministic leaves (A,B,D).

## Q1 Corrections to #778 and #779 (findings against locks)

- 1a #778 covers `failing_checks` only; `targeted/rendered-review.md` has the same "fix only / change nothing else" text with no outside-cause rule, and the lock's done-when covers any render-verify repair round. Pick: the same paragraph in `rendered-review.md` (D). Cost: one paragraph.
- 1b #778 sends a checker cause to `dev-build-astro apply-change`, which edits only the Astro project; data causes in `_approved` are overwritten by the next approved save. Pick: project files → apply-change; checker cause → the #772 exit; data cause → its upstream owner (B,D).
- 1c #779 names selected-page rewrite for both producers; that lane never writes a composition map. Pick: `write-batch` → selected-page rewrite; `design-compose-batch` → `design-create-compositions` route `apply-change`, then extraction, finalize, approved save, build (D); B: name the owning `composition-maps` phase and map. Differ: D names a concrete existing route, B names the phase.
- 1d #779 on a pass: dispositions print only inside `batch-lane.ts repair`, which the parent runs only when repairs exist; `advance-phase.ts` never reads `operator_dispositions`; the phase has `checkpoint: false`. An upstream-only defect ships with nothing printed (D). Options: O1 `advance-phase.ts` prints the bound envelope's `operator_dispositions` when the gate rule passes (D pick); O2 a Repair Lane sentence telling the parent to print on a pass. B did not raise it.
- 1e emit-side producer check: A raised an emit refusal for an unadmitted producer to prove "never emits"; D rejects (lock keeps prose, emit does not know `repairs_with`, the phase guard already refuses loud, cost one gate rerun) (D R7). B silent.

## Q2 #772 exit and the parent-facing text

- Pick: one Repair Lane paragraph in `parallel.md` naming exits by cause: page file → repair batch; shared project file → unit `failed`, parent direct `apply-change`, revert workarounds in the same change, rebuild, rerun (#778 D2/D3 parent side, D M3); upstream producer → operator disposition (pointer to `finished-site-review.md`); proven checker mismatch → sanction scoped to the cited artifact, rerun, `/seed-issue` (A,D). B: paragraph only, "correct the checker or the producer".
- Refusal pointer: suffix on `checkGateRule`'s "lists N repair unit(s)" refusal naming that section; tests use `toContain` (A,D). B: no pointer.
- Mixed kinds on one unit: with #777 D2 a template unit can carry `failing_checks` and `rendered_review` at once; `batch-lane.ts` coalesces only equal `{producer, unit_id, kind}` and the partition refuses repeated unit membership (B ran `mapFindings`). Pick: the parent dispatches one kind for a contested unit, rebuilds, reruns; the other kind only if still reported (B).
- Sanction scope: `*` silences a subroutine workspace-wide and outlives the checker fix; the text names the cited artifact as scope and removal after the framework update (D R4, A P4).

## Q3 Recording family `finished-site-review`

- Model-facing inputs change in #777 (render-coverage derivation, the Step 4 bullet), #779 (Step 4 paragraph) and #793 (browser-gate-cost chart) (A,B,D).
- `finished-site-review.test.ts` asserts the old recorded producers (`write-batch`, `design-compose-batch` in `repairs[]`); after #779 it passes on the old recording and states the opposite of the lock (D).
- Fixture defect: `scripts/capture.ts` `fabricateProducerTree` writes `sources: []` for every page-map row, so a re-record under #777 maps nothing (B). Fix the generator before re-recording (B).
- One re-record after #777, #779 and #793 (A,B,D, signposts 5a). Placement differs: D puts L6 in this chart blocked by the #793 leaf in browser-gate-cost (not yet written); A notes a cross-chart `blocked-by` needs the later chart to own it.
- No recording of a `failing_checks`/`rendered_review` worker run exists; #778 owes no re-record; its worker behavior stays unproven (B,D).

## Q4 #792 test cases beyond Buffalo's

- Shared run directory: real gate runs share `<deliverable_dir>/_variant-review/`, Buffalo's cases do not. T1 split file (`repairs.dev-assemble-batch.json` keeps the first gate's id) and T2 unsplit (`repairs.json` overwritten by the rerun, origin resolves to the rerun) (D). Pick: both as cases (D). B lists wrong/missing receipt, non-empty receipt, missing handoff, unresolved hard break still blocking.

## Q5 Split

- D: six leaves (L1 #792, L2 #777, L3 #778+1a+1b, L4 #779+1c+1d, L5 #772+exits blocked by L1, L3, L4, L6 re-record).
- B: four (L1 #777+#779, L2 #792, L3 #778+#772, L4 re-record).
- A: three deterministic plus the re-record.
- Agreed: no dependency among the #777, #778, #779 and #792 work; file overlap is not a dependency (A,B,D).

## Open (recorded only)

- Korvat project 404: a project override is not finalize-generated; its disposition should cite the project file (B). Unverifiable without N8.
- `custom/<slug>.json` in the `spec_path` fallback after slugs are removed (D R3); units carry `spec_path` on Buffalo.
- A page-map binding with no `src/pages/` source fails as `UNMAPPABLE_FINDING` at a phase that cannot fix bindings (D R1); no failing case.
