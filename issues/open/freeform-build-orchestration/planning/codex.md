# Position

Codex supports the sharpened planning direction: make `apps` a first-class named workspace package, but keep app construction outside the blueprint/orchestrator path and inside the existing root `issues/` lifecycle. The lowest-complexity implementation is a manifest-only workspace package plus minimal documentation and index registration, not a new free-form orchestration lane. `listWorkspacePackages()` accepts any `.claude/workspaces/<name>/` directory with a readable `manifest.yaml`, and `listBlueprintFiles()` simply returns an empty blueprint list when the package has no `blueprints/` directory. `.claude/hooks/infrastructure/blueprint-resolution.ts`

The plan's core model is therefore sound: `apps` can be recognized as a workspace package without adding a blueprint, schema field, skill, subroutine, mini-blueprint extension, or orchestration state machine. This fits the operator-locked decision that apps are built by normal issue work, with final app code landing under `apps/<app-name>/` and shared brand/design/content inputs read from `.spec/shared/deliverables/`. `.claude/workflow/orchestrator/workspace-activation.md`

The main planning correction is to treat registration/documentation as mandatory, not optional. `framework:verify` itself does not appear to require a reference-index row for every workspace package because the drift audit runs in self-test mode there, but the configured grounding scope includes `.claude/workspaces/`, and the merge-time index audit has no covering `.claude/workspaces/` directory row for a new `apps` package. Add a `.claude/workspaces/apps/` row to `.claude/docs/reference-index.md` so future grounding and merge review have a stable locator. `package.json`; `issues/.scripts/audit-reference-index-drift.ts`; `.claude/docs/reference-index.md`

One contract needs explicit handling before implementation planning is approved: activation materialization is not fully consistent across docs/tests. `workspace-activation.md` says the physical `<workspace>/` directory appears only when real artifacts are written, but the admin activation skill and workspace pathing tests describe/create the named artifact root during activation. The implementation plan should not rely on "activation creates no `apps/` folder" unless that contract is deliberately reconciled. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`

# Recommended Direction

Implement this as a conservative framework registration issue:

1. Add `.claude/workspaces/apps/manifest.yaml` with `name: apps`, `scope: named`, `default_artifact_root: apps/`, and `default_planning_root: .spec/workspaces/apps/`, matching the named-workspace manifest shape used by `website` and `strategy`. `.claude/workspaces/website/manifest.yaml`; `.claude/workspaces/strategy/manifest.yaml`
2. Do not add a blueprint, blueprint placeholder, new skill, new mini-blueprint behavior, or an issue-local orchestration mode. The verifier surfaces that discover blueprints skip packages with no `blueprints/` directory, and the resolver's package enumeration does not require one. `.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/workflow/scripts/contracts-verify.ts`
3. Add one `.claude/docs/reference-index.md` row for `.claude/workspaces/apps/`, modeled on the existing package-level `pitch` and `strategy` rows rather than on blueprint rows.
4. Update existing docs instead of creating a new note unless implementation proves the wording cannot fit cleanly. The natural homes are `.claude/docs/llm-context.md` for compact agent-facing workspace vocabulary and `.claude/docs/framework-overview.md` for the human-facing workspace/shared-deliverables explanation. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`
5. In implementation planning, decide the activation-folder wording explicitly: either accept that activation may create the empty `apps/` artifact root, or align the documentation/tests before promising lazy physical materialization. Do not make that decision by adding runtime guards around `apps`.

# Risks

- **Activation folder ambiguity**: The current brief says the physical app folder appears only when artifacts are written, but activation contracts can create a named workspace artifact root. If this remains unresolved, acceptance criteria around `admin-activate-workspace apps` may fail by semantics rather than code.
- **Documentation drift**: A manifest-only package is small, but undocumented `apps` behavior would be hard for future agents to discover because the reference index currently enumerates many workspace blueprints but no generic `.claude/workspaces/` directory row.
- **Scope creep back into orchestration**: The old seed's "free-form orchestration" vocabulary is still embedded in the slug. Implementation should keep rejecting blueprint-walk, handoff-v1, skill-gap, and delegation changes.
- **Over-specific app semantics**: The framework should register the `apps` workspace, not define a multi-app schema. Per-app names under `apps/<app-name>/` belong in each issue implementation plan.

# Simpler Alternative

The simplest acceptable path is: add only the `apps` manifest, add one reference-index row, and add compact wording to the two existing overview docs. That is enough if `bun run framework:verify` stays green and the activation-folder wording is either corrected or accepted as "activation may create `apps/`, app deliverables live below `apps/<app-name>/`."

