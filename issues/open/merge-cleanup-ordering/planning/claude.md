# Position

Both defects are one defect wearing two coats: `prune-worktree.ts` and `merge-branch.ts` already consume the shared ownership primitive `resolveIssueArtifactOwnership` / `isOwnedIssueArtifactPath` (`issues/.scripts/lifecycle.ts`), while `auto-commit-if-dirty.ts` reimplements an ownership-blind `issues/open/` prefix test in `isIssueLifecyclePath` (`issues/.scripts/auto-commit-if-dirty.ts:28-30`). The repair is not new machinery. It is deleting the second opinion and moving one existing call to the point where it is actually needed.

Three grounded observations shape my recommendation.

**1. Defect A is a pure statement-order problem, not a semantics problem.** `removeManagedWorktree` resolves ownership on line 48 and only reads porcelain on line 49 (`issues/.scripts/prune-worktree.ts:44-53`). Ownership is consumed by exactly one expression - `dirtOutsideBoundary(porcelain, ownership)` on line 50 - which is dead weight when `porcelain` is empty. Swapping the two reads and gating the ownership resolution behind a non-empty porcelain check is a three-line edit that removes the throw from the happy path without touching the refusal path at all. No fallback boundary, no second source of ownership truth, no new export.

**2. Defect B's blast radius is already contained by `merge-branch.ts`, which the operator scoped as a non-goal.** This is the finding that most changes how the repair should be judged. My first concern about making the issue's own folder commit-eligible was that the worktree's `state.yaml` is an inert lifecycle snapshot, so committing it would carry a stale phase onto the branch and back into `main`. Live code already answers that: `restoreOwnIssueRoot` rewrites the issue's `artifactRoot` and every `sharedArtifactPaths` entry back to the pre-merge control-root content before the merge commit is written (`issues/.scripts/merge-branch.ts:74-80`, invoked from `mergeOwnIssueArtifactDeltas` at `issues/.scripts/merge-branch.ts:102`), and the shipped fixture asserts exactly that outcome (`issues/.scripts/merge-branch.ts:218`). The worktree snapshot cannot win. Therefore **no `state.yaml` carve-out belongs in the finalize commit filter** - adding one would re-create the exact pathology this issue exists to remove: a second, narrower ownership rule living beside the shared one.

**3. The repair silently promotes a rare merge path to the default merge path.** Today, because `isIssueLifecyclePath` strips all issue-folder dirt, a finalize commit almost never carries issue-artifact deltas, so `runMerge` falls through to the plain merge at `issues/.scripts/merge-branch.ts:124-128` and can fast-forward. After the repair, essentially every standalone merge will carry `issueArtifactDeltas.own`, so `runMerge` will take the `mergeOwnIssueArtifactDeltas` branch at `issues/.scripts/merge-branch.ts:120-122`, which forces `--no-ff --no-commit` plus a restore pass. That path is already implemented and already fixture-covered, so this is a behavior shift rather than a break - but it means `merge-branch.ts` returning `fast-forward` for a standalone issue becomes rare, and the plan must record that as expected rather than as a regression.

# Recommended Direction

**Defect A - `issues/.scripts/prune-worktree.ts`.** Reorder `removeManagedWorktree` so the porcelain read happens first, and resolve ownership only inside the dirty branch. Keep it inline; do not extract a named helper. The function is seventeen lines with one call site, `dirtOutsideBoundary` is already the extracted seam the self-test asserts against (`issues/.scripts/prune-worktree.ts:40-42`, `issues/.scripts/prune-worktree.ts:120-121`), and a second helper would add an indirection the host codebase's sibling scripts do not use.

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

**Defect B - `issues/.scripts/auto-commit-if-dirty.ts`.** Narrow `isIssueLifecyclePath` rather than delete it, and compose it with the shared primitive. Deletion is not available: `isOwnedIssueArtifactPath` alone cannot distinguish a deliverable such as `src/feature.txt` from another issue's artifact, because both are unowned. Two predicates are genuinely required - one asks "is this lifecycle territory", the other asks "is it mine". The eligibility rule becomes a single derived predicate:

```ts
const isForeignIssueArtifact = (repoPath: string): boolean =>
  isIssueLifecyclePath(repoPath) && !isOwnedIssueArtifactPath(ownership, repoPath);
```

