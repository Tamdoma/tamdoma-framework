# Implementation Brief — merge-residue-sweep

## Inherited Intent Snapshot

- **Requested change:** Make the merge-time residue sweep complete (retire a finished series' container) and sound (classifier never false-negatives a genuinely-merged root).
- **Execution outcome sought:** A finished multi-leaf series leaves zero `issues/<series>/` residue; the classifier returns `merged` for branch-gone/ancestor roots with no live worktree ahead even when declared deliverables were relocated/renamed/removed.
- **Why this implementation matters now:** A live `merge-issue` run left an orphaned series container and false-negatived three relocate/retire leaves, violating the classifier's "delete only — and all — provably merged residue" contract.
- **Constraints and exclusions:** No new lifecycle state; no `State` column in `SERIES.md`; no false positive (preserve `pending` for a live worktree ahead); both-trees edits in place with agent-name divergence preserved; framework-owned only.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning is approved and this implementation plan is synthesized; operator marks the issue execution-ready (`I-ready`).

## Implementation Scope

Three framework-owned surfaces, no parallel paths introduced:

- **Workstream A — classifier soundness + series-container enumeration:** five ordered edits to `.claude/workflow/scripts/classify-merged-issue-roots.ts`, plus one `export` keyword in `issues/.scripts/lifecycle.ts`. All edits land inside the file's existing pure-verdict-function + impure-gatherer shape.
- **Workstream B — series-container retirement step:** the FINALIZE/SWEEP region of `## Merge Workflow` in both global trees (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`), edited in place.
- **Reference index reconciliation:** the classifier row (`.claude/docs/reference-index.md:236`).

## Non-Goals

- No change to any other lifecycle transition's approval semantics, to the eight phases or their order, or to the executable transition law in `issues/.scripts/lifecycle.ts` (the `discoverSeriesStates` change is a visibility-only `export` of a read-only walker, not a transition-law change).
- No `State` column reintroduced into `SERIES.md` (it stays a stateless locator, `.claude/docs/llm-context.md:113`).
- No new lifecycle state value.
- No consumer-app artifact touched; framework-owned only.

## Deliverables

1. Hardened `.claude/workflow/scripts/classify-merged-issue-roots.ts`: merge-evidence-primary leaf-root verdict; a first-class `classifySeriesContainer` / `gatherSeriesContainer` pair enumerated from exported `discoverSeriesStates`; the seed-coupled `classifyRootSeed` series branch retired; an inverted/extended `--self-test`.
2. One `export` on `discoverSeriesStates` in `issues/.scripts/lifecycle.ts`.
3. Edited `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` (in place, agent-name divergence preserved): demoted SWEEP prose plus a terminal series-container retirement step committed as `chore(<series>): retire merged series container` under the existing stop-and-report-rather-than-guess guard.
4. Reconciled `.claude/docs/reference-index.md` classifier row.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The container classifier is a per-leaf aggregate of the existing leaf-root evidence functions — no new git primitive — and the `seriesParent` retirement (A5) is net-negative lines.

## Risks

- **False positive from a loose demotion (highest).** Mitigated by gating `merged` strictly on `branchMergedOrGone && !liveAheadWorktree` and binding `pending` to a live ahead worktree; a `liveWorktreePresent + worktreeAheadCount>0 + deliverablesPresentInHead:false ⇒ pending` self-test pins it so an in-flight relocate worktree cannot be swept.
- **Container false positive from trusting recorded phase.** `state.yaml` records `D-merge` (recorded state), and the classifier exists because recorded state diverges from git reality (`.claude/docs/llm-context.md:112`). The three-way verdict's `unknown` arm is the guard: a leaf branch present-and-not-ancestor of `HEAD` with no live worktree yields `unknown`, never `merged`, honoring "delete only — and all — provably merged residue" (`.claude/docs/reference-index.md:236`).
- **Completeness gap if enumeration is not wired.** `series-candidate` is computed and dropped today; the container is removable only once the `discoverSeriesStates` loop is added to `collectIssueRootSignals`. Tested as a pure function alone is insufficient.
- **Both-trees drift.** Mitigated by per-tree target-diff on the edited blocks; never cross-copy (it would clobber agent-name lines). Both trees are byte-identical this run (planning Finding 5) but each is edited in place.
- **Verdict-ignored signals field.** After A1 `deliverablesPresentInHead` is computed and labeled but read by no verdict. Resolved (see Review Addendum): keep it as a diagnostic-only label — the lower-churn choice matching the corroborating-only decision — do not drop the field.

## Ordered Execution Structure

Land Workstream A with or before Workstream B: a stale classifier would refuse to retire exactly the complete series in the live report (the three relocate/retire leaves that read `pending`). Within A, order is A1→A2→A3→A4→A5→A6.

**A1 — Demote deliverable presence in `classifyIssueRoot` (`:99-111`).** Drop `&& input.deliverablesPresentInHead` from the merged gate (`:104` → `if (branchMergedOrGone && !liveAheadWorktree)`) and drop `|| !input.deliverablesPresentInHead` from the pending gate (`:107` → `if (liveAheadWorktree)`). Leave the `unknown` fall-through (`:110`) intact — it now catches a present-but-unmerged branch with no live ahead worktree regardless of deliverable presence (Fork 4). Keep `deliverablesPresentInHead` in `IssueRootSignals` and in `issueRootSignalLabels` (`:95`) as a diagnostic-only label.

**A2 — Fold the unparseable-deliverables early return in `gatherIssueRoot` (`:198-209`).** Remove the `if (deliverables.paths.length === 0) return 'unknown'` block so a branch-gone/ancestor root with an unparseable `## Deliverables` section falls through to the demoted `classifyIssueRoot` and classifies on merge evidence. Accepted diagnostic loss: the zero-paths case reports `deliverables-not-in-head` rather than `deliverables-unparseable`.

**A3 — Export `discoverSeriesStates` (`issues/.scripts/lifecycle.ts:365`).** Add one `export` keyword to the read-only discovery walker; import it into the classifier alongside the existing lifecycle imports (`:6`). It is the correct enumerator because it filters to directories whose `state.yaml` carries a string `series:` key (`:372`) — the discriminator `classifyIssueRootEntry` cannot supply, since `series-candidate` is returned for every non-seed, non-stranded directory including standalone roots like `issues/merge-residue-sweep/` whose `state.yaml` has no `leaves` map.

**A4 — Add `classifySeriesContainer` (pure) + `gatherSeriesContainer` (impure), and enumerate.** The container verdict is a three-way `merged`/`pending`/`unknown` aggregate of the existing per-leaf leaf-root evidence (verified: the `leaves` map key is the branch/worktree slug — `issues/.scripts/lifecycle.ts:382-389`; `.claude/workflow/scripts/classify-merged-issue-roots.ts:258-260`, `:191-194`), so the gatherer reuses `branchForSlug(leafKey, config)` + `git merge-base --is-ancestor` + `liveSlugs.has(leafKey)` over `discoverSeriesStates(...).leaves` — no new primitive.

Verdict precedence is `pending` → `unknown` → `merged`:

- `pending` when any leaf phase `!== 'D-merge'`, OR any residual leaf folder remains, OR any leaf worktree is live.
- `unknown` when not `pending` AND some leaf branch is present-and-not-ancestor of `HEAD` with no live worktree for that leaf.
- `merged` only when every leaf phase `=== 'D-merge'` AND every present leaf branch is an ancestor of `HEAD` (gone counts) AND no residual leaf folder remains AND no leaf worktree is live.

Recommended shape (field names at implementer's discretion as long as they carry the three-way aggregate):

```
export interface SeriesContainerSignals {
  path: string;
  series: string;
  anyLeafNonTerminal: boolean;              // some leaf phase !== 'D-merge'
  residualLeafFolderPresent: boolean;       // plain marker-slug dir scan
  anyLeafWorktreeLive: boolean;             // liveSlugs.has(leafKey) for any leaf
  anyLeafBranchPresentNotAncestor: boolean; // present && !ancestor && no live worktree
  allLeafBranchesGoneOrAncestor: boolean;   // every present leaf branch is an ancestor; gone counts
}
export function classifySeriesContainer(input: SeriesContainerSignals): RootClassification
```

`allLeavesTerminal` is `Object.values(seriesState.leaves).every(l => l.phase === 'D-merge')` (`SeriesLeafState.phase`, `lifecycle.ts:34-43`; `D-merge` is terminal — `allowedTransitions['D-merge'] === []`, `:73`). `residualLeafFolderPresent` is a **plain** scan of `issues/<series>/` for any remaining marker-slug leaf directory (`/^\d{2}[ps]-/`) beneath the phase folders — it must not reuse `collectPhysicalArtifacts` (unexported; throws `Stray prefixed migration artifact` on a leftover, `:294-295`; couples to the `SERIES.md` cross-check) and must not route through `findSeriesLeavesByPhase` (it runs `assertSeriesMatchesPhysical`, which throws `Series materialized leaves mismatch` on a finished container whose leaf folders are intentionally gone, `:378`/`:343`). Add a `seriesContainerSignalLabels` map mirroring `issueRootSignalLabels` so the container path carries operator-facing diagnostics.

Wire enumeration as a new loop after the seed loop in `collectIssueRootSignals`, parallel to `:258-260`:

```
for (const seriesState of discoverSeriesStates(execRoot, config)) {
  results.push(gatherSeriesContainer(execRoot, config, seriesState, liveSlugs));
}
```

Leave `classifyIssueRootEntry` and its `Stranded prefixed migration input` guard (`:137-138`) untouched; the `series-candidate` entry kind stays computed-but-unused exactly as today.

**A5 — Retire the seed-coupled series branch in the same diff.** Remove the `if (input.seriesParent)` branch of `classifyRootSeed` (`:114-120`), the `seriesParent`/`anyLeafNonTerminal` fields of `RootSeedSignals` (`:30-31`), and their computation/pass-through in `gatherRootSeed` (`:224-226`, `:233-234`). `classifyRootSeed` then reduces to the standalone-seed `orphanMerged` logic (`:122-133`); keep root-seed and leaf-root behavior intact for non-series roots. Once A4 lands, a live series would otherwise be double-classified (once via the name-matched parent seed, once via the container path). Migrate the `seriesKeep` self-test (`:319-320`) onto the `classifySeriesContainer` in-flight case.

**A6 — Invert and extend `--self-test`, then run it.** Detailed under Regression Checklist. Then run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` and `bun run hooks:typecheck`.

**Workstream B — both trees, in place. Two edits per tree.**

- **(a) Demote the SWEEP prose** (`~/.claude/skills/merge-issue/SKILL.md:72` and the `~/.codex/` twin). Today it reads MERGED only when every declared deliverable exists in `HEAD`, and PENDING when a declared deliverable is missing. Rewrite so branch-gone/ancestor + no live worktree ahead is the merge proof and declared-deliverable presence is corroborating only (a relocate/rename/retire issue legitimately removes declared paths); `PENDING` is a live worktree ahead; keep `SERIES.md` as a stateless locator (`.claude/docs/llm-context.md:113`).
- **(b) Add the terminal series-container retirement step** in the FINALIZE/SWEEP region: once the final leaf merges and the classifier reports the container `merged`, retire `issues/<series>/` (`SERIES.md` + `state.yaml`) in one `chore(<series>): retire merged series container` commit under the existing stop-and-report-rather-than-guess guard; keep and log the container untouched if the container verdict is `pending` or `unknown` (any leaf non-terminal, any residual leaf folder, any live worktree, or any present-not-ancestor leaf branch). Reconcile `## Edge Cases And References` only if the step needs a referenced partial/failure rule.

Per-tree target-diff on the edited blocks; never cross-copy; preserve any agent-name divergence.

**Reference index.** Update row `:236` (`.claude/docs/reference-index.md`): drop "HEAD-tree deliverable presence" as a stated verdict input, add the series container as a classified root shape, and state the complete-and-sound contract — e.g. "Classifies merge-time issue roots, root seeds, and series containers as merged, pending, or unknown from branch ancestry, live-worktree state, series-leaf phases, and physical residue, so the merge residue sweep deletes only — and all — provably merged residue." The merge-time reference-index audit is the backstop, but the wording goes stale on all three counts, so reconcile in this diff.

## Review Addendum

Synthesis judged both independent positions plus both rebuttals against the live classifier, `lifecycle.ts`, both `merge-issue` trees, and the grounding docs. After the rebuttal round the consultants converge on every load-bearing edit; the resolutions below are the execution-binding ones.

- **Container verdict arity → three-way `merged`/`pending`/`unknown` (resolved, Codex's position adopted).** Claude's independent two-way verdict was withdrawn in Claude's own rebuttal: `allLeavesTerminal` reads `phase === 'D-merge'` from recorded `state.yaml`, and the classifier exists precisely because recorded state diverges from git reality, so a two-way verdict re-imports the "trust recorded state" shortcut at the container level — a latent false positive. The `unknown` arm (leaf branch present-and-not-ancestor, no live worktree) is the stop-and-report verdict mirroring the leaf-root `unknown` (Fork 4) and is operationally free: the sweep deletes only `merged` roots.
- **Enumerate via `discoverSeriesStates`, not by "acting on `series-candidate`" (resolved).** Both rebuttals land here: `series-candidate` cannot discriminate a container from a standalone root, and routing it through `parseSeriesState` throws; the `series:`-key filter in `discoverSeriesStates` (`:372`) is the discriminator.
- **Invert the existing `pendingDeliverablesAbsent` self-test, do not merely extend (resolved).** The assertion encodes the bug; post-A1 that exact input is `merged`, so it must be flipped in place to become the Fork-1 regression guard.
- **`seriesContainerSignalLabels` added (resolved).** Mirrors `issueRootSignalLabels` for operator-facing container diagnostics.
- **Leaf-branch slug risk retracted (resolved).** Verified the `leaves` map key is the branch/worktree slug (`lifecycle.ts:382-389`; `classify-merged-issue-roots.ts:258-260`, `:191-194`), so `gatherSeriesContainer` reuses the leaf-root evidence functions per leaf with no new primitive.
- **Verdict-ignored `deliverablesPresentInHead` (resolved by judge).** Keep the field and its `deliverables-in-head`/`-not-in-head` labels as diagnostic-only corroboration; do not drop the field. This is the lower-churn choice and matches the planning Fork-1 decision that deliverable presence is corroborating, not a verdict input.

No fork remains for the operator to escalate.

### Review - Claude

- Last review date: 2026-06-02
- Checked by agent: Claude
- Checker LLM: Claude Opus 4.8
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No blocking findings. A1–A6, both global `merge-issue` trees, and the reference-index row all match the contract; `--self-test` and `hooks:typecheck` re-run green independently in the worktree; both trees' SWEEP block is byte-identical with the `issues/<series>/` path. Residual risk: the leaf-root residue path was reimplemented as a non-asserting scanner (`seriesLeafArtifactsByPhase`/`collectSeriesLeafArtifacts`/`artifactMarkerSlug`/`markerSlugToLeaf`) instead of `findSeriesLeavesByPhase` — necessary (the latter's `assertSeriesMatchesPhysical` throws `Series materialized leaves mismatch` on a finished container) and faithful to the contract's "keep leaf-root behavior intact" goal, but undocumented in the Addendum Log and covered only by reasoning + typecheck, not a fixture self-test.

#### Fix Checklist
- [x] No required fixes from Claude review.

### Review - Codex

- Last review date: 2026-06-02
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: No blocking findings. The implementation matches the classifier, lifecycle export, global merge-issue prose, and reference-index contract; the remaining unchecked diff-scope checklist item is an evidence-shape limitation caused by global skill edits living outside the worktree diff, not a repair requirement.

#### Fix Checklist
- [x] No required fixes from Codex review.

## Regression Checklist

### Workstream A — classifier (`.claude/workflow/scripts/classify-merged-issue-roots.ts`) + one export

- [x] A1: drop `&& input.deliverablesPresentInHead` from the merged gate (`:104`) and `|| !input.deliverablesPresentInHead` from the pending gate (`:107`); leave the `unknown` fall-through (`:110`) intact.
- [x] A1: keep `deliverablesPresentInHead` in `IssueRootSignals` and `issueRootSignalLabels` (`:95`) as a diagnostic-only label; confirm no verdict function reads it.
- [x] A2: remove the `deliverables.paths.length === 0 ⇒ 'unknown'` early return in `gatherIssueRoot` (`:198-209`).
- [x] A3: add `export` to `discoverSeriesStates` (`issues/.scripts/lifecycle.ts:365`); import it into the classifier (`:6`).
- [x] A4: add `classifySeriesContainer(signals)` pure three-way verdict (precedence `pending` → `unknown` → `merged` as specified above).
- [x] A4: add `gatherSeriesContainer` — leaf phases via parsed `SeriesState.leaves[*].phase === 'D-merge'`; per-leaf branch/worktree evidence reusing `branchForSlug` + `merge-base --is-ancestor` + `liveSlugs.has` over the leaf keys; residual-leaf detection by a plain marker-slug (`/^\d{2}[ps]-/`) directory scan; do not reuse `collectPhysicalArtifacts`; do not route through `findSeriesLeavesByPhase`.
- [x] A4: add `seriesContainerSignalLabels` mirroring `issueRootSignalLabels`.
- [x] A4: enumerate containers via a `for (const seriesState of discoverSeriesStates(...))` loop after the seed loop in `collectIssueRootSignals` (parallel to `:258-260`); leave `classifyIssueRootEntry` and its stranded-dir guard (`:137-138`) untouched.
- [x] A5: remove the `if (input.seriesParent)` branch of `classifyRootSeed` (`:114-120`), the `seriesParent`/`anyLeafNonTerminal` fields of `RootSeedSignals` (`:30-31`), and their `gatherRootSeed` computation/pass-through (`:224-226`, `:233-234`); keep standalone root-seed (`:122-133`) and leaf-root behavior intact.
- [x] A6: **invert** `pendingDeliverablesAbsent` (`:313-314`) into the Fork-1 regression guard — branch gone + `deliverablesPresentInHead:false` + no live worktree ⇒ `merged`.
- [x] A6: verify `merged` (`:304-305`), `mergedAncestor` (`:307-308`), `pendingAhead` (`:310-311`), `unknown` (`:316-317`), and `orphan` (`:322-323`) still hold post-demotion.
- [x] A6: add false-positive guard — live worktree ahead + `deliverablesPresentInHead:false` ⇒ `pending`.
- [x] A6: add Fork-4 guard — present-but-unmerged branch + `deliverablesPresentInHead:false` ⇒ `unknown`.
- [x] A6: container cases — finished (all terminal, all leaf branches gone/ancestor, no residual, no worktree ⇒ `merged`); migrate `seriesKeep` (`:319-320`) onto in-flight (residual leaf folder present, or leaf non-terminal, or live worktree ⇒ `pending`); add container `unknown` (all cleanup terminal but a leaf branch present-and-not-ancestor, no live worktree ⇒ `unknown`).
- [x] A6: run `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` and `bun run hooks:typecheck`.

### Workstream B — `merge-issue` (both trees, in place)

- [x] Demote the SWEEP MERGED/PENDING prose (`~/.claude/skills/merge-issue/SKILL.md:72`): branch-gone/ancestor + no live worktree ahead is the merge proof; declared-deliverable presence is corroborating only; `PENDING` is a live worktree ahead.
- [x] Add the terminal series-container retirement step (FINALIZE/SWEEP region) committed as `chore(<series>): retire merged series container` under the existing stop-and-report-rather-than-guess guard, only after the classifier reports the container `merged`.
- [x] Keep and log the container untouched on a `pending` or `unknown` container verdict.
- [x] Reconcile `## Edge Cases And References` only if the retirement step needs a referenced partial/failure rule.
- [x] Apply both edits to `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md` in place; per-tree target-diff on the edited blocks; never cross-copy; preserve agent-name divergence.

### Reference index

- [x] Update row `:236` (`.claude/docs/reference-index.md`): drop "HEAD-tree deliverable presence" as a verdict input; add the series container as a classified root shape; state "deletes only — and all — provably merged residue".

### Verification

- [x] `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test` passes.
- [x] `bun run hooks:typecheck` passes.
- [ ] `git --no-pager diff` shows changes limited to the classifier, the one lifecycle `export`, both skill trees' edited blocks, and the reference-index row.

## Rollout Notes

- Both-trees edits are applied per tree and verified by per-tree target-diff; never cross-copy (it would clobber agent-name lines).
- The container retirement is its own attributed commit (`chore(<series>): retire merged series container`), separate from leaf-root residue deletion, under the existing stop-and-report-rather-than-guess guard.
- Land Workstream A with or before Workstream B; a stale classifier would refuse to retire the complete series.

## Done Means

- A completed multi-leaf series leaves no `issues/<series>/` residue: `SERIES.md` and `state.yaml` are retired once all leaves are `D-merge`, every leaf branch is gone/ancestor, and no live worktree is ahead.
- The classifier never returns `pending`/`unknown` for a genuinely-merged leaf root: branch gone/ancestor + no live worktree ahead ⇒ `merged`, even when declared deliverable paths were relocated/renamed/removed; `--self-test` covers the regression.
- The classifier classifies the series container directly via the three-way verdict; `--self-test` covers the finished (`merged`), in-flight (`pending`), and unproven-branch (`unknown`) cases.
- `merge-issue` retires the series container in its own attributed commit, under the conservative guard; both trees are behavior-equivalent on the edited blocks (agent-name divergence preserved).
- No change to any other transition's semantics, the eight phases/order, or the executable transition law.
- `--self-test` and `hooks:typecheck` pass.

## Framework Anchors

### Skills

- `~/.claude/skills/merge-issue/SKILL.md` (+ `~/.codex/skills/merge-issue/SKILL.md`) — FINALIZE/SWEEP residue-cleanup surface gaining the demoted prose and the series-container retirement step.

### Documentation

- `.claude/docs/reference-index.md` — classifier row (`:236`) reconciled this implementation.
- `.claude/docs/llm-context.md` — Issue Lifecycle Vocabulary (`:112-113`): lifecycle phase authoritative in `state.yaml`; `SERIES.md` stateless locator.

### Workflow

- None read this turn.

### Principles

- None read this turn.

### Root Artifacts

- `.claude/workflow/scripts/classify-merged-issue-roots.ts` — residue classifier (both defects).
- `issues/.scripts/lifecycle.ts` — series-state discovery primitives (`discoverSeriesStates`, `parseSeriesState`, `findSeriesLeavesByPhase`, `allowedTransitions`, `SeriesLeafState`).

## Doc/Code Tensions

- **Reference-index row wording post-fix.** `.claude/docs/reference-index.md:236` lists verdict inputs as "branch ancestry, live-worktree, and HEAD-tree deliverable presence" over "issue roots and root seeds" and promises "deletes only provably merged residue." After A1 demotes deliverable presence, A4 adds the series container as a classified root shape, and the contract becomes "only — and all — provably merged," this row teaches a stale rule on three counts; reconciled in this diff, with the merge-time reference-index audit as the backstop.

## Addendum Log

- Implementation scaffold created during seed import of `issues/merge-residue-sweep.md`.
- Implementation synthesis: judged both independent implementation positions plus both rebuttal addendums against the live classifier (`classify-merged-issue-roots.ts`), `issues/.scripts/lifecycle.ts`, both `merge-issue` trees, and the grounding docs (`.claude/docs/reference-index.md:236`, `.claude/docs/llm-context.md:112-113`, re-read first-hand this turn). The one fork (container verdict arity) resolved three-way per Codex's position and Claude's concession; `discoverSeriesStates`-loop enumeration and the inverted self-test held; `seriesContainerSignalLabels` adopted; the leaf-branch-slug risk retracted as verified-resolved; the verdict-ignored `deliverablesPresentInHead` resolved to diagnostic-only. No fork outstanding. State held at `I-synth` pending operator approval to mark execution-ready.
- QA reviewer pass: found and fixed one blocking `merge-issue` prose path typo in both global skill trees (`issues/open/<series>/` -> `issues/<series>/`), reran self-test/typecheck/live classifier smoke, and updated verified checklist items; left the repo-diff scope checkbox open because the global skill trees are outside the worktree's git diff and this QA bookkeeping edits the plan.
- Review cycle 2026-06-02: checked by agent Codex; checker LLM GPT-5 Codex; addendum authored by Codex. Clean contract review, state held at `C-ready`, merge readiness recorded as `merge-ready, awaiting operator approval`.
- Review cycle 2026-06-02: checked by agent Claude; checker LLM Claude Opus 4.8; addendum authored by Claude. Independent contract review of the implementation — diff scope, A1–A6, both global `merge-issue` trees (verified out-of-tree), and the reference-index row all match the contract; re-ran `--self-test` and `hooks:typecheck` green. No blocking findings; state held at `C-ready`, merge readiness `merge-ready, awaiting operator approval`. Noted one non-blocking residual risk: the necessary leaf-root scanner replacement is undocumented and fixture-untested.
