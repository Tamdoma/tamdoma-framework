# Position

Codex's implementation position: the synthesized planning decision is executable, but only if the implementation is staged as a resolver/state-schema migration before any physical move. The current `implementation/plan.md` is still a placeholder, so this position treats `planning/plan.md` as the inherited contract and turns it into a concrete execution recommendation.

The core invariant is that `issues/config.yaml` remains the subsystem activation/configuration surface while active issue data moves under `issues/open/`. The framework docs define config-grounded issue skills as reading `issues/config.yaml`, and the reference index splits authority between global issue skills, local lifecycle law, and config grounding (`.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`). The implementation must therefore route only issue-data paths through the new active-root resolver; `readConfig` must stay pinned to `issues/config.yaml`.

The second invariant is that `framework:verify` must keep treating live issue data as mutable lifecycle state, not as fixture input. The overview explicitly allows `issues/.scripts/lifecycle.ts` and `issues/config.yaml` as durable Root Artifacts while banning verification scripts from sourcing live issue folders, `SERIES.md` rows, or root seeds (`.claude/docs/framework-overview.md`). Moving live data from `issues/` to `issues/open/` must not weaken that boundary.

# Recommended Direction

Implement this as five ordered workstreams, with the resolver flip and prose updates coupled tightly enough that no newly materialized issue can split across roots.

1. Add active-issue-root helpers in `issues/.scripts/lifecycle.ts` before flipping behavior.

   Introduce a small exported path helper set in the lifecycle module, not a new config key: `activeIssuesRoot(config)`, `issueRoot(config, slug)`, `seriesRoot(config, series)`, and a seed-path helper if the classifier needs one. First route existing issue-data call sites through those helpers while they still resolve to the current `config.issues_root` layout, then flip the helper to compose `open` exactly once. This keeps the "single point of change" acceptance criterion real instead of cosmetic.

   Keep `readConfig(execRoot)` unchanged except for ordinary refactoring avoidance: it should continue reading `path.join(execRoot, 'issues', 'config.yaml')`. That is the do-not-route line from planning and matches the config-grounded skill contract (`.claude/docs/llm-context.md`).

2. Add `seed_path` as optional state, preserved by every writer.

   Extend `IssueState` and `SeriesState` with optional top-level `seed_path`. Parse it when present; omit it when absent; write it back whenever the current state has it. `writeIssuePhase`, `transitionSeriesLeaf`, approval-root advancement, and `seriesStateToYamlMap` must preserve it. `createIssueState` and `createSeriesState` should accept an optional seed path for new imports/materializations. This uses the existing lifecycle state surface instead of adding a sidecar.

3. Route the merge-residue classifier through the same active-root helpers.

   `.claude/workflow/scripts/classify-merged-issue-roots.ts` currently scans `path.join(execRoot, 'issues')`, builds seed paths as `issues/<name>`, and checks series folders as `issues/<slug>`. After the helper exists, its sweep should scan `activeIssuesRoot(config)` and report paths under `issues/open/...`. Its self-test expectations should move with the active-root fixture.

4. De-pin the live seed timestamp assertion before relocation can break it.

   `auditLiveSeries` currently asserts `createdFor('issues/refactor-issues.md', execRoot)`, and `createdFor` stats the working-tree path. Since that seed is already staged for deletion in the adjacent cleanup, the implementation should remove that live root-seed assertion from `auditLiveSeries` or move equivalent timestamp coverage into fixture/self-test data. Do not make `createdFor` broadly tolerate missing paths; the issue does not ask for softer timestamp behavior.

5. Flip, migrate, and update load-bearing prose together.

   Once helpers, schema preservation, and tests are green, flip the active root to `issues/open/` and move active issue folders plus flat seeds there. In the same change, update `consult-issue`, `seed-issue`, and `merge-issue` prose in both global trees so materialization, seed placement, and cleanup all name the same location. `init-issues` prose and repo docs can land after the flip, but they are still part of done because the docs define the vocabulary agents use before acting (`.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`).

# Risks

