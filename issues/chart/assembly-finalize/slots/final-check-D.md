# Final-shape check D: assembly-finalize

Slot D, 2026-11-20. Checked `forks/contracts.md` section Taken against locks #769 and #775, signposts Taken, and main 011c893c24. Tier is practitioner (code read today) unless stated. Paths are relative to `.claude/skills/dev-build-astro/` unless they start with `.claude/`.

Three defects (X1 to X3) and one wording note (X4). No pick contradicts a lock or a signpost.

## Per pick

**Pick 1 (1a): defect X1.**
The binding says the #775 leaf carries "a finalize that follows Step 8 ends with a design panel and passes completion check 4". The #775 leaf cannot meet the second half alone. On the Korvat shape check 4 still fails on `thank-you.astro` and `form-error.astro` until `status-page-obligations` lands, and that leaf is blocked by the #775 leaf.
- Evidence: `collectRouteObligations` in `.claude/hooks/infrastructure/deliverable-verification.ts` (95-135) requires every `outputs_written` path. Main's `finalize/page-assembly-finalize.md` still declares both pages (47-50). Seed #762 lists them in the Korvat failure (operator tier, 2026-11-20).
- Consequence: the #775 leaf has a done-criterion it cannot prove, so it cannot close, or it closes on a fixture that hides the two missing pages.
- Fix: in the #775 leaf say "the `StatusPanel.astro` obligation is met". Move "a formless own-404 finalize passes check 4" to `status-page-obligations`, where the edge already points the right way.

**Pick 2 (2a): no defect. Wording note X4.**
"Target is not a built route" needs one more clause. `.claude/skills/_shared/subroutines/forms/formspark.md` Step 3 emits `_redirect` as an absolute URL with a query (`<site_url>/thank-you/?form=<key>`) and `_error` as `<site_url>/form-error/`. The finding must compare the path only, for targets on the build's own origin. Consequence if left open: a literal comparison fails every correct form.
`src/data/pages/` staying in the keep list is right: `phases/content-extraction.md:150` writes it for simple pages, and Korvat's run did not fail on it.

**Pick 3 (3a): no defect.**

**Pick 4 (4a): defect X3.**
The exemption reads "`/thank-you` when a form lacks `thank_you_path`, and each form's own `thank_you_path`". `form-keys.yaml` has no `thank_you_path` field. The wording came from my rebuttal (G6), and I correct it here.
- Evidence: `prep/forms-provision.md` has no match for `thank_you_path`. Buffalo's `scripts/declare-forms.ts:107` derives it from the row owner: `/<slug>/thank-you` for `offer/<slug>` rows, nothing for `site` rows. Lock #769 D1 says the same.
- Consequence: prep is told to read a field that does not exist. It then exempts the wrong routes or guesses, and the false halt returns.
- Fix: `/404` always. When `form-keys.yaml` has forms: `/form-error`, `/thank-you` when a row has owner `site`, and `/<slug>/thank-you` for each `offer/<slug>` row.

**Pick 5 (5a): no defect in the corrections.** The landing case creates an edge. See X2.

**Pick 6 (6a): no defect.**
The step 6 edit stales only the two families pick 8 names. The context-delivery recording does not embed step 6 (0 matches for the step 6 opening sentence).

**Pick 7 (7a): no defect.**

**Pick 8 (8a): no defect.**
No later session seed names `page-assembly.md` (`issues/seeds/` matches are #649, #754, #769 only), so keeping composition-spine and schema-spine here does not split a family. For the two families that go to a later chart, the leaves of this chart that change their inputs are:
- gate-route-binding: `form-declarations-gate` (`build-verify.md`, the gate row, the post-build-gate line), `status-page-schema-graph` (post-build-gate wording).
- internal-gate-function pre-page: `status-page-schema-graph` (`compute-batch-assignments.md`), `forms-declared-by-script` (`forms-provision.md`).
- internal-gate-function fidelity: `form-component-wiring` (`component-build.md`).

## Split

**Defect X2: `forms-declared-by-script` and `form-declarations-gate` are not independent as written.**
- Evidence 1: Buffalo's `test/forms-declaration/forms-declaration.test.ts:190-191` spawns `verify-form-declarations.js --self-test`. The lock's "9/9, including the gate self-test" is that file (operator tier).
- Evidence 2: pick 5's landing case runs an offer-bound declaration (`declare-forms.ts --offer-slug`) and then the gate against the built project. It consumes both scripts.
- Consequence: ported as proven, the script leaf's test fails without the gate script. The landing case fits neither leaf alone. If the gate merges first, form builds also go red, because main's `forms.yaml` is still the agent-shortened one from seed #769.
- Fix: `form-declarations-gate` blocked by `forms-declared-by-script`. Consumed output: `scripts/declare-forms.ts`. The gate self-test case and the landing case belong to the gate leaf.

Other edges: no defect. `status-page-obligations` blocked by `status-panel-from-design` and `form-declarations-gate` are both consumed outputs. The two re-record leaves blocked by `form-component-wiring` are correct.

Paths under `issues/`: no leaf in the Taken text owns one. The decision-775 finding and the N1 correction are A's chart records, not leaf outputs.

## What to change

1. X2: add the edge `form-declarations-gate` blocked by `forms-declared-by-script`, and place the gate self-test and landing case in the gate leaf.
2. X1: move "passes completion check 4" from the #775 leaf to `status-page-obligations`.
3. X3: state the prep exemption by row owner, not by `thank_you_path`.
4. X4: the new gate finding compares the target's path on the build origin.
