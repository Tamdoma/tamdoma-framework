# Position

Codex recommends treating this as an executable handoff-contract defect, not as a missing analytics phase. The analytics phases are already present in the affected blueprints, and the skill already has a real `plan` versus `apply` mode; the break is that blueprint `scope` is descriptive while the resolver only copies `phase.inputs` into `handoff.inputs`, so `scope: execute` never becomes `inputs.mode: apply`. `.claude/hooks/infrastructure/handoff-resolver.ts`

The safest planning direction is explicit analytics phase inputs plus tests, not a broad resolver rule that maps every `scope: execute` to a runtime mode. `scope` is used across many unrelated phases as taxonomy (`prep`, `execution`, `data-extraction`, `component-build`, `page-assembly`, `bring_up`, `execute`), while `inputs.mode` is the skill-owned executable knob for analytics. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

Preflight should become a targeted apply-readiness invocation, not a full apply run. `check-credentials` only halts on missing credentials when `mode == "apply"`, but the full skill's apply phase proceeds to API mutation when credentials are present, so preflight needs selected subroutines or a dedicated preflight target that reaches the credential halt without running create/version/publish work. `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

The implementation plan should also keep "create new" and "configure existing" as one target-resolution branch before workspace resolution. The current contract requires OAuth plus parent account IDs and then creates a container/property, while `workspace-resolver` already accepts an identified `container_path`, making it a natural downstream consumer after either create-new or resolve-existing. `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`

Finally, the verification gap belongs to the analytics apply output, not to the HTML analytics ID gates. The current gates prove shipped loader IDs and consent lifecycle, but neither inspects `outputs.json`, created GTM resources, or `published_version`; a new blocking gate should read the analytics apply artifacts and fail only when apply was elected but the container was not configured and published. `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`; `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`; `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

# Recommended Direction

Use explicit phase inputs as the primary fix:

- Add `inputs.mode: apply` to every `analytics-apply-execute` phase in the four analytics-bearing blueprints.
- Add an analytics contract test that fails if any `arch-create-analytics-config` phase named `analytics-apply-execute` lacks `inputs.mode: apply`.
- Do not add a generic `scope -> mode` rule for all skills.

For preflight:

- Make `analytics-apply-preflight` execute only the startup/check path needed to load the handoff and run credential readiness.
- Pass `inputs.mode: apply` to that targeted preflight path so `MISSING_CREDENTIALS` is reachable.
- Ensure the targeted preflight path cannot run container/property creation, GTM entity creation, version creation, or publish.
- Record an explicit operator decline branch before execute; declined credentials should be a named analytics decision, not a silent `api_mode: disabled` pass.

For credential and target resolution:

- Extend the integrations contract with non-secret existing-target fields for operator-supplied GTM/GA4 resources, while keeping OAuth secrets in env only.
- Update credential readiness to accept either greenfield parent account IDs or existing-target IDs, with exact missing-field errors for the selected path.
- Add a target-resolution step before workspace resolution: existing target resolves to `container_path`/property/data stream; greenfield target creates them.
- Preserve the existing workspace resolver as the shared downstream path once a `container_path` exists.

For verification:

- Add an analytics-owned apply-output gate that reads the apply artifact set, especially `outputs.json` and the API log/output summary.
- Fail when apply was elected and variables, triggers, tags, or `published_version` are absent.
- Pass when the run is explicitly plan-only or explicitly declined by the operator.
- Wire the blocking Phase Contract row into all four blueprints and add gate fixtures for configured-pass, empty-container-fail, plan-only-pass, and declined-pass.

# Risks

- A broad resolver-level `scope -> mode` mapping could accidentally reinterpret unrelated phase scopes because `scope` is a cross-blueprint label, not a skill input contract. `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`
- Setting preflight to `mode: apply` without constraining the selected subroutines could make preflight mutate GTM/GA4 when credentials are present. `.claude/skills/arch-create-analytics-config/SKILL.md`
- Making parent account IDs mandatory for configure-existing would keep an unnecessary blocker in the common "container already exists" path. `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md`
- Putting the new apply-output gate under the dev-build HTML gate family would blur ownership; the artifact being checked is produced by `arch-create-analytics-config`, while the existing dev-build gates check rendered site output. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`
- The existing analytics contract test is a good extension point, but today it does not assert blueprint apply-mode wiring or apply-output publication. `.claude/hooks/tests/test-analytics-config-contracts.ts`

# Simpler Alternative

