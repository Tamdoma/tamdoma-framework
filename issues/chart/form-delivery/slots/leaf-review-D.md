# Leaf review, website-form-closure, slot D (read as the implementer)

Evidence codes E1 to E8 refer to /home/ivan/Work/infra/tamdoma/framework/issues/chart/form-delivery/slots/website-proof-final-check-3-D.md. Checked at HEAD 90c634004c. Drafts not edited.

## Criteria I cannot fulfil within the owned surfaces

- L1. Criterion 5, `apply-change`. The gate arg `${project_path}` is unbound on every `apply-change` dispatch today (E3). The two dispatchers are `.claude/workspaces/website/blueprints/technical-seo-fix.md` (Phase 3 handoff) and `.claude/workflow/orchestrator/parallel.md` (foundation component repair lane). Neither is an owned surface. Declaring `project_path` in `SKILL.md` does not make a handoff carry it.
- L2. Criterion 5 also breaks two working lanes that are not about forms: foundation component repairs before any page exists (E2) and EmDash stored-value fixes that publish no build (E4). Meeting the criterion as written means failing those dispatches. The design has no decision for either.
- L3. Criterion 6. Folding `finalize/forms-declaration` into route `page-assembly-finalize` gives one handoff two output roots, which the merged decision in `issues/closed/forms-declaration-route/forms-declaration-route/design.md` foreclosed (E5). The surfaces that enforce one root (`validate-handoff-schema.ts` output parity, named in that design's Carries) are not owned. The subroutine's required input `form_entries_log` is the dispatch's own log, which is not written yet (E6).
- L4. Criterion 4. The check receives `<project_path>` and `--dist-root`. A project is never under `.spec/workspaces/website/`; it is under the artifact root `website/`. Joined landing-page offers build inside the website project (E8). The criterion needs a rule the script can evaluate.
- L5. Criterion 8 and the Producer steps for targeted routes. The compile needs the same `--analytics`, `--forms`, `--font-delivery` and `--embed` paths as the full build. The `apply-change` and site-annotation handoffs do not carry them, and `csp-policy.json` records none (E7). I cannot write the compile step without inventing where the inputs come from.

## Criteria that name a test file, assertion or count

none.

## Binding decisions the design lacks or contradicts

- L6. Contradiction: Producer steps reverse the closed `forms-declaration-route` decision without saying so (L3). The design must either state the reversal and own the handoff-schema change, or keep the separate phase and move the build after it (blueprint order: `page-assembly-finalize` without build, `forms-declaration`, then route `build-verify`).
- L7. Missing: what the check does when a static `dist` has no `_headers`. `readHeaderPolicies` returns an empty map, so the run would enforce no policy and pass.
- L8. Missing: whether the existing compile in `phases/setup.md` ("Pre-build CSP policy", run "on every static build") stays once `phases/build-verify` compiles immediately before `astro build`. Two compiles on the full route conflict with signpost 3a.
- L9. Missing: the route key `finalize/forms-declaration` in `SKILL.md` `routes:`. Criterion 6 removes its only blueprint users. The design does not say whether the route key stays.
- L10. Missing: the repair kinds `failing_checks` and `rendered_review` (E1). They change assembled pages after the gate, through `dev-assemble-batch`, and the brief claims "every route that builds or changes the site". Either add them or narrow the claim.

## "Open for the plan" items that hide a charter decision

- L11. "that the route's handoff carries `form_entries_log`". This is L3 and L6. It is not a wiring detail.
- L12. "which build step on `apply-change` writes `.build-published.json`". This decides whether every targeted change runs a full production build. With E2 and E4 it changes what blocks, which is the operator's N4 class.
- L13. "how the local server attaches the policy". Acceptable for the plan. One constraint should be bound: `_shared/libraries/static-http.mjs` `serveStatic` is shared by other gates, so it is not changed.

## Consumers of changed state the architecture misses

- L14. Phase name `development-forms-declaration`: `.claude/workflow/scripts/run-formspark-build-wiring-proof.ts` (three uses) and `.claude/skills/dev-build-astro/kit/ownership-record.md` (the `finalize/forms-declaration` row). Command: `grep -rln development-forms-declaration .claude`.
- L15. The orchestrator-write rule that the closed leaf added for the forms handoff (`.claude/hooks/validation/validate-orchestrator-work.ts`, named in that leaf's owned surfaces). It lists active windows' handoff paths for `forms.yaml`. Not read by me. Named as a consumer to check.
- L16. `phases/post-build-gate.md` "CSP evidence pre-check" passes "the same contribution input flags used by the pre-build write-policy step". Once `forms.yaml` exists before the build, that call must pass `--forms` on a first build. The design lists this as Open. It is a required edit to a file that is not in the owned surfaces.

## Pre-existing key parts with no proof

- L17. Signpost 6a ("a new block must not fail a working consumer site on its next rebuild") has no proof. No run of the check, or of a prototype, was made against the built `dist` of either consumer in proof K3. The check fails on any `securitypolicyviolation` on any page, so one existing harmless violation on a hand-written `_headers` site blocks that site's next change.
- L18. The readiness proof for gate binding says "read, not executed against an apply-change handoff". L1 and L2 show the unexecuted case is the one that fails.
- L19. No proof that the recorded `@botpoison/browser@1.2.0` runs to a submit against the built challenge reply. Proof K5 read the validator only. Criteria 1 and 7 depend on it.
