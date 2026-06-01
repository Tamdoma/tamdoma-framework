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

## Decision

Both consultants independently reached the same resolution on both forks, then reconverged across two rebuttal rounds plus an operator-requested deeper debate. No fork remains open; the synthesis below is settled and awaits only operator approval to advance to implementation planning.

### Fork A — How does `open/` enter the path model? → A2 (centralized resolver)

**Chosen: A2.** Keep `config.issues_root: issues`; add one active-issue/series path resolver to `lifecycle.ts` (e.g. `activeIssuesRoot(config)`, `issueDir(config, slug)`, `seriesDir(config, series)`) composing the `open/` segment in a single literal, and route every issue-**data** call site (both files) through it.

**Rejected: A1** (repurpose `config.issues_root` to `issues/open`). Its "free" relocation is illusory — half the issue-data sites hardcode `'issues'` and must be touched regardless (Finding 1) — and it redefines `issues_root` away from "the subsystem root that contains machinery," a meaning both the `framework:verify` Root-Artifact reasoning and the global skills' `issues/config.yaml` activation surface depend on (`.claude/docs/framework-overview.md:519`, `.claude/docs/llm-context.md:115`). A2 preserves that meaning and makes `open/` genuinely single-point — the literal acceptance criterion.

**Guardrail (do-not-route).** The resolver governs issue-**data** paths only. `readConfig` stays pinned at `issues/config.yaml`, and the machinery keys `scripts_dir`/`worktree_root` stay at `issues/`. Routing config loading through the active-root resolver would send it hunting for `issues/open/config.yaml` and break activation/grounding for every global lifecycle skill (`.claude/docs/llm-context.md:115`). This ships as an explicit line in the implementation contract, not a silent omission.

**Three-root vocabulary.** The resolver and docs name three distinct roots so future code never re-reads `issues_root` as "where active folders live":

- Subsystem root: `issues/` (machinery: `config.yaml`, `.scripts/`, `worktrees/`).
- Active working-set root: `issues/open/`.
- Managed worktree root: `issues/worktrees/`.

### Fork B — Where is the originating seed path recorded? → B1 (`seed_path` on state)

**Chosen: B1.** Record the originating seed path as an optional `seed_path` field on `IssueState` and `SeriesState` — optional for migrated/legacy states, written for all newly materialized imported issues/series. `state.yaml` is the durable per-issue lifecycle law `merge-issue` already reads to confirm `D-merge`, so the seed path rides the surface merge already consults; no parallel artifact to find or forget.

**Rejected: B2** (sidecar file). Adds a second artifact to create, migrate, and delete, increasing surface for the exact reclamation gap this issue closes.

### Seed-placement conditional (operator-directed, not a fork)

Gate on `issues/config.yaml` presence — `seed-issue`'s existing activation signal. Present → `issues/open/<slug>.md`; absent (bare consumer repo) → flat `issues/<slug>.md`. No new flag.

### Sequencing — hard consolidate-then-flip, verified before any move

The seed's "verify, then ensure (likely a no-op)" cost model is false here (Finding 1), which makes ordering a correctness requirement, not hygiene:

1. **Consolidate** the resolver and re-route all issue-data sites (both files) with **zero behavior change**; de-pin the `auditLiveSeries` working-tree seed dependency (Finding 6) in coordination with the adjacent `issue-state-refactor` cleanup; prove green on both `--self-test` lanes (fixture-only, verification-safe).
2. **Add `seed_path`** to state + parsers + writers (preserved across every transition); `consult-issue` records it at materialization.
3. **Flip + migrate:** point the resolver at `issues/open/`; one migration moving active roots **and** flat seeds into `open/` (machinery left at root), code and file-moves agreeing in the same commit set. Load-bearing placement prose ships with this flip (below).
4. **Delete-on-merge:** `merge-issue` FINALIZE deletes the recorded `seed_path` bundled with the existing folder removal; whole-series-only; SWEEP retained as a legacy backstop.
5. **Vocabulary last:** `init-issues` prose names `open/`; repo docs / reference-index rows updated.

### Completion criteria vs landing order

Every named deliverable — repo code, all four skills' prose in **both** trees (`~/.claude/skills/`, `~/.codex/skills/`), and the repo doc/reference-index rewrites — is a completion criterion. The staging above is a verifiability-driven **landing order**, not a scope reduction: the repo lane (resolver + `seed_path` + migration + deterministic seed removal) is the only lane this checkout's `--self-test`/`hooks:typecheck`/git can prove, so it lands and verifies first.

- **Placement prose is load-bearing and ships with the resolver flip (step 3).** `consult-issue` creates the six phase files by following prose, not via the script; `createIssueState` only writes `state.yaml` and `mkdirSync(recursive)`-creates the issue dir. If the resolver points at `issues/open/` while materialization prose still says `issues/<slug>/`, the next issue splits — `state.yaml` under `open/`, phase files under root. So `consult-issue`, `seed-issue`, and `merge-issue` placement/cleanup prose must land in the same change as the flip.
- **`init-issues` prose and repo docs land last but are still required for done.** They are setup/vocabulary contracts; leaving them naming `issues/` reintroduces the `issues_root`-means-"active home" split A2 exists to prevent (`.claude/docs/llm-context.md:115`). The one genuinely-cosmetic detail folds inside the `init-issues` prose update: it need not emit a tracked empty `issues/open/` or a `.gitkeep` — the resolver's `mkdirSync(recursive)` self-creates `open/` on first materialization (Finding 7); naming it in the setup contract is the requirement.

