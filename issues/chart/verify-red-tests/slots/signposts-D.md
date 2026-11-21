# Signposts angles, slot D, 2026-11-20

Read on main `a8273211f1` and the consumer diff `23134dc50..HEAD`. No test run. Paths are under `.claude/` unless they start with `issues/`.

## G: grouping

- G1. #772 moves to repair-loop-closure as a wording leaf, not an acceptance path. `checkGateRule` (`workflow/scripts/advance-phase.ts`) closes on `repairs: []`. test-verify already drops sanctioned findings before emit (`skills/test-verify/SKILL.md`, sanctions resolver, `_shared/libraries/sanctions-register/index.js`), and `operator_dispositions` never count as repairs (`_shared/scripts/repairs-envelope.ts`). The refusal line does not name this exit. A confirms the register takes a render-coverage rule id.
- G2. #762 moves to assembly-finalize. The wrong state is the `outputs_written` block of `skills/dev-build-astro/subroutines/finalize/page-assembly-finalize.md`, which lists thank-you, form-error and StatusPanel with no condition. `collectRouteObligations` (`hooks/infrastructure/deliverable-verification.ts`) is right to require a declared output. #775 rewrites the StatusPanel row of the same block. Declare only unconditional outputs. A conditional flag in the verifier breaks 4a.
- G3. Check 16 sits in two charts. #758 (`missing import`) and #749 item 8 (`extra imported component`) both edit `checkCompositionParity` in `skills/dev-build-astro/scripts/lib/architecture/composition-checks.js`. Move #758 to extraction-lane as one leaf with item 8.
- G4. #786 moves to browser-gate-cost, ahead of #759. #759 makes `selectPages` (`verify-lighthouse-floor.js`) sample product and category pages. #786 measured about 1.2 s LCP from the kit GTM head snippet.
- G5. #747 has a read cause on main. `expectNoNewEntries` (`hooks/tests/driver-failure-mode.test.ts`) diffs whole-checkout `git status`, so any concurrent write fails it, including this door's own writes under `issues/`. Scope it to the driver's own paths.
- G6. #773 has a second site. `hooks/infrastructure/hook-state-checkpoint.ts` holds the same `.replace(/phase:\s*\S+/` in the checkpoint advance write and in the rewind write. One leaf covers both.

## S: system view

Stocks:

