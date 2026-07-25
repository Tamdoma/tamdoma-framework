# Planning Brief

## User Intent Snapshot

Requested change: Fix the merge-time cleanup defects that surfaced during the `resume-dispatch-semantics` merge, where `issues/.scripts/prune-worktree.ts` and `issues/.scripts/auto-commit-if-dirty.ts` disagree with the merge workflow's own step order about issue-folder state.

Outcome sought: A standalone issue merge completes its finalize and cleanup steps end to end through the shipped scripts, with no manual `git worktree remove`, no manual commit, and no manual `git rebase --skip`.

Why this matters now: Both defects fired on a single real merge and both required hand-run git commands. The manual workaround removed the worktree outside the ownership boundary the scripts exist to enforce, so every recurrence silently trades a safety check for operator improvisation.

Constraints and exclusions: Repo-local TypeScript under `issues/.scripts/` is the primary change surface. The `merge-issue` skill definition lives outside this repository in three byte-identical global copies - `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, and `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md`. Its step order is not changed by this issue, but the two sentences describing what the changed scripts do become inaccurate once the repair lands, and any edit to one copy must be applied to all three byte-identically.

Decision trigger: Planning is settled when the brief names which of the two defects this issue fixes, which repair shape each one takes, and what verification proves it.

## Scope

- `issues/.scripts/prune-worktree.ts` - `removeManagedWorktree` and its self-test fixtures.
- `issues/.scripts/auto-commit-if-dirty.ts` - `runAutoCommit`, `isIssueLifecyclePath`, `createFixtureRepo`, and its self-test fixtures.
- `issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership` and `isOwnedIssueArtifactPath`, read and consumed as the existing ownership primitive; not modified.
- `merge-issue` `SKILL.md`, all three global copies - the NORMALIZE sentence describing `auto-commit-if-dirty.ts` and the two `## Support Files` bullets for `auto-commit-if-dirty.ts` and `prune-worktree.ts`. Descriptive text only; no workflow step order, step count, or command changes.

## Non-Goals

- No change to `merge-branch.ts` merge reconciliation or its cross-issue hard stop. It is run as a regression consumer only.
- No change to `classify-merged-issue-roots.ts` sweep verdicts.
- No change to lifecycle phase semantics or the `transition` verb.
- No new exported symbol in `lifecycle.ts`, and no change to `resolveIssueArtifactOwnership` or `isOwnedIssueArtifactPath` signatures or semantics.
- No change to the `merge-issue` workflow itself: its five steps, their order, the commands they invoke, and the pinned finalize message template all stay exactly as they are. Only the prose describing the two changed scripts is corrected, and only where the repair makes it false.
- No edit to any other global skill copy. `consult-issue`, `check-issue`, `implement-issue`, and the rest are untouched by this issue even though they follow the same three-copy replication rule.
- No rename reconciliation. Boundary-spanning renames stay an unsupported finalize input, as the existing suite comment already records (`issues/.scripts/auto-commit-if-dirty.ts:130`).
- No unification of `parsePorcelainPaths` (`issues/.scripts/auto-commit-if-dirty.ts:13-26`) with the near-identical `porcelainPaths` (`issues/.scripts/prune-worktree.ts:25-38`). Real duplication, legitimate follow-up, deliberately out of scope for a merge-blocking bug fix.
- No new `.claude/docs/reference-index.md` rows for the unindexed `issues/.scripts/` helpers; `issues/` sits outside `grounding.indexed_scopes`, and closing that gap would widen what the index claims to cover.
- No wiring of the two changed scripts' `--self-test` suites into `hooks:verify` or `framework:verify:core`. See Findings; the suites are run explicitly by this issue's acceptance criteria.

## Observed Symptom

Two failures, both reproduced on the `resume-dispatch-semantics` merge on 2026-07-25.

**A. Prune fails after the issue root is deleted.** `merge-issue` FINALIZE removes the merged issue root and its seed, then runs `bun issues/.scripts/prune-worktree.ts <slug>`. `removeManagedWorktree` calls `resolveIssueArtifactOwnership(execRoot, name)` at `issues/.scripts/prune-worktree.ts:48` before touching git. That resolves through `resolveSlug`, which requires `issues/open/<slug>/state.yaml` to still exist and otherwise throws `Expected <slug> at issues/open/<slug>/state.yaml or as a leaf in a series state under issues/open`. The state file was just deleted by the preceding step, so the prune always throws on the standalone happy path.