**No new config key, no sidecar, no archive semantics, no partial series cleanup.**

## Detailed Checklist

### A. Centralize the resolver (prerequisite — Fork A → A2)

- [ ] Add an active-issue/series path resolver to `lifecycle.ts` (e.g. `activeIssuesRoot(config)`, `issueDir(config, slug)`, `seriesDir(config, series)`), composing the `open/` segment in exactly one place; name the three roots explicitly (subsystem `issues/`, active `issues/open/`, worktree `issues/worktrees/`).
- [ ] Route `createIssueState`, `writeIssuePhase`, `createSeriesState` through the resolver (remove hardcoded `'issues'` for issue-data paths).
- [ ] Guardrail (do-not-route): keep `readConfig` pinned at `issues/config.yaml` and `scripts_dir`/`worktree_root` at `issues/`; do **not** route config loading through the active-root resolver.
- [ ] Route `discoverSeriesStates`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot` through the resolver.
- [ ] Route `classify-merged-issue-roots.ts` `collectIssueRootSignals` and `gatherRootSeed` through the resolver so the SWEEP scans `issues/open/`.
- [ ] De-pin the `auditLiveSeries` `createdFor('issues/refactor-issues.md', …)`→`fs.statSync` working-tree dependency (Finding 6), coordinated with the in-flight `issue-state-refactor` cleanup; tolerate an absent seed path without changing `auditLiveSeries`'s contract (Non-Goal: no semantic change).
- [ ] Update `lifecycle.ts` `--self-test` fixtures (`createFixtureRepo`, expected paths) to the relocated layout; keep them fixture-only (verification-safe). Prove green with **zero behavior change** before any path flips.

### B. Record originating seed path (Fork B → B1)

- [ ] Extend `IssueState`/`SeriesState` + parsers + writers with optional `seed_path`, preserved across every transition (`writeIssuePhase`, `transitionSeriesLeaf`, approval transitions).
- [ ] Add fixture coverage for old states (no `seed_path`) and new states (with `seed_path`).
- [ ] `consult-issue` import/materialization records the resolved originating seed path at creation.

### C. Flip + migrate (load-bearing placement prose ships here)

- [ ] Point the resolver at `issues/open/`.
- [ ] One migration: move existing active roots and flat seeds from `issues/` root to `issues/open/` (folders: e.g. `check-verdict-ownership/`, `pr-blueprint-phasing/`, this issue's own `relocate-issues-open/`; seeds: the root `.md` files), machinery left at root. Move the worktree-copy roots consistently.
- [ ] Ship placement/cleanup prose in the **same change** as the flip (both trees): `consult-issue` materializes new issue/series folders under `issues/open/` and records `seed_path`; `seed-issue` places `open/`-aware vs flat by `issues/config.yaml` presence; `merge-issue` cleanup wording. (The resolver writes `state.yaml` under `open/`, but the LLM-followed prose creates the six phase files — both must agree or the next issue splits across roots.)

### D. Delete-on-merge

- [ ] `merge-issue` FINALIZE removes the whole folder (unchanged) **and** the recorded `seed_path` (new), bundled deterministically — not via the conservative SWEEP.
- [ ] Series: removal only when the **last** leaf merges; whole series (folder + `SERIES.md` + master `state.yaml` + recorded parent seed) leaves `open/` at once. Never delete a single leaf while its `SERIES.md` row survives.
- [ ] Keep the SWEEP as a backstop for legacy/unrecorded seeds; log PENDING/UNKNOWN as today.

### E. Vocabulary (lands last — still completion criteria)

- [ ] `init-issues` prose (both trees) names `issues/open/` as the active home. The prose need not emit a tracked empty `issues/open/` or a `.gitkeep` — the resolver's `mkdirSync(recursive)` self-creates it (Finding 7); naming it in the setup contract is the requirement.
- [ ] Refresh init payloads from the repo-owned `.scripts/` origin into both global trees via `refresh-init-issues-payload.ts`, then assert byte identity (the script lane's only drift guard; the four skills' prose has none — land it identically in both trees by hand).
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

Both planning consultant files hold substantive independent positions plus two rebuttal rounds; synthesis has resolved Fork A → A2 and Fork B → B1, recorded the `readConfig` do-not-route guardrail, the three-root vocabulary, the hard consolidate-then-flip sequencing, the placement-prose-ships-with-the-flip correction, and the completion-criteria-vs-landing-order framing; the brief names exact call sites, the single migration, and the repo-vs-global-skill-prose split. **Planning synthesis is complete; the issue awaits operator approval to advance to implementation planning (`I-draft`).**

## Addendum Log

- 2026-06-01 — Imported from `issues/relocate-issues-open.md`; created issue root and seeded canonical briefs; wrote Claude's independent planning position. State `P-draft`.
- 2026-06-01 — Planning synthesis. Both forks resolved with full consultant convergence: Fork A → A2 (centralized resolver, keep `config.issues_root: issues`), Fork B → B1 (`seed_path` on state). Encoded the `readConfig` do-not-route guardrail, three-root vocabulary, hard consolidate-then-flip sequencing, placement-prose-ships-with-the-flip correction, and completion-criteria-vs-landing-order framing (every named deliverable — repo code, all four skills' prose in both trees, doc rewrites — is a completion criterion; staging is verifiability-driven landing order). No new config key, sidecar, archive semantics, or partial series cleanup. State remains `P-synth` pending operator approval.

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