with `eligiblePaths` as the complement and `skippedIssuePaths` as the matches, replacing `issues/.scripts/auto-commit-if-dirty.ts:76-77`.

Resolve `ownership` **after** the clean early-return at `issues/.scripts/auto-commit-if-dirty.ts:72-74`, mirroring the defect-A ordering. A clean worktree must never be able to throw a slug-resolution error, and this costs nothing.

Leave the `issues/open/` literal inside `isIssueLifecyclePath` hardcoded. `merge-branch.ts` hardcodes the same literal in its diff pathspec (`issues/.scripts/merge-branch.ts:53`), so the hardcode is the established sibling-script pattern; routing it through `activeIssuesRoot` (`issues/.scripts/lifecycle.ts:291`) would be a third convention introduced by a bug fix.

Update the skipped-path report wording from `issue-folder path(s)` to name foreignness, since after the repair a skipped path is by definition another issue's.

**Verification.** Both repairs land in the shipped `--self-test` suites, plus `bun run hooks:verify`. No new harness.

# Risks

Severity-ordered.

1. **Merge path promotion (medium).** As above: standalone merges shift from the plain-merge branch to `mergeOwnIssueArtifactDeltas`. Mitigation is documentary, not code - record in the plan that `{"type":"merge-commit"}` is now the expected standalone result and that `fast-forward` becoming rare is not a regression. No change to `merge-branch.ts` is needed or wanted.
2. **Dirty-plus-deleted-state still throws an unhelpful error (low, accepted).** If a worktree is dirty *and* `issues/open/<slug>/state.yaml` is already gone, the defect-A repair still reaches `resolveIssueArtifactOwnership` and surfaces `Expected <slug> at issues/open/<slug>/state.yaml ...` (`issues/.scripts/lifecycle.ts:560`) instead of `Refusing to remove dirty worktree`. This is the operator-settled tradeoff - the refusal path stays intact whenever dirt exists - and wrapping it for a nicer message would mean a catch-and-rethrow around a call whose failure is genuinely informative. Recommend leaving it and pinning it with a fixture so the behavior is deliberate rather than incidental.
3. **Series-leaf finalize is untested in `auto-commit-if-dirty.ts` (low, but must be closed).** Its fixture repo builds only `issues/open/sample/state.yaml` (`issues/.scripts/auto-commit-if-dirty.ts:52`). Under the repair, a series leaf's owned surface widens to include the shared `issues/open/<series>/state.yaml` and `SERIES.md` (`issues/.scripts/lifecycle.ts:588-595`), so those files become commit-eligible from a leaf worktree for the first time. `restoreOwnIssueRoot` neutralizes them at merge, but the eligibility change is real and currently has zero coverage on this script. `prune-worktree.ts` already ships series fixtures (`issues/.scripts/prune-worktree.ts:135-152`); mirror that shape.
4. **Two existing assertions invert (low).** `ownDirtFixture` and `onlyIssueDirtFixture` (`issues/.scripts/auto-commit-if-dirty.ts:104-128`) currently assert that the issue's own dirt is skipped and the branch tip is unchanged. Both must be rewritten to assert the opposite. That is the intended fail-before-repair signal, but it means the self-test cannot be left untouched and reviewers must not read the inversion as a weakened test.

# Simpler Alternative

Fix only defect A and leave `auto-commit-if-dirty.ts` alone, accepting one manual `git add issues/open/<slug> && git commit` per merge.

I reject it. It is smaller by one file but it leaves the contradiction in place - the same bytes remain simultaneously safe to force-delete and unsafe to commit - and it preserves a manual git step inside the exact workflow whose purpose is to have none. The operator already settled that both defects belong here, and the evidence supports it: the second repair is roughly six lines plus fixtures.

A genuinely smaller variant worth naming: within defect B, resist any temptation to also unify `parsePorcelainPaths` (`issues/.scripts/auto-commit-if-dirty.ts:13-26`) with the near-identical `porcelainPaths` in `issues/.scripts/prune-worktree.ts:25-38`. They differ only in the trailing `Set` dedupe. It is real duplication and a legitimate follow-up, but hoisting a third function into `lifecycle.ts` during a merge-blocking bug fix widens the change surface for no acceptance-criteria gain. Note it; do not do it here.