**B. Finalize leaves the worktree unrebaseable.** `runAutoCommit` filters every dirty path under `issues/open/` out of the commit set via `isIssueLifecyclePath` at `issues/.scripts/auto-commit-if-dirty.ts:28-30`, and reports `No eligible deliverable paths to auto-commit ... Skipped 1 issue-folder path(s)`. The skipped path was the worktree's own `implementation/plan.md` carrying the review addendum. The very next NORMALIZE step rebases the worktree branch onto `main`, and git refuses with `error: cannot rebase: You have unstaged changes.`

## Expected Behavior

- Pruning a merged worktree succeeds regardless of whether the issue root still exists at prune time, without weakening the ownership boundary that keeps foreign dirt from being force-removed.
- After the finalize command reports success, the worktree is in a state the next merge step can act on, with no residual dirt that blocks a rebase.

## Findings

- The ownership boundary already exists as a shared primitive: `resolveIssueArtifactOwnership` plus `isOwnedIssueArtifactPath` in `issues/.scripts/lifecycle.ts`. `prune-worktree.ts` and `merge-branch.ts` consume it; `auto-commit-if-dirty.ts` does not, and instead reimplements a blunter, ownership-blind `issues/open/` prefix test.
- The two scripts therefore hold contradictory positions on the same bytes. `prune-worktree.ts` treats the issue's own folder dirt as owned and force-removable; `auto-commit-if-dirty.ts` treats all issue-folder dirt as untouchable. The issue's own `plan.md` is simultaneously safe to delete and unsafe to commit.
- Defect A is an ordering coupling, not a git failure: the prune needs the ownership boundary only to classify dirt, and by prune time the boundary is derivable from the worktree name alone. Ownership feeds exactly one expression, `dirtOutsideBoundary(porcelain, ownership)` at `issues/.scripts/prune-worktree.ts:50`, which is dead weight when porcelain is empty.
- Committing the worktree's own `state.yaml` is safe, and the reason must be recorded so nobody adds a defensive carve-out. `restoreOwnIssueRoot` rewrites the issue's `artifactRoot` and every `sharedArtifactPaths` entry back to the pre-merge control-root content before the merge commit is written (`issues/.scripts/merge-branch.ts:74-80`, invoked from `mergeOwnIssueArtifactDeltas` at `issues/.scripts/merge-branch.ts:102`, asserted by the own-state fixture at `issues/.scripts/merge-branch.ts:218`). The inert worktree snapshot cannot win. A `state.yaml` carve-out in the finalize filter would re-create the exact pathology this issue removes: a second, narrower ownership rule beside the shared one.
- The repair changes which merge route the downstream consumer takes. `runMerge` selects `mergeOwnIssueArtifactDeltas` with forced `--no-ff --no-commit` whenever the branch carries an owned artifact delta (`issues/.scripts/merge-branch.ts:120-122`), and otherwise falls through to a plain merge that can fast-forward (`issues/.scripts/merge-branch.ts:124-128`). Because finalize commits will now carry owned artifact deltas whenever the issue's own folder was dirty, `merge-commit` becomes the expected standalone result in that case. The inspected scripts do not prove every merge produces such a delta, so this is stated as conditional behavior, not as a frequency prediction.
- `auto-commit-if-dirty.ts`'s `createFixtureRepo` builds only `issues/open/sample/state.yaml` (`issues/.scripts/auto-commit-if-dirty.ts:52`) - no series state, no `SERIES.md`, no leaf roots. Adopting the shared ownership predicate widens a series leaf's owned surface to include the shared `state.yaml` and `SERIES.md`, so that surface would ship untested on the one script this issue changes. `prune-worktree.ts` already builds the series shape (`issues/.scripts/prune-worktree.ts:91-94`, `issues/.scripts/prune-worktree.ts:135-152`) and is the fixture to mirror.
- Foreign dirt left behind by finalize does not stop our scripts. `runAutoCommit` returns its skip report and the CLI exits 0; the stop arrives one step later when git refuses the NORMALIZE rebase with an unstaged-changes error naming the file but not the ownership reason. The cross-issue hard stop in `merge-branch.ts` does not cover this case because `branchIssueArtifactDeltas` inspects committed branch deltas, not worktree dirt (`issues/.scripts/merge-branch.ts:51-59`). This is accepted behavior for this issue and is recorded so a future operator does not file it as a third defect.
- Neither changed script's `--self-test` is wired into an aggregate verify target. `hooks:verify` delegates to `hooks:verify:core`, which covers hook typechecks, hook self-tests, parity, and a fixed test list, and includes none of these scripts (`package.json:87-88`). `lifecycle.ts --self-test` runs only under `framework:verify:core` (`package.json:75`). The three script suites must therefore be invoked explicitly; a green `hooks:verify` is not evidence that they passed.
- Both scripts already ship `--self-test` fixture suites that construct real git repositories and managed worktrees, so each repair has an existing verification home and needs no new test harness.
- The `merge-issue` skill that drives this sequence exists as three global copies, verified byte-identical in this pass by `diff` (148 lines each): `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md`. This mirrors the replication rule `consult-issue` states about itself, except that `consult-issue` carries deliberate Claude/Codex role-swap adaptations while `merge-issue` carries none - so for `merge-issue` the three copies must remain literally identical, and a `diff` returning empty across all three is the verification.
- Two sentences in that skill describe the changed scripts and become false once the repair lands. NORMALIZE calls a dirty target worktree "a residual safety net for the rare uncommitted-at-merge path" (`merge-issue/SKILL.md` - `## Merge Workflow` step 1); after the repair, own issue-folder dirt at merge time is the routine case, not the rare one - it is exactly what defect B was reported against. And `## Support Files` describes `prune-worktree.ts` with its ownership boundary but describes `auto-commit-if-dirty.ts` only as "commits dirty worktree changes or reports clean", with no ownership qualifier at all (`merge-issue/SKILL.md` - `## Support Files`). That asymmetry is precisely the contradiction this issue removes from the code, so leaving it in the skill text would preserve the defect's mental model after the defect is gone.

