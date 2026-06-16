# Position

The planning brief is aiming at the right remaining failure, but implementation should be deliberately smaller than the original seed sounded. Current `runPrep` constructs `deploy.yaml` through a closed `projectConfigFromPrep` object, validates that object against `project-deploy.schema.json`, and only then writes the YAML, so the historic `plan:` block problem should be treated as already-prevented unless git history proves a still-live emit path exists. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

The live gap is the deploy handoff boundary. `parseHandoff` currently checks only `$schema` and `outputs.log_path`, then `require*Handoff` dereferences `handoff.inputs.deploy_action`, so a top-level-only `deploy_action` is not rejected at the artifact boundary with a placement-specific message. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`

The generic framework handoff validator is not a good target for this fix because it requires `outputs.deliverable_path` or `outputs.deliverable_dir`, while the deploy-owned handoff contract only requires `outputs.log_path` and is dispatched through the deploy script wrappers. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workflow/orchestrator/handoff-schema.md`; `.claude/skills/dev-cf-workers-deploy/scripts/run-prep.ts`

# Recommended Direction

Choose Fork A1 for defect (1): verify history, then lock the current prep behavior with a regression test instead of changing production code. The test should prove that `runPrep` writes a `deploy.yaml` accepted by `project-deploy.schema.json` and containing only the schema-owned top-level keys. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

Choose Fork B1 for defect (2): add a skill-local `data/deploy-handoff.schema.json` derived from the `Handoff` discriminated union and validate inside `parseHandoff` before any `require*Handoff` discriminant check. This follows the deploy skill's existing pattern of colocating contract schemas under `data/` and validating them through the skill-local schema helper. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`

The validation error should use the deploy skill's own `INVALID_HANDOFF` halt path and explicitly name `inputs.deploy_action` when that key is absent or misplaced. Calling `assertValidSchema` bare from `parseHandoff` would produce a generic `Error`, so implementation should either add a focused deploy-handoff validator using the existing Ajv helper or reshape the helper narrowly enough to preserve the skill's typed halt semantics. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`

Leave Fork C inactive unless history proves operator-reference material is still expected inside `deploy.yaml`. If it activates, prefer relocating the reference material to a sibling artifact over relaxing `project-deploy.schema.json`, because the schema is intentionally closed and consumers already validate it on read. `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`; `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

# Risks

- A static `deploy-handoff.schema.json` can drift from `contracts.ts`; keep the schema small, action-discriminated, and backed by tests that exercise all three valid fixture handoffs. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
- If schema validation is wired through a generic thrown `Error`, the issue's goal is only half met because the failure is earlier but not deploy-native or clearly typed. The implementation must preserve `INVALID_HANDOFF` for malformed handoffs. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- Closing the handoff schema too aggressively could reject valid optional fields such as `objective`, `subroutines`, and action-specific `dry_run`; mirror the TypeScript contract rather than inventing a stricter runtime contract. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- Reusing the generic hook would expand scope and likely break deploy dispatch because the hook's canonical handoff output contract does not match this deploy wrapper's output shape. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts`

# Simpler Alternative

The only simpler production change worth considering is Fork B2: improve the `require*Handoff` messages so a missing nested action says `inputs.deploy_action` is required. I do not recommend stopping there because it leaves the handoff shape unvalidated and would not catch the next input-placement drift until code touches the specific field. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`

For defect (1), the simpler path is also the right path: no production change unless history finds a live residual. A regression test is sufficient to turn the current code behavior into a durable contract. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

# Checklist

- [ ] Treat defect (1) as A1 by default: confirm history, then add a test that `runPrep` emits schema-valid `deploy.yaml` with no unexpected top-level keys. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json`
- [ ] Add `data/deploy-handoff.schema.json` for `$schema: handoff-v1`, `outputs.log_path`, `inputs.deploy_action`, and action-specific required inputs for `prep`, `bring_up`, and `go_live`. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- [ ] Validate handoffs in `parseHandoff` before `requirePrepHandoff`, `requireBringUpHandoff`, or `requireGoLiveHandoff` compares the discriminant. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- [ ] Make the misplaced top-level `deploy_action` case fail with an `INVALID_HANDOFF` message naming `inputs.deploy_action`. `.claude/skills/dev-cf-workers-deploy/SKILL.md`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- [ ] Preserve all currently valid test fixtures for prep, bring-up, and go-live handoffs, including optional `objective`, `subroutines`, and `dry_run` behavior. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
- [ ] Do not modify the framework-level handoff validator in this issue; record its output-shape mismatch as the reason for the skill-local schema. `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workflow/orchestrator/handoff-schema.md`

## Rebuttal Addendum

Claude's independent position is substantially aligned with Codex's: defect (1) should be verified and locked rather than rebuilt, defect (2) should be fixed at the deploy skill's own handoff boundary, and the framework-level handoff validator should stay out of scope because its output contract does not match deploy handoffs. That agreement is well grounded in the live surfaces: `runPrep` already validates the programmatic `deploy.yaml` emit before write, while `parseHandoff` still performs only the `$schema` and `outputs.log_path` checks before action-specific code dereferences `inputs.deploy_action`. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/hooks/validation/validate-handoff-schema.ts`; `.claude/workflow/orchestrator/handoff-schema.md`

The main implementation guardrail I would add to Claude's B1 recommendation is typed halt preservation. Claude says to validate the parsed handoff in `parseHandoff` and halt with `INVALID_HANDOFF` carrying the Ajv error text; that should be explicit in synthesis because calling the existing `assertValidSchema` helper bare would currently throw a generic `Error`, not a deploy-native `DeployHalt`. The implementation should either wrap schema errors in `halt("INVALID_HANDOFF", ...)` at the call site or add a focused helper that reports Ajv details through the same halt path. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`

I also agree that B2 is a legitimate minimal fallback, but I would keep it as a fallback only. The field failure came from one misplaced discriminant, yet the planning brief's intent is broader: prep-authored and phase-authored artifacts should fail at the boundary when consumers cannot read them. A skill-local `deploy-handoff.schema.json` is the smallest host-consistent way to make that boundary declarative for all three deploy actions while preserving valid fixtures. `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`; `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`

## Addendum Log

- 2026-06-16: Placeholder scaffold created during seed import.
- 2026-06-16: Codex independent planning position added from the planning brief and live deploy/handoff surfaces.
- 2026-06-16: Codex rebuttal addendum added after reading Claude's independent planning position; conclusion converges on A1 plus B1 with typed-halt preservation.
