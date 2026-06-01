# Planning Brief — merge-residue-sweep

## User Intent Snapshot

- **Requested change:** Make the merge-time residue sweep both **complete** (retire a finished series' container, not only its leaves) and **sound** (its residue classifier must never false-negative a genuinely-merged root).
- **Outcome sought:** A completed multi-leaf series leaves zero `issues/<series>/` residue; the classifier returns `merged` for any root that is branch-gone/ancestor-of-`HEAD` with no live worktree ahead, even when the issue intentionally relocated, renamed, or removed paths it once declared as deliverables.
- **Why this matters now:** Surfaced on a clean `merge-issue` run that finished the final leaf of a multi-leaf series: every leaf folder was removed but the series container (`SERIES.md` + `state.yaml`) survived as dead residue, and three relocate/retire leaves (`write-cutover-unify`, `migrate-and-retire`, `worktree-relocate-automate`) were misclassified `pending`. The sweep silently under-deleted against its stated contract of deleting only — and all — provably merged residue.
- **Constraints and exclusions:** No new lifecycle state; no `State` column reintroduced into `SERIES.md` (stays a stateless locator). The false-negative fix must not become a false positive — `pending` is preserved for the genuine case (a live worktree ahead of `main`). Both-trees skill edits land in place; never copy one tree over the other. Framework-owned surfaces only; no consumer-app remediation.
- **Decision trigger:** Both consultant planning positions plus both rebuttal addendums exist, the planning forks are resolved, and the operator approves moving to implementation planning.

## Observed Symptom

Two defects surfaced on one `merge-issue` run after the final leaf of a multi-leaf series merged and every leaf was `D-merge`:

1. **Orphaned series container.** Every leaf folder was removed, but the series container `issues/<series>/` survived holding only `SERIES.md` + `state.yaml`. The `SERIES.md` locator rows now point at leaf folders that no longer exist, and `state.yaml` records `D-merge` for leaves whose folders are gone.
2. **Residue-classifier false negatives.** The residue classifier marked three genuinely-merged leaves (`write-cutover-unify`, `migrate-and-retire`, `worktree-relocate-automate`) as `pending` with signal `deliverables-not-in-head`, even though each was `D-merge` with its code on `main` and its branch gone or an ancestor of `HEAD`.

## Expected Behavior

1. When a series' final leaf merges and every leaf is terminal (`D-merge`) with no live worktree ahead, `merge-issue` retires the whole series container (`SERIES.md` + `state.yaml`), under the same conservative stop-and-report-rather-than-guess guard it already applies to leaf residue.
2. The residue classifier enumerates the series container itself as a removable root, returning `merged` only when all leaves are terminal/merged and no leaf folders or live worktrees remain.
3. The classifier's deliverable detection is sound: a genuinely-merged root never classifies as `pending`/`unknown`. A path that the issue itself deliberately relocated, renamed, or removed must not count as evidence that the issue is unmerged.

## Violated Framework Intent

- **`SERIES.md` is a stateless locator table** (`Order | Mode | Leaf | File`), per the Issue Lifecycle Vocabulary (`.claude/docs/llm-context.md`). An orphaned `SERIES.md` whose `File` rows point at deleted folders is a broken locator — it locates nothing.
- **The residue classifier exists "so the merge residue sweep deletes only provably merged residue"** (`.claude/docs/reference-index.md`). A false negative inverts that promise: provably-merged residue is classified not-merged and is therefore never swept. The sweep silently under-deletes.
- **Lifecycle phase is the authoritative value in `state.yaml`** (`.claude/docs/llm-context.md`). Leaving a `state.yaml` that records `D-merge` for folders that no longer exist keeps dead authoritative state on disk, so current state diverges from reality.

## Why This Is Framework-Owned

Every affected surface is framework-owned and fixable with no consumer-app internals: the `merge-issue` skill prose in both global trees (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`) and the repo-local Tamdoma-only helper that classifies merge residue (`.claude/workflow/scripts/classify-merged-issue-roots.ts`). The defect reproduces from framework lifecycle mechanics alone — no consumer project participates.

## Broken Systemic Contract

The merge-time residue sweep must be **complete** and **sound**:

- **Complete:** it must treat the series container as a first-class removable root, not only leaf roots and seed files, so a finished series leaves no dead `SERIES.md`/`state.yaml` behind.
- **Sound:** its residue classifier must never produce a false negative — a root that is genuinely merged (branch gone or ancestor of `HEAD`, no live worktree ahead, work present in `HEAD`) must classify as `merged` regardless of whether the issue intentionally relocated, renamed, or removed paths it once declared as deliverables.

## Scope

- **Workstream A — classifier soundness + series-container enumeration** (`.claude/workflow/scripts/classify-merged-issue-roots.ts`, single repo-local copy).
- **Workstream B — `merge-issue` series-container retirement step** in the FINALIZE/SWEEP region of `## Merge Workflow` plus `## Edge Cases And References`, edited in place in both global trees with agent-name divergence preserved.
- **Reference index reconciliation** (`.claude/docs/reference-index.md`): the classifier row states its behavior; reconcile only if the contract surface changes. Drift is handled at merge time by the existing reference-index audit, so a body edit here is optional and only if the row's wording goes stale.

## Non-Goals

- No change to any other lifecycle transition's approval semantics.
- No change to the eight phases or their order.
- No change to the executable transition law in `issues/.scripts/lifecycle.ts`.
- No consumer-app artifact touched.
- No `State` column reintroduced into `SERIES.md`.
- No new lifecycle state value.

## Deliverables

1. Hardened `.claude/workflow/scripts/classify-merged-issue-roots.ts`:
   - merge-evidence-primary deliverable handling so a branch-gone/ancestor root with no live worktree ahead classifies `merged` even when declared deliverable paths are absent from `HEAD`;
   - series-container enumeration as a first-class removable root (phase-based, independent of a name-matched parent seed `.md`);
   - extended `--self-test` covering the false-negative regression, the finished-series-container `merged` case, and the in-flight-series-container `pending` case.
2. Edited `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` (in place, agent-name divergence preserved): a terminal series-container retirement step in FINALIZE/SWEEP, committed as `chore(<series>): retire merged series container` under the existing stop-and-report-rather-than-guess guard.
3. Reconciled `.claude/docs/reference-index.md` classifier row only if the contract surface wording changes.

## Inputs Reviewed

- Imported seed report: `issues/merge-residue-sweep.md` (this issue's pre-planning source material).
- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — live residue classifier (both defects confirmed in source; see Findings).
- `issues/.scripts/lifecycle.ts` — `findSeriesLeavesByPhase`, `discoverSeriesStates`, `parseSeriesState`, `createIssueState`; the executable transition law and series-state discovery the classifier depends on.
- `~/.claude/skills/merge-issue/SKILL.md` (byte-identical to the codex tree this run) — `## Merge Workflow` FINALIZE (step 4) and SWEEP (step 5); `## Edge Cases And References`.
- `.claude/docs/reference-index.md` — classifier row (line 236) and the lifecycle-authority split (line 325).
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary (`SERIES.md` stateless locator; lifecycle phase authoritative in `state.yaml`).

## Findings

1. **False-negative root cause (confirmed in source).** `classifyIssueRoot` (`classify-merged-issue-roots.ts:99-111`) returns `pending` whenever `!input.deliverablesPresentInHead` (`:107`), regardless of branch ancestry. `deliverablesPresentInHead` (`:175-178`) extracts backtick-quoted path tokens from the plan's `## Deliverables` section and requires `paths.every(...exists at HEAD)`. A relocate/migrate/retire leaf that deliberately moves or deletes a declared path fails "all present at HEAD" and is downgraded — exactly the live false negative.
2. **Series-container blindness (confirmed in source).** In `collectIssueRootSignals` (`:248-257`), the discovery loop only acts on `decision.kind === 'root-seed'`; the `'series-candidate'` directory decision (`classifyIssueRootEntry:143`) is computed and dropped. A series-container directory holding `state.yaml` + `SERIES.md` is never enumerated as a removable root.
3. **Series removal is seed-coupled and structural.** The only series-removal path is `gatherRootSeed`/`classifyRootSeed` (`:113-134`, `:222-239`): it requires a parent seed `.md` whose slug name-matches `issues/<slug>/`, and decides `anyLeafNonTerminal` by a structural `fs.readdirSync(...).some(entry => entry.isDirectory())` ("any subdirectory exists") rather than reading leaf lifecycle phase. A finished series whose parent seed was already swept, or whose container has no name-matched seed, is never offered for deletion; and a container with a stray empty subdirectory would read non-terminal even when all leaves are `D-merge`.
4. **Leaf enumeration already exists and is phase-aware.** `collectIssueRootSignals` already calls `findSeriesLeavesByPhase(execRoot, config, 'D-merge')` (`:258`) to enumerate terminal leaves. The series-container enumerator can reuse `discoverSeriesStates`/`parseSeriesState` from `lifecycle.ts` to read each leaf's phase directly — no new discovery primitive is needed.
5. **Both global trees are currently byte-identical** in `SKILL.md` (diff this run is empty). The "agent-name divergence" constraint is still binding: edit each tree in place and confirm per-tree target-diff parity on the edited blocks rather than copying one over the other (which would clobber any future divergence).
6. **SWEEP is the host integration point.** `## Merge Workflow` step 5 already runs `classify-merged-issue-roots.ts` and deletes only `MERGED` roots in one attributed commit under a stop-and-report guard. The retirement step is an extension of this existing step using the same guard and commit discipline, not a parallel path.

## Judge Synthesis

Both independent consultant positions, both owned rebuttal addendums, and the operator-authorized rebuttal-of-rebuttal round converge on every load-bearing decision. The four forks resolve on repo evidence with no user choice outstanding.

- **Fork 1 — deliverable-presence becomes corroborating-only (resolved).** In `classifyIssueRoot`, drop `&& deliverablesPresentInHead` from the `merged` condition (`:104`) and drop `|| !deliverablesPresentInHead` from the `pending` condition (`:107`), so merge-evidence (branch gone/ancestor + no live worktree ahead) is primary and `pending` is reserved for a live worktree ahead. The rejected alternative — a plan-text "exempt relocated/renamed/removed paths" move parser — re-derives via brittle parsing what merge-evidence already proves and adds a new false-negative surface; both consultants reject it.
- **Fork 2 — enumerate the container via `discoverSeriesStates`/`parseSeriesState`, never `findSeriesLeavesByPhase` (resolved).** The container verdict reads each leaf's phase through the parse-only lifecycle primitives. `findSeriesLeavesByPhase` is disqualified: it runs `assertSeriesMatchesPhysical`, which throws `Series materialized leaves mismatch` on a finished container whose leaf folders are intentionally gone — exactly the state the verdict must classify `merged`.
- **Fork 3 — add a dedicated `classifySeriesContainer` and retire the seed-coupled series branch in the same diff (resolved).** Add a third pure verdict function `classifySeriesContainer(signals)` mirroring the existing two, fed by `gatherSeriesContainer`; then retire the `seriesParent` branch of `classifyRootSeed`/`RootSeedSignals` so exactly one series-verdict path remains. Codex framed retirement as conditional ("preferred only if it stays a contained, covered cleanup"); the call graph shows the condition is met. The change is contained — the `seriesParent`/`anyLeafNonTerminal` fields, the `if (input.seriesParent)` branch (`:114-120`), its `gatherRootSeed` computation (`:224-226`,`:233-234`), and one self-test (`seriesKeep`, `:319-320`) — and it is necessary: the parent seed `.md` is left on disk by design, the seed-coupled branch fires only via `gatherRootSeed` on that name-matched seed (`:140-141`,`:224`,`:254-255`), so once the `series-candidate` path lands a live series would be classified twice. The dormant-branch fallback survives only as an escape hatch if implementation uncovers a standalone caller the call graph does not show.
- **Fork 4 — the genuine `unknown` is preserved (resolved).** After the demotion, a branch present-and-not-ancestor with no live worktree ahead still falls through to `unknown` (`:110`) regardless of deliverable presence — the correct stop-and-report verdict for a state that proves neither merge nor non-merge. A `--self-test` pins it.
- **Residual-leaf detection is a plain container directory scan, not `collectPhysicalArtifacts` (resolved).** That helper throws `Stray prefixed migration artifact` on a leftover leaf folder, but a residual leaf folder is the signal that should yield `pending`, not an exception; `gatherSeriesContainer` scans for residual leaf subfolders directly, kept distinct from the phase read.

## Detailed Checklist

### Workstream A — classifier soundness (`.claude/workflow/scripts/classify-merged-issue-roots.ts`)

- [ ] Demote deliverable-presence to corroborating-only in `classifyIssueRoot`: a branch-gone/ancestor root with no live worktree ahead classifies `merged` regardless of `deliverablesPresentInHead`; keep `pending` only for a live worktree ahead of `main`.
- [ ] Preserve the genuine `unknown` verdict for a present-but-unmerged branch with no live worktree ahead.
- [ ] Decide and document the role of `deliverablesPresentInHead` once demoted (positive corroboration only; never a downgrade trigger). Reconcile `IssueRootSignals.deliverablesPresentInHead` and the `deliverables-in-head` / `deliverables-not-in-head` signal labels with the new role.
- [ ] Reconcile the `deliverables.paths.length === 0 -> unknown` early-return in `gatherIssueRoot` (`:198-209`) with the demotion so an unparseable-deliverables genuinely-merged root is not stranded `unknown`.
- [ ] Add a dedicated `classifySeriesContainer(signals)` pure verdict function (explicit signals struct → `RootVerdict`) mirroring `classifyIssueRoot`/`classifyRootSeed`, fed by a `gatherSeriesContainer` gatherer.
- [ ] Enumerate the series container as a first-class removable root: act on the `'series-candidate'` directory decision in `collectIssueRootSignals`, reading each container's leaf phases via `discoverSeriesStates`/`parseSeriesState` from `lifecycle.ts`. Do not route the container verdict through `findSeriesLeavesByPhase` — it runs `assertSeriesMatchesPhysical`, which throws `Series materialized leaves mismatch` on a finished container whose leaf folders are gone.
- [ ] Detect residual leaf folders with a plain container directory scan in `gatherSeriesContainer`, kept distinct from the phase read. Do not reuse `collectPhysicalArtifacts` — it throws `Stray prefixed migration artifact` on a leftover leaf folder, but a residual leaf folder must yield `pending`, not an exception.
- [ ] Make the container verdict phase-based and seed-independent: `merged` only when all leaves are terminal/merged AND no leaf subfolders remain AND no live worktree is ahead; `pending` when a leaf folder is present or a live worktree is ahead.
- [ ] Retire the `classifyRootSeed` series-parent branch in the same diff: remove the `seriesParent`/`anyLeafNonTerminal` fields from `RootSeedSignals`, the `if (input.seriesParent)` branch of `classifyRootSeed`, and their `gatherRootSeed` computation, so exactly one series-verdict path remains and a live series is not classified twice; migrate the `seriesKeep` self-test onto the `classifySeriesContainer` in-flight case. Keep the branch dormant only as an escape hatch if implementation uncovers a standalone caller the call graph does not show.
- [ ] Keep root-seed and leaf-root classification behavior intact for non-series roots.
- [ ] Extend `--self-test`:
  - [ ] a merged leaf whose declared deliverable was intentionally removed classifies `merged` (false-negative regression guard);
  - [ ] a finished series container (all leaves terminal, leaf folders gone) classifies `merged`;
  - [ ] an in-flight series container (a leaf folder present, or a live worktree ahead) classifies `pending`;
  - [ ] the genuine `pending` (live worktree ahead) and `unknown` (present-but-unmerged branch) cases still hold.
- [ ] Run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` and `bun run hooks:typecheck`.

### Workstream B — `merge-issue` series-container retirement (both trees, in place)

- [ ] In FINALIZE/SWEEP (`## Merge Workflow` step 5 region), add a terminal series-container retirement step: once the final leaf of a series is merged and the classifier reports the series container `merged`, retire the container (`SERIES.md` + `state.yaml`) in one attributed `chore(<series>): retire merged series container` commit, under the existing stop-and-report-rather-than-guess guard.
- [ ] Keep and log the container untouched if any leaf is non-terminal or any live worktree is ahead.
- [ ] Reconcile `## Edge Cases And References` if the retirement step needs a referenced failure/partial rule.
- [ ] Edit `~/.claude/skills/merge-issue/SKILL.md` in place.
- [ ] Edit `~/.codex/skills/merge-issue/SKILL.md` in place.
- [ ] Confirm per-tree target-diff parity on the edited blocks; never copy one tree over the other; preserve any agent-name divergence.

### Reference index

- [ ] Re-read the classifier row (`.claude/docs/reference-index.md:236`); update its wording only if the contract surface changed; otherwise leave it (drift is caught by the merge-time audit).

### Ordering

- [ ] Land Workstream A with or before Workstream B. The retirement step's safety guard depends on the classifier no longer false-negativing: a stale classifier would refuse to retire a complete series (exactly the live case where three relocate/retire leaves read `pending`).

## Acceptance Criteria

- A completed multi-leaf series leaves no `issues/<series>/` residue: `SERIES.md` and `state.yaml` are retired once all leaves are `D-merge` and no live worktree is ahead.
- The classifier never returns `pending`/`unknown` for a genuinely-merged root: branch gone/ancestor + no live worktree ahead ⇒ `merged`, even when declared deliverable paths were intentionally relocated/renamed/removed; `--self-test` covers the regression.
- The classifier classifies the series container directly (`merged` only when all leaves terminal/merged and no leaf folders/worktrees remain); `--self-test` covers both the finished and in-flight cases.
- `merge-issue` retires the series container in its own attributed commit, under the conservative guard; both trees are behavior-equivalent on the edited blocks (agent-name divergence preserved).
- No change to any other transition's semantics, the eight phases/order, or the executable transition law.

## Constraints And Exclusions

- No new lifecycle state; no `State` column reintroduced into `SERIES.md` (it stays a stateless locator).
- The false-negative fix must not become a false positive: do not weaken the `pending` verdict for the genuine case (a live worktree ahead of `main`).
- Both-trees skill edits in place; never copy one tree over the other (it would clobber the agent-name lines).
- Framework-owned only; no consumer-app remediation in scope.
- Complexity posture: prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Done Means

- Both planning consultant files (`planning/claude.md`, `planning/codex.md`) carry substantive independent positions plus substantive rebuttal addendums.
- The four decision forks are resolved (or escalated to the operator with a clear choice), `## Decision` is finalized, and the operator approves moving to implementation planning.

## Decision

**Synthesized direction (awaiting operator approval to start implementation planning).** Fix both defects in `.claude/workflow/scripts/classify-merged-issue-roots.ts` inside its existing pure-verdict-function + impure-gatherer shape, and add one terminal series-container retirement step to `merge-issue` in both global trees.

- **Workstream A (soundness + completeness).** Demote deliverable-presence to corroborating-only in `classifyIssueRoot` and fold the `gatherIssueRoot` `paths.length === 0 -> unknown` early-return into the merge-evidence-primary logic; add `classifySeriesContainer` + `gatherSeriesContainer` that read leaf phases via `discoverSeriesStates`/`parseSeriesState` and detect residual leaf folders with a plain directory scan; act on the `series-candidate` decision in `collectIssueRootSignals`; retire the `classifyRootSeed` series-parent branch and migrate the `seriesKeep` self-test onto the container cases; extend `--self-test`.
- **Workstream B (retirement step).** Add the `chore(<series>): retire merged series container` step to FINALIZE/SWEEP under the existing stop-and-report-rather-than-guess guard, edited in place in both global trees with agent-name divergence preserved.
- **Ordering.** Workstream A lands with or before Workstream B; a stale classifier would refuse to retire exactly the complete series in the live report.
- **Reference index.** The demotion makes the classifier row's "HEAD-tree deliverable presence" wording stale and the row gains the series container as a classified root shape; reconcile the row's wording during implementation, with the merge-time reference-index audit as the backstop.

Residual risks (carried to implementation, none blocking):

- **False-positive regression** if the demotion is written loosely — mitigated by gating `merged` strictly on `branchMergedOrGone && !liveAheadWorktree`, binding `pending` to a live worktree ahead, and pinning a live-worktree-ahead-with-deliverables-absent `pending` self-test.
- **Both-trees drift** — mitigated by a per-tree target-diff on the edited block; never cross-copy.

No planning fork remains open. The phase awaits operator approval to begin implementation planning.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` (+ `~/.codex/skills/merge-issue/SKILL.md`) — FINALIZE/SWEEP steps of `## Merge Workflow` that own merge-time residue cleanup; the surface gaining a series-container retirement step.

### Documentation

- `.claude/docs/reference-index.md` — classifier row ("deletes only provably merged residue", line 236) and the lifecycle-authority split (line 325).
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary: `SERIES.md` as a stateless locator table; lifecycle phase authoritative in `state.yaml`.

### Workflow

- None read this turn.

### Principles

- None read this turn.

### Root Artifacts

- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — the residue classifier carrying both defects.
- `issues/.scripts/lifecycle.ts` — `findSeriesLeavesByPhase`, `discoverSeriesStates`, `parseSeriesState`; the executable series-state discovery the classifier reuses.

## Doc/Code Tensions

- **Reference index vs. classifier.** `.claude/docs/reference-index.md:236` states the classifier exists "so the merge residue sweep deletes only provably merged residue." The live classifier under-delivers on *only … provably merged*: it false-negatives on relocate/retire roots (provably merged → classified not-merged via `classifyIssueRoot:107`) and is blind to series containers (the `'series-candidate'` decision is dropped in `collectIssueRootSignals:248-257`). The doc claims a soundness/completeness the live surface does not honor.
- **Lifecycle vocabulary vs. merge flow.** `.claude/docs/llm-context.md:113` defines `SERIES.md` as a stateless locator table; the live `merge-issue` flow leaves it behind pointing at deleted leaves, so the on-disk locator contradicts the doc's locator contract.
- **Reference-index row wording post-fix.** `.claude/docs/reference-index.md:236` lists the verdict inputs as "branch ancestry, live-worktree, and HEAD-tree deliverable presence." After Fork 1 demotes deliverable presence to corroborating-only, and after the series container becomes a classified root shape, this wording teaches a stale rule on both counts; reconcile the row during implementation, with the merge-time reference-index audit as the backstop.

## Addendum Log

- Imported from seed report `issues/merge-residue-sweep.md` and seeded into the canonical planning brief; issue root materialized at `P-draft`.
- Planning synthesis: judged both independent positions plus both rebuttal addendums and the operator-authorized rebuttal-of-rebuttal round against the live classifier (`classify-merged-issue-roots.ts:99-263`), `lifecycle.ts`, and the grounding docs (`.claude/docs/reference-index.md:236`, `.claude/docs/llm-context.md:112-113`). All four forks resolved on repo evidence with no user choice outstanding; `## Decision` finalized. State held at `P-synth` pending operator approval to start implementation planning.
