# Planning Brief — relocate-issues-open

Imported from portable seed `issues/relocate-issues-open.md`. Standalone (non-series) issue.

## User Intent Snapshot

- **Requested change:** Introduce `issues/open/` as the home for active issue/series folders (relocating them out of the `issues/` root), and **delete** each whole issue/series folder — together with its originating flat seed file (`<slug>.md`) — on merge, so `issues/open/` empties as issues resolve.
- **Outcome sought:** The `issues/` root holds only subsystem machinery (`.scripts/`, `config.yaml`, the gitignored `worktrees/`). The active working set is exactly the contents of `issues/open/`, observable at a glance; a resolved issue leaves no working-set footprint — its record survives in git history, not at `HEAD`.
- **Why this matters now:** The `issue-state-refactor` series has integrated (recent `main` commits retired its series container and merged-leaf residue; `issues/refactor-issues.md` is staged for deletion). Its slug-only paths and merge automation are fresh, so relocating active issues and adding delete-on-merge captures the leverage while the design is current.
- **Constraints and exclusions:** Deletion, **not** archiving (operator decision; merged reasoning trail lives only in git history). Remove the **whole** issue/series at once — **never** partial series leaves. Location + folder-lifecycle only; **no** semantic change to the lifecycle phase set, transition order, dual-consult planning, or worktree isolation.
- **Decision trigger:** Resolve the two planning forks (how `open/` enters the path model; where the originating seed path is recorded) so an `I-ready` execution plan can name exact call sites and a single migration.

## Scope

- `issues/` layout: add `issues/open/` as the active-issue home; relocate existing active issue/series roots into it; leave only machinery at root.
- Issue/series path construction in `issues/.scripts/lifecycle.ts` and the root scan in `.claude/workflow/scripts/classify-merged-issue-roots.ts`: consolidate so the active-issue location is a single point of change.
- Originating-seed-path capture: record each issue/series's originating flat seed path at materialization (durable surface) so merge can remove the exact file.
- Merge cleanup: a deterministic D-merge step that removes the whole issue/series folder **and** the recorded originating seed file, alongside the existing folder-removal and worktree auto-prune.
- Global lifecycle skill prose (two trees: `~/.claude/skills/`, `~/.codex/skills/`): `consult-issue` materialization placement, `seed-issue` seed placement, `init-issues` scaffolding, `merge-issue` cleanup wording.
- Repo-tracked docs that name issue-folder paths.

## Non-Goals

- No archiving / no `issues/closed/` mirror — deletion only.
- No change to lifecycle phases, transition order, dual-consult planning, the grill gate, or worktree isolation.
- No partial series-leaf deletion; no change to the `assertSeriesMatchesPhysical` invariant itself.
- No new config key unless a fork resolves to needing one (default: literal `open` inside the resolver — YAGNI on configurability).
- No reshaping of `seed-issue`'s bare-consumer-repo behavior (flat `issues/<slug>.md` when uninitialized stays).

## Deliverables

Repo-tracked code:

1. `issues/.scripts/lifecycle.ts` — a centralized active-issue/series path resolver, all hardcoded-`'issues'` issue-data call sites routed through it, pointed at `issues/open/`. Optional `seed_path` carried on issue/series state for deterministic seed reclamation.
2. `.claude/workflow/scripts/classify-merged-issue-roots.ts` — its root scan (`collectIssueRootSignals`, `gatherRootSeed`) routed through the same resolver so the SWEEP reads `issues/open/`.
3. Repo-tracked docs naming issue paths: `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md` (Root Artifacts rows) — vocabulary updated to `issues/open/<slug>/`.

Global skill prose (both trees, not version-controlled in this checkout):

