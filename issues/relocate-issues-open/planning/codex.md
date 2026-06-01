# Position

Codex agrees with the issue goal: active issue and series material should move out of the `issues/` machinery root and into `issues/open/`, and D-merge cleanup should remove the whole issue or series plus its originating seed file. The right planning shape is a narrow path-model repair, not a broader lifecycle redesign.

The current code has two meanings collapsed into one visual directory. `issues/` is both the lifecycle subsystem root (`config.yaml`, `.scripts/`, `worktrees/`) and the active working-set root (issue folders, series folders, seed reports). The docs already treat `issues/.scripts/lifecycle.ts` and `issues/config.yaml` as durable Root Artifacts, while live issue folders and root seeds are mutable lifecycle surfaces that `framework:verify` must not source as canonical data (`.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md`). That vocabulary supports adding `issues/open/` as the active working-set root while preserving `issues/` as the subsystem root.

For Fork A, Codex recommends Option A2: keep `config.issues_root: issues` and introduce explicit active-issue path helpers in `issues/.scripts/lifecycle.ts`. Changing `issues_root` to `issues/open` would make existing config keys describe different conceptual roots: `scripts_dir` and `worktree_root` would still live under `issues/`, while issue state would live under `issues/open/`. That is a semantic trap, especially because global lifecycle skills are anchored on `issues/config.yaml` as the activation and grounding surface (`.claude/docs/llm-context.md`, `$HOME/.codex/skills/consult-issue/SKILL.md`, `$HOME/.codex/skills/merge-issue/SKILL.md`).

For Fork B, Codex recommends Option B1: record the originating seed path on issue and series state as `seed_path`, optional for migrated/legacy states but written for all newly materialized imported issues and series. Merge needs an exact durable path because the seed slug can differ from the issue or series slug, and the current sweep only classifies orphan seeds heuristically from deliverables and folder presence. A sidecar would add a second artifact beside state and would make merge cleanup depend on parallel metadata instead of the lifecycle record it already reads.

The planning brief is already directionally strong. The main repair before implementation planning is to make the execution contract stricter around path helper names, migration order, and verification fixtures so the implementer does not reintroduce split path logic while moving files.

# Recommended Direction

Implement this as a single-root path model:

1. Keep `issues/config.yaml` unchanged with `issues_root: issues`, `scripts_dir: issues/.scripts`, and `worktree_root: issues/worktrees`.
2. Add lifecycle helpers that make the split explicit, for example `activeIssuesRoot(config)`, `issueRootPath(config, slug)`, `seriesRootPath(config, series)`, and repo-path variants where needed.
3. Route standalone issue state writers, series state readers/writers, series physical-artifact discovery, approval transitions, and merged-residue classification through those helpers.
4. Add optional `seed_path` to `IssueState` and `SeriesState`, preserve it across transitions, and teach creation/materialization flows to write it from the imported seed path.
5. Move active roots and active seeds into `issues/open/` in one migration after the resolver exists, so file moves and code changes agree in the same commit or tightly ordered commit set.
6. Update both installed skill trees for `consult-issue`, `seed-issue`, `init-issues`, and `merge-issue`, because this checkout owns the payload scripts but the issue workflow prose lives in global skill installs (`.claude/workflow/scripts/refresh-init-issues-payload.ts`, `$HOME/.codex/skills/init-issues/SKILL.md`).

The implementation plan should explicitly separate three roots:

- Subsystem root: `issues/`
- Active working-set root: `issues/open/`
- Managed worktree root: `issues/worktrees/`

That naming matters. It prevents future code from treating `issues_root` as if it means "where active issue folders live" everywhere.

Merge cleanup should become deterministic:

- Normal issue: remove `issues/open/<slug>/` and the recorded `seed_path` if present.
- Series: remove the whole `issues/open/<series>/` tree and the recorded parent seed only when the series is terminal and whole-series cleanup is valid.
- Legacy/unrecorded seed: keep the existing sweep as a conservative backstop, not as the primary cleanup mechanism.

The `auditLiveSeries` assertion pinned to `issues/refactor-issues.md` should be handled as part of the same resolver/fixture update. It is currently incompatible with seed deletion because it asks `createdFor` to stat a working-tree file that may no longer exist.

# Risks

Highest risk: overloading `issues_root` instead of adding explicit active-root helpers. That would look like a small config change but would blur subsystem machinery with active issue data and make docs, init scaffolding, and worktree behavior harder to reason about.

