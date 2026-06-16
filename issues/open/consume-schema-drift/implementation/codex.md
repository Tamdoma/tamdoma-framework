# Position

Codex recommends implementing the planning decision as a narrow deploy-skill boundary fix, but not treating the current `implementation/plan.md` scaffold as execution-ready yet. The implementation phase should first synthesize the execution brief from the settled planning decision, then `implement-issue` can make the code changes.

The production change should stay focused on defect (2): validate deploy handoffs at the deploy skill's own parse boundary. Today `parseHandoff` only checks `$schema` and `outputs.log_path`, then the action-specific readers discover a misplaced or missing `inputs.deploy_action` through equality checks such as `handoff.inputs.deploy_action !== "prep"` (.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts). That is too late and too vague for the field failure this issue is about.

Defect (1) should remain a verification-and-test item unless implementation uncovers contrary evidence. `projectConfigFromPrep` emits a closed `ProjectDeployConfig`, `runPrep` validates it against `projectDeploySchema` before writing, and bring-up/go-live read it through `readProjectConfig` with the same schema (.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts; .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json).

# Recommended Direction

Use the B1 path from planning with one implementation guardrail: schema validation must feed the existing deploy halt path, not throw a generic `Error`.

1. Add `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json` as a skill-local schema derived from the `Handoff` union and the deploy skill frontmatter. The schema must require `$schema: "handoff-v1"`, `outputs.log_path`, `inputs.deploy_action`, and the action-specific `inputs` for `prep`, `bring_up`, and `go_live` (.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts; .claude/skills/dev-cf-workers-deploy/SKILL.md).
2. Keep the schema compatible with actual deploy handoff producers. The setup skill writes minimal deploy handoffs containing `$schema`, optional `objective`, `inputs`, and `outputs.log_path`, so the new schema should accept those real shapes while rejecting top-level-only `deploy_action` (.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts).
3. Add a small helper to `.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts` that exposes Ajv error text without changing the existing `assertValidSchema` and `validateWithSchema` contracts. `assertValidSchema` currently throws a generic `Error`, which would bypass `DeployHalt`/`writeFailure` if used directly inside `parseHandoff` (.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts; .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts).
4. In `parseHandoff`, validate the loaded handoff after the existing minimal `$schema`/`outputs.log_path` checks and before the `require*Handoff` discriminant checks. On schema failure, call `halt("INVALID_HANDOFF", <error text naming inputs.deploy_action>, "validation/preflight")` (.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts).
5. Lock defect (1) with a regression test in the existing deploy-core test file: after `runPrep`, load the generated YAML, assert `validateWithSchema(projectDeploySchema, config)` is true, and assert the top-level keys are exactly the schema-owned set (.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts; .claude/skills/dev-cf-workers-deploy/data/project-deploy.schema.json).
6. Lock defect (2) with regression coverage that writes a handoff with `deploy_action` at the JSON top level and absent from `inputs`, invokes the relevant runner through `runPrep` or `runBringUp`, and expects an `INVALID_HANDOFF` message that points at `inputs.deploy_action` (.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts).

# Risks

- The main implementation risk is over-closing the new handoff schema and rejecting a real producer. The known setup producer emits the deploy handoff directly with `writeJsonAtomic(..., {} as object)`, so tests should cover setup-generated prep and smoke bring-up handoffs as valid examples (.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts; .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts).
- Bare `assertValidSchema` inside `parseHandoff` would technically validate shape but would regress the deploy skill's typed halt contract. The implementation should keep `INVALID_HANDOFF` and `validation/preflight` for malformed handoffs (.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts; .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts).
- The generic framework handoff validator remains the wrong surface for this issue because it requires `outputs.deliverable_path` or `outputs.deliverable_dir`, while deploy handoffs use `outputs.log_path` only (.claude/hooks/validation/validate-handoff-schema.ts; .claude/workflow/orchestrator/handoff-schema.md).
- The current implementation brief is a placeholder. Synthesis should rewrite it into an execution-grade plan before implementation starts, instead of relying on this consultant position as the contract.

# Simpler Alternative

