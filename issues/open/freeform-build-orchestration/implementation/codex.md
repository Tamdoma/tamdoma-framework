# Position

The implementation should stay deliberately small: add the `apps` workspace manifest, add the directory-level reference-index row, update the two configured vocabulary docs, then run the framework verifier. The live resolver already recognizes workspace packages from `manifest.yaml` alone and returns an empty blueprint list when the package has no `blueprints/` directory, so implementation should not add new resolver logic or an empty blueprint folder up front. `.claude/hooks/infrastructure/blueprint-resolution.ts`

The current `implementation/plan.md` still reads as a pending seed even though the issue has advanced to implementation planning. Implementation synthesis should therefore rewrite that plan from the synthesized planning decision before execution, rather than letting `implement-issue` run from the stale seed wording.

The activation contract should be validated by reading the activation surfaces, not by running `admin-activate-workspace apps` in this framework checkout. Activation sets the root `workspace:` sentinel and, for named workspaces, may create the physical artifact root, so running it here would mutate repository state outside the requested manifest/docs change. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`

# Recommended Direction

Use the existing named-workspace manifest pattern exactly:

```yaml
name: apps
scope: named
default_artifact_root: apps/
default_planning_root: .spec/workspaces/apps/
```

This mirrors the established named manifests while satisfying the placement rule that a named workspace's default artifact root is `<name>/`. `.claude/workspaces/website/manifest.yaml`; `.claude/workspaces/strategy/manifest.yaml`; `.claude/hooks/infrastructure/blueprint-resolution.ts`

Then make the three documentation/registration edits as execution deliverables, not as new behavior:

- Add one `.claude/workspaces/apps/` directory row to `.claude/docs/reference-index.md`, because existing workspace packages are indexed at package-directory granularity and the drift auditor accepts covering directory rows. `.claude/docs/reference-index.md`; `issues/.scripts/audit-reference-index-drift.ts`
- In `.claude/docs/llm-context.md`, soften the workspace-definition sentence so `blueprints/` is optional, then add a compact apps convention: custom apps live under `apps/<app-name>/`, are built by root `issues/`, and consume shared deliverables. `.claude/docs/llm-context.md`; `.claude/hooks/infrastructure/blueprint-resolution.ts`
- In `.claude/docs/framework-overview.md`, add a short dedicated apps note near the existing workspace-specific notes rather than creating a broad new architecture section. `.claude/docs/framework-overview.md`

Do not touch `dev-build-astro`, the mini-blueprint flow, lifecycle scripts, or activation code. The planning decision already selected the root `issues/` lifecycle as the app build engine, and the live framework already keeps mutable `issues/open/**` data out of `framework:verify` while allowing lifecycle scripts/config as durable root artifacts. `.claude/docs/framework-overview.md`; `issues/.scripts/lifecycle.ts`; `issues/config.yaml`

# Risks

1. The biggest process risk is executing from the stale implementation seed. The implementation synthesis must first turn `implementation/plan.md` into a current execution contract that matches the synthesized planning brief.
2. The main code risk is over-building. Adding resolver changes, activation changes, skills, or a placeholder `blueprints/` folder would violate the planning non-goals because package discovery and blueprint absence already work without new code. `.claude/hooks/infrastructure/blueprint-resolution.ts`
3. The documentation risk is under-correcting `llm-context.md`. It currently says a workspace definition has both `manifest.yaml` and `blueprints/`, which becomes false once `apps` is manifest-only. `.claude/docs/llm-context.md`
4. The verification risk is empirical rather than architectural: `apps` is the first blueprint-less workspace package, so `bun run framework:verify` is the required closure even though the resolver and verifier contracts point to success. `.claude/workflow/scripts/contracts-verify.ts`; `package.json`
5. The activation risk is accidental local state mutation. Do not run activation in this checkout; validate its contract from docs/tests and leave empirical activation to a client project where `apps/` is intended. `.claude/skills/admin-activate-workspace/SKILL.md`; `.claude/hooks/tests/test-workspace-pathing-migration.ts`

# Simpler Alternative

The only credible simpler alternative is manifest plus reference-index row only. I do not recommend it, because it would leave the configured agent-facing vocabulary doc asserting that every workspace has `blueprints/` even though this issue intentionally adds a blueprint-less package. `.claude/docs/llm-context.md`; `.claude/hooks/infrastructure/blueprint-resolution.ts`

# Checklist

- [ ] Rewrite `implementation/plan.md` during implementation synthesis so it no longer says "Pending planning approval" and so its ordered execution matches the synthesized planning decision.
- [ ] Add `.claude/workspaces/apps/manifest.yaml` with the exact four-line named-workspace manifest.
- [ ] Do not add `.claude/workspaces/apps/blueprints/` or any empty blueprint placeholder during the planned implementation.
- [ ] Add one `.claude/workspaces/apps/` directory-level row to `.claude/docs/reference-index.md`.
- [ ] Update `.claude/docs/llm-context.md` so `blueprints/` is optional and add the compact apps convention.
- [ ] Update `.claude/docs/framework-overview.md` with a short dedicated apps note near the existing workspace-specific notes.
- [ ] Confirm by code reading that `listWorkspacePackages()` enumerates `apps` by manifest and `listBlueprintFiles('apps')` returns `[]` when `blueprints/` is absent. `.claude/hooks/infrastructure/blueprint-resolution.ts`
- [ ] Run `bun run framework:verify` after the manifest/docs edits.
- [ ] Run `bun run hooks:typecheck` only if TypeScript surfaces are changed; the expected implementation should not change TypeScript.
- [ ] Confirm no changes were made to `dev-build-astro`, lifecycle scripts, activation code, or existing workspace blueprints.

## Rebuttal Addendum

Claude's artifact list matches the planning decision and should be preserved: one manifest, one directory-level reference-index row, one `llm-context.md` correction plus apps mention, and one short `framework-overview.md` apps note. Their manifest-first verify checkpoint is also a useful execution tactic because `docs:audit-drift` and `docs:classify-merge` run in `--self-test` mode inside `framework:verify`, while the contracts verifier simply returns no blueprints when a package has no `blueprints/` directory. `package.json`; `.claude/workflow/scripts/contracts-verify.ts`; `issues/.scripts/audit-reference-index-drift.ts`

The point I would not carry forward is Claude's claim that "the planning brief is execution-ready as written." The synthesized planning brief is decision-ready, but the workflow execution contract is still `implementation/plan.md`, and that file still says "Pending planning approval" throughout. The implementation skill explicitly executes from `implementation/plan.md` or legacy `implementation/agreement.md`, so implementation synthesis must rewrite the implementation plan before any `implement-issue` run. `C:/Users/ijura/.codex/skills/implement-issue/SKILL.md`; `issues/open/freeform-build-orchestration/implementation/plan.md`

I would adopt Claude's two-checkpoint ordering inside the rewritten implementation plan, not as a substitute for rewriting that plan. The safest final execution shape is therefore: synthesize `implementation/plan.md`; add only the manifest; run `bun run framework:verify`; add the index and docs; run `bun run framework:verify` again. That keeps the empirical blueprint-less-package question isolated while respecting the consult lifecycle's source of truth. `package.json`; `.claude/hooks/infrastructure/blueprint-resolution.ts`

One wording guard for synthesis: the `.gitkeep` discussion should remain an observed-failure repair path, not a planned fallback. The issue's non-goal is no blueprints, and the live resolver plus verifier tolerate missing blueprint directories, so the plan should say "do not add `blueprints/` unless a concrete verifier failure proves a present directory is required." `.claude/hooks/infrastructure/blueprint-resolution.ts`; `.claude/workflow/scripts/contracts-verify.ts`

## Addendum Log

- 2026-06-22 - Placeholder created during seed import.
- 2026-06-22 - Codex independent implementation position written from the implementation seed, synthesized planning brief, configured grounding docs, and targeted live resolver/activation/verify surfaces.
- 2026-06-22 - Codex implementation rebuttal written against Claude's independent position. Accepted the manifest-first verify checkpoint as useful sequencing, but rejected executing from the planning brief while `implementation/plan.md` remains stale.