## Judge Synthesis

Both consultants converged on the same repair before reading each other, and each rebuttal accepted the peer's core direction. The three questions the brief left open are settled, and two genuine disagreements surfaced in the rebuttal round.

**Settled without dispute.** The prune fix stays inline rather than behind a named helper: `dirtOutsideBoundary` is already the extracted seam the self-test asserts against directly (`issues/.scripts/prune-worktree.ts:40-42`, `issues/.scripts/prune-worktree.ts:120-121`), the function has one call site, and a second helper would add an indirection the sibling scripts do not use. `isIssueLifecyclePath` is narrowed, not deleted: `isOwnedIssueArtifactPath` alone cannot distinguish a deliverable such as `src/feature.txt` from another issue's artifact, since both are unowned, so two predicates are genuinely required - one asks "is this lifecycle territory", the other asks "is it mine". The finalize commit contains the whole owned folder, `state.yaml` included, using the caller-supplied finalize message; that message already describes the operation, and a separate commit mode is outside the defect.

**Disagreement 1 - pin the dirty-plus-deleted-state throw with a fixture?** Claude proposed a fixture asserting the slug-resolution throw, so the accepted limitation is deliberate rather than incidental. Codex argued against it: the assertion would couple the prune suite to lifecycle's error wording, and a future diagnostic improvement in `resolveSlug` would then read as a prune regression. Codex wins on evidence. `assertThrows` matches on message substring (`issues/.scripts/prune-worktree.ts:107-115`), so the only available assertion is on text owned by a different module, and the safety contract the issue actually cares about - dirty worktrees are never force-removed without ownership classification - is already covered by the two foreign-dirt refusal fixtures. The case is recorded as an accepted limitation in this brief instead: clean post-deletion pruning succeeds; dirty post-deletion pruning cannot establish ownership and must fail.

**Disagreement 2 - how strongly to state the merge-route change.** Claude wrote that "essentially every" standalone merge would shift to the owned-artifact route; Codex objected that live code proves the route is selected whenever the branch carries an owned artifact delta, but the inspected scripts do not prove every merge produces one. Codex wins; the Findings entry above states the conditional precisely and makes no frequency claim.