- S1 Findings. On the two consumer sites checker false positives dominate the inflow: 944 render misses (#771), 600 (#766), 182 pages (#767), 1686 lines (#758), 9,558 rows (#790).
- S2 Repairs (`repairs.json` units). Three closed valves: unmappable route (#777), unadmitted producer (#779), cause outside the worker's file (#778).
- S3 Records (`.hook-state.json`). Five readers each hold their own "still open" rule: `checkGateRule` with `recordSuperseded` and `triageRefusals` (advance-phase.ts), `evaluateVerificationDisposition` (`hooks/posttool/posttool-core.ts`), `eligibility` (`hooks/scripts/recheck-completion.ts`), the enter-blueprint refusal (hook-state-checkpoint.ts, `completed_at === undefined` only), `openDeliverableProblems` (deliverable-verification.ts). #763, #765 and #792 are each two readers disagreeing. Pick: #763 and #765 reuse #792's rule.
- S4 Recordings. 18 families under `hooks/tests/fixtures/*/recordings`. They only decay: `gate-route-binding-replay.test.ts` excludes each gate newer than its recording (the consumer adds an eighth), and internal-gate-function ties to live text (#751). The only refill is a paid grant, where six earlier charts wait.
- S5 Consumer-local patches. 208 framework files in Buffalo. The drain is main plus `framework:update`, which #780, #781 and #783 clog.

Loops:

- L1, reinforcing. False finding, repair batch, page-level workaround (#778), site divergence plus a failed record (#792), full browser rerun (#793), more findings. Break at the inflow, then #778.
- L2, reinforcing. Prose edit, drift red (#751) or flake (#747), blocked merge, fix applied in the consumer only, S5 grows, more seeds. 89 of the last 400 rows of `issues/verify-runs.jsonl` exit non-zero.
- L3, balancing, missing. After #751 warns on drift, nothing counts stale recordings (Q2).
- L4, ratchet. #793 stores passes only. Lighthouse scores vary per run (#786, #789), so a failing route reruns until it passes once, then is not measured again until its bytes change. First-paint is safe after #776 D4.

Most inflow removed: #771 with #770, #766, #767.

## Q: missed questions

- Q1. Lock proof covers one site shape. All 12 locks were proven on Buffalo: local-business, has forms, no project 404. Korvat (#762) is ecommerce, formless, with a project 404. Found in the consumer copy: `verify-form-declarations.js` exits `FORMS_YAML_MISSING` when forms.yaml is absent, `declare-forms.ts` requires `--form-keys`, and `generateStatusPages` throws `STATUS_PANEL_MISSING` before it knows whether any page will be generated.
  - O1 port as proven.
  - O2 each lock leaf adds one synthetic fixture of the opposite shape and fixes what fails as a dated correction.
  - O3 a live Korvat run.
  - Pick O2.
- Q2. Re-record cadence.
  - O1 a grant per leaf (draft N1).
  - O2 one re-record leaf per recording family at session end, after the last leaf that edits its inputs.
  - O3 none.
  - Pick O2. `fidelity-gate.md` is edited by #750 item 4, `finished-site-review.md` by #777, #779 and #793, `page-assembly-finalize.md` by #752, #762, #769 and #775. Per-leaf grants pay for one recording several times, and that leaf is the sink L3 lacks.
- Q3. 3a and 4a collide where a lead-agent pick adds a check: #748 item 2 (`missing-fragment` in `verify-href-gate.js`), #750 item 4 (Gate 12 rerun in `fidelity-gate.md`), #760 item 2 (`must_follow`, which has no consumer hunk, only the anchor is applied).
  - O1 keep all.
  - O2 4a outranks 3a: keep a new check only when nothing else catches the failure.
  - Pick O2. Keep #760 item 2 (the incomplete `pages_root` case is silent) and #748 item 2 (inside an existing gate). Drop #750 item 4: `check-extracted-entries.js` already fails it at finalize, and the edit trips #751.

## P: picks

1. 1a, with G4. Red gate first, then inflow before closure.
2. 2a. The consumer diff is two commits named "add issues" over 208 files. It carries hunks already on main (`contracts-verify.ts` effort pins), so 2b cannot apply.
3. 3a, bounded by Q3.
4. 4a. #772 and #762 are the two seeds that ask for an acceptance path, and both have a producer-side fix (G1, G2).
5. 5a, with Q1's fixture and Q2's cadence.
6. 6a. #776 makes every older site's observer copy fail first-paint. The finding line must name the re-copy.
7. 7a.

## N: needs rows

- N7. One end-of-session re-record grant: `internal-gate-function` (fidelity, pre-page), `gate-route-binding` (eight excluded gates), `run-formspark-build-wiring-proof.ts` (named stale by lock #769). Charts: verify-red-tests, assembly-finalize.
- N8. Read path to the Korvat consumer repo for Q1 fixtures. Six seeds cite its logs. Charts: render-coverage-truth, assembly-finalize.
- N9. Operator reruns `framework:update --overwrite` in Buffalo after release. Its 208 local files stop the updater, and 6a bars A from editing there. Chart: framework-update-legacy.

## R: cross-chart risks

- R1. `skills/dev-build-astro/verification-gates.json` and `hooks/tests/gate-route-binding-live-list.test.ts` are edited by #769 (assembly-finalize) and by #757 and #793 (browser-gate-cost). The second lander rebases the pinned gate set.
- R2. `finished-site-review.md` is edited by #777 D3, #779 D2 and #793 item 5 across two charts. Its text is a #793 reuse-key input.
- R3. `generate-status-pages.mjs` and finalize Steps 6 to 9 are edited by #752 item 3, #769 D3, #775 and #762. Run them as one serial chain.
- R4. #774 D2 (`home` in `SECONDARY_PROSE_KEYS`) depends on the StatusPanel data shape #775 D2 defines in another chart.
- R5. `verify-first-paint.js`: #757, #776 D4 and #793 are one combined 159-line consumer hunk. Parallel pairs with held font responses were proven only together. Port #776, then #793, then #757.
- R6. #746 adds `kit.contracts` to `dev-build-astro/SKILL.md`. Every extract and assemble batch context grows by `kit/contracts.md`, which is a model-facing change under 5a.
- R7. #750 item 2 re-dispatches `design-create-compositions` from an extraction-finalize HALT, while #779 D1 keeps `phaseAdmitsSkill` (`hooks/infrastructure/phase-actor.ts`) strict. Confirm the dispatch is direct-mode apply-change.
- R8. #769 names two projects sharing one forms.yaml as an unseen limit. Check a website plus landing offers in one workspace on main.

## Top three

Q1, G1 with G2, Q2.
