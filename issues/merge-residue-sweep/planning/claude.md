# Position

This issue is two genuine defects in one helper plus one prose step that consumes it. Both defects are confirmed in live source, both are framework-owned, and both fixes fit the classifier's existing "pure verdict function + impure gatherer" shape without a parallel path. I take a clear stance on all four planning forks and treat the soundness defect as the highest-severity item because it causes *silent under-deletion* — the failure mode the classifier exists to prevent (`.claude/docs/reference-index.md`).

The classifier's two pure verdict functions (`classifyIssueRoot`, `classifyRootSeed`) take explicit signal structs and return a `RootVerdict`; the gatherers (`gatherIssueRoot`, `gatherRootSeed`) do the git/fs I/O and call them (`.claude/workflow/scripts/classify-merged-issue-roots.ts`). Every fix below stays inside that shape, and the series-container enumeration reuses the phase-aware discovery already in `issues/.scripts/lifecycle.ts` instead of inventing a second discovery walk.

**Severity-ordered findings and fixes:**

### S1 — Soundness: deliverable-absence must not downgrade a merged root (highest)

`classifyIssueRoot` returns `pending` whenever `!input.deliverablesPresentInHead` (`classify-merged-issue-roots.ts:107`), and `deliverablesPresentInHead` requires *every* backtick path in the plan's `## Deliverables` to exist at `HEAD` (`:175-178`). A relocate/migrate/retire leaf deliberately moves or deletes a declared path, so a fully-merged leaf fails "all present at HEAD" and is downgraded. This is the live false negative on `write-cutover-unify`, `migrate-and-retire`, `worktree-relocate-automate`.

The merge evidence already proves the work landed: a branch that is gone or an ancestor of `HEAD`, with no live worktree ahead of `main`, *is* merged regardless of where the declared paths now live. Deliverable-presence is at best positive corroboration; it must never, on its own, downgrade an otherwise-merged verdict. The classifier's stated contract is to delete only — and all — provably merged residue (`.claude/docs/reference-index.md`), and merge-evidence is the proof, not path presence.

### S2 — Completeness: enumerate the series container, phase-based and seed-independent

The discovery loop in `collectIssueRootSignals` only acts on `decision.kind === 'root-seed'`; the `'series-candidate'` directory decision computed by `classifyIssueRootEntry` (`:143`) is silently dropped (`:248-257`). The only series-removal path is `gatherRootSeed`/`classifyRootSeed`, which (a) requires a parent seed `.md` whose name matches `issues/<slug>/`, and (b) decides liveness by a structural `fs.readdirSync(...).some(isDirectory)` "any subdirectory exists" check (`:225-226`) rather than reading leaf lifecycle phase. So a finished series whose parent seed was already swept is never offered for deletion, and a container with a stray empty subdirectory reads non-terminal even when all leaves are `D-merge`. Lifecycle phase is the authoritative value in `state.yaml`, not directory shape (`.claude/docs/llm-context.md`), so the container verdict must be driven by reading each leaf's phase.

### S3 — Ordering: classifier lands with or before the skill step

The retirement step's stop-and-report guard *depends on* the classifier no longer false-negativing. Ship Workstream B against a stale classifier and it would refuse to retire exactly the complete series in the live report (three leaves still reading `pending`). A must land first or together.

# Recommended Direction

**Fork 1 — make deliverable-presence corroborating-only (not a downgrade).** In `classifyIssueRoot`, gate `merged` on `branchMergedOrGone && !liveAheadWorktree` and drop `&& deliverablesPresentInHead` from the merged condition; remove `!deliverablesPresentInHead` from the `pending` condition so `pending` is reserved for `liveAheadWorktree` (a live worktree ahead of `main`). Keep `deliverablesPresentInHead` on the signals struct as positive corroboration only. This is the smallest change that fixes the root cause and cannot become a false positive: a live worktree ahead still yields `pending`. Also fold the `deliverables.paths.length === 0 -> unknown` early-return in `gatherIssueRoot` (`:198-209`) into the demoted logic, so a branch-gone root with unparseable deliverables classifies `merged` on merge-evidence rather than being stranded `unknown`.

