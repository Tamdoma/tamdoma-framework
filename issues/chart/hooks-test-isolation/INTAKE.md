# Intake: hooks-test-isolation

## Scope
Hook self-tests never write or delete outside a test-owned root. Single destination, no grouping.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#16

## Source: Tamdoma/tamdoma-framework#16

# DATA LOSS: hooks:verify deletes a consumer project's entire website/ directory

Source: Tamdoma/tamdoma-framework#16
URL: https://github.com/Tamdoma/tamdoma-framework/issues/16

Unverified intake.

## Observation

Running `bun run hooks:verify` inside a consumer project deleted that project's entire `website/` directory: 616 tracked files, all uncommitted and untracked work in that tree, and `node_modules`.

The teardown of the test `workspace artifact root accepts the exact root and existing or future descendants` in `.claude/hooks/tests/validate-handoff-schema.test.ts` (line 4994) runs:

```js
fs.rmSync(path.join(repoRoot(), 'website'), { recursive: true, force: true });
```

and the same test earlier runs `fs.mkdirSync(path.join(repoRoot(), 'website', 'existing-project'), { recursive: true })`.

`repoRoot()` is imported from `../infrastructure/paths` (line 2972) and resolves to the real repository root. The assertion in the same test body passes `tempRoot` to `isActiveNamedWorkspaceArtifactPath`, so the assertion and the filesystem calls use different roots.

In `tamdoma-framework` no real `website/` exists, so `rmSync` with `force: true` is a silent no-op. In a consumer project whose workspace is named `website`, `<repo root>/website` is the live Astro site.

The suite reported its normal pass/fail counts. No output indicated a deletion.

Tracked files were recoverable with `git restore website/`. Untracked and never-committed files were not recoverable from git.

The same recursive-removal-of-a-constructed-workspace-path shape appears in `blueprint-pack-refs.test.ts`, `phase-actor.test.ts` and `blueprint-call-refs.test.ts`, which `rmSync` `WORKSPACE_PACKAGE_DIR` and `WORKSPACE_SPEC_DIR` recursively. Those were not individually verified.

## Location

Repository `Tamdoma/tamdoma-framework`. Surface: `.claude/hooks/tests/validate-handoff-schema.test.ts`, test `workspace artifact root accepts the exact root and existing or future descendants`, line 4994; helper `repoRoot` from `.claude/hooks/infrastructure/paths`.

Command: `bun run hooks:verify` (via `hooks:verify:core` → `hooks:selftest`).

Observed on consumer project `d-r-maintenance-office-cleaning` (blueprint `local-business-website`, workspace `website`, site at `<repo root>/website`) while verifying an unrelated skill-contract change.

## Reproduction

Observed once, deterministic on re-inspection of the test source.

1. Use a consumer project whose workspace is `website` and whose site lives at `<repo root>/website`.
2. Confirm the tree is populated.
3. Run `bun run hooks:verify`.
4. `<repo root>/website` is gone. The suite reports normal pass/fail counts and says nothing about the removal.

## Expected behavior

`bun run hooks:verify` never writes to or removes paths outside its own temporary fixture root. The test's `mkdirSync` and `rmSync` are scoped to the same `tempRoot` its assertion already uses, so a consumer project's real `website/` is never touched, and a teardown that cannot find its fixture fails visibly instead of being masked by `force: true`.

## Urgency

Highest encountered on this project. Silent, unlogged destruction of consumer project data, triggered by the documented verification command, with `force: true` making the framework-repo no-op indistinguishable from a successful deletion of real data. Blast radius is every consumer project using a `website` workspace, which is the blueprint default.

Workaround: do not run `bun run hooks:verify` inside a consumer project; run it only in the framework repo, where the deletion is a no-op. Recovery for tracked files is `git restore website/`; there is no git-based recovery for uncommitted or untracked work in that tree.

## Agent findings
Inspected 2026-09-18 at HEAD 16184d20a (A and B independently, both).
- The reported site (`validate-handoff-schema.test.ts:4994` removing `repoRoot()/website`) does not exist at HEAD. `git log -S` finds it removed by 9247e844a (2026-09-12) and 95338dd3f. The test now uses `tempRoot` (`:3216-3222`, `:5052-5060`). Suites blueprint-pack-refs, blueprint-call-refs and phase-actor also use temp roots.
- Closed leaf `issues/closed/selftest-spec-safety/fixture-isolation` owns this class. The consumer ran an older vendored copy.
- Residual at HEAD: test `destructive sites leave live-root decoys byte-identical` (`:4785-4839`) still creates files under `repoRoot()/website` and `.spec/workspaces/...`, with exclusive creation and ownership-aware cleanup. `run-with-root-state-guard.ts` used by `hooks:verify` snapshots only `.spec/orchestrator/state.md`. Root resolution is cached in `_shared/libraries/repo-paths/index.ts:35-41`, so an env override alone does not re-root already-imported resolvers (B).