**Merged from both.** Codex's rebuttal adopted Claude's series-fixture requirement and Claude's after-the-early-return ownership ordering, and added `merge-branch.ts --self-test` to regression verification. Claude adopted Codex's fixture assertion shape - `HEAD` advances and status becomes clean, which tests the property the issue cares about - over its own file-count assertions, and Codex's explicit no-rename-reconciliation guardrail, now a non-goal. Claude's grounded justification for `state.yaml` safety, absent from Codex's position, is recorded in Findings so no carve-out is added later. One item belongs to neither consultant: the verify targets do not cover these suites, so the checklist runs them explicitly.

## Decision

Two localized production edits, no new abstraction, no new harness.

1. **`issues/.scripts/prune-worktree.ts`** - in `removeManagedWorktree`, read porcelain first and resolve ownership only inside a `porcelain.length > 0` branch. Throw message, `PruneResult` shape, and `forced` semantics stay byte-identical.

   ```ts
   const porcelain = gitText(dir, ["status", "--porcelain", "-z"]);
   if (porcelain.length > 0) {
     const outside = dirtOutsideBoundary(porcelain, resolveIssueArtifactOwnership(execRoot, name));
     if (outside.length > 0) {
       throw new Error(`Refusing to remove dirty worktree ${...}`);
     }
   }
   const args = porcelain.length === 0 ? [...] : [...];
   ```

2. **`issues/.scripts/auto-commit-if-dirty.ts`** - resolve ownership once in `runAutoCommit`, after the clean early-return at `issues/.scripts/auto-commit-if-dirty.ts:72-74`, and replace the ownership-blind filter pair at `issues/.scripts/auto-commit-if-dirty.ts:76-77` with a composed predicate:

   ```ts
   const isForeignIssueArtifact = (repoPath: string): boolean =>
     isIssueLifecyclePath(repoPath) && !isOwnedIssueArtifactPath(ownership, repoPath);
   ```

   `eligiblePaths` is the complement; `skippedIssuePaths` is the match set. `isIssueLifecyclePath` keeps its hardcoded `issues/open/` literal - `merge-branch.ts:53` hardcodes the same literal, so this is the established sibling-script pattern and routing it through `activeIssuesRoot` would introduce a third convention during a bug fix. The skipped-path report is reworded to name foreignness, since after the repair a skipped path is by definition another issue's.

3. **`merge-issue` `SKILL.md`, all three global copies** - correct the two sentences the repair falsifies, and only those. In NORMALIZE, drop the "rare uncommitted-at-merge path" characterization, since own issue-folder dirt at merge time is the routine case the repair exists to handle. In `## Support Files`, give the `auto-commit-if-dirty.ts` bullet the same ownership qualifier its `prune-worktree.ts` sibling already carries, so both bullets describe one ownership rule instead of two. Apply the identical edit to `.claude`, `.codex`, and `.pi/agent`, then prove equality with `diff`. No step order, step count, command, or finalize-message change.

Verification lands in the shipped `--self-test` suites plus `bun run hooks:verify`, with the script suites invoked explicitly because no verify aggregate covers them. The skill copies have no test harness, so their verification is the byte-equality `diff` plus a read-back that no step, command, or message template moved.

## Detailed Checklist

**Workstream 1 - `issues/.scripts/prune-worktree.ts` (defect A)**

- [ ] Move the `gitText(dir, ["status", "--porcelain", "-z"])` read above the ownership resolution in `removeManagedWorktree`.
- [ ] Gate `resolveIssueArtifactOwnership(execRoot, name)` and the `dirtOutsideBoundary` refusal inside a `porcelain.length > 0` branch.
- [ ] Leave the throw message, the `PruneResult` shape, and the `forced` flag semantics byte-identical.
- [ ] Keep `dirtOutsideBoundary` exported and unchanged; the two direct self-test assertions on it must keep passing untouched.
- [ ] Keep the `resolveIssueArtifactOwnership` import; it is still used inside the dirty branch.

**Workstream 2 - `issues/.scripts/auto-commit-if-dirty.ts` (defect B)**