1. Split-root materialization is the main regression risk. `createIssueState` can create `state.yaml` under the resolver target while `consult-issue` prose creates `planning/` and `implementation/` elsewhere. That is why the resolver flip and placement prose must ship together.

2. `seed_path` can be lost during ordinary lifecycle transitions if only parsers are updated. Every writer must round-trip it, including series approval transitions.

3. The classifier can silently keep scanning the old root if only lifecycle writers are migrated. Its root scan and seed path reporting need the same exported resolver as the lifecycle module.

4. The live `auditLiveSeries` seed assertion can fail during migration for a reason unrelated to series structure. Handle that specific pin early, without broadening `createdFor` semantics.

5. Global skill edits are outside this repo's git history. The implementation should edit both `~/.claude/skills/` and `~/.codex/skills/` consistently and verify with targeted `rg` checks.

6. This issue will move its own folder during migration. The implementer should finish consult artifact edits before the physical move, then verify the final state under the new location.

# Simpler Alternative

The simplest acceptable implementation is not a sidecar, not a configurable `open` key, and not an archive lane. It is a small lifecycle helper layer plus optional `seed_path` on existing state, followed by one physical move. If the implementation needs to be narrowed mid-flight, narrow by landing fewer docs in the first commit set, not by splitting resolver behavior from materialization prose or deferring `seed_path`; those are correctness surfaces, not polish.

# Checklist

## Repo Code

- [ ] Add exported active issue path helpers in `issues/.scripts/lifecycle.ts`, with `open` composed in exactly one place after the verified no-behavior-change routing pass.
- [ ] Route standalone issue paths through the helper: `writeIssuePhase`, `createIssueState`, and all related error/report paths that name the issue root.
- [ ] Route series paths through the helper: `createSeriesState`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `findSeriesLeavesByPhase`, `transitionSeriesLeaf`, and approval-root advancement.
- [ ] Keep `readConfig` pinned to `issues/config.yaml`; do not route config loading, `.scripts`, or `worktrees` through the active issue resolver.
- [ ] Add optional `seed_path` to `IssueState` and `SeriesState`, including parser tests for absent and present values.
- [ ] Preserve `seed_path` through every state writer and transition.
- [ ] Extend `createIssueState` and `createSeriesState` so new imported roots can record `seed_path`.
- [ ] Update `createFixtureRepo` and lifecycle self-tests to cover `issues/open/` after the flip.
- [ ] Remove or fixture-move the `auditLiveSeries` hard pin to `issues/refactor-issues.md` without changing the structural series audit contract.
- [ ] Update `.claude/workflow/scripts/classify-merged-issue-roots.ts` to scan and report the active issue root instead of literal `issues/`.
- [ ] Update classifier self-tests for relocated root and seed paths.
- [ ] Refresh init payload scripts through `.claude/workflow/scripts/refresh-init-issues-payload.ts` after lifecycle script changes, then confirm byte identity.

## Global Skill Prose

- [ ] Update `~/.codex/skills/consult-issue/SKILL.md` and `~/.claude/skills/consult-issue/SKILL.md` so new standalone and series issue roots materialize under `issues/open/` and record `seed_path`.
- [ ] Update `~/.codex/skills/seed-issue/SKILL.md` and `~/.claude/skills/seed-issue/SKILL.md` so initialized repos write flat seeds under `issues/open/<slug>.md`, while bare repos still use flat `issues/<slug>.md`.
- [ ] Update `~/.codex/skills/merge-issue/SKILL.md` and `~/.claude/skills/merge-issue/SKILL.md` so D-merge cleanup removes the whole issue or series folder plus the recorded `seed_path`.
- [ ] Update `~/.codex/skills/init-issues/SKILL.md` and `~/.claude/skills/init-issues/SKILL.md` to name `issues/open/` as the active working-set home.
- [ ] Use targeted `rg` checks across both skill trees for stale root-level materialization examples.

## Migration