**Fork 4 — preserve the genuine `unknown`.** After the demotion, a branch *present and not* an ancestor of `HEAD`, with no live worktree ahead, falls through to `unknown` whether or not deliverables are present — which is correct: we genuinely cannot prove merge or non-merge from a stale local branch. The demotion changes one path deliberately: a `branch-present-not-ancestor + deliverables-absent + no-worktree` root moves from `pending` to `unknown`. That is the right verdict (stop-and-report, don't guess) and the self-test should pin it.

**Fork 2 — reuse `lifecycle.ts` discovery for the container.** Classify each `'series-candidate'` directory by reading its leaves' lifecycle phase through `discoverSeriesStates`/`parseSeriesState` from `issues/.scripts/lifecycle.ts` — the same phase-aware primitives `collectIssueRootSignals` already leans on via `findSeriesLeavesByPhase` (`:258`). No second directory walk.

**Fork 3 — add a third pure verdict function, retire the series-parent sub-branch.** Add `classifySeriesContainer(signals)` mirroring the existing two pure classifiers (explicit signals struct → `RootVerdict`), fed by a `gatherSeriesContainer` that reads leaf phases and checks for residual leaf subfolders and live worktrees ahead. Verdict: `merged` only when all leaves are terminal/merged AND no leaf subfolder remains AND no live worktree is ahead; else `pending`. Then retire the `seriesParent` sub-branch of `classifyRootSeed`/`RootSeedSignals` so there is exactly one series-verdict path (DRY), leaving `classifyRootSeed` to own only the standalone-seed case. A third pure function is host-fit because the file already expresses each removable-root kind as one pure classifier; reshaping the seed-coupled branch away avoids two parallel series verdicts.

**Workstream B — one retirement step in SWEEP, both trees in place.** Extend `## Merge Workflow` step 5: once the final leaf merges and the classifier reports the container `merged`, retire `SERIES.md` + `state.yaml` in one `chore(<series>): retire merged series container` commit under the existing stop-and-report-rather-than-guess guard; keep and log the container untouched on any non-terminal leaf or live worktree ahead (`~/.claude/skills/merge-issue/SKILL.md`, `~/.codex/skills/merge-issue/SKILL.md`). Edit each tree in place and close with a per-tree target-diff on the edited block; the trees are byte-identical in `SKILL.md` this run, but cross-copying is still banned because it would clobber any future agent-name divergence.

**Reference index.** Leave the classifier row text (`.claude/docs/reference-index.md`) unless the contract surface wording goes stale; the merge-time reference-index audit already catches drift, so a speculative edit adds churn for no gain.

# Risks

- **False-positive regression (highest).** Demoting deliverable-presence widens `merged`. Mitigation: gate strictly on `branchMergedOrGone && !liveAheadWorktree`; keep `pending` bound to `liveAheadWorktree`; pin a self-test where a live worktree ahead with deliverables-absent stays `pending`.
- **`unknown` collapse.** If the demotion is written carelessly the `unknown` verdict (present-but-unmerged branch) could vanish into `merged` or `pending`. Mitigation: keep the existing three-way fall-through and a self-test for the present-but-unmerged-branch case.
- **Container enumeration recursing into managed worktree state.** `lifecycle.ts` already guards series recursion against nested managed worktree state (`collectPhysicalArtifacts`); reuse those primitives rather than a raw `readdirSync` so the classifier inherits that guard.
- **Reshaping `classifyRootSeed` over-reaches.** Removing the series-parent sub-branch touches a shipped self-test. Mitigation: migrate those assertions to the new `classifySeriesContainer` cases rather than deleting coverage; if the rebuttal shows the seed-coupled branch still has a live caller, keep it and only add the new path.
- **Both-trees drift.** Editing two files invites accidental divergence. Mitigation: per-tree target-diff on the edited block as the closing gate.

# Simpler Alternative

If the rebuttal argues the reshape in Fork 3 is too much surface for one issue: keep `classifyRootSeed` exactly as-is and add only `classifySeriesContainer` + its gatherer for the directory case, accepting two series-verdict code paths (the seed-coupled one stays dormant for finished series with a surviving parent seed). This is a smaller diff and lower regression risk on the shipped self-test, at the cost of one redundant path the DRY lens dislikes. It still fixes both defects. I do not recommend it as the default because it leaves the structural "any subdirectory exists" check alive in a reachable branch, but it is a legitimate fallback if scope pressure is real.

The deliberately-rejected non-starter: "exempt relocated paths by parsing moves out of the plan." That adds a plan-parsing surface to re-derive what merge-evidence already proves, and every new parse is a new false-negative source. Merge-evidence-primary is both simpler and sounder.

# Checklist

- [ ] `classifyIssueRoot`: `merged` ⇐ `branchMergedOrGone && !liveAheadWorktree`; `pending` ⇐ `liveAheadWorktree`; else `unknown`. Deliverable-presence corroborating-only.
- [ ] Fold `gatherIssueRoot` `paths.length === 0 -> unknown` early-return into merge-evidence-primary logic.
- [ ] Reconcile `deliverables-in-head`/`deliverables-not-in-head` signal labels with the demoted role.
- [ ] `classifySeriesContainer(signals)` pure verdict function + `gatherSeriesContainer` gatherer reading leaf phases via `discoverSeriesStates`/`parseSeriesState`.
- [ ] Act on the `'series-candidate'` decision in `collectIssueRootSignals`.
- [ ] Phase-based, seed-independent container verdict; retire the structural `anyLeafNonTerminal` check and the name-matched-seed requirement (or keep `classifyRootSeed`'s series branch dormant per the Simpler Alternative).
- [ ] `--self-test`: relocated-deliverable merged leaf ⇒ `merged`; finished container ⇒ `merged`; in-flight container (leaf folder present OR worktree ahead) ⇒ `pending`; live-worktree-ahead ⇒ `pending`; present-but-unmerged-branch ⇒ `unknown`.
- [ ] `bun .claude/workflow/scripts/classify-merged-issue-roots.ts --self-test`; `bun run hooks:typecheck`.
- [ ] Workstream B retirement step in SWEEP, both trees in place, per-tree target-diff; agent-name divergence preserved.
- [ ] A lands with or before B.
- [ ] Re-check classifier row in `.claude/docs/reference-index.md`; edit only if the contract surface wording changed.

## Rebuttal Addendum

Pending rebuttal against Codex's independent planning position.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and a live read of `classify-merged-issue-roots.ts`, `lifecycle.ts`, and `merge-issue/SKILL.md`; `codex.md` not read.