The smallest useful subset is to add `inputs.mode: apply` to the four execute phases and extend `test-analytics-config-contracts.ts` to enforce that contract. That would stop execute from silently running as plan mode, but it would not satisfy the issue by itself because credential solicitation, safe preflight behavior, configure-existing support, and published-container verification would still be missing. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/hooks/tests/test-analytics-config-contracts.ts`

# Checklist

- [ ] Add explicit `inputs.mode: apply` to all `analytics-apply-execute` phase YAML entries.
- [ ] Add a contract test that parses all analytics-bearing blueprints and fails when an execute analytics phase lacks `inputs.mode: apply`.
- [ ] Define preflight as a targeted non-mutating apply-readiness path that reaches `MISSING_CREDENTIALS` without running apply mutation steps.
- [ ] Add or update preflight output so operator decline is recorded as a deliberate analytics branch.
- [ ] Extend the integrations schema/contract with non-secret existing GTM/GA4 target fields.
- [ ] Split credential readiness by selected target path: greenfield requires parent account IDs; configure-existing requires existing IDs plus OAuth.
- [ ] Add target resolution before workspace resolution and preserve `workspace-resolver` after `container_path` is known.
- [ ] Add configure-existing operations to the GTM/GA4 connector documentation and apply sequence.
- [ ] Add an analytics-owned apply-output verification script with fixtures.
- [ ] Wire the new blocking Phase Contract row across the three website blueprints and the landing-page blueprint.
- [ ] Preserve the existing analytics ID and consent gates unchanged.
- [ ] Preserve plan mode as no-mutation and keep publish only on checkpointed apply execution.
- [ ] Update `SKILL.md`, `check-credentials.md`, `execute-api-sequence.md`, `kit/contracts.md`, and the reference index after the executable contract changes.
- [ ] Verify with `bun .claude/hooks/tests/test-analytics-config-contracts.ts`, the new gate self-test, and the relevant blueprint contract verification.

## Rebuttal Addendum

Claude's independent position is strongest on the overall shape of the issue: the seed's "apply is not sequenced" framing is too shallow, the phases already exist, and the failure is the unwired handoff contract plus missing credential branch plus missing output proof. I agree with that diagnosis and with keeping this as one acceptance-coupled issue rather than splitting it into a series. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/skills/arch-create-analytics-config/subroutines/prep/load-handoff.md`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

The one place I would not follow Claude as written is "wire `scope: execute -> mode: apply` centrally" as the primary planning decision. The live framework already models `scope` and `inputs` as different phase fields, and the resolver explicitly returns `phase?.inputs` as the source of `handoff.inputs`; that makes `inputs.mode` the executable handoff contract and `scope` a phase-disambiguation label. `.claude/hooks/infrastructure/phase-actor.ts`; `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/workflow/orchestrator/input-resolution.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

That distinction matters because `scope` is not analytics-owned. It is used across website, landing-page, strategy, and SEO blueprints for labels such as `prep`, `execution`, `data-extraction`, `component-build`, `page-assembly`, `bring_up`, `execute`, `reach`, `report`, and `promote`; a resolver-level semantic rule would put skill-specific behavior into a generic taxonomy field. `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`

The better synthesis is to make the executable contract explicit and then make omission impossible with tests. The plan should require `inputs.mode: apply` on every `analytics-apply-execute` phase, and a contract test should fail any analytics-bearing blueprint that declares `analytics-apply-execute` without that input. This preserves the existing resolver shape, keeps the blueprint truth visible beside the phase, and catches the exact future omission Claude is worried about. `.claude/hooks/tests/test-analytics-config-contracts.ts`; `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

I can accept a narrow central helper only as a secondary implementation convenience, not as the documented source of truth: it would have to be analytics-skill-specific, phase-name-specific, covered by a contract test, and unable to reinterpret arbitrary `scope: execute` phases. If synthesis chooses that path, it should still materialize the result as `handoff.inputs.mode` and still reject blueprints whose analytics apply phases do not declare the expected mode contract. `.claude/hooks/infrastructure/handoff-resolver.ts`; `.claude/workflow/orchestrator/input-resolution.md`

