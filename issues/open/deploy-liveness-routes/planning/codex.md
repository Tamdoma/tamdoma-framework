# Position

The planning brief should choose the smallest route-aware change that removes the root-page assumption without changing the deploy lane's ownership model. The existing Workers deploy skill already has one liveness evaluator and two call sites, so this issue should reshape that evaluator and its target resolution instead of adding a second validation path. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The new config surface should be `worker.liveness_routes?: string[]`, with each value being a served path such as `/internal-medicine-expert-witness/`. When the field is absent, the effective route list is exactly `["/"]`, preserving current behavior. When the field is present, root 404 is permitted only because `/` is not one of the required liveness routes; no separate `root_404_permitted` flag is needed. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

The field must be added through the same strict contract chain as the existing worker settings: project config schema, `ProjectDeployConfig.worker`, `PrepHandoff.inputs`, `projectConfigFromPrep`, and SKILL.md input documentation. The schema currently rejects unknown worker fields, so a config-only tweak would fail unless every typed and documented boundary moves together. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`

Evidence should remain backward-compatible by keeping the existing non-skipped `liveness_check` fields and adding an optional `routes` array to that same variant. The scalar fields can continue to summarize the first effective route for existing consumers, while `routes` becomes the authoritative per-route evidence for route-aware runs. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

I would not bump `_schema_version` for this issue. The implementation is additive at the evidence boundary, does not replace required fields, and keeps existing no-route projects emitting the same shape they emit now. A version bump would turn a narrow liveness fix into a broader evidence migration without improving the acceptance criteria. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

Go-live should keep its current mutation order and only change the liveness target. This issue is about false failure when healthy served routes exist and `/` is intentionally absent; probing the configured route list after cutover fixes that. A new pre-cutover workers.dev gate would be useful only if the user wants additional cutover risk reduction, but it adds a second failure point and is not required to stop the root-404 false negative. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The landing-page blueprint should be updated as part of this issue because it currently describes `/` as the required landing page and route emission target, while the deploy fix is explicitly meant to support named campaign routes with no root document. The doc should say that an index-less landing package is supported when deploy config declares the served liveness routes. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

# Recommended Direction

Implement `worker.liveness_routes` as the sole new operator-facing config field.

- Add it as an optional non-empty array of path strings on the project deploy schema.
- Mirror it on `ProjectDeployConfig.worker` and `PrepHandoff.inputs`.
- Map it in `projectConfigFromPrep` with the existing undefined-omitted object spread pattern.
- Document it in the prep input list as the routes that must return HTML 200 for bring-up and go-live.

Reshape `checkLiveness` in place into a route-list evaluator.

- Resolve the effective route list as `config.worker.liveness_routes ?? ["/"]`.
- For bring-up, combine each route with `workers_dev_url`.
- For go-live, combine each route with `https://${config.worker.canonical_host}`.
- Keep the existing HTTP 200 plus `text/html` success contract and the existing retry cadence.
- Keep final liveness on normal public `fetch`; do not add edge-pinned verification here.

Extend evidence additively.

- Keep the existing `liveness_check` object name.
- Keep the existing non-skipped fields.
- Add `routes?: Array<{ path: string; status_code: number; attempts: number; duration_seconds: number }>` to the non-skipped variant.
- Populate `routes` for route-aware runs, including the default `/` run if doing so is simpler and stable.
- Keep the skipped dry-run variant unchanged.

Choose the minimal go-live posture.

- Do not add a pre-cutover liveness gate in this issue.
- Do not add rollback or partial-cutover unwind logic.
- Do ensure go-live success is judged against the declared routes, not hardcoded `/`.
- Include failed route path/status in existing halt context when a route fails.

Update documentation and blueprint language.

- Replace the liveness rows in SKILL.md so they describe configured route-list probing.
- Update the advertising landing-page blueprint so `/` is no longer the only supported deployable landing route shape.
- Keep DNS/TLS readiness language out of this issue and leave that to `custom-domain-readiness`.

# Risks

The main risk is making `liveness_routes` too permissive. An empty array would silently disable real liveness if implementation treated it as "no routes," so the schema should require at least one entry when the field is present. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

The second risk is evidence ambiguity. If route-aware runs keep scalar fields but add route arrays, implementation must define which route the scalar fields summarize. Mirroring the first effective route is the least surprising option because the default list has one route and existing single-route consumers still see a normal URL/status/attempts object. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

