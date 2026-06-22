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

Pending rebuttal against Claude's independent planning position.

## Addendum Log

- 2026-06-22 - Placeholder created during seed import + planning grill. Independent position not yet written.
- 2026-06-22 - Codex independent planning position written from the sharpened planning brief and live framework grounding, without reading `planning/claude.md`.
