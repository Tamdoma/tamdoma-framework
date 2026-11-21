# Map A: assembly-finalize

Written by A (t1xr) before reading map-B.md or map-D.md. Framework main 011c893c24, Buffalo Exterminators read-only.

## System view

Page-assembly batches write pages, finalize (Steps 6-11) writes status pages, bindings and the form list, forms-declaration writes forms.yaml, build-verify gates the dist. Three stuck points: (1) agents transcribe what a script computes (#769 form_entries); (2) producers declare outputs they write only sometimes, and the verifier believes them (#762); (3) a consumer phase runs before its producer (#760 redirect phases before finalize; #752 prep halting on finalize's pages). #775 and #754 are producers shipping the wrong thing (generic panel, components without a wiring interface).

## Findings

F1 (#769 lock, adaptation, better-than-training, .claude/hooks/tests/gate-input-scope.test.ts criterion 6, read 2026-11-20). Buffalo's `form-declarations` gate entry passes `${project_path}` and `${dist_root}` (directory args) and has no `artifacts` key. Main's test fails every directory-arg gate without `artifacts` (schema-conformance carries `"artifacts": []`). Built as written, hooks:verify goes red. Adaptation, not a mistake: the leaf adds `artifacts`. Dated correction under 2a.

F2 (#769 lock). Main lacks declare-forms.ts and verify-form-declarations.js entirely; forms-declaration.md, finalize Step 6, forms-provision.md routes note and build-verify `forms_path` (move from optional to required) are Buffalo hunks that apply as written. `project_name` (new required input of forms-declaration) is resolver-bound (`PROJECT_BOUND_KEYS` in .claude/hooks/infrastructure/handoff-resolver.ts), so no blueprint edit. The landing blueprint (`advertising-landing-page.md`) runs the same `finalize/forms-declaration` and `build-verify` routes with `forms_path` bound, so "every website and landing build" is covered by the same leaf.

F3 (#775 lock, finding, non-blocking). Step 8 on main: "The generator always emits the default 404 (even when form_entries is empty)", so the generator runs on every site. D1 halts at the generator's start whenever StatusPanel.astro is absent; D2 has Step 8 author it first. On Korvat's shape (formless, project-authored 404, no panel) no page renders the panel, yet finalize authors one: a dead component per such site. The text supports one reading (D1: "At its start"), so build as decided; record under decision-775 Findings and the leaf's Held disagreements. Side effect that helps #762: after Step 8 StatusPanel.astro always exists, so its `outputs_written` entry becomes true.

F4 (#762, no decision). `collectRouteObligations` (.claude/hooks/infrastructure/deliverable-verification.ts) turns every `outputs_written` path into a required obligation. Main's prior fixes took the producer side: #338 left only the published `_batch-assignments.yaml` in compute-batch-assignments' `outputs_written` (candidate file is prose only); #454 always writes form-keys.yaml; #245 always writes forms.yaml (`forms: []`). finalize already says "Per-form thank_you_path page ... outputs are dynamic and documented here only; the outputs_written contract cannot express them." Pick (4a): drop `thank-you.astro` and `form-error.astro` from finalize's `outputs_written`, keep 404 and robots (always present, generated or project-authored) and StatusPanel (always present after #775). Rejected: a `conditional`/`when` field in outputs_written plus verifier support (adds a schema field and a second meaning to every entry); log-fact obligations for status pages (agent transcription again). Dependency: #762's Korvat-shape done-criterion needs StatusPanel present, which only #775's Step 8 delivers, so the #762 leaf is blocked-by the #775 leaf.

F5 (#752). Item 2 (structure-checks.js `checkComponentCoverage` file-or-folder) is a one-line producer fix, Buffalo hunk applies. Item 3 (`--schema-facts` into generate-status-pages.mjs, Step 8 runs the injector) is a producer fix under 4a; it edits the same generator as #775 (file overlap only, not a dependency; the self-test fixture S assumes a panel exists, which #775 makes the fixture default, so whichever lands second rebases its fixture). Item 1 narrows the prep halt to indexable routes. Question: exempt every noindex planned route without a unit, or exactly the routes finalize generates (thank-you, form-error, per-form thank_you_path)? Pick: exactly the finalize-generated status routes, since a planned noindex route no unit builds is still a dropped page and post-build only catches it after the build. Cost: prep must know the status route set (the kit's nonindexable archetype segments plus the form-keys thank_you_path values).

F6 (#754, lead-agent). Item 1 (component-build Step 4 rule 8, `formspark` prop) and item 2 (formspark.md Step 1 batch-worker clause; main's compute-batch-assignments already stamps `form_keys` rows carrying `form_id` and `botpoison_public_key`). Both are model-facing prose; nothing deterministic proves a model obeys them. #769's `form-declarations` gate already catches the failure mode (`FORM_NOT_POST`, `FORM_ACTION_UNWIRED`, `FORM_UNDECLARED`) at build-verify, so #754 needs no new check (4a) and its done-when narrows to the prose contract plus that gate catching a GET form (proof owned by the #769 leaf).

F7 (#760, lead-agent). Item 1 (three `after_phase: development-page-assembly-finalize` anchors): producer fix, Buffalo applied. Item 2 (`must_follow` manifest field plus contracts-verify check) adds a check; what else catches a wrong anchor? Only the runtime crash at redirect-rebuild, after paid phases, and nothing catches the silent case (proposal classifying against `pages_root` before finalize adds 404/thank-you/form-error). Keep item 2 under 3a bounded by 4a: nothing else catches it. Buffalo did not apply item 2 (extension.schema.yaml and contracts-verify unchanged). Item 5 is operator guidance on rewind, no code. Consultant triage items: wrangler_config_path already fixed on main (a73e6ae287 removed it, discovers beside dist); `.some()` contribution check and stale `rewindChecked` outcomes and redirect-inventory fork cost are recorded only unless a consultant shows a break.

F8 (recordings, 5a). Changed model-facing inputs: finalize Step 6/8 (#769, #775, #752), forms-declaration.md (#769), component-build.md (#754), formspark.md (#754), compute-batch-assignments.md (#752). The #769 lock keeps `gate-route-binding-replay` by excluding the new gate. `run-formspark-build-wiring-proof.ts` is the lock's Not in scope (Off route). Open question for the merge: does any committed recording's test (internal-gate-function pre-page, composition-spine stage-10, declared-surfaces components, schema-spine worker) depend on these inputs, or check an input stamp that would go red?

F9 (Off route). Each lock's and seed's Not in scope; the `page-assembly.md` "entry's data file" wording (recorded only from render-coverage-truth; not needed by any outcome here).

## Proposed split (one issue per seed, one completion owner each)

- forms-declared-by-script (#769)
- status-panel-from-design (#775)
- conditional-finalize-outputs (#762), blocked-by status-panel-from-design
- status-page-schema-and-mockup-path (#752; items 1-3 may split: mockup path is independent)
- form-component-wiring (#754)
- redirect-after-finalize (#760; anchor move and must_follow guard could be two leaves)

## Questions for the forks

Q1 #752 item 1 halt scope (all noindex vs finalize-generated routes). Q2 #760 item 2 keep the guard or drop it. Q3 #754 done-when narrowing. Q4 #762 fix site. Q5 the split and blocked-by edges. Q6 recording families.