- [ ] Extend the `./lifecycle.ts` import with `isOwnedIssueArtifactPath` and `resolveIssueArtifactOwnership` alongside the existing `normalizeRepoPath` / `readConfig`.
- [ ] Resolve `ownership` in `runAutoCommit` after the clean early-return and before the eligibility filter.
- [ ] Replace the `isIssueLifecyclePath` filter pair with the `isForeignIssueArtifact` composition; retain `isIssueLifecyclePath` as the lifecycle-territory test with its `issues/open/` literal intact.
- [ ] Reword the skipped-path report to name foreign-issue paths.
- [ ] Leave `parsePorcelainPaths`, `AutoCommitError`, the CLI argument contract, and both exit codes unchanged.
- [ ] Add no `state.yaml` carve-out, no rename reconciliation, and no second ownership rule.

**Workstream 3 - fixtures**

- [ ] `prune-worktree.ts`: add a fixture that deletes `issues/open/sample/state.yaml` from the control root, leaves the managed worktree clean, and asserts `removeManagedWorktree` returns `forced: false` with the worktree directory gone. This fixture must fail against the pre-repair source.
- [ ] `prune-worktree.ts`: retain the owned-dirt force-removal fixture, the foreign-dirt refusal fixture, the series leaf force-removal fixture, and the sibling-leaf refusal fixture unchanged.
- [ ] `prune-worktree.ts`: add no fixture for the dirty-plus-deleted-state throw; it is recorded as an accepted limitation instead.
- [ ] `auto-commit-if-dirty.ts`: extend `createFixtureRepo` with the series shape used by `prune-worktree.ts` - series `state.yaml`, `SERIES.md`, and two leaf issue roots - plus the foreign `issues/open/other/state.yaml` the cross-issue fixture already relies on.
- [ ] `auto-commit-if-dirty.ts`: invert `ownDirtFixture` so own issue-folder dirt is committed alongside the deliverable, asserting both paths appear in `HEAD` and `git status --short` is empty afterward.
- [ ] `auto-commit-if-dirty.ts`: invert `onlyIssueDirtFixture` so own-folder-only dirt produces a commit, asserting `HEAD` advances past the recorded pre-state and status becomes clean. This is the direct proof that a following rebase can proceed.
- [ ] `auto-commit-if-dirty.ts`: keep `crossIssueDirtFixture` asserting one committed deliverable plus one skipped foreign path, and add an assertion that the foreign path is absent from the commit's name-only output; update only for the new report wording.
- [ ] `auto-commit-if-dirty.ts`: add a series-leaf fixture proving the leaf artifact root and the exact shared `state.yaml` and `SERIES.md` are eligible while sibling-leaf paths are skipped.
- [ ] `auto-commit-if-dirty.ts`: keep prefix-lookalike coverage so `issues/open/sample-extra/...` classifies as foreign.
- [ ] `auto-commit-if-dirty.ts`: preserve the existing clean-worktree and deliverable-only fixtures unchanged.

**Workstream 4 - `merge-issue` skill copies (all three, byte-identical)**

- [ ] Confirm the three copies are still byte-identical before editing: `diff` `.claude/skills/merge-issue/SKILL.md` against `.codex/skills/merge-issue/SKILL.md` and against `.pi/agent/skills/merge-issue/SKILL.md`, both empty. If they have drifted, stop and reconcile before making any edit.
- [ ] In `## Merge Workflow` step 1 (NORMALIZE), remove the "rare uncommitted-at-merge path" framing so a dirty target worktree reads as an expected finalize input rather than an exception.
- [ ] In `## Support Files`, extend the `auto-commit-if-dirty.ts` bullet with the ownership qualifier its `prune-worktree.ts` sibling already carries: own issue artifacts are committed alongside deliverables, foreign issue paths are skipped and reported.
- [ ] Optionally note in the `prune-worktree.ts` bullet that removal succeeds after the issue root has already been deleted, since FINALIZE deletes it one step earlier.
- [ ] Apply the identical edit to all three copies; write, do not hand-retype.
- [ ] Re-run both `diff` pairs and confirm both are empty.
- [ ] Confirm by read-back that step count, step order, every `bun issues/.scripts/...` command string, and the pinned `feat(<slug>): finalize changes` message template are unchanged.
- [ ] Sequence this workstream after the script repair is green, so the prose describes shipped behavior rather than intended behavior.

