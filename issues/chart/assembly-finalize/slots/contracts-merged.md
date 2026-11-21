# Merged notes: assembly-finalize contracts

Sources: slots/map-A.md, slots/map-B.md, slots/map-D.md (2026-11-20). Tags name the slots whose own map holds the line.

## Agreed

- #769 lands as decided (A,B,D). Main lacks `declare-forms.ts` and `verify-form-declarations.js`; prose hunks for forms-declaration.md, finalize Step 6, forms-provision.md and build-verify.md apply (B,D). `project_name` is resolver-bound (A). Formless sites: form-keys.yaml `forms: []` gives forms.yaml `forms: []` and the gate passes (D).
- #769 adaptations to main (A,B,D): the `form-declarations` row needs `"artifacts": []` (gate-input-scope.test.ts criterion 6); port verification-gates.json by row, never by file (B,D); `gate-route-binding-live-list` takes only the route filter and `forms_path`, keeping main's `subroutines` symlink (B,D).
- #775 hunks apply; the generator diff mixes #775 and #752 item 3, so port per mechanism (B,D). Lead-trigger fixtures `owned-none`, `shared-gtm` need a panel or `test:lead-trigger` fails (D).
- Korvat shape reproduced (B,D): formless, project 404, no panel. Main generator exits 0 and reports `STATUS_PAGE_REPAIR:src/pages/404.astro:noIndex:page-batch`; Buffalo generator exits 1 `STATUS_PANEL_MISSING`.
- #752 items 2 and 3 are producer fixes and apply (A,B,D). Port only the "per planned route (noindex included)" wording of post-build-gate.md; main rewrote its HEADERS_STALE text since Buffalo's base (B,D).
- #754 items 1 and 2 apply and are producer fixes (A,B,D). #769's gate catches the same failure later (`FORM_NOT_POST`, `FORM_UNDECLARED`, `FORM_ACTION_UNWIRED`), so #754 needs no new check (A,D). page-assembly.md step 6 still tells the worker to wire by invoking `forms/formspark` and to resolve from the receipt; the consumer half of rule 8 is unwritten (B,D).
- #760 item 1 (three `after_phase: development-page-assembly-finalize` anchors) is the fix; Buffalo applied it; `technical-seo-fix` keeps its anchor (A,B,D). Buffalo did not apply item 2 (A,B,D). `wrangler_config_path` is already gone from main (a73e6ae287) (A,D).
- #762: `collectRouteObligations` requires every `outputs_written` path. Main fixed #245, #338, #454 at the producer, never in the verifier; #454's design rejected a conditional field (`issues/closed/pipeline-plumbing/forms-empty-map/design.md`) (A,B,D). Drop `thank-you.astro` and `form-error.astro` from finalize `outputs_written`; keep 404, robots, intent, bindings, writer (A,B,D).
- No recording embeds page-assembly-finalize.md, forms-declaration.md or the generator; no test detects a stale recording here (D). `run-formspark-build-wiring-proof.ts` is a paid live runner, not a recording, and still passes `form_entries_log` (B,D).

## Where slots differ

1. #775 on the Korvat shape.
   - Keep the lock: every project has a panel after Step 8, StatusPanel's `outputs_written` entry becomes always true; cost one unused panel per formless own-404 site (A,D).
   - Correct the lock: halt only when a target needs generation; preserved-only runs inspect targets without a panel; StatusPanel leaves `outputs_written` (B). B's consequence: the unconditional halt suppresses preserved-page checks.
2. #762 after the drop.
   - Also have `verify-form-declarations.js` check each rendered Formspark form's `_redirect` and `_error` targets are built routes, because nothing else catches a missing thank-you page once the obligation goes (D).
   - Drop only (A,B).
3. #760 item 2.
   - Keep `must_follow` plus contracts-verify: nothing else catches the silent case (proposal classifying `pages_root` before finalize adds status pages) (A).
   - Replace with a regression test through `phase-actor.ts::composeEffectivePhases` on every offering blueprint, including an early-anchor negative (B,D). D: the build already fails loud at `astro:build:done`.
4. #752 item 1 halt scope.
   - Exempt exactly the status routes finalize generates; a formless `/thank-you` in the plan still halts (A,B).
   - Exempt every noindex planned route with no unit, as the lead agent decided (D).
5. #769 scope beyond the lock.
   - Fix Buffalo's `verify` so a YAML syntax error or null row yields `FORMS_YAML_INVALID` instead of throwing (B).
   - Add a post-build-gate.md prose line and checklist row naming the producers for `FORM_*` findings (D).
   - Derive offer/template routes from effective bindings and test isolated offer builds (B); D: landing offers share one project and dist, so the lock's two-project limit is not a main shape.
   - Take the lock's Not-in-scope items (offer-forms runner, wiring-proof script, stale prose) as leaves (D); B: the lock excludes them.
6. #754 extra: carry `file_upload_field` to the component that renders the upload (B).
7. `page-assembly.md` collection-entry wording (render-coverage-truth Off route): recorded only (A); in scope, batched with other page-assembly.md edits (B,D).
8. Recording families: one re-record leaf per family after its input-changing leaves (A,B,D). Families named: gate-route-binding (#769 gate, post-build wording), internal-gate-function fidelity (component-build) and pre-page (compute-batch-assignments, forms-provision), composition-spine stage-10 and schema-spine worker (page-assembly.md), context-delivery new-site only for the line-262 sentence (B,D). Later charts also edit gate-route-binding and internal-gate-function inputs (#750 fidelity-gate, #753 compute-batch-assignments, #755 post-build-gate, #764 build-verify and component-build, from seed text) (A).

## Open questions

- Panel source on a site with no privacy or terms page (D Q3).
- The generator self-test runs in no package script (D R7).
- Landing has no schema plan; does finalize admission still require `schema_recommendations_path` there (B)?