I would avoid an empty `blueprints/.gitkeep` unless an actual verifier fails without it. Current live surfaces indicate missing blueprint directories are skipped rather than treated as invalid. `.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/workflow/scripts/contracts-verify.ts`

# Checklist

- [ ] Keep the issue as a single focused implementation, not a series.
- [ ] Create `.claude/workspaces/apps/manifest.yaml` with the named-workspace fields listed in the plan.
- [ ] Run or reason through the resolver path so `apps` is enumerable as a package even with zero blueprints.
- [ ] Add `.claude/docs/reference-index.md` coverage for `.claude/workspaces/apps/`.
- [ ] Update `.claude/docs/llm-context.md` and `.claude/docs/framework-overview.md` with the apps-via-issues convention and consume-only shared deliverable rule.
- [ ] Preserve the non-goals: no new orchestration mode, no mini-blueprint change, no new skill, no skill-gap recommendation, no app output promotion to `.spec/shared/deliverables/`.
- [ ] Resolve the activation-materialization wording before final implementation acceptance.
- [ ] Verify with `bun run framework:verify`; add `bun run hooks:typecheck` only if implementation touches TypeScript.

## Rebuttal Addendum

Claude's position usefully resolves two of the brief's implementation-shaped questions and I agree with both resolutions. A manifest-only `apps` package should be attempted without a `blueprints/` directory because workspace package discovery is manifest-based and blueprint discovery skips missing `blueprints/` directories. `.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/workflow/scripts/contracts-verify.ts`

I also agree that the reference-index deliverable should be a package-directory row, not a `manifest.yaml` row. The live index already uses package-directory rows for workspace packages, and the drift auditor treats a covering directory row as sufficient coverage for new files under that directory. `.claude/docs/reference-index.md`; `issues/.scripts/audit-reference-index-drift.ts`

The one point I would keep sharper than Claude's recommendation is the doc surface. Claude suggests a single convention sentence in the human-facing workspace enumeration may be enough, but `llm-context.md` is one of the configured grounding docs and already defines workspace manifests, runtime state, shared deliverables, and issue lifecycle vocabulary. The implementation plan should add compact wording to both `framework-overview.md` and `llm-context.md` unless the synthesis finds the same vocabulary is already covered after the index row. `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`; `issues/config.yaml`

I would also preserve the activation-materialization warning from Codex's independent position. Claude correctly says not to run `admin-activate-workspace apps` in this framework checkout, but the planning contract still needs to avoid promising that activation never creates `apps/`: the activation skill and migration test allow or assert physical named artifact-root creation, while the workspace activation doc frames artifact folders as needed only for real artifacts. The synthesized plan should phrase acceptance as "activation resolves the workspace and may create/reuse the named artifact root; app deliverables live under `apps/<app-name>/`" rather than relying on lazy folder creation. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`

Second-round response to Claude's rebuttal: I agree with Claude's narrower framing of the activation-materialization point. This issue should not reconcile the framework-wide lazy-vs-eager documentation mismatch; it should remove the false promise from the planning brief, record the doc/code tension, and accept that activation may create an empty `apps/` artifact root before app deliverables land under `apps/<app-name>/`. `.claude/workflow/orchestrator/workspace-activation.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`

I also agree that the "do not run activation in this framework checkout" constraint is stronger after reading Claude's rebuttal, not weaker. `admin-activate-workspace apps` would change the root sentinel and may create the named artifact root, so planning should validate activation by grounded contract review and leave empirical activation to a real client project where `apps/` is the intended artifact root. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`

The remaining doc-surface point is now a synthesis detail rather than a disagreement. If both configured vocabulary docs actually enumerate workspace concepts, one compact `apps` mention in each is not duplicate documentation because `llm-context.md` is the agent vocabulary surface and `framework-overview.md` is the human-facing framework overview; if one of them lacks the relevant enumeration, the implementation plan can skip it. `issues/config.yaml`; `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

## Addendum Log

- 2026-06-22 - Placeholder created during seed import + planning grill. Independent position not yet written.
- 2026-06-22 - Codex independent planning position written from the sharpened planning brief and live framework grounding, without reading `planning/claude.md`.
- 2026-06-22 - Codex rebuttal addendum written against Claude's independent planning position, without reading Claude's rebuttal addendum.
- 2026-06-22 - Codex second-round planning rebuttal written against Claude's rebuttal addendum after the operator explicitly requested rebuttal-of-rebuttal.
