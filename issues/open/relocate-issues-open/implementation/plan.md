# Implementation Brief — relocate-issues-open

Synthesized execution plan. Both implementation consultant files reached the same execution independently (Codex's five workstreams ≡ Claude's five steps) and both rebuttal rounds confirmed no directional fork — only emphasis and completeness. This brief merges them into one call-site-bound execution contract.

## Inherited Intent Snapshot

- **Requested change:** Relocate active issue/series folders under `issues/open/`, leaving only machinery at the `issues/` root, and delete each whole issue/series folder plus its originating flat seed on merge.
- **Execution outcome sought:** Machinery-only `issues/` root; `issues/open/` holds exactly the in-flight working set and empties as issues resolve; merged records survive in git history only.
- **Why this implementation matters now:** The `issue-state-refactor` series has integrated; its path logic and merge automation are fresh, making the single-point relocation and the delete-on-merge hook cheapest now.
- **Constraints and exclusions:** Deletion not archiving; whole-issue/series removal only, never partial leaves; no semantic change to phases, transition order, dual-consult planning, or worktree isolation; carried over from `planning/plan.md`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Synthesized planning decision resolving Fork A → A2 (centralized resolver) and Fork B → B1 (`seed_path` on state), plus operator approval to advance.

## Implementation Scope

- `issues/.scripts/lifecycle.ts`: add a centralized active-issue/series path resolver (`activeIssuesRoot`, `issueDir`, `seriesDir`); route every issue-**data** call site through it; build it identity-first, flip it once. Add optional `seed_path` to `IssueState`/`SeriesState`, preserved by every writer.
- `.claude/workflow/scripts/classify-merged-issue-roots.ts`: route its root scan (`collectIssueRootSignals`) and seed-path reporting (`gatherRootSeed`) through the same resolver.
- Repo-tracked docs naming issue paths: `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md` (Root Artifacts rows) → `issues/open/<slug>/`.
- Global skill prose (both trees, `~/.claude/skills/` and `~/.codex/skills/`): `consult-issue` materialization placement + seed-path capture; `seed-issue` seed placement; `merge-issue` cleanup; `init-issues` scaffolding vocabulary.
- One migration moving the active issue/series roots and flat seeds from `issues/` root into `issues/open/`, machinery left at root.

## Non-Goals

- No archiving / no `issues/closed/` mirror — deletion only.
- No change to lifecycle phases, transition order, dual-consult planning, the grill gate, or worktree isolation.
- No partial series-leaf deletion; no change to the `assertSeriesMatchesPhysical` invariant itself.
- No new config key (literal `open` inside the resolver — YAGNI on configurability).
- No reshaping of `seed-issue`'s bare-consumer-repo behavior (flat `issues/<slug>.md` when uninitialized stays).
- No change to `auditLiveSeries`'s structural series-matching contract, and no softening of `createdFor` to tolerate missing paths.
- No new live-issue read wired into any `framework:verify`-reachable script.

## Deliverables

