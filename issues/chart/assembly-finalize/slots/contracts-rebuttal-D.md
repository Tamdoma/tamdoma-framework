# Rebuttal D: assembly-finalize contracts

Slot D, 2026-11-20. Disagreements only, against `slots/contracts-merged.md`. Tier is practitioner (code read or script run today on main 011c893c24) unless stated. Paths are relative to `.claude/skills/dev-build-astro/` unless they start with `.claude/` or `issues/`.

## Agreed

**G1. The Korvat line carries a tag that misstates my run.** The merged line says main's generator "reports `STATUS_PAGE_REPAIR:src/pages/404.astro:noIndex:page-batch`" (B,D). My run reported `findings: []`. My synthetic 404 passed `noIndex={true}`. That finding comes from `generateStatusPages` checking `content.includes('noIndex')` on a preserved page (`scripts/generate-status-pages.mjs`, the `needed` list in the target loop). It is a property of a 404 that lacks the token, not of the shape. Consequence if kept as written: the chart records a repair finding as part of the Korvat shape, and B's "suppressed checks" consequence in item 1 looks like it applies to every formless own-404 site. It does not.

Rest of the section: no disagreement.

## Where slots differ

### 1. #775 on the Korvat shape

**G2. B's stated consequence does not happen in a run that follows Step 8.** Buffalo's `finalize/page-assembly-finalize.md` Step 8 says "Before running the generator, make sure `src/components/StatusPanel.astro` exists. When the project has none, author it", and "The generator always emits the default 404 (even when `form_entries` is empty)". So the panel exists before the generator starts, the halt does not fire, and preserved pages are inspected. The halt fires only when Step 8's authoring was skipped. Then the checks are delayed to the rerun, not lost, and that stop is the lock's own done-when ("a project with no panel stops in finalize with `STATUS_PANEL_MISSING`").

Consequence if the chart follows B: lock D1's "at its start the generator halts" is rewritten with no failing case behind it, and `StatusPanel.astro` becomes a conditional output again.

**G3. One cost of my own line that the merged text omits.** The Korvat run "did not run the generator" (seed #762, operator tier, 2026-11-20). If an agent skips Step 8 the same way under the lock, check 4 fails on `StatusPanel.astro`, and one repair round authoring the panel clears it. So "keep the lock" needs a done-criterion: a formless own-404 finalize ends with a panel and passes check 4. If A counts "author a component no page imports" as a break, B's correction is the consistent alternative. I do not count it as one.

### 2. #762 after the drop

**G4. I disagree with "Drop only".** The same choice was already rejected on main for this reason. `issues/closed/pipeline-plumbing/forms-empty-map/design.md:12` reads "Rejected: dropping the declaration (loses form-bearing check)". After the drop nothing checks that a form site has its thank-you and form-error pages. A grep of `scripts/` finds those names only in the generator and `prune-sitemap-noindex.js`. The #769 gate compares (route, action) only.

Consequence if the chart follows "Drop only": a form site whose finalize passed an empty or short `--forms` list ships with Formspark redirecting to a missing page, and the thank-you lead event never fires. No gate reports it.

If A holds that no handed outcome needs the check, the lost guarantee must at least be named in the chart (Fog or Off route) with this failure, not dropped silently.

### 3. #760 item 2

**G5. I disagree with A's "nothing else catches the silent case".** The regression test in the (B,D) line catches it at the same moment `contracts:verify` would, at `hooks:verify`, for every blueprint that offers the extension. `must_follow` adds a schema field, a verifier check and a fixture for one declaring extension. Under 3a a lead pick that adds a check stays only when nothing else catches the failure.

Correction to my own note on that line. "The build already fails loud" holds on a fresh walk only. `.claude/extensions/redirect-continuity/extension.yaml` always runs `redirect-rebuild` after proposal, review and emission, and `kit/pattern-astro-config-template.mjs` (33, 74-79) requires `page-map-writer.cjs`, which only finalize installs. On a rerun after a rewind the earlier finalize's files exist, so the rebuild does not fail. The test is the real catch. The crash is the backstop on a site's first build.

Consequence if the chart follows A: new manifest surface that Buffalo never proved (item 2 was applied nowhere), for coverage a test already gives.

### 4. #752 item 1 halt scope

**G6. I withdraw my line and accept (A,B), with one condition.** `inspectRoutes` in `scripts/verify-schema-conformance.js` ends by pushing `SCHEMA_PLANNED_ROUTE_MISSING:<route>` for every planned route that was not built. Under the lead agent's wording, a formless site whose plan binds `/thank-you` passes prep, runs every page batch, and then fails that finding at the finalize gate. Halting in prep is earlier and cheaper.

Condition: the exemption must cover every path the generator targets. That is `/404` always, `/form-error` when `form-keys.yaml` has forms, `/thank-you` when a form has no `thank_you_path`, and each form's own `thank_you_path`. Target logic: `generateStatusPages`, the `targets` list. Consequence if the exemption names only `/thank-you` and `/form-error`: a plan that binds `/404` or a per-form thank-you path halts prep falsely, which is the #752 failure again.

### 5. #769 scope beyond the lock

**G7. I disagree with "derive offer/template routes from effective bindings" (B).** Lock D1 names the source: "one `forms-config-v1` entry per distinct route of each `form-keys.yaml` row". The lock lists the conditional-section case under Not in scope, so under this session's rule it goes to Off route. Consequence if followed: the writer's input changes away from the decided one with no failing main shape shown.

On "test isolated offer builds": my statement that one dist holds every offer is read from the landing blueprint (`artifact_root: landing-pages/`, offers under `src/offers/<slug>/`), not run. If B holds a main build that leaves other offers' routes out of `dist`, that is a fact and becomes a done-criterion. Without it this is the lock's listed two-project limit, which is Off route.

**G8. I withdraw "take the lock's Not-in-scope items as leaves".** The brief's rule sends each to Off route. The tag (D) on that line no longer states my view. The offer-forms runner, the wiring-proof script and the stale prose should be recorded there by name.

Other bullets: no disagreement.

### 6. #754 extra

No disagreement.

### 7. `page-assembly.md` collection-entry wording

**G9. I withdraw "in scope" and accept "recorded only" (A).** No handed outcome needs the sentence. Fixing it costs one extra paid re-record: `.claude/hooks/tests/fixtures/context-delivery/recordings/new-site/transcript.jsonl` embeds the line-262 sentence, and no other edit in this chart touches that recording. The tag (B,D) no longer states my view.

This does not cover the step 6 clause for #754 ("Page assembly only passes the object"). That clause is part of #754's decided outcome and stays in scope.

### 8. Recording families

No disagreement.

## Open questions

No disagreement.

## What matters most

1. G4: do not drop the two obligations silently. Main's own #454 design rejected that because it loses the form-bearing check.
2. G5: `must_follow` is not needed. The composed-order test gives the same coverage.
3. G6, G8, G9: three of my map's lines are withdrawn. Take (A,B) on the halt scope, with the full target list as the exemption.
4. G1, G2: the `STATUS_PAGE_REPAIR` finding is not part of the Korvat shape, and the lock's halt does not suppress preserved-page checks in a run that follows Step 8.
