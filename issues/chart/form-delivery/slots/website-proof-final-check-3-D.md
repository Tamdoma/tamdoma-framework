# Focused final-shape check 3, fork website-proof, slot D

Checked against HEAD 90c634004c by reading the named files. Nothing was run against a consumer site. No `.env` file or token was read.

## [S3-1] Deploy-prep attachment dropped

none.

## [S3-2] Fix loop covered in `targeted/apply-site-annotations` Step 4

none. Step 4 "Verify Before Proof" exists and already builds and halts without appending proof.

One route is still uncovered, and it belongs here because S3-1 removed the only later check. E1: `development-render-verify` declares `repairs_with: dev-assemble-batch` (all three build blueprints). `dev-build-astro/SKILL.md` subroutine table lists the repair kinds `failing_checks` (`targeted/failing-checks`) and `rendered_review` (`targeted/rendered-review`), both "Repair an assembled page". These repairs change assembled pages after the `page-assembly-finalize` gates have passed. Neither subroutine is in the shape, `dev-assemble-batch` has no gate registry, and I found no step that reruns route `build-verify` after them. Limit: I did not find which step rebuilds `dist` for the fresh render check, so a rebuild may exist. A gate rerun does not.

## [S3-3] Registry gate on `apply-change`

Three disagreements.

- E2. `apply-change` is also the repair lane of the foundation component check, before any page exists. `workflow/orchestrator/parallel.md` (the paragraph on a direct-dispatch `repairs_with` owner): "`development-foundation-component-verify`, owner dev-build-astro route `apply-change` ... each component finding becomes a direct apply-change handoff carrying `output_path`, `project_name` and the `repair` object". That phase runs before `development-page-assembly-prep`. A blocking gate on `apply-change` that needs a build published inside the dispatch (`resolveGateDistRootUncached`, `GATE_DIST_ROOT_FOREIGN_BUILD`) forces a full site build per component repair at a point where no page is assembled, or blocks the repair.
- E3. No `apply-change` dispatcher carries `project_path`. The foundation lane carries `output_path`, `project_name`, `repair` (same paragraph). `technical-seo-fix.md` Phase 3 handoff carries `objective`, `execution_plan_path`, `output_path`, `project_name`. `bindDeclaredKey` returns `GATE_INPUT_UNBOUND` ("has no bound value") for a declared key the handoff does not carry. Declaring `project_path` on the route is not enough: both dispatchers must carry it, and neither file is named in the shape. Simpler: bind the gate arg to `${output_path}`, which both already carry and which `targeted/apply-change.md` Domain Notes define as the Astro project root. That only works if the three full routes also carry `output_path`, which I did not check.
- E4. EmDash content fixes on `apply-change` publish no build. `targeted/apply-change.md` "EmDash branch": stored values go through `run-content-fix-plan.ts` and `run-content-fix-apply.ts`, "never `src/data` edits". Such a dispatch has no reason to build, so the gate fails it with `GATE_DIST_ROOT_FOREIGN_BUILD`.

One option removes E2, E3 and E4: do not bind the registry gate to `apply-change`. Run `verify-form-delivery` as a step inside `targeted/apply-change` after its build step, the same way S3-2 does for site annotations, and skip it when the subroutine carries a `repair` object or takes the EmDash stored-value branch.

## [S3-4] `csp-freshness` stays

none.

## [S3-5] Forms declared before the build

Two disagreements. The goal is right. The route merge contradicts a merged decision.

- E5. `issues/closed/forms-declaration-route/forms-declaration-route/design.md`, "Binding decisions, verbatim": operator 2026-09-18 took option A, "`finalize/forms-declaration` route with its own single-root handoff ... Reason: keeps one root per handoff. Foreclosed: multiple output roots per handoff", with the carry "handoff outputs are log_path plus one deliverable_dir". Folding `finalize/forms-declaration` into route `page-assembly-finalize` gives one handoff two roots: the Astro project and `/.spec/workspaces/[workspace]/deliverables/development/forms/`. The shape does not say it reverses that decision or how the handoff schema allows the second root.
- E6. `finalize/forms-declaration.md` requires input `form_entries_log`, "Path to the page-assembly-finalize execution log containing the form_entries block". Inside the same dispatch that log is the dispatch's own `outputs.log_path`, which is written at the end. "Reads only the assembly log, so it needs no dist" is true, but the log does not exist yet at that point.

Simpler option that keeps the closed decision: leave the phase and route as they are, and move the build instead. Order the blueprint phases `page-assembly-finalize` (collect only, no build), `forms-declaration`, then a `build-verify` route phase that compiles, builds and runs the gates. Route `build-verify` already exists with `phases/build-verify`, `phases/post-build-gate`.

Also unlisted consumers of the phase name `development-forms-declaration`: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (three uses) and `.claude/skills/dev-build-astro/kit/ownership-record.md` (the `finalize/forms-declaration` row).

## [S3-6] Compile on targeted routes

One disagreement. E7: the compile has no source for its inputs on these routes. `write-policy.ts` takes `--analytics`, `--forms`, `--font-delivery`, `--embed` as paths, and `csp-policy.json` is `{ contributions, contributions_sha256, header }` (file header comment), so it records no input paths. The `apply-change` handoffs carry `output_path` and `project_name` only (E3). A compile that runs with fewer flags than the original build writes a narrower policy on a compiler-owned site, for example one without the analytics origins. The browser run then fails with no producer step that can fix it. The shape must say where the targeted compile gets the same inputs as the full build.

## [S3-7] Website scope

One disagreement. E8: the check cannot apply the rule as written. Its inputs are `<project_path>` and `--dist-root`. The Astro project lives under the artifact root (`workspaces/website/manifest.yaml` `default_artifact_root: website/`), not under `.spec/workspaces/website/`. Also `advertising-landing-page.md` join mode builds offer pages inside the client website project ("A bound offer joins the client site"), so a joined landing page is checked whatever the scope line says. State the rule on what the check can see (project path under artifact root `website/`), and say that joined offers are in scope.

## [S3-8] EmDash exclusion dropped

One disagreement, E4 above. For built pages it holds: `kit/emdash/pattern-emdash-astro-config.mjs` sets `output: 'server'`, and `readHeaderPolicies` returns an empty map when `dist/_headers` is absent, so the run has nothing to visit.

That same behavior needs a decision for static sites: a static `dist` with no `_headers` would run under no policy and pass. The shape does not say whether that is a failure.

## [S3-9] Botpoison replies

none. `grep -c 'api.botpoison.com' .claude/skills/_shared/subroutines/validation/fixtures/formspark/botpoison-stub.mjs` returns 0.

## [S3-10] Block changes

One disagreement, following from E2 and E4. The list omits two new blocks the `apply-change` binding creates: foundation component repairs and EmDash stored-value fixes. Both are outside "a form cannot submit".
