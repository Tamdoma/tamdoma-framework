# Position

Codex's implementation position is that this should be executed as a narrow contract-threading change, not as a deploy-flow redesign. The planning synthesis already chose C1: keep the existing go-live mutation order, but make both bring-up and go-live probe the configured served routes instead of assuming `/` is healthy. The live deploy code supports that narrow path because both actions already call one liveness primitive, `checkLiveness`, and only differ in how they build the probe URL: bring-up passes `config.worker.workers_dev_url`, while go-live hardcodes `https://${config.worker.canonical_host}/`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The current `implementation/plan.md` is still the seeded placeholder, so it should not be treated as execution-ready. The first implementation synthesis step should rewrite that brief from the approved planning decision before the issue advances to `I-ready`; the implementation itself can then stay tightly scoped to the config schema, TypeScript contracts, evaluator call sites, evidence schema, docs, and tests named in planning. `issues/open/deploy-liveness-routes/implementation/plan.md`

I would not add the deferred C2 pre-cutover workers.dev reachability gate here. It creates a second liveness event with distinct failure wording and evidence semantics, while the issue's acceptance path is satisfied by route-scoping the final liveness checks. The existing halt vocabulary already covers HTTP liveness failure without adding a new code. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

# Recommended Direction

1. **Repair the implementation brief before execution.** Rewrite `implementation/plan.md` from the planning synthesis so it contains the inherited intent, concrete execution steps, regression checklist, verification commands, rollout notes, grounding anchors, and the explicit C2 exclusion. Do not advance to `I-ready` from the current placeholder.

2. **Thread one optional config field end to end.** Add `worker.liveness_routes?: string[]` to the strict project config schema with `minItems: 1`, mirror it in `ProjectDeployConfig.worker`, add it to `PrepHandoff.inputs`, and carry it through `projectConfigFromPrep` using the existing omitted-when-undefined spread style used for `build_poll_budget_seconds`. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

3. **Reshape `checkLiveness` in place.** Keep the existing five-attempt, 30-second, HTML-200 policy, but change the evaluator boundary from one URL to a base origin plus ordered routes. Default the effective route list to `["/"]` when `liveness_routes` is absent so legacy projects keep the same probe target and success criteria. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

4. **Use URL construction rather than route string concatenation.** The route join is the most bug-prone implementation detail because `workers_dev_url` currently may include a trailing slash and declared routes may or may not start with `/`. A small pure helper should build each route URL through the platform `URL` API and keep route paths stable in evidence. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

5. **Keep evidence additive.** Extend only the non-skipped liveness evidence shape with optional `routes` entries, keep the scalar fields required, and let the scalars summarize the first effective route. The current deploy evidence schema has one strict `liveness` definition used by bring-up and go-live, so changing that shared `$defs.liveness` object is enough for both evidence artifacts. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`

6. **Update docs where they currently mislead operators.** SKILL.md should define `liveness_routes` as the route list for both liveness validations, and the landing-page blueprint should stop stating that `/` is always the required landing page route. `.claude/skills/dev-cf-workers-deploy/SKILL.md` `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

# Risks

- **Execution-plan risk:** `implementation/plan.md` is still placeholder text, so direct implementation would bypass the consult workflow's execution contract even though the planning decision is complete. `issues/open/deploy-liveness-routes/implementation/plan.md`
- **URL-shape risk:** Naive string joins can produce doubled paths, dropped trailing slashes, or evidence URLs that do not match the actual fetch target.
- **Evidence-consumer risk:** Direct consumers of scalar `liveness_check.url` or `status_code` appear limited in the deploy skill search, but the implementation should still keep those fields stable and add `routes` rather than replacing the shape. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
- **Schema-threading risk:** The `worker` object is `additionalProperties: false`, so missing any one of schema, TypeScript contract, prep handoff, prep mapping, or docs will create immediate drift. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- **Test-shape risk:** Existing deploy-core tests lean heavily on dry-run fixtures, which deliberately throw on unexpected fetch. Route-aware liveness needs focused non-dry fetch stubs for bring-up and go-live, not only schema fixture edits. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- **Blueprint scope risk:** The landing-page blueprint currently says "Landing Page (`/`)" under Pages Required and says static route variants such as `/` are emitted. The doc edit must reconcile that contract without loosening unrelated `validation/no-navigation` or variant-manifest obligations. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