# Checklist

**Workstream 1 - `issues/.scripts/prune-worktree.ts` (defect A)**

- [ ] In `removeManagedWorktree`, move the `gitText(dir, ["status", "--porcelain", "-z"])` read above the ownership resolution.
- [ ] Gate `resolveIssueArtifactOwnership(execRoot, name)` and the `dirtOutsideBoundary` refusal inside a `porcelain.length > 0` branch.
- [ ] Leave the throw message, `PruneResult` shape, and the `forced` flag semantics byte-identical.
- [ ] Keep `dirtOutsideBoundary` exported and unchanged; the two direct self-test assertions on it must keep passing untouched.

**Workstream 2 - `issues/.scripts/auto-commit-if-dirty.ts` (defect B)**

- [ ] Import `isOwnedIssueArtifactPath` and `resolveIssueArtifactOwnership` from `./lifecycle.ts` alongside the existing `normalizeRepoPath` / `readConfig` import.
- [ ] Resolve `ownership` in `runAutoCommit` after the clean early-return, before the eligibility filter.
- [ ] Replace the `isIssueLifecyclePath` filter pair with the `isForeignIssueArtifact` composition; keep `isIssueLifecyclePath` as the lifecycle-territory test with its `issues/open/` literal intact.
- [ ] Update the skipped-path report string to name foreign-issue paths.
- [ ] Leave `parsePorcelainPaths`, `AutoCommitError`, the CLI argument contract, and both exit codes unchanged.

**Workstream 3 - fixtures**

- [ ] `prune-worktree.ts`: add a fixture that deletes `issues/open/sample/state.yaml` from the control root, leaves the worktree clean, and asserts `removeManagedWorktree` returns `forced: false` with the worktree gone. Must throw before the repair.
- [ ] `prune-worktree.ts`: add a fixture with the control-root state deleted **and** worktree dirt present, asserting the slug-resolution throw - pinning risk 2 as deliberate.
- [ ] `auto-commit-if-dirty.ts`: invert `ownDirtFixture` to assert 2 files committed and a clean worktree afterward.
- [ ] `auto-commit-if-dirty.ts`: invert `onlyIssueDirtFixture` to assert the commit lands and the branch tip advances.
- [ ] `auto-commit-if-dirty.ts`: keep `crossIssueDirtFixture` asserting 1 committed file plus 1 skipped foreign path, updated only for the new report wording.
- [ ] `auto-commit-if-dirty.ts`: extend `createFixtureRepo` with the series shape used by `prune-worktree.ts` (series `state.yaml`, `SERIES.md`, two leaf roots) and add a leaf-worktree fixture asserting leaf-owned dirt plus shared `state.yaml`/`SERIES.md` commit while sibling-leaf dirt is skipped.

**Workstream 4 - verification and regression**