On preflight, Claude's direction is right but the final plan needs to pin the mechanism more tightly. Preflight must reach `check-credentials` with `mode: apply`, because `MISSING_CREDENTIALS` is unreachable otherwise; but it must do that through the skill's selected-subroutine path or another analytics-owned readiness target, not by running the whole apply route. The current skill already honors ordered `handoff.subroutines`, so the low-complexity shape is "startup/load handoff, run credential readiness, write preflight/branch artifact, stop" and explicitly exclude `apply/execute-api-sequence`, workspace creation, version creation, and publish. `.claude/skills/arch-create-analytics-config/SKILL.md`; `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

I agree with Claude that credential solicitation belongs early and must be re-confirmed at preflight. I would phrase the plan as "the orchestrator/intake path owns collecting the operator decision, while analytics preflight owns enforcing and recording the apply-readiness branch," because the analytics skill should not become an ad hoc secret intake UI. OAuth stays env-only, non-secret parent/existing target IDs stay in the integrations file, and the preflight artifact records whether apply is elected or explicitly declined. `.claude/workflow/orchestrator/input-resolution.md`; `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`

I also agree with Claude that configure-existing should be part of the main issue, not a follow-up, because the acceptance criterion is "programmatic apply is the normal default" and the common operator state may already include a GTM container. The implementation detail I would preserve from my original position is to insert target resolution before `workspace-resolver`: greenfield produces a `container_path` by creating resources, existing-target produces a `container_path` by resolving them, and everything downstream stays shared. `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

Finally, Claude's output-gate recommendation matches the repo shape, with one ownership adjustment: the new proof should be analytics-owned even if it follows the existing gate-script ergonomics. The current dev-build gates prove rendered HTML loader IDs and consent lifecycle; the missing invariant is whether analytics apply produced resources and a published version in `outputs.json` / API output. `.claude/skills/dev-build-astro/verification-gates.json`; `.claude/skills/dev-build-astro/scripts/verify-analytics-id.js`; `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`; `.claude/skills/arch-create-analytics-config/kit/contracts.md`

### Rebuttal Of Rebuttal

Claude's rebuttal removes the central disagreement: the synthesis should treat explicit analytics phase inputs plus contract tests as settled, not revive a resolver-level `scope -> mode` mapping. I agree that my earlier execute-only test language was too narrow. The contract test should parse every analytics-bearing blueprint and assert both halves of the apply pair: `analytics-apply-preflight` declares `inputs.mode: apply` plus a constrained readiness subroutine/target that cannot reach mutation, while `analytics-apply-execute` declares `inputs.mode: apply` for the full apply path. `.claude/hooks/tests/test-analytics-config-contracts.ts`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`; `.claude/skills/arch-create-analytics-config/SKILL.md`

I also agree that the configure-existing branch should name the API primitives in the plan. The target-resolution step should explicitly cover GTM `accounts/containers:lookup?tagId=GTM-XXXX` with a `containers.list` / `publicId` fallback, and GA4 `properties.dataStreams.list/get` for existing streams, then feed the resolved `container_path` into the existing workspace resolver. That is still one implementation path before shared downstream apply, not a reason to split the issue or duplicate the publish sequence. `.claude/skills/arch-create-analytics-config/subroutines/api/workspace-resolver.md`; `.claude/skills/_shared/subroutines/connectors/gtm-api.md`; `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

On the gate, Claude is right that phase `scope` is not enough. The analytics-owned apply-output gate should read the recorded preflight/apply branch decision and then require `outputs.json` evidence of variables, triggers, tags, and `published_version` only when apply was elected. Explicit decline and plan-only branches pass because they are deliberate states; apply-elected with missing publication fails with the recorded branch and output artifact paths in the diagnostic. `.claude/skills/arch-create-analytics-config/kit/contracts.md`; `.claude/skills/dev-build-astro/verification-gates.json`

Partial-apply idempotency also belongs in the implementation checklist, but it should stay bounded to the apply contract. Before creating GTM/GA4 resources, the apply path should find and reuse/update Tamdoma-managed resources by stable names or stored refs, fail with a precise ambiguity diagnostic when an existing resource cannot be matched safely, and avoid adding rollback or cleanup machinery as a planning requirement. This is the minimum needed for configure-existing and retry-after-halt to be normal without broad fallback behavior. `.claude/skills/arch-create-analytics-config/subroutines/apply/execute-api-sequence.md`

That leaves synthesis with no material dispute, only exact wording: explicit inputs on both apply phases, named existing-target resolution primitives, branch-decision-based output proof, and bounded idempotent apply behavior. This should be the final deeper addendum; the durable next action is planning synthesis.

## Addendum Log

- 2026-06-22 - Codex independent planning position written from `planning/plan.md` and grounded live repo surfaces without reading the peer consultant file.
- 2026-06-22 - Codex planning rebuttal written after reading Claude's independent position only; main disagreement narrowed to explicit analytics `inputs.mode` versus central `scope -> mode` translation.
- 2026-06-22 - Codex rebuttal-of-rebuttal added after Claude narrowed the dispute; accepted preflight test coverage, named existing-target primitives, branch-decision gate input, and bounded partial-apply idempotency for synthesis.