# Simpler Alternative

The simplest safe implementation is the planning synthesis exactly as written: one optional `worker.liveness_routes` array, one reshaped evaluator, one additive `routes` evidence field, no `_schema_version` bump, no `root_404_permitted`, no new halt codes, and no C2 pre-cutover gate. That path fixes the false failure for index-less landing pages while preserving default `/` probing for every existing project.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the approved planning synthesis before execution is marked ready.
- [ ] Add `worker.liveness_routes` to `project-deploy.schema.json` as optional with `minItems: 1`.
- [ ] Mirror `liveness_routes?: string[]` in `ProjectDeployConfig.worker`.
- [ ] Add `liveness_routes?: string[]` to `PrepHandoff.inputs`.
- [ ] Map `handoff.inputs.liveness_routes` through `projectConfigFromPrep` using the existing optional spread pattern.
- [ ] Replace single-URL `checkLiveness` with a route-list evaluator that preserves five attempts, 30-second timeout, HTTP 200, and `text/html` checks.
- [ ] Default effective routes to `["/"]` when the field is absent.
- [ ] Call the evaluator from bring-up with `workers_dev_url` as base and from go-live with `https://${canonical_host}/` as base.
- [ ] Extend non-skipped `HttpLivenessCheck` and deploy-log `liveness` with optional per-route entries while keeping scalar fields required.
- [ ] Populate route evidence for both bring-up and go-live; keep dry-run skipped evidence unchanged.
- [ ] Update SKILL.md prep inputs and liveness validation rows.
- [ ] Update the advertising landing-page blueprint so root-404, index-less landing packages are permitted when their declared routes are healthy.
- [ ] Add tests for default `/` behavior, route-list success with root 404, go-live route-list success with root 404, and per-route evidence.
- [ ] Run `bun run hooks:typecheck` and the deploy-core test suite.

## Rebuttal Addendum

Claude's implementation position is directionally right and sharpens one execution detail my independent pass left as a risk: test reachability. The live test fixture installs a default `globalThis.fetch` that throws for unexpected dry-run fetches, and the current bring-up/go-live tests mostly assert dry-run evidence rather than the liveness evaluator itself. Exporting the reshaped `checkLiveness` from `deploy-core.ts` is therefore a reasonable minimal seam, provided the implementation treats it as a script-local testable helper and does not extract a new module or broaden the skill API. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

I would adopt Claude's sequential, fail-fast route loop with the existing five-attempt and 30-second timeout policy. That preserves the single-route timing contract and makes a failed declared route halt at the smallest useful point. The implementation plan should state that successful evidence records the routes actually probed, while failure context carries the failing `path` through the existing halt context; there is no need for a new halt code. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

The one place I would tighten Claude's wording is route shape. Claude says routes are root-absolute paths with a leading `/`, while the current planning checklist only says string array plus `minItems: 1`. If implementation relies on root-absolute semantics for `new URL(route, baseUrl)`, that invariant should be enforced at the schema boundary with a path pattern rather than left as prose. That keeps illegal route shapes out of the internal evaluator without runtime guards and fits the strict `additionalProperties: false` config contract. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

I still disagree with making C2 pre-cutover reachability part of this issue. Claude also keeps it deferred, so there is no remaining conflict there. The synthesized implementation plan should keep C1 only, add Claude's export/test-seam detail, add the schema-level route-shape invariant if root-absolute paths are required, and then rewrite the placeholder `implementation/plan.md` before any execution-ready transition. `issues/open/deploy-liveness-routes/implementation/plan.md`

## Addendum Log

- 2026-06-16 - Placeholder scaffold created during seed import.
- 2026-06-16 - Codex independent implementation position written from the approved planning synthesis and live deploy-skill grounding; Claude implementation file intentionally not read.
- 2026-06-16 - Rebuttal added against Claude's independent implementation position; accepted the exported evaluator test seam with scope constraints and added schema-level route-shape tightening.