4. `merge-issue` SKILL.md — deterministic seed removal by recorded path bundled with folder removal at D-merge; whole-series-only removal preserved.
5. `consult-issue` SKILL.md — materialize new issue/series folders under `issues/open/`; record originating seed path; (this skill's own Create/Import flow path text).
6. `seed-issue` SKILL.md — place the flat seed at `issues/open/<slug>.md` when the project is initialized (`issues/config.yaml` present), flat `issues/<slug>.md` when bare.
7. `init-issues` SKILL.md — scaffold `issues/open/` as part of standing up the world.

Migration:

8. One migration moving existing active issue/series roots and flat seeds from `issues/` root into `issues/open/`, machinery left at root.

## Inputs Reviewed

- Portable seed: `issues/relocate-issues-open.md`.
- `issues/.scripts/lifecycle.ts` — issue/series path construction, state writers, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `auditLiveSeries`.
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — the SWEEP classifier, `gatherRootSeed`, `collectIssueRootSignals`.
- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — payload origin/`both trees` mechanics.
- Global skills: `merge-issue/SKILL.md`, `init-issues/SKILL.md`, `seed-issue/SKILL.md`; and the active `consult-issue` skill.
- Grounding: `.claude/docs/reference-index.md`, `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`.
- Live state: `issues/config.yaml`; `issues/` root listing; `git worktree list`.

## Findings

1. **No centralized issue-path resolver exists.** Issue-data path construction is split and inconsistent:
   - Hardcode literal `'issues'`: `lifecycle.ts` `readConfig` (config path), `writeIssuePhase`, `createIssueState`, `createSeriesState`; `classify-merged-issue-roots.ts` `collectIssueRootSignals` and `gatherRootSeed`.
   - Honor `config.issues_root`: `lifecycle.ts` `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot`.
   The seed's "verify, then ensure (likely a no-op)" is wrong for this checkout: the read-cutover leaf did **not** unify these. Step 1 is real consolidation and is the gating prerequisite for a single-point relocation.
2. **Folder removal on merge already exists; seed removal does not (deterministically).** `merge-issue` FINALIZE removes the merged issue root in both checkouts as a fixed `chore(<slug>): remove merged issue folder` commit. The flat seed is reclaimed only by the conservative SWEEP (`classify-merged-issue-roots.ts` `classifyRootSeed`: a standalone seed is MERGED only when `workPresentInHead && !folderPresent && !liveWorktreePresent`). The SWEEP cannot guarantee reclamation when the seed declares no parseable deliverables. Deterministic removal needs the exact seed path recorded somewhere durable.
3. **Seed slug ≠ issue slug is real.** The `issue-state-refactor` series originated from seed `refactor-issues.md`. Merge cannot infer the seed filename from the issue slug; the originating path must be recorded at materialization.
4. **Lifecycle skills are global, not repo-tracked here.** `llm-context.md:115` ("the global issue lifecycle skills read `issues/config.yaml`") and `refresh-init-issues-payload.ts` confirm: the repo owns the six `.scripts/` origin files (mirrored into `~/.claude/` and `~/.codex/` payloads) and the workflow scripts; the SKILL.md prose lives in the two global trees. Deliverables 4–7 land outside this repo's git.
5. **`framework:verify` boundary must hold.** `framework-overview.md:519` bans `framework:verify` scripts from sourcing live issue data from `issues/`. Relocation to `issues/open/` must keep `issues/config.yaml` + `lifecycle.ts` as the importable Root Artifacts and must not make verify read live `issues/open/` data. The `--audit-bridge` live lane already routes series discovery through `config.issues_root`, so it follows the resolver automatically once consolidated.
6. **`auditLiveSeries` pins a now-deleted seed path.** `lifecycle.ts:613` asserts `createdFor('issues/refactor-issues.md', …)`; that seed is staged for deletion and `createdFor`→`createdRepresentativePath` calls `fs.statSync` on the working-tree path. This is adjacent breakage from the in-flight issue-state-refactor cleanup, not introduced here — flagged so the migration does not collide with it.
7. **`issues/open/` auto-creates on first materialization.** `createIssueState` uses `mkdirSync(..., { recursive: true })`, so routing the resolver at `issues/open/` self-creates the dir; `init-issues` scaffolding it is belt-and-suspenders. Empty dirs are not tracked by git — `open/` need not exist at `HEAD` until the first issue lands.

## Decision Framing

### Fork A — How does `open/` enter the path model?

- **Option A1 — Repurpose `config.issues_root` to `issues/open`.** Machinery keys (`scripts_dir`, `worktree_root`) stay pinned at `issues/`; `readConfig` keeps reading `issues/config.yaml`. Series functions relocate "for free." But the hardcoded-`'issues'` standalone/classifier sites still must be switched, and `issues_root` stops meaning "the subsystem root that contains machinery" — a semantic split that ripples into docs and `init-issues`.
- **Option A2 — Keep `config.issues_root: issues`; add a centralized resolver (`issueDir`/`seriesDir`/active-root helper) composing `issues_root + 'open' + …` and route all call sites through it.** Matches the seed's literal direction, preserves `issues_root` semantics and the machinery config keys, makes the `open/` literal genuinely single-point. Cost: introduce helpers and re-route ~7 call sites across two files up front.

### Fork B — Where is the originating seed path recorded?

- **Option B1 — `seed_path` field on `state.yaml`** (issue and series state). Durable, already read by `merge-issue`, round-trips through the existing writers. Requires schema additions in `parseIssueState`/`parseSeriesState`/`createIssueState`/`createSeriesState` and preservation in transition writers.
- **Option B2 — A sidecar file** beside the folder. Avoids touching the state schema but adds a parallel artifact and a second thing merge must find and remove — more surface, not less.

### Seed-placement conditional (operator-directed, not a fork)

Per the seed: `open/`-aware when the project is initialized, flat when bare. The existing signal is `issues/config.yaml` presence (already `seed-issue`'s activation gate): present → `issues/open/<slug>.md`; absent → `issues/<slug>.md`.

## Detailed Checklist

### A. Centralize the resolver (prerequisite)

- [ ] Add an active-issue/series path resolver to `lifecycle.ts` (e.g. `activeRoot(config)`, `issueDir(config, slug)`, `seriesDir(config, series)`), composing the `open/` segment in exactly one place.
- [ ] Route `createIssueState`, `writeIssuePhase`, `createSeriesState` through the resolver (remove hardcoded `'issues'` for issue-data paths; keep `readConfig`'s `issues/config.yaml` as machinery).
- [ ] Route `discoverSeriesStates`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot` through the resolver.
- [ ] Route `classify-merged-issue-roots.ts` `collectIssueRootSignals` and `gatherRootSeed` through the resolver so the SWEEP scans `issues/open/`.
- [ ] Update `lifecycle.ts` `--self-test` fixtures (`createFixtureRepo`, expected paths) to the relocated layout; keep them fixture-only (verification-safe).

### B. Record originating seed path

- [ ] Resolve Fork B; if B1, extend `IssueState`/`SeriesState` + parsers + writers with optional `seed_path`, preserved across transitions.
- [ ] `consult-issue` import/materialization records the resolved originating seed path at creation.

### C. Relocate + migrate

- [ ] Point the resolver at `issues/open/`.
- [ ] One migration: move existing active roots and flat seeds from `issues/` root to `issues/open/` (folders: e.g. `check-verdict-ownership/`, `pr-blueprint-phasing/`, this issue's own `relocate-issues-open/`; seeds: the root `.md` files), machinery left at root. Move the worktree-copy roots consistently.
- [ ] `consult-issue` materializes new issue/series folders under `issues/open/`.

### D. Delete-on-merge

- [ ] `merge-issue` FINALIZE removes the whole folder (unchanged) **and** the recorded `seed_path` (new), bundled deterministically — not via the conservative SWEEP.
- [ ] Series: removal only when the **last** leaf merges; whole series (folder + `SERIES.md` + master `state.yaml` + recorded parent seed) leaves `open/` at once. Never delete a single leaf while its `SERIES.md` row survives.
- [ ] Keep the SWEEP as a backstop for legacy/unrecorded seeds; log PENDING/UNKNOWN as today.

### E. Scaffold + docs

- [ ] `init-issues` scaffolds `issues/open/` (both trees).
- [ ] `seed-issue` places the seed `open/`-aware vs flat by `issues/config.yaml` presence (both trees).
- [ ] Update repo docs naming issue paths: `framework-overview.md:519`, `llm-context.md:112`, `reference-index.md` Root Artifacts rows.
- [ ] Confirm `.gitignore` needs no change (only `issues/worktrees/`, which stays).

### F. Verification

- [ ] `bun issues/.scripts/lifecycle.ts --self-test` passes against relocated fixtures.
- [ ] `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` passes.
- [ ] `bun run hooks:typecheck` clean.
- [ ] Manual: materialize a throwaway issue → lands in `issues/open/`; simulate merge → folder + recorded seed removed; series → whole-series-only removal; bare-repo seed falls back to flat.
- [ ] Reconcile with the `auditLiveSeries` pinned-seed observation (Finding 6) so migration does not break the live audit.

## Acceptance Criteria

- `issues/` root contains only machinery (`.scripts/`, `config.yaml`, `worktrees/`); no issue/series folder remains at root.
- Active issues and series live under `issues/open/`; newly materialized issues are created there.
- On merge, the whole issue/series folder **and its originating flat seed** are removed deterministically by the seed's recorded path (not by the conservative MERGED sweep); `issues/open/` reflects exactly the in-flight set and empties as issues resolve; a merged issue's record is recoverable from git history.
- Each issue/series records its originating seed path at materialization, so merge removes the exact seed even when seed slug ≠ issue/series slug.
- Series folders are removed whole, never partial leaves; `assertSeriesMatchesPhysical` never observes a `SERIES.md` row pointing at a deleted leaf.
- Issue/series path construction is centralized so the `open/` location is a single point of change.
- `init-issues` scaffolds `issues/open/`.
- `framework:verify` still treats `issues/config.yaml` + `lifecycle.ts` as importable Root Artifacts and reads no live issue data from `issues/` or `issues/open/`.

## Done Means

Both planning consultant files hold substantive independent positions plus rebuttal addendums; synthesis resolves Fork A and Fork B; the brief names exact call sites, the single migration, and the global-skill-prose split; the issue is approved to advance to implementation planning.

## Addendum Log

- 2026-06-01 — Imported from `issues/relocate-issues-open.md`; created issue root and seeded canonical briefs; wrote Claude's independent planning position. State `P-draft`.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` — D-merge FINALIZE folder removal + SWEEP; the delete-on-merge hook.
- `~/.claude/skills/init-issues/SKILL.md` — scaffold workflow; payload stamp rules.
- `~/.claude/skills/seed-issue/SKILL.md` — seed placement / config-presence activation.
- The active `consult-issue` skill — materialization placement and seed-path capture.

### Documentation

- `.claude/docs/reference-index.md` — Root Artifacts and skill/doc lookup map.
- `.claude/docs/framework-overview.md` — `framework:verify` live-issue-data boundary (line 519).
- `.claude/docs/llm-context.md` — issue-lifecycle vocabulary; global-skill grounding (lines 112–115).

### Workflow

- None read this turn beyond the scripts below; orchestrator docs not consulted.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — durable lifecycle law; path construction + state writers + invariants.
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — merged-residue SWEEP classifier.
- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — repo-origin → both-global-trees payload mirror.
- `issues/config.yaml` — issues subsystem configuration (`issues_root`, machinery roots, grounding).

## Doc/Code Tensions

- **Seed claims a centralized resolver "may already" exist; it does not.** The seed's Recommended Direction step 1 frames centralization as a likely no-op confirmation. Live `lifecycle.ts` + `classify-merged-issue-roots.ts` construct issue-data paths inconsistently (hardcoded `'issues'` vs `config.issues_root`). Resolved direction: treat consolidation as a real, gating prerequisite (Checklist A).
- **Seed treats merge/init/seed/consult as repo "framework surfaces (both trees)"; the prose lives in global skill trees.** Confirmed by `llm-context.md:115` and `refresh-init-issues-payload.ts` (origin scripts are repo-owned; SKILL.md prose is global). "Both trees" = `~/.claude/skills/` and `~/.codex/skills/`. Resolved: split deliverables into repo-tracked code/docs vs global-skill-prose edits and call this out at implementation planning.
- **`auditLiveSeries` pins `issues/refactor-issues.md`** while that seed is staged for deletion and `createdFor` stats the working-tree path (`lifecycle.ts:613`, `:107`). Adjacent in-flight breakage, not introduced here; flagged so migration accounts for it.