The third risk is accidentally broadening go-live into DNS/TLS diagnosis. The current go-live code already performs DNS preview and custom-domain mutation before liveness; this issue should only change HTTP route reachability, not resolver classification, certificate state, edge pinning, or rollback. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

The fourth risk is documentation drift. If the deploy skill supports route-aware liveness but the landing-page blueprint still promises `/`, future runs will keep producing conflicting expectations. `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

# Simpler Alternative

The only simpler implementation is to add a single `liveness_url` override and point both phases at that URL. I do not recommend it. It repeats the current `workers_dev_url` overload under a new name, cannot express multiple served routes, and does not cleanly separate origin from route. The route list is only slightly larger, but it models the actual invariant: these paths must serve HTML 200 on whichever host the phase is validating.

# Checklist

- [ ] Add optional non-empty `worker.liveness_routes` to `project-deploy.schema.json`.
- [ ] Add `liveness_routes?: string[]` to `ProjectDeployConfig.worker`.
- [ ] Add `liveness_routes?: string[]` to `PrepHandoff.inputs`.
- [ ] Map `handoff.inputs.liveness_routes` in `projectConfigFromPrep` only when defined.
- [ ] Reshape `checkLiveness` in place to accept a base URL, route list, and phase.
- [ ] Update bring-up to probe `workers_dev_url` plus the effective route list.
- [ ] Update go-live to probe `canonical_host` plus the same effective route list.
- [ ] Keep absent-field behavior as exactly `/` with HTML 200 required.
- [ ] Add optional per-route evidence to the non-skipped liveness schema and TypeScript type.
- [ ] Keep `_schema_version` at `"1.0.0"`.
- [ ] Keep the dry-run skipped liveness evidence unchanged.
- [ ] Update SKILL.md prep inputs and liveness validation rows.
- [ ] Update the advertising landing-page blueprint to support index-less named campaign routes.
- [ ] Add tests for default `/`, root-404 with configured route, multi-route evidence, and go-live route-aware success.
- [ ] Run the deploy-core test suite and the configured typecheck.

## Rebuttal Addendum

Claude's independent position confirms the important shared center of the plan: use one `worker.liveness_routes` field, reject `root_404_permitted`, reshape the existing evaluator instead of creating a parallel liveness subsystem, add route evidence without replacing the existing scalar evidence shape, and keep `_schema_version` at `"1.0.0"`. I agree with that shared center because the live deploy code already has one evaluator and two target-resolution call sites, while the strict config/evidence schemas require any new route contract to move through the existing schema and type boundaries. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json` `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

The only material disagreement is Claude's recommendation to include C2 as a bounded pre-cutover workers.dev route reachability check. I would keep that out of the default planning decision. The issue's acceptance criteria are about stopping false liveness failure when declared served routes are healthy and root `/` is intentionally 404; route-scoping the existing post-cutover check satisfies that without adding a second gate or a second evidence event. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

C2 also has a hidden contract cost. A pre-cutover check is not the same phase evidence as the existing bring-up or custom-domain liveness check: it would need its own failure wording, evidence location, and relationship to the final post-cutover result. Reusing the current `liveness_check` slot would blur "preflight confidence" with "final host liveness," while adding another evidence slot would widen the deploy-log contract beyond the minimal additive `routes` array. `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`

If synthesis wants to preserve Claude's C2 idea, I would record it as an explicit non-blocking follow-up or an implementation-plan optional only after the core route-aware fix is complete. It should not be part of the core acceptance path for this issue, and it must stay HTTP-only if later adopted so it does not overlap the DNS/TLS readiness issue boundary. `.claude/skills/dev-cf-workers-deploy/SKILL.md`

So my rebuttal recommendation is: merge the agreed design, choose C1 as the planning decision, and keep C2 out of the required implementation contract. That gives the operator the smallest fix that honors the root-404 intent, preserves existing projects, and leaves broader cutover risk reduction for a separate deliberate issue.

## Addendum Log

- 2026-06-16 - Independent planning position written from `planning/plan.md` plus a live grounding pass over the configured reference index, framework docs, deploy core, deploy contracts, project/evidence schemas, halt codes, deploy SKILL.md, landing-page blueprint, and deploy-core tests.
- 2026-06-16 - Rebuttal addendum written against Claude's independent planning position; agreement recorded on the route-list design and C2 narrowed out of the required core fix.