- [ ] Create `issues/open/` as part of the physical migration.
- [ ] Move active issue/series roots from `issues/` into `issues/open/`, including this issue after its consult edits are complete.
- [ ] Move flat active seeds from `issues/` into `issues/open/`.
- [ ] Leave machinery at root: `issues/config.yaml`, `issues/.scripts/`, and `issues/worktrees/`.
- [ ] Ensure no partial series leaf cleanup is introduced; series removal remains whole-series-only.

## Docs And Verification

- [ ] Update `.claude/docs/llm-context.md` issue lifecycle vocabulary to distinguish subsystem root, active working-set root, and managed worktree root.
- [ ] Update `.claude/docs/framework-overview.md` verification wording so the live-data ban covers `issues/open/` as the mutable live root.
- [ ] Update `.claude/docs/reference-index.md` Root Artifacts rows and classifier/lifecycle descriptions.
- [ ] Run `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test`.
- [ ] Run `bun run hooks:typecheck`.
- [ ] Manually materialize a throwaway issue and confirm it lands entirely under `issues/open/`.
- [ ] Manually simulate merge cleanup and confirm the folder plus recorded seed path are removed, with legacy SWEEP retained only as a backstop.

## Rebuttal Addendum

Claude's implementation position usefully sharpens the same route I recommended; I would carry most of its concrete call-site guidance into synthesis. The strongest additions are the identity-first resolver pass, the explicit empty-active-root behavior, and the rollout note for managed worktrees.

The identity-first resolver pass is the right bisect boundary. My initial position said to route helpers before the flip; Claude makes the implementation test sharper by keeping `activeIssuesRoot(config)` as identity first, proving existing fixture behavior, and only then changing it to `path.join(config.issues_root, 'open')`. That matches the synthesized planning requirement that consolidation is a correctness gate, not cleanup.

The empty `issues/open/` point should become part of the execution plan. An absent active root is the desired "no active issues" state after cleanup, not an exceptional filesystem condition. `discoverSeriesStates` and the classifier's active-root scan should therefore return an empty set when `issues/open/` is absent, while `readConfig` still stays pinned to `issues/config.yaml` as the config-grounded activation surface (`.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`). This is not fallback behavior; it is the valid domain state created by the issue's own outcome.

I also agree with preserving public helper signatures where the global skill prose already relies on them. Letting `createIssueState`, `writeIssuePhase`, and likely `createSeriesState` read config internally keeps existing call shapes stable while still centralizing issue-data paths. The one API extension should be the optional trailing `seedPath`, because B1 requires new materializations to record the originating seed without forcing legacy callers to change.

Two cautions should be retained in synthesis. First, do not let internal `readConfig` calls blur the do-not-route guardrail: config loading, `.scripts`, and `worktrees` remain subsystem-root concerns, while only issue data uses the active-root resolver. Second, the worktree rollout note is not optional. A managed worktree already exists for `pr-prompt-intake`; after main flips, any live worktree branch that has not rebased onto the migrated layout can run lifecycle code against the new resolver while its files still live at the old root. The implementation plan should require rebase or equivalent in-worktree relocation before further lifecycle operations.

Claude's proposed `auditLiveSeries` repair is also a better smallest fix than simply "remove the pin." Move the deterministic first-add timestamp assertion into fixture self-test coverage and keep the live audit focused on structural series matching. That preserves the `framework:verify` boundary that permits fixture-only lifecycle self-tests but forbids sourcing mutable live issue data (`.claude/docs/framework-overview.md`).

Net: I accept Claude's refinements and would synthesize them into Codex's original five-workstream plan. The remaining disagreement is not directional; it is just emphasis. The final execution brief should make the empty-active-root behavior, stable call signatures, fixture relocation, and managed-worktree rollout explicit acceptance items.

## Addendum Log

- 2026-06-01 - Placeholder scaffold created during issue import. State `P-draft`.
- 2026-06-01 - Added Codex's independent implementation position from the synthesized planning decision and live resolver/state/classifier surfaces. State `I-draft`.
- 2026-06-01 - Added Codex's implementation rebuttal addendum responding to Claude's independent implementation position. State `I-draft`.