If a reviewer rejects adding a new schema file, the minimum fallback is to improve the `require*Handoff` halt messages so missing or misplaced `inputs.deploy_action` is named clearly. I do not recommend that as the primary path because it leaves the rest of the deploy handoff boundary unvalidated and only fixes one symptom.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the planning synthesis before execution; include the final target files, ordered steps, tests, and verification commands.
- [ ] Add `data/deploy-handoff.schema.json` beside the existing deploy schemas, using draft 2020-12 like `project-deploy.schema.json`.
- [ ] Encode the three action shapes from `PrepHandoff`, `BringUpHandoff`, and `GoLiveHandoff`; require `inputs.deploy_action` inside `inputs`, not at top level.
- [ ] Permit the real top-level deploy handoff fields currently used by fixtures and setup-generated handoffs: `$schema`, `objective`, `inputs`, `outputs`, and optional `subroutines`.
- [ ] Keep `outputs.log_path` required and do not require `outputs.deliverable_path` or `outputs.deliverable_dir`.
- [ ] Add a typed helper in `json-schema.ts` that returns validation error text without changing existing helper behavior.
- [ ] Import the new schema and helper into `deploy-core.ts`.
- [ ] Validate in `parseHandoff` before `requirePrepHandoff`, `requireBringUpHandoff`, and `requireGoLiveHandoff` perform action equality checks.
- [ ] Preserve `halt("INVALID_HANDOFF", ..., "validation/preflight")` for malformed handoffs.
- [ ] Preserve the existing action-specific halts for valid-shape-but-wrong-action calls.
- [ ] Extend the existing prep test to assert the generated `deploy.yaml` validates against `projectDeploySchema` and has no extra top-level keys.
- [ ] Add an invalid-handoff test proving top-level-only `deploy_action` fails with a message naming `inputs.deploy_action`.
- [ ] Add valid-shape tests covering current prep, bring-up, and go-live fixtures.
- [ ] Add or extend setup tests so setup-generated deploy handoffs remain valid under the new deploy schema.
- [ ] Run the deploy skill test file and the repository typecheck command listed by the final implementation plan.

## Rebuttal Addendum

Claude's implementation position is directionally right and does not reopen the planning decision. I agree with the core execution path: author the deploy-local handoff schema from the `Handoff` union, add a non-throwing Ajv helper, validate inside `parseHandoff`, preserve `INVALID_HANDOFF`, and keep defect (1) as verify-and-lock unless history proves a residual (.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts; .claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts; .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts).

The strongest addition in Claude's position is the schema-shape detail. Conditional branches over `inputs.deploy_action` with `unevaluatedProperties:false` are a better execution default than a `oneOf` of three full branches, because the issue's main observable promise is a clear location for the missing nested discriminant. The current Ajv instance is `Ajv2020`, so the keyword is available in the existing validator stack, and the implementation plan should require a quick regression proving the top-level-only `deploy_action` case reports `inputs.deploy_action` rather than a vague branch-matching error (.claude/skills/dev-cf-workers-deploy/scripts/libraries/json-schema.ts; .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts).

My only pushback is on treating removal of the existing `$schema` and `outputs.log_path` checks as the default merely for DRY. The two current checks are already typed `halt("INVALID_HANDOFF", ..., "validation/preflight")` calls, and they provide concise operator-facing messages before any mutation (.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts). The final implementation synthesis should frame this as a test-backed choice, not a style preference: if replacing them with schema validation preserves the typed halt code, phase, and acceptable message clarity, removal is fine; if it produces noisier or less stable messages for the two oldest malformed-handoff cases, keep the thin guards and run schema validation immediately after them. Either way, the new schema must still be the owner for the full `inputs.deploy_action` and per-action input shape.

Claude is also right that fixture compatibility is the highest risk. The schema must accept the actual deploy fixtures and the setup-generated prep/smoke bring-up handoffs: top-level `$schema`, optional `objective`, optional `subroutines`, `outputs.log_path`, per-action `inputs`, optional `dry_run`, and prep-only `build_poll_budget_seconds` (.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts; .claude/skills/dev-cf-workers-setup/scripts/setup-core.ts; .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts). I would make those producer shapes explicit acceptance tests, not just mental checks, because an over-closed schema would turn this fix into a new boundary break.

The implementation plan should therefore synthesize the two positions as: B1 with conditional `inputs` closure, a deploy-local `validateForHalt`-style helper, schema validation in `parseHandoff`, and a gated decision on whether to remove or retain the two existing thin guards. B2 remains only a fallback, and B3 remains rejected because the framework handoff validator hard-requires `outputs.deliverable_path` or `outputs.deliverable_dir` while this deploy handoff intentionally carries only `outputs.log_path` (.claude/workflow/orchestrator/handoff-schema.md; .claude/hooks/validation/validate-handoff-schema.ts).

## Addendum Log

- 2026-06-16: Codex initial independent implementation position written after planning was approved to enter implementation drafting; recommendation is narrow B1 with typed halt preservation and an implementation-plan synthesis requirement before execution.
- 2026-06-16: Codex implementation rebuttal written against Claude's independent position; converged on B1 with conditional schema closure and added a synthesis guard around the manual `$schema`/`outputs.log_path` check decision.