**Workstream 5 - verification and regression**

- [ ] `bun issues/.scripts/prune-worktree.ts --self-test` green.
- [ ] `bun issues/.scripts/auto-commit-if-dirty.ts --self-test` green.
- [ ] `bun issues/.scripts/merge-branch.ts --self-test` green - unchanged file, but it is the consumer whose exercised route shifts.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` green - the ownership primitive gains a second consumer.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` exit 0, with the four script suites above run explicitly because no verify aggregate invokes them.
- [ ] Confirm each new or inverted fixture fails against the pre-repair source before the repair is applied.

**Preservation constraints**

- [ ] No change to `merge-branch.ts`, `classify-merged-issue-roots.ts`, `resolve-worktree.ts`, or the `transition` verb.
- [ ] No change to `resolveIssueArtifactOwnership` or `isOwnedIssueArtifactPath` signatures or semantics, and no new exported symbol in `lifecycle.ts`.
- [ ] No `.claude/docs/reference-index.md` rows added.
- [ ] The three `merge-issue` `SKILL.md` copies remain byte-identical to each other after the edit, and no workflow step, command, or message template moves.
- [ ] No other global skill copy is touched.
- [ ] Foreign-issue dirt remains uncommittable, and worktrees carrying foreign dirt remain unremovable.
- [ ] Segment-aware matching is preserved throughout; prefix lookalikes stay foreign.

## Accepted Limitations

- **Dirty worktree plus already-deleted issue state.** When a worktree is dirty *and* `issues/open/<slug>/state.yaml` is already gone, the prune still reaches `resolveIssueArtifactOwnership` and surfaces the slug-resolution error rather than `Refusing to remove dirty worktree`. This is the operator-settled tradeoff: ownership resolution is declined only when there is no dirt to classify, and no fallback boundary is introduced. Clean post-deletion pruning succeeds; dirty post-deletion pruning cannot establish ownership and must fail. Not pinned by a fixture, to avoid coupling the prune suite to lifecycle's error wording.
- **Foreign dirt still blocks the rebase, not the finalize.** `runAutoCommit` reports skipped foreign paths and exits 0; the merge stops at the following rebase with git's unstaged-changes error. Expected behavior, not a defect.
- **`merge-commit` replaces `fast-forward` when the finalize carries owned artifact deltas.** Expected consequence of the repair, already implemented and fixture-covered in `merge-branch.ts`.

## Acceptance Criteria

- `bun issues/.scripts/prune-worktree.ts <slug>` removes a clean merged worktree after `issues/open/<slug>/state.yaml` has already been deleted, without throwing.
- A worktree carrying dirt outside the issue's ownership boundary still raises `Refusing to remove dirty worktree` with the offending paths named, for both standalone issues and series leaves.
- `bun issues/.scripts/auto-commit-if-dirty.ts <slug> --message "feat(<slug>): finalize changes"` leaves the worktree clean when its only dirt is inside the issue's own folder, so a following `git rebase main` proceeds.
- The same command still skips dirt belonging to another issue's folder, reports the skipped paths, and leaves them out of the commit.
- For a series leaf, the leaf artifact root plus the exact shared `state.yaml` and `SERIES.md` are committed while sibling-leaf paths are skipped.
- `bun issues/.scripts/prune-worktree.ts --self-test` and `bun issues/.scripts/auto-commit-if-dirty.ts --self-test` cover both defects with fixtures that fail before the repair.
- `bun issues/.scripts/merge-branch.ts --self-test` and `bun issues/.scripts/lifecycle.ts --self-test` stay green.
- `bun run hooks:verify` exits 0.
- The `merge-issue` `SKILL.md` copies at `.claude/skills/`, `.codex/skills/`, and `.pi/agent/skills/` are byte-identical to each other, describe the repaired auto-commit behavior including its ownership boundary, and retain their original step order, commands, and finalize-message template.

## Done Means

A standalone issue merge runs finalize, rebase, merge, and cleanup entirely through the shipped scripts with no hand-run git recovery.

## Grounding Anchors