Repo-tracked code/docs (this checkout's git can prove these):

1. `issues/.scripts/lifecycle.ts` — centralized resolver; all issue-data call sites routed; optional `seed_path` on state; `auditLiveSeries` determinism check relocated into `runSelfTest`; fixtures relocated to `issues/open/…`.
2. `.claude/workflow/scripts/classify-merged-issue-roots.ts` — scan + seed-path reporting routed through the imported resolver; self-tests relocated.
3. `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`, `.claude/docs/reference-index.md` — issue-path vocabulary updated to `issues/open/<slug>/`; verify-boundary wording covers `issues/open/` as the mutable live root.
4. Both `init-issues` payloads re-stamped from the repo-owned `.scripts/` origin via `refresh-init-issues-payload.ts`, byte-identity asserted.

Global skill prose (both trees; not version-controlled in this checkout):

5. `consult-issue` SKILL.md — materialize new issue/series folders under `issues/open/`; record originating `seed_path`.
6. `seed-issue` SKILL.md — `issues/open/<slug>.md` when `issues/config.yaml` is present; flat `issues/<slug>.md` when bare.
7. `merge-issue` SKILL.md — D-merge cleanup removes the whole folder **and** the recorded `seed_path`, bundled deterministically.
8. `init-issues` SKILL.md — name `issues/open/` as the active working-set home.

Migration:

9. One `git mv` migration moving the active roots and flat seeds into `issues/open/`, machinery left at root.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

1. **Live worktree path skew (highest-severity rollout risk).** `git worktree list` shows an active managed worktree `issues/worktrees/pr-prompt-intake` on branch `worktree-pr-prompt-intake`. The resolver flip is global to the module, so once `main` flips, any lifecycle op run from that worktree resolves `issues/open/…` while its own branch still has roots at `issues/<slug>/`. Mitigation: after the flip lands on `main`, rebase every live managed worktree branch onto migrated `main` (or run the equivalent in-worktree `git mv`) **before** any further lifecycle op there. Explicit rollout acceptance item, not an afterthought.
2. **Split-root materialization.** `createIssueState` writes only `state.yaml` + `mkdirSync(recursive)`; the six phase files are created by the LLM following `consult-issue` prose. If the resolver points at `issues/open/` while materialization prose still says `issues/<slug>/`, the next issue splits (`state.yaml` under `open/`, phase files under root). The flip and the placement prose must ship in the same change.
3. **Drift-assertion breakage if `seed_path` preservation is unconditional.** Writing `seed_path: undefined` for legacy states would change their on-disk bytes and trip the writers' re-read drift asserts (`lifecycle.ts:401`, `:424`, `:473`). Conditional-spread is mandatory; the "without `seed_path`" fixture is the regression guard.
4. **ENOENT on empty `open/`.** The active root is absent whenever the working set empties (git untracks empty dirs). `discoverSeriesStates` (`lifecycle.ts:366`) and `collectIssueRootSignals` (`classify-merged-issue-roots.ts:242`) `readdirSync` it unguarded. Existence guards must land in step 1, before the step-3 flip.
5. **`seed_path` lost in transitions.** Every writer must round-trip it, including the series approval transitions (`transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot`).
6. **Classifier silently scanning the old root.** Its scan and seed reporting need the same imported resolver as the lifecycle module, or the SWEEP keeps reading literal `issues/`.
7. **Cross-tree prose silent drift.** Four SKILL.md files in two trees have no byte-identity guard (only the `.scripts/` payload is guarded). Updating one tree but not the other splits future materialization. Land all four prose edits in lockstep and diff the two trees by hand.
8. **Verify-boundary regression.** Adding any live-issue read to a `framework:verify`-reachable script would violate the live-data ban (`.claude/docs/framework-overview.md:519`). Keep all new live reads inside `--audit-bridge` / `classify-merged-issue-roots.ts` (neither is in `package.json:43`); keep `--self-test` fixture-only.
9. **This issue moves its own folder during migration.** Finish all consult-artifact edits for `relocate-issues-open` before the physical move, then verify the final state under `issues/open/relocate-issues-open/`.

## Ordered Execution Structure

Hard consolidate-then-flip. Ordering is a **correctness** requirement, not hygiene: Finding 1 established the issue-data sites are inconsistently split (some hardcode `'issues'`, some honor `config.issues_root`), so a combined route-and-flip commit fuses "did re-routing preserve behavior?" with "did moving the semantics work?" and loses the bisect midpoint. Each step is one reviewable commit (step 3 is one commit set).

### Step 1 — Consolidate the resolver, route every site, prove zero behavior change

Add three pure helpers to `lifecycle.ts` returning **repo-relative** paths so they compose with both `path.join(execRoot, …)` and the existing `normalizeRepoPath` sites:

```ts
function activeIssuesRoot(config: IssuesConfig): string { return config.issues_root; }            // step 1: identity
function issueDir(config: IssuesConfig, slug: string): string { return path.join(activeIssuesRoot(config), slug); }
function seriesDir(config: IssuesConfig, series: string): string { return path.join(activeIssuesRoot(config), series); }
```

Route the issue-data sites; leave the guardrail sites alone.

- **The two standalone writers obtain `config` internally, not via a new parameter.** `createIssueState` (`:404`) and `writeIssuePhase` (`:393`) have live signatures `(execRoot, slug, …)` and the global skill prose calls them with fixed shapes (`createIssueState(execRoot, slug, created)`). They read config internally via the existing `readConfig(execRoot)` (`:222`) so signatures stay byte-stable; only `createIssueState` grows one **optional trailing** `seedPath?` for B1 (the one extension the prose contract tolerates). `createIssueState`: `const config = readConfig(execRoot); … path.join(execRoot, issueDir(config, slug), 'state.yaml')`; keep the `mkdirSync(recursive)` so the active dir self-creates (Finding 7). `writeIssuePhase`: same internal read + `issueDir`; update the error-label `artifactPath` (`:397`) to the resolver path so diagnostics stay truthful.
- `createSeriesState` (`:414`): read config internally for symmetry, keeping its `(execRoot, series, leaves, created)` contract stable; route through `seriesDir(config, series)`.
- The series functions that already thread `config` — `resolveSeriesLeafArtifact` (`:317`), `assertSeriesMatchesPhysical` (`:335`), `discoverSeriesStates` (`:366`), `findSeriesLeavesByPhase` (`:379`), `transitionSeriesLeaf` (`:428`), `advanceSeriesLeafForApprovalRoot` (`:451`): replace every `path.join(config.issues_root, …)` with `seriesDir(config, …)` / `activeIssuesRoot(config)`.
- `classify-merged-issue-roots.ts`: import the resolver from `lifecycle`; route `collectIssueRootSignals` scan dir (`:242`) and the `gatherRootSeed` seed-path label + series dir (`:222–223`, `:255`) through `activeIssuesRoot` / `seriesDir`.

**Guardrail — do not route (explicit contract line):** `readConfig` stays `path.join(execRoot, 'issues', 'config.yaml')` (`:223`); `scripts_dir` / `worktree_root` stay anchored at `issues/`. Routing config loading through the active root would hunt for `issues/open/config.yaml` and break activation/grounding for every global config-grounded lifecycle skill (`.claude/docs/llm-context.md:115`).

**Empty-active-root state modeling (lands in step 1, exercised in step 3):** an absent active root is the valid "no active issues" domain state the issue is designed to produce, **not** invalid input — so this is state modeling, not a banned defensive fallback. Guard the two `readdirSync` scan entry points so a missing active root yields the empty set:
- `discoverSeriesStates` (`:366–367`): `if (!fs.existsSync(issuesRoot)) return [];` before `readdirSync`.
- `collectIssueRootSignals` (`classify-merged-issue-roots.ts:242–243`): existence guard pointed at the active root.

**Coordinated `auditLiveSeries` de-pin (Finding 6) — coverage-preserving branch.** `auditLiveSeries` (`:608–613`) ends with `createdFor('issues/refactor-issues.md', execRoot)`; `createdFor`→`createdRepresentativePath` (`:104–107`) `fs.statSync`s the working-tree path, which throws once that seed is deleted by the in-flight `issue-state-refactor` cleanup. **Move the determinism smoke-check into `runSelfTest`** against a fixture-tracked path (not "remove it"), leaving `auditLiveSeries` to do only live structural series-matching. This removes the working-tree dependency, preserves first-add determinism coverage, honors the no-broaden-`createdFor` constraint, and changes no `auditLiveSeries` contract (Non-Goal).

**Prove green with zero behavior change:** because `activeIssuesRoot` is identity in step 1, `lifecycle.ts --self-test` and `classify-merged-issue-roots.ts --self-test` pass against the **unchanged** fixture layout. This is the bisect point proving re-routing introduced no semantic change before any path moves.

### Step 2 — `seed_path` on state (Fork B → B1)

- Extend `IssueState` (`:27`) and `SeriesState` (`:40`) with optional `seed_path?: string`. Leaf-level `SeriesLeafState` does **not** get it — a series originates from one parent seed.
- Parse optionally, reusing the existing optional-field idiom from `parseGrounding` (`:165`): `seed_path: record.seed_path === undefined ? undefined : asString(record.seed_path, \`${filePath}.seed_path\`)` in `parseIssueState` (`:153`) and `parseSeriesState` (`:176`).
- Preserve across **every** write, conditionally so old states stay byte-for-byte unchanged:
  - `writeIssuePhase` (`:399`): `{ slug, phase: to, created, ...(current.seed_path ? { seed_path: current.seed_path } : {}) }`; extend the drift assertion (`:401`) with `written.seed_path === current.seed_path`.
  - `seriesStateToYamlMap` (`:235`): emit `seed_path` only when present.
  - `transitionSeriesLeaf` (`:438`) and `advanceSeriesLeafForApprovalRoot` (`:463`): carry `seed_path: seriesState.seed_path` into the rebuilt `nextState`.
  - `createIssueState` / `createSeriesState`: optional trailing `seedPath?`, written only when supplied.
- Fixture coverage in `runSelfTest`: one state written/read **without** `seed_path` (proves the conditional omits the key) and one **with** it (proves round-trip + preservation across a transition).
- `consult-issue` materialization prose records the resolved originating seed path at creation (global-tree lane, step 3).

### Step 3 — Flip + migrate (one commit set; placement prose ships here)

- **Flip:** `activeIssuesRoot` body → `path.join(config.issues_root, 'open')`.
- **Relocate fixtures in the same commit:** update `createFixtureRepo` (`:566–595`) to write under `issues/open/sample/…` and `issues/open/series/…`, and update every hardcoded expected path in `runSelfTest` (`:653`, `:654`, `:662`, `:679`, etc.) and `addUntrackedSeriesSibling` (`:534–551`) to `issues/open/…`. Keep fixture-only — `--self-test` is the lane inside `framework:verify` (`package.json:43`) and must stay green and live-data-free (`.claude/docs/framework-overview.md:519`).
- **Live migration (`git mv`), machinery left at root.** Move the active roots and root seeds into `issues/open/`; `.scripts/`, `config.yaml`, `worktrees/` stay. Verify the live root listing at execution time and move exactly the active issue/series folders plus their flat `<slug>.md` seeds (folders with no standalone root seed are folder-only moves). Move `relocate-issues-open/` itself only after its consult-artifact edits are complete.
- **Placement/cleanup prose lands in the same change (both trees):** `consult-issue` Create/Import flows materialize under `issues/open/` and record `seed_path`; `seed-issue` places `issues/open/<slug>.md` when `issues/config.yaml` is present, flat `issues/<slug>.md` when bare; `merge-issue` cleanup wording. The script writes `state.yaml` under `open/`, but the LLM-followed prose creates the six phase files — both must agree in this commit or the next materialized issue splits across roots.

### Step 4 — Delete-on-merge (global-tree prose; reads repo-produced `seed_path`)

- `merge-issue` FINALIZE removes the whole folder (unchanged) **and** `git rm`s the recorded `seed_path` from `state.yaml`, bundled deterministically — not via the conservative SWEEP (`classify-merged-issue-roots.ts` `classifyRootSeed`, `:113`).
- Series: removal only when the **last** leaf merges; whole series (folder + `SERIES.md` + master `state.yaml` + recorded parent seed) leaves `open/` at once; never delete a leaf while its `SERIES.md` row survives (`assertSeriesMatchesPhysical`, `:334`).
- Keep the SWEEP as a legacy backstop for unrecorded seeds; log PENDING/UNKNOWN as today.

### Step 5 — Vocabulary (lands last; still completion criteria)

- `init-issues` SKILL.md prose (both trees) names `issues/open/` as the active home; it need not emit a tracked empty dir or `.gitkeep` (resolver self-creates, Finding 7).
- `bun run issues:refresh-init-payload` (`package.json:15` → `refresh-init-issues-payload.ts`) re-stamps the edited `lifecycle.ts` into **both** `init-issues` payloads with byte-identity assertion and runs the copied `--self-test`. The four SKILL.md prose files have **no** drift guard — land them identically in both trees by hand.
- Update repo docs naming issue paths: `.claude/docs/framework-overview.md` (line 519 region), `.claude/docs/llm-context.md:112`, `.claude/docs/reference-index.md` Root Artifacts rows → `issues/open/<slug>/`.
- Confirm `.gitignore` unchanged (only `issues/worktrees/`, which stays).

## Review Addendum

### Review - Codex

- Last review date: 2026-06-02
- Checked by agent: Codex
- Checker LLM: GPT-5-based Codex session
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check found no open required fixes. The prior global `init-issues` payload drift and `merge-issue` SWEEP wording findings remain resolved; repo and global verification lanes are green.

#### Fix Checklist
- [x] Prior finding resolved: restamp both global `init-issues` payload lifecycle scripts from the repo-owned `issues/.scripts/lifecycle.ts` origin.
  - [x] `C:\Users\ijura\.codex\skills\init-issues\payload\issues\.scripts\lifecycle.ts` hash matches `issues/.scripts/lifecycle.ts`.
  - [x] `C:\Users\ijura\.claude\skills\init-issues\payload\issues\.scripts\lifecycle.ts` hash matches `issues/.scripts/lifecycle.ts`.
  - [x] Copied payload self-tests pass after restamping.
- [x] Prior finding resolved: update both global `merge-issue` SKILL.md files so SWEEP series-container cleanup names `issues/open/<series>/`, not `issues/<series>/`.
  - [x] `C:\Users\ijura\.codex\skills\merge-issue\SKILL.md` no longer contains stale `issues/<series>/` cleanup wording.
  - [x] `C:\Users\ijura\.claude\skills\merge-issue\SKILL.md` no longer contains stale `issues/<series>/` cleanup wording.

### Review - Claude

- Last review date: 2026-06-02
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8 (claude-opus-4-8)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check confirms both prior required fixes hold and the repo lane is green again. `merge-issue` SWEEP now retires `issues/open/<series>/` at line 72 in both trees (byte-identical, no stale `issues/<series>/`); all three `lifecycle.ts` copies are byte-identical to origin (`1f5afe04…`, previously payloads `7896dc4f…`). lifecycle + classifier `--self-test`, `bun run hooks:typecheck` (exit 0), and `bun run framework:verify` (21 PASS) are green; migration layout intact (6 active folders + 4 flat seeds under `issues/open/`, only `config.yaml` + `.scripts/` at root). No open required-fix items remain in either reviewer subsection.

#### Fix Checklist
- [x] `merge-issue` SWEEP prose names a stale series-container retire path. Verified resolved: `~/.claude/skills/merge-issue/SKILL.md:72` and `~/.codex/skills/merge-issue/SKILL.md:72` both retire `issues/open/<series>/`, byte-identical, with no stale `issues/<series>/` remaining. (Independent convergence with Codex's fix #2.)
- [x] `init-issues` payload lifecycle scripts drift from the repo-owned branch origin. Verified resolved by hash: origin and both `~/.claude` / `~/.codex` payloads all `1f5afe04…` (previously payloads `7896dc4f…`). Owned in Codex's subsection (fix #1).

## Regression Checklist

### Step 1 — resolver + routing (zero behavior change)
- [ ] Add `activeIssuesRoot` (identity), `issueDir`, `seriesDir` to `lifecycle.ts`.
- [x] Route `createIssueState`, `writeIssuePhase` via internal `readConfig(execRoot)` + `issueDir`; update `writeIssuePhase` error label (`:397`).
- [x] Route `createSeriesState`, `resolveSeriesLeafArtifact`, `assertSeriesMatchesPhysical`, `discoverSeriesStates`, `findSeriesLeavesByPhase`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot` via `seriesDir`/`activeIssuesRoot`.
- [x] Route `classify-merged-issue-roots.ts` `collectIssueRootSignals` + `gatherRootSeed` via the imported resolver.
- [x] Guardrail line: `readConfig`, `scripts_dir`, `worktree_root` stay at `issues/`.
- [x] Add empty-active-root existence guards to `discoverSeriesStates` and `collectIssueRootSignals`.
- [x] Move the `createdFor` determinism check out of `auditLiveSeries` into `runSelfTest` against a fixture-tracked path; `auditLiveSeries` retains only live structural physical-matching.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` + `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` green against the **unchanged** fixture layout; `bun run hooks:typecheck` clean.

### Step 2 — `seed_path` (B1)
- [x] `seed_path?: string` on `IssueState` and `SeriesState`; parse optionally (reuse `parseGrounding` idiom).
- [x] Conditional-spread preservation in `writeIssuePhase`, `seriesStateToYamlMap`, `transitionSeriesLeaf`, `advanceSeriesLeafForApprovalRoot`; extend drift assertions (`:401`, `:424`, `:473`).
- [x] Optional trailing `seedPath` on `createIssueState` / `createSeriesState`.
- [x] Fixtures: state without `seed_path` (key omitted) and with `seed_path` (round-trip + preserved across a transition).
- [x] `consult-issue` records the originating seed path at materialization (global trees).

### Step 3 — flip + migrate
- [x] `activeIssuesRoot` → `path.join(config.issues_root, 'open')`.
- [x] Relocate `createFixtureRepo` + all hardcoded `runSelfTest`/`addUntrackedSeriesSibling` expected paths to `issues/open/…`; `--self-test` green.
- [x] `git mv` the active roots + root seeds into `issues/open/`; machinery left at root; `relocate-issues-open/` moved after its consult edits complete.
- [x] Ship `consult-issue` / `seed-issue` / `merge-issue` placement+cleanup prose in the same change (both trees).

### Step 4 — delete-on-merge (global trees)
- [x] `merge-issue` FINALIZE: folder removal + `git rm` of recorded `seed_path`, bundled; whole-series-only; SWEEP retained as backstop.

### Step 5 — vocabulary + payload
- [x] `init-issues` prose names `issues/open/` (both trees; no tracked empty dir/`.gitkeep`).
- [x] `bun run issues:refresh-init-payload` re-stamps both payloads (byte-identity asserted) + runs copied `--self-test`.
- [x] Update `framework-overview.md`, `llm-context.md:112`, `reference-index.md` Root Artifacts rows.
- [x] Confirm `.gitignore` unchanged.

### Verification + rollout
- [x] `bun run framework:verify` green (lifecycle `--self-test` lane stays fixture-only).
- [x] `bun issues/.scripts/lifecycle.ts --audit-bridge` green post-migration (de-pin holds; live series match).
- [x] `bun .claude/workflow/scripts/classify-merged-issue-roots.ts` (live) reads `issues/open/`.
- [ ] Manual: materialize a throwaway issue → lands entirely in `issues/open/`; simulate merge → folder + recorded seed removed; series → whole-series-only; bare repo → flat seed.
- [ ] Rebase live worktree branch(es) (`worktree-pr-prompt-intake`) onto migrated `main` before further lifecycle ops there.

## Rollout Notes

- **Worktree rebase is mandatory, not optional.** The module-global resolver flip means an un-rebased managed worktree resolves `issues/open/…` while its files still sit at the old root. After the flip lands on `main`, rebase `worktree-pr-prompt-intake` (and any other live managed worktree branch) onto migrated `main` before running any lifecycle op there.
- **Land step 3–5 prose across both trees in lockstep.** Only the `.scripts/` payload has a byte-identity drift guard; the four SKILL.md prose files do not. Diff `~/.claude/skills/` against `~/.codex/skills/` by hand after editing.
- **`relocate-issues-open` migrates last within step 3**, after its own consult artifacts are final, then verify it resolved correctly under `issues/open/relocate-issues-open/`.

## Done Means

Repo lane: the resolver is centralized and flipped to `issues/open/`, all issue-data call sites (both files) route through it, the do-not-route guardrail holds, empty-active-root guards are in place, `seed_path` round-trips conditionally through every writer, the `auditLiveSeries` determinism check lives in `runSelfTest`, fixtures are relocated, both `--self-test` lanes and `hooks:typecheck` and `framework:verify` are green, and the active roots + seeds are migrated with machinery left at root. Global lane: `consult-issue`/`seed-issue`/`merge-issue` placement+cleanup prose shipped with the flip and `init-issues` names `issues/open/`, identically in both trees, with delete-on-merge removing the whole folder plus the recorded seed. Docs updated. Live worktree(s) rebased. Manual materialize/merge/series/bare-repo checks pass.

This brief is the synthesized execution contract; the issue stays at `I-synth` until the operator approves it execution-ready (`I-ready`).

## Addendum Log

- 2026-06-01 — Placeholder implementation brief seeded during issue import. State `P-draft`.
- 2026-06-02 — Implementation synthesis. Both consultant files reached the same execution independently (Codex's five workstreams ≡ Claude's five steps) and both rebuttals confirmed no directional fork. Merged into this call-site-bound execution contract, folding in the five agreed completions: internal `readConfig` for the two standalone writers (only `createIssueState` grows an optional trailing `seedPath`); empty-active-root existence guards as a step-1 acceptance item; live-worktree rebase as a mandatory rollout item; the coverage-preserving `auditLiveSeries` de-pin (move into `runSelfTest`, not remove); and the verify-boundary proof from `package.json:43`. State remains `I-synth` pending operator approval to advance to `I-ready`.
- 2026-06-02 — Codex review by GPT-5 Codex (current session). Found one required fix: the Codex global `init-issues` payload lifecycle script is not byte-identical to the repo-owned lifecycle origin, while the Claude payload is. State observed as `I-ready`; merge readiness is not yet merge-ready.
- 2026-06-02 — Codex fixed the init payload drift found by QA. `bun run issues:refresh-init-payload` restamped both global payload trees; all six payload scripts are byte-identical to the repo-owned origin in both trees; both copied lifecycle self-tests pass.

- 2026-06-02 — Codex review by GPT-5-based Codex session. Found two required fixes: both global `init-issues` lifecycle payload copies drift from the repo-owned origin, and both global `merge-issue` SWEEP prose files still name stale `issues/<series>/` cleanup wording. State routed to `C-fix`; merge readiness is not yet merge-ready.
- 2026-06-02 — Claude contract review by Claude Opus 4.8 (claude-opus-4-8). Verified the repo lane green (lifecycle + classifier `--self-test`, `hooks:typecheck`, `framework:verify` all pass; migration layout correct). Independently found the `merge-issue` SWEEP stale `issues/<series>/` retire path (converges with Codex's fix #2) and independently confirmed the `init-issues` payload drift by hash (origin `1f5afe04…` vs both payloads `7896dc4f…`, Codex's fix #1). Reconciled the worktree issue state `C-ready -> C-fix` to match the composed target and the main checkout, which a concurrent Codex pass had already set to `C-fix`. Merge readiness: not yet merge-ready.
- 2026-06-02 — Codex QA repair verification. Confirmed both global `init-issues` payload trees match the repo-owned six-script origin, both copied lifecycle self-tests pass, both global `merge-issue` skills use `issues/open/<series>/` with no stale `issues/<series>/` matches, and merge recipe coverage plus lifecycle/classifier self-tests are green. Marked the verified Codex and Claude review checklist items complete; lifecycle state unchanged for the parent pass.
- 2026-06-02 — Claude re-check by Claude Opus 4.8 (claude-opus-4-8). Independently re-verified both prior required fixes now hold: `merge-issue` SWEEP retires `issues/open/<series>/` at line 72 in both trees (byte-identical, no stale `issues/<series>/`), and all three `lifecycle.ts` copies hash to `1f5afe04…` (origin + both payloads; previously payloads `7896dc4f…`). Repo lane re-confirmed green (lifecycle + classifier `--self-test`, `hooks:typecheck` exit 0, `framework:verify` 21 PASS); migration layout intact. Both reviewer subsections now carry zero open required-fix items; composed verdict is merge-ready, holding at `C-ready` awaiting operator approval. No transition written — `C-ready -> C-ready` is a no-write hold.
- 2026-06-02 — Operator approved merge at merge-ready. Advanced `relocate-issues-open` `C-ready -> D-merge` via `writeIssuePhase` in both the active worktree (committed; `seed_path` preserved; branch ahead of `main`) and the main checkout (committed `56707046`, no `seed_path` as main is pre-migration — the synced field is the phase). Terminal approval gate set; `merge-issue` performs the actual merge + cleanup. Concurrent sibling-issue merges (`merge-residue-sweep`, `phase-transition-checkpoint`, `stale-state-read`) advanced `main` meanwhile, so the worktree branch is behind `main` and `merge-issue` will rebase/merge it.
- 2026-06-02 — Codex re-check by GPT-5-based Codex session. Re-verified both prior required fixes remain resolved: both global `init-issues` payload trees match the repo-owned six-script origin, both copied lifecycle self-tests pass, both global `merge-issue` skills use `issues/open/<series>/` with no stale `issues/<series>/` matches, and lifecycle/classifier/docs/typecheck/audit/framework verification lanes are green. Composed verdict is merge-ready, holding at `C-ready` awaiting operator approval. No transition written — `C-ready -> C-ready` is a no-write hold.
- 2026-06-02 — `merge-issue` run **blocked at NORMALIZE**; issue held at `D-merge`, branch `worktree-relocate-issues-open` kept (tip `4359ff68`), no merge performed, no broadcast. The required rebase of the branch onto `main` (`8d14e4e9`) failed with non-auto-resolvable conflicts of three classes: (1) **SHARED-LOGIC** content conflicts on `issues/.scripts/lifecycle.ts` and `.claude/workflow/scripts/classify-merged-issue-roots.ts` — `main` independently rewrote both since the branch forked at `0142f751` (the now-merged `merge-residue-sweep` classifier rewrite plus a `lifecycle.ts` edit) while this branch rewrote the same functions to route through the relocate resolver; (2) **rename/delete** on the four issue folders `main` already merged-and-removed (`check-verdict-ownership`, `merge-residue-sweep`, `phase-transition-checkpoint`, `stale-state-read`), which this branch's `ea0884bd` migration moves into `issues/open/`; (3) **rename/rename + modify/delete** on the issue's own seed/plan (`issues/relocate-issues-open.md`, `issues/relocate-issues-open/implementation/plan.md`). `main` also added a new root seed `issues/merge-foreign-tolerance.md` after the fork, outside this branch's migration scope. The rebase was a reversible probe and was aborted cleanly (branch restored to `4359ff68`, tree clean). **Rework (route to `C-fix`):** rebase onto current `main`, drop the four already-merged folder moves, re-apply the relocate resolver routing on top of `main`'s rewritten `classify-merged-issue-roots.ts` / `lifecycle.ts`, fold `issues/merge-foreign-tolerance.md` into the `issues/open/` migration, resolve the `relocate-issues-open.md` seed rename, then re-run `merge-issue`.
- 2026-06-02 — **Branch reconciled with `main` (supersedes the merge-blocked entry above).** Per operator direction, merged `main` (`8d14e4e9`) **into** the worktree branch (`--no-ff`) rather than rebasing, so the branch now contains all of `main` and a later `merge-issue` is a clean fast-forward. Conflicts resolved by class: (1) **SHARED-LOGIC** — `lifecycle.ts` reduced to a one-token union (`main`'s only change was adding `export` to `discoverSeriesStates`; the branch's relocate-routed body was kept) and `classify-merged-issue-roots.ts` rebuilt on `main`'s merge-residue-sweep rewrite with the relocate routing re-applied (`activeIssuesRoot`/`seriesDir` imports, `gatherRootSeed` `config` param + local `rootDir` rename to avoid the `seriesDir` name collision, `collectIssueRootSignals`/`gatherSeriesContainer`/`seriesLeafArtifactsByPhase` routed to `issues/open/`, self-test paths restamped). (2) **rename/delete** — the four already-merged folders (`check-verdict-ownership`, `merge-residue-sweep`, `phase-transition-checkpoint`, `stale-state-read`) and their flat seeds dropped from `issues/open/` (merged-and-removed on `main`, not resurrected). (3) **rename/rename + modify/delete** — the issue seed kept at the recorded `seed_path` `issues/open/relocate-issues-open.md` and `main`'s into-folder copy dropped; old-path `issues/relocate-issues-open/` removed. `reference-index.md` auto-unioned both sides' rows. The new post-fork seed was folded into the migration at `issues/open/merge-foreign-tolerance.md`, matching the placement its own Doc/Code Tensions note specifies once relocate lands. Verification green: lifecycle + classifier `--self-test` ok, `hooks:typecheck` exit 0. Issue stays `D-merge`; branch is ready for a clean `merge-issue` into `main`.

## Framework Anchors

### Skills

- `~/.claude/skills/consult-issue/SKILL.md` — materialization placement + seed-path capture (active skill this turn).
- `~/.claude/skills/merge-issue/SKILL.md` — D-merge FINALIZE folder removal + SWEEP; the delete-on-merge hook.
- `~/.claude/skills/seed-issue/SKILL.md` — seed placement / config-presence activation.
- `~/.claude/skills/init-issues/SKILL.md` — scaffold workflow; payload stamp rules.

### Documentation

- `.claude/docs/framework-overview.md` — `framework:verify` live-issue-data boundary (line 519), re-read this turn.
- `.claude/docs/llm-context.md` — issue-lifecycle vocabulary (line 112) and config-grounded global-skill contract (line 115), re-read this turn.
- `.claude/docs/reference-index.md` — grounding index; Root Artifacts rows updated by this issue, re-read this turn.

### Workflow

- None read this turn beyond the scripts below.

### Principles

- None consulted this turn.

### Root Artifacts

- `issues/.scripts/lifecycle.ts` — durable lifecycle law; path construction + state writers + invariants.
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — merged-residue SWEEP classifier.
- `.claude/workflow/scripts/refresh-init-issues-payload.ts` — repo-origin → both-global-trees payload mirror.
- `issues/config.yaml` — issues subsystem configuration (`issues_root`, machinery roots, grounding).

## Doc/Code Tensions

- **Resolved: `merge-issue` SWEEP prose now names `issues/open/<series>/`** for active series containers in both global skill copies (`~/.claude/skills/merge-issue/SKILL.md:72`, `~/.codex/skills/merge-issue/SKILL.md:72`); no stale `issues/<series>/` cleanup wording remains.
- **`auditLiveSeries` pins `issues/refactor-issues.md`** while that seed is staged for deletion and `createdFor` stats the working-tree path (`lifecycle.ts:613`, `:107`). Adjacent in-flight breakage carried from planning; the execution plan resolves it by moving the determinism check into `runSelfTest` against a fixture-tracked path, without softening `createdFor` or changing `auditLiveSeries`'s structural contract.
- No new doc/code tension observed during the implementation grounding pass: the verify-boundary contract (`.claude/docs/framework-overview.md:519`) is honored by `package.json:43` running only the fixture-only `--self-test` lane, and the config-grounded contract (`.claude/docs/llm-context.md:115`) is honored by keeping `readConfig` pinned at `issues/config.yaml`.