- [ ] `bun issues/.scripts/prune-worktree.ts --self-test` green.
- [ ] `bun issues/.scripts/auto-commit-if-dirty.ts --self-test` green.
- [ ] `bun issues/.scripts/merge-branch.ts --self-test` green - unchanged file, but it is the consumer whose exercised path shifts.
- [ ] `bun issues/.scripts/lifecycle.ts --self-test` green - the ownership primitive gains a second consumer.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` exit 0.
- [ ] Confirm each new or inverted fixture fails against the pre-repair source before the repair is applied.

**Preservation constraints**

- [ ] No change to `merge-branch.ts`, `classify-merged-issue-roots.ts`, `resolve-worktree.ts`, or the `transition` verb.
- [ ] No change to `resolveIssueArtifactOwnership` or `isOwnedIssueArtifactPath` signatures or semantics.
- [ ] No new exported symbol in `lifecycle.ts`.
- [ ] No `.claude/docs/reference-index.md` rows added.
- [ ] Foreign-issue dirt remains uncommittable and foreign-dirt worktrees remain unremovable.

# Rebuttal Addendum

Codex's independent position and mine converge on the substance: reorder `removeManagedWorktree` so ownership resolves only in the dirty branch, keep it inline, compose `isOwnedIssueArtifactPath` with a retained `isIssueLifecyclePath` in `runAutoCommit`, and verify inside the two shipped `--self-test` suites. I do not contest any of that, and Codex's independent derivation of "keep `isIssueLifecyclePath` as the broad namespace classifier" settles the brief's second open question with the same reasoning I reached: the two predicates answer different questions, so deleting one is not simplification.

Three gaps, severity-ordered. None invalidates the recommendation; all belong in the synthesized plan.

**1. The position never accounts for the merge-path promotion it causes (material).** Making own issue-folder dirt commit-eligible means the finalize commit now carries `issueArtifactDeltas.own`, so `runMerge` stops falling through to the plain merge and instead takes the `mergeOwnIssueArtifactDeltas` branch with its forced `--no-ff --no-commit` (`issues/.scripts/merge-branch.ts` - `runMerge`, `mergeOwnIssueArtifactDeltas`). A path that fires rarely today becomes the standalone default. Codex's risk register lists four risks and none is this one. The repair is still correct - that path is implemented and fixture-covered - but a plan that does not record it invites the next operator to read a vanished `fast-forward` result as a regression introduced by this issue.

**2. The safety of committing the worktree's `state.yaml` is assumed rather than grounded (material).** Codex's eligibility rule admits the whole owned artifact root, which includes `issues/open/<slug>/state.yaml` and, for a leaf, the shared `state.yaml` and `SERIES.md` (`issues/.scripts/lifecycle.ts` - `resolveIssueArtifactOwnership`). Those are inert worktree snapshots. The position is silent on what happens when a stale snapshot rides the branch into `main`. Silence lands on the right answer here only because `restoreOwnIssueRoot` rewrites the artifact root and every shared path back to the pre-merge control-root content before the merge commit is written (`issues/.scripts/merge-branch.ts` - `restoreOwnIssueRoot`, asserted by the own-state fixture in `runSelfTest`). That reason must be in the plan, because without it the obvious defensive move is a `state.yaml` carve-out in the commit filter - and a carve-out would re-create the exact pathology this issue removes: a second, narrower ownership rule beside the shared one. I read Codex's silence as agreement with the outcome and supply the missing justification rather than opposing the rule.

**3. Codex's own series risk is not covered by Codex's own checklist (concrete gap).** Its second risk correctly requires that series ownership admit only the leaf root plus the exact shared paths, and correctly says the suites should exercise the shared helper rather than duplicate its rules. But the checklist adds no series fixture to `auto-commit-if-dirty.ts`, and that script's `createFixtureRepo` builds only `issues/open/sample/state.yaml` - it has no series state, no `SERIES.md`, and no leaf roots (`issues/.scripts/auto-commit-if-dirty.ts` - `createFixtureRepo`). The widened leaf surface would therefore ship untested on the one script this issue changes. `prune-worktree.ts` already builds the series shape (`issues/.scripts/prune-worktree.ts` - `createFixtureRepo`, `runSelfTest`), so the fix is to mirror that fixture, not to invent one.

One sharpening rather than a disagreement. Codex's third risk says foreign dirt left behind will make "the merge halt visibly". The halt is real but its source is worth naming precisely: `runAutoCommit` returns its skip report and the CLI exits 0, so nothing in our scripts stops. The stop comes one step later from git refusing the NORMALIZE rebase with an unstaged-changes error that names the file but not the ownership reason. The cross-issue hard stop in `merge-branch.ts` does not cover this, because it inspects committed branch deltas, not worktree dirt (`issues/.scripts/merge-branch.ts` - `branchIssueArtifactDeltas`). That is acceptable and in scope for nothing here, but it is the same shape as defect B, so the plan should record it as expected behavior or a future operator will open it as a third defect.

Two Codex items I adopt over my own. Its checklist phrasing for the auto-commit fixtures - assert `HEAD` advances and status becomes clean - is a better acceptance signal than my file-count assertions, because it tests the property the issue actually cares about (rebase can proceed). And its explicit "do not add rename reconciliation" guardrail, anchored to the existing comment in the suite, is worth carrying into the plan's preservation constraints; I had left it implicit.

## Addendum Log

- 2026-07-25 - Placeholder file created during issue scaffolding.
- 2026-07-25 - Claude independent planning position written against `planning/plan.md` after grounding in `lifecycle.ts`, `prune-worktree.ts`, `auto-commit-if-dirty.ts`, and `merge-branch.ts`.
- 2026-07-25 - Claude rebuttal addendum written against Codex's independent planning position.