- `issues/config.yaml` - lifecycle roots, branch prefix, and configured grounding entry points.
- `issues/.scripts/lifecycle.ts` - `resolveSlug`, `resolveIssueArtifactOwnership`, `isOwnedIssueArtifactPath`: the ownership primitive and the throw that defect A hits.
- `issues/.scripts/prune-worktree.ts` - `removeManagedWorktree`, `dirtOutsideBoundary`, `createFixtureRepo`, `runSelfTest`: the call site that resolves ownership before any git work, and the series fixture shape to mirror.
- `issues/.scripts/auto-commit-if-dirty.ts` - `runAutoCommit`, `isIssueLifecyclePath`, `createFixtureRepo`, `runSelfTest`: the ownership-blind skip that causes defect B, and the standalone-only fixture repo.
- `issues/.scripts/merge-branch.ts` - `runMerge`, `mergeOwnIssueArtifactDeltas`, `restoreOwnIssueRoot`, `branchIssueArtifactDeltas`: the downstream consumer that both bounds the blast radius and changes route.
- `package.json` - `hooks:verify`, `hooks:verify:core`, `framework:verify:core`: which self-tests the aggregate verify targets actually run.
- `C:/Users/ijura/.claude/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.codex/skills/merge-issue/SKILL.md`, `C:/Users/ijura/.pi/agent/skills/merge-issue/SKILL.md` - `## Merge Workflow` step 1, `## Support Files`: the workflow step order that produces both defects, the prose the repair falsifies, and the three-copy replication surface. Verified byte-identical by `diff` in this pass.
- `.claude/docs/reference-index.md` - checked for rows covering these scripts.

## Doc/Code Tensions

- `.claude/docs/reference-index.md` carries a row for `issues/.scripts/classify-merged-issue-roots.ts` but none for `prune-worktree.ts`, `auto-commit-if-dirty.ts`, `merge-branch.ts`, or `resolve-worktree.ts`. `issues/` is not listed in `grounding.indexed_scopes` in `issues/config.yaml`, so the index is inconsistent with its own declared scope: one sibling script is indexed and the rest are not. Recorded as an observation; the operator scoped it out of this issue, so the inconsistency stands.
- `bun run hooks:verify` is treated across the issue artifacts as the umbrella verification gate, but `hooks:verify:core` invokes none of the `issues/.scripts/` suites, and `lifecycle.ts --self-test` runs only under `framework:verify:core` (`package.json:75`, `package.json:87-88`). A green `hooks:verify` is therefore not evidence that the changed scripts' fixtures passed. Resolved inside this issue by naming the four suites explicitly in the checklist rather than by rewiring the verify targets.

- The `merge-issue` skill's `## Support Files` section describes `prune-worktree.ts` with an explicit ownership boundary ("using `--force` only when all dirty paths are inside the owned standalone issue root or owning series container") but describes `auto-commit-if-dirty.ts` with none. That documented asymmetry is the same contradiction the code carries and this issue removes: one script ownership-aware, the other ownership-blind. Resolved inside this issue by giving both bullets one ownership rule. Related: NORMALIZE frames dirty-at-merge as "the rare uncommitted-at-merge path", which the reported defect contradicts - the issue's own `plan.md` review addendum is dirty at merge time on the normal path.
- The earlier version of this brief asserted the `merge-issue` skill "cannot be edited by a repo issue" and named a single copy. Both halves were wrong: three copies exist, all writable, all byte-identical. Corrected in `## User Intent Snapshot`, `## Scope`, and `## Non-Goals` during synthesis follow-up.

## Addendum Log

- 2026-07-25 - Issue created by Claude from the `resume-dispatch-semantics` merge follow-up; planning grill pass requested in the same invocation.
- 2026-07-25 - Planning grill round 1 by Claude: four operator answers settled issue scope, both repair shapes, and the verification bar; no consultant position written in this pass.
- 2026-07-25 - Planning synthesis by Claude from both independent positions and both rebuttal addendums; two forks resolved in Codex's favor, series fixture and merge-route recording adopted from both, verify-target coverage gap added from live `package.json`.
- 2026-07-25 - Operator correction: the `merge-issue` skill has three global copies (`.claude`, `.codex`, `.pi/agent`), verified byte-identical. Scope extended to the two sentences the repair falsifies, with a byte-identical three-copy edit rule and `diff` verification; workflow steps, commands, and the finalize-message template stay out of scope.