Second risk: partial series deletion. A merged leaf must not delete its leaf folder while `SERIES.md` still points at it; the current lifecycle invariant expects physical series artifacts to match the index. Cleanup must remain whole-series-only until the series itself is done.

Third risk: state schema drift. If `seed_path` is added, every parser/writer and fixture needs to preserve it. Missing preservation in `writeIssuePhase`, `transitionSeriesLeaf`, or approval transitions would silently drop the path needed by merge.

Fourth risk: global skill drift. Updating only this repo would leave future `consult-issue`, `seed-issue`, `init-issues`, or `merge-issue` invocations creating old paths or deleting only folders. The plan should treat both `$HOME/.claude/skills/` and `$HOME/.codex/skills/` as deliverable surfaces for prose updates, while keeping repo-owned script payload refresh through `.claude/workflow/scripts/refresh-init-issues-payload.ts`.

Fifth risk: verification accidentally reads live `issues/open/` data under `framework:verify`. The docs permit durable lifecycle law/config imports and fixture-only self-tests, not canonical live issue state (`.claude/docs/framework-overview.md`). Any relocated live audit must remain outside the registered verification path.

# Simpler Alternative

The tempting simpler alternative is to set `issues_root: issues/open` and update fewer series call sites. I do not recommend it. It saves a little code in the short term but makes `issues_root` stop meaning the lifecycle subsystem root, while `readConfig`, `scripts_dir`, `worktree_root`, `.gitignore`, and skill activation still depend on `issues/`.

Another simpler alternative is to skip `seed_path` and rely on the existing merged-residue sweep. I also do not recommend it. The sweep is intentionally conservative, cannot reclaim seeds with unparseable deliverables deterministically, and cannot infer seed names when the seed slug differs from the issue or series slug.

# Checklist

- [ ] In `issues/.scripts/lifecycle.ts`, introduce one active working-set resolver that composes `config.issues_root` with `open`.
- [ ] Keep `readConfig` pointed at `issues/config.yaml`; do not route config loading through the active working-set resolver.
- [ ] Route `writeIssuePhase`, `createIssueState`, `createSeriesState`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `transitionSeriesLeaf`, and `advanceSeriesLeafForApprovalRoot` through the new resolver.
- [ ] Extend `IssueState` and `SeriesState` with optional `seed_path`; parse, create, and preserve it in every state writer.
- [ ] Add fixture coverage for old states without `seed_path` and new states with `seed_path`.
- [ ] Route `.claude/workflow/scripts/classify-merged-issue-roots.ts` root scanning and root-seed classification through the same active-root model instead of hardcoded `issues`.
- [ ] Keep the classifier's legacy sweep behavior as a fallback for unrecorded seeds.
- [ ] Migrate active issue folders and flat seeds from `issues/` to `issues/open/` after the resolver is in place.
- [ ] Update `consult-issue` in both global trees so new issue and series materialization writes to `issues/open/` and records `seed_path`.
- [ ] Update `seed-issue` in both global trees so initialized repos write seeds to `issues/open/<slug>.md`, while bare repos keep the portable flat `issues/<slug>.md` behavior.
- [ ] Update `init-issues` in both global trees so initialized repos scaffold `issues/open/`.
- [ ] Update `merge-issue` in both global trees so D-merge removes the issue/series root and recorded seed path deterministically.
- [ ] Refresh the init payloads from repo-owned scripts into both global trees after script changes, then assert byte identity.
- [ ] Update repo docs and reference-index rows that name issue folder paths.
- [ ] Verify `bun issues/.scripts/lifecycle.ts --self-test`.
- [ ] Verify `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test`.
- [ ] Verify the relevant typecheck/verification lane after path and schema changes.
- [ ] Manually exercise one throwaway imported issue from seed creation through materialization path and cleanup path.
- [ ] Manually exercise or fixture a series cleanup case to prove no partial leaf deletion occurs.

## Rebuttal Addendum

Pending rebuttal addendum against Claude's independent planning position.

## Addendum Log

- 2026-06-01 - Wrote Codex's independent planning position from `planning/plan.md`, configured grounding docs, lifecycle scripts, classifier script, payload refresh script, and global lifecycle skill prose. Did not read `planning/claude.md`. State remains `P-draft` until both rebuttal addendums are complete.
