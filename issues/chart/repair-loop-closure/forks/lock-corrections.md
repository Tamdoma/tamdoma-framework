# Corrections to #778 and #779

## Question

Q1 Should #778's outside-cause rule also cover `rendered_review` repairs? Q2 Where does a cause outside the Astro project go? Q3 How does the operator fix a `design-compose-batch` finding? Q4 On a passing gate, how do operator dispositions reach the operator? Q5 Should emit refuse a repair whose producer the phase cannot dispatch?

### Carries

Locks forks/decision-778.md, decision-779.md (operator, taken). Operator door words 2026-11-20 (INTAKE.md): "The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart." Signposts 2a, 4a.

## Findings

- Q1: `dev-build-astro/subroutines/targeted/rendered-review.md` step 3 "Change nothing else", no outside-cause rule; `dev-assemble-batch/SKILL.md` maps `rendered_review` to it; #778 Done when covers "a render-verify repair round" (D M1; better-than-training 2026-11-20).
- Q2: `targeted/apply-change.md` edits relative to the Astro project root; the checker lives under `.claude/skills/test-verify/`; `approved-page-data.js save` overwrites `_approved` from extraction (B F2, D M2, D rebuttal 1b).
- Q3: `parallel.md` Selected-page rewrite never writes a composition map; `design-create-compositions/SKILL.md` lists route `apply-change` (B F3, D M5); composition change needs propagation to affected units before the rerun (B rebuttal).
- Q4: dispositions print only in `batch-lane.ts repair`, run only inside the repair flow; `advance-phase.ts` never reads `operator_dispositions`; the phase is `checkpoint: false` (D M4). B rebuttal prefers a Repair Lane sentence.
- Q5: `emitRepairs` writes no file when `mapFindings` throws, so an emit refusal blocks admitted repairs of the same run; the phase guard refuses only the bad dispatch (D rebuttal 1e). A raised the check (map-A F3).
- Merged notes slots/forks-merged.md; rebuttals slots/forks-rebuttal-B.md, forks-rebuttal-D.md.

## Taken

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
