# Position

Codex recommends approving this leaf as the one-time retirement pass, with the implementation plan biased toward removal of path-as-state machinery rather than preserving compatibility for stale prefixed paths. The issue lifecycle phase must remain the `state.yaml` value, the series index must remain a stateless locator table, and execution markers must remain separate from both issue lifecycle phase and blueprint phase. `.claude/docs/llm-context.md`

The planning brief is correctly scoped as a migration leaf, not as a behavior redesign. Leaf 03 already froze transitions to field-only writes, so this leaf should finish the representation change by stripping the stale prefixes, deleting bridge-era readers and skill prose, and adding only the deferred fail-loud classifier guard. The reference index already frames issue lifecycle authority as split between global issue skills, `issues/.scripts/lifecycle.ts`, and `issues/config.yaml`; this leaf should leave that ownership split intact while updating the concrete contracts those surfaces enforce. `.claude/docs/reference-index.md`

The six gates should resolve as follows:

1. Gate 1: strip all 19 live prefixed issue paths, update every live locator/reference that names those paths, and do not materialize the `pr-blueprint-phasing` phantom rows. The phantom rows are pre-existing index drift: strip their File-column prefixes if the row remains, but do not create missing folders or invent `state.yaml` entries inside this leaf.
2. Gate 2: surgically remove only `merge-issue` path-as-state coping. The current NORMALIZE step mixes dead prefix defenses with still-useful merge hygiene, so the plan should delete duplicate-prefix scans, staged-rename reconciliation, prefixed-path `git restore`/`git stash` recipes, D3, and D7 while keeping target `D-merge` confirmation, dirty-worktree commit, rebase, and main-ref stability checks.
3. Gate 3: surgically remove only `consult-issue` name-sync and prefix-duplicate machinery. Keep the active-worktree write-location rule and the series-slug collision check, because both protect live workflow surfaces independent of lifecycle prefixes.
4. Gate 4: collapse `lifecycle.ts` live artifact discovery to marker-only discovery after the rename commit, and repurpose prefix parsing as error detection rather than identity resolution. `parseIssueRootName` may survive as a narrow detector/parser used by tests and fail-loud checks, but no normal live discovery path should depend on a prefixed name.
5. Gate 5: update `classify-merged-issue-roots.ts` so top-level `issues/*.md` files are root seeds by basename, then add the deferred fail-loud case for a top-level prefixed standalone directory without `state.yaml`.
6. Gate 6: keep documentation edits minimal. `llm-context.md` already carries the issue-lifecycle vocabulary split; `naming-convention.md` and `phase-lifecycle.md` do not need duplicate issue-lifecycle prose unless a row or sentence becomes actively misleading.

The most important implementation constraint is sequencing. The pure `git mv` pass must land before bridge-plumbing removal, because `createdForCurrentRepresentative` currently exists to keep `created` stable during staged renames. After the rename is committed, the module can rely on `git log --follow` against marker-only paths and the bridge fallback becomes dead weight.

# Recommended Direction

Use a staged implementation plan with hard boundaries:

1. First commit: pure renames only.
   - `git mv` the 6 `issue-state-refactor` seed files, 10 `pr-blueprint-phasing` leaf-root folders, and 3 standalone root seed files.
   - Do not include content edits in this commit.
   - Verify `git --no-pager diff --summary` shows only the expected renames.

2. Second commit: locator and reference fixups.
   - Update both `SERIES.md` File columns and parent seed references.
   - Update the `issues/refactor-issues.md` literal in `issues/.scripts/lifecycle.ts`.
   - For the `pr-blueprint-phasing` phantom rows, strip the stale prefix from their File cells if the rows are retained, but do not create folders for leaves absent from `state.yaml`.

3. Third commit: in-repo executable retirement.
   - Change `artifactMarkerSlug` / `collectPhysicalArtifacts` to accept only marker-shaped artifacts for normal discovery.
   - Remove `createdForCurrentRepresentative` and `stagedRenameSourceFor` after the pure rename has committed.
   - Keep or rename `parseIssueRootName` only if it is used as a fail-loud prefix detector, not a live identity helper.
   - Extend `--self-test` for marker-only artifact discovery and stray-prefix failure.

4. Fourth commit: classifier root-seed discovery and F6/D3 guard.
   - Treat every top-level `issues/*.md` as a root seed with slug equal to the basename.
   - Throw on a top-level directory whose name parses as a lifecycle-prefixed issue root and lacks `state.yaml`.
   - Preserve series-leaf discovery through `findSeriesLeavesByPhase`.

5. Fifth movement: global skill retirement in both trees.
   - Apply behavior-equivalent edits to `~/.claude/skills/merge-issue/SKILL.md` and `~/.codex/skills/merge-issue/SKILL.md`.
   - Apply behavior-equivalent edits to `~/.claude/skills/consult-issue/SKILL.md` and `~/.codex/skills/consult-issue/SKILL.md`.
   - Diff the two trees for each skill after editing.

6. Final movement: minimal documentation hygiene and full verification.
   - Prefer no-op or one-line pointer edits in `naming-convention.md` and `phase-lifecycle.md` unless reference-index drift requires more.
   - Keep `framework:verify` from sourcing mutable live issues; use `lifecycle.ts --self-test` for fixture-safe lifecycle law and `--audit-bridge` as the explicit live-series audit lane. `.claude/docs/framework-overview.md`

# Risks

- The highest risk is removing bridge code before the rename is committed. If `createdForCurrentRepresentative` disappears while the strip is only staged, `assertSeriesMatchesPhysical` can lose the historical `created` link for the new representative path.
- The second risk is over-deleting `merge-issue` NORMALIZE. The path-as-state pieces should die, but ordinary pre-merge hygiene still protects the target merge from dirty worktrees, stale branches, and a moving `main`.
- The third risk is over-deleting `consult-issue` worktree guidance. The name-sync clause is obsolete after slug-only invariant paths, but the rule that consultant files are written to an active worktree when one exists still matters until leaf 05 replaces the worktree model.
- The fourth risk is treating `pr-blueprint-phasing` phantom rows as part of the migration. They are real drift, but creating or deleting missing leaf roots would expand this issue beyond path representation retirement.
- The fifth risk is documentation churn. The docs named in the brief mostly use `prefix` and `phase` for skill and blueprint vocabulary, not issue lifecycle vocabulary, so duplicating issue-lifecycle explanations into them would re-scatter the vocabulary this series already consolidated in `llm-context.md`.

# Simpler Alternative

The simpler alternative is a narrower migration: perform the 19 `git mv` renames, update `SERIES.md` and parent-seed references, update classifier seed discovery, and defer all skill prose cleanup. I do not recommend that path because it leaves the framework describing and defending a failure mode the implementation has intentionally deleted.

A reasonable simplification inside the recommended path is to keep the `--audit-bridge` command name for now. Renaming the audit lane after the bridge is gone is cosmetic, touches user-facing command memory, and is not required for the invariant-path outcome.

# Checklist

- [ ] Confirm no active worktree exists for `issue-state-refactor/04-migrate-and-retire`; leave unrelated worktrees such as `worktree-pr-prompt-intake` alone.
- [ ] Run a pre-rename inventory and confirm exactly 19 prefixed paths under `issues/`.
- [ ] Commit the 19 prefix-strip renames as pure `git mv` changes.
- [ ] Update both series indexes and all parent-seed/cross-reference strings to slug-only or marker-only paths.
- [ ] Keep `pr-blueprint-phasing` phantom rows non-materialized; only normalize their retained locator text if they remain in `SERIES.md`.
- [ ] Remove staged-rename and dual-shape bridge plumbing from `issues/.scripts/lifecycle.ts` after the rename commit.
- [ ] Convert prefix parsing from live identity resolution to fail-loud detection only.
- [ ] Update `classify-merged-issue-roots.ts` so slug-only top-level seed files are classified and stray prefixed standalone directories without `state.yaml` throw.
- [ ] Remove `merge-issue` path-as-state NORMALIZE behavior, D3, and D7 from both global skill trees while retaining target merge hygiene.
- [ ] Remove `consult-issue` prefix-duplicate/state-sync/name-sync behavior from both global skill trees while retaining active-worktree write-location guidance and the series-slug collision check.
- [ ] Keep documentation edits minimal and single-source issue-lifecycle vocabulary in `llm-context.md`.
- [ ] Verify with lifecycle self-test, live-series audit, classifier self-test, framework verification, no-prefixed-path scan, no-dead-defense scan, and global-tree parity diffs.

## Rebuttal Addendum

Claude's position largely matches Codex's core direction: strip first, retire path-as-state defenses surgically, preserve merge hygiene and active-worktree write-location rules, keep series-slug collision protection, convert prefix parsing into a fail-loud detector, and keep the issue lifecycle phase authoritative in `state.yaml`. That agreement is important because it means synthesis should not reopen the leaf's thesis. The real planning work is to narrow the few places where Claude is slightly more aggressive or more explicit than Codex's first pass.

On Gate 1, I agree with Claude that the `pr-blueprint-phasing` phantom rows should not be materialized or deleted in this leaf. I would keep Codex's earlier wording slightly tighter: if the implementation edits that `SERIES.md` File column anyway, stripping the stale prefix text from retained phantom rows is acceptable, but the synthesized plan should name that as locator normalization only, not as reconciliation of the missing leaves. The series index is a stateless locator, while lifecycle phase lives in the series master `state.yaml`; creating or deleting absent leaves would be a content decision outside this representation retirement. `.claude/docs/llm-context.md`

On Gate 2, Claude's read of NORMALIZE is the right one. The synthesis should say "no path-as-state NORMALIZE logic remains," not "no NORMALIZE step remains." The current skill text combines obsolete duplicate-prefix and staged-rename handling with still-needed merge hygiene. Keeping the step name while deleting the path-as-state branches is the lowest churn path, and it preserves the global issue skill's prompt-native merge semantics while the local lifecycle module remains the parser/writer authority. `.claude/docs/reference-index.md`

On Gate 3, Claude is more forceful than Codex's first pass about deleting `## Issue State Sync Rule` wholesale. I accept that refinement. Once paths are invariant and state transitions are `state.yaml` writes, a rule whose purpose is keeping issue root names synced across checkouts is not merely stale; it can teach the wrong action. The active-worktree rule should survive only as write-location guidance, and the series-slug collision clause should survive either as its own short guard or inside the series materialization flow.

On Gate 4, I agree with Claude that `parseIssueRootName` should not remain a normal identity helper after this leaf. If it remains at all, it should be named or documented by usage as a prefix detector for fail-loud paths and tests. I also agree that renaming `--audit-bridge` is cosmetic and should be deferred unless the implementation naturally touches the command surface. The framework verification contract already separates fixture-safe lifecycle self-tests from explicit live issue audits, so the stale command name is less risky than broad CLI churn in this leaf. `.claude/docs/framework-overview.md`

On Gate 5, no disagreement: classifier root-seed discovery must stop depending on `parseIssueRootName`, because slug-only top-level `issues/*.md` files become the normal seed shape after the strip. The F6/D3 guard should be a top-level directory tripwire for a prefixed standalone root without `state.yaml`, not a fallback or repair path.

On Gate 6, I agree with Claude's DRY posture. The docs named in the brief do not carry literal issue-lifecycle-prefix prose, so the implementation should avoid scattering duplicate vocabulary explanations into `naming-convention.md` or `phase-lifecycle.md`. The resolved vocabulary belongs in `llm-context.md`; other docs need edits only if a concrete sentence or reference-index row is inaccurate. `.claude/docs/llm-context.md`

The synthesis should therefore adopt Claude's sharper wording on three points while preserving Codex's original boundaries: pure rename commit before bridge removal, phantom rows normalized only as retained locator text, and global skill edits applied behavior-equivalently across both trees. No user decision is required from this rebuttal; the two positions are aligned enough for synthesis after Claude writes its owned rebuttal.

## Rebuttal Of Rebuttal Addendum

Claude's rebuttal addendum is useful because it does not reopen the six gates; it tightens the synthesis contract around the places where Codex's first rebuttal was a little too loose. I agree with the main corrections, with two implementation-shape refinements so the final plan stays testable and minimal.

First, Claude is right that Gate 6 is not a zero-edit doc lane. Codex's earlier "single-source the vocabulary in `llm-context.md`" should be read as a concrete edit to that single source after the strip lands. The current vocabulary sentence still says visible legacy prefixes are shape cues "until the migration leaf retires them"; this leaf is that retirement, so the synthesized plan should require updating the sentence to the post-migration invariant: lifecycle phase lives in `state.yaml`, issue paths are slug-only or marker-only, and no visible lifecycle-prefix cue remains. The satellite-doc bar still stays high: `naming-convention.md` and `phase-lifecycle.md` should change only if a specific sentence or reference-index row is actively misleading. `.claude/docs/llm-context.md`

Second, Claude's "single named fail-loud detector" framing is stronger than Codex's "may survive" wording, and synthesis should adopt it. The important point is not that `parseIssueRootName` remains by that exact name; it is that the codebase has exactly one legacy-prefix recognizer, used only to throw on migration residue in `lifecycle.ts` and the classifier. Today `artifactMarkerSlug` silently accepts a prefixed name as identity, while `classify-merged-issue-roots.ts` imports the same parser to discover root seeds; both uses must stop being normal resolution paths. A rename to something like `parseLegacyIssuePrefix` would make the invariant harder to misuse, but the acceptance check should be behavioral: no normal discovery or seed classification depends on a prefixed name. `issues/.scripts/lifecycle.ts`; `.claude/workflow/scripts/classify-merged-issue-roots.ts`

Third, I agree the F6/D3 fixtures must be durable, not one-time verification. The precise implementation should reuse the existing classifier verification surfaces instead of adding a parallel harness: the classifier self-test should cover slug-only seed discovery and the stray prefixed directory failure, and `test-merge-docs-scripts.ts` should cover any exported pure helper needed to keep that behavior locked. The current hook test already imports classifier helpers, while `collectIssueRootSignals` is not exported today, so synthesis should name the expected durable cases and let implementation expose the smallest testable surface required. `.claude/workflow/scripts/classify-merged-issue-roots.ts`

The remaining points are now synthesis details, not disputes. Delete the `createdForCurrentRepresentative` pass-through rather than collapsing it; keep `framework:verify` away from live issue data and leave live series checks in `--audit-bridge`; keep both rename checks (`diff --summary` for pure renames, `git log --follow --diff-filter=A` for `created` preservation); and normalize retained phantom-row File text without materializing or deleting absent `pr-blueprint-phasing` leaves. No user decision is created by this second rebuttal round.

## Addendum Log

- 2026-05-31: Wrote Codex's independent planning position from `planning/plan.md`, configured grounding docs, and live repo surfaces without reading `planning/claude.md`. Confirmed the series state remains `P-draft`; the next consult step is the owned rebuttal round.
- 2026-05-31: Wrote Codex's planning rebuttal addendum against Claude's independent position only, without reading or answering Claude's rebuttal addendum. Confirmed the remaining durable phase step is the peer rebuttal before synthesis.
- 2026-05-31: Wrote Codex's explicit rebuttal-of-rebuttal addendum after the operator requested a deeper debate. Accepted Claude's concrete `llm-context.md` edit, single fail-loud detector framing, durable fixture requirement, wrapper deletion, and verification-lane wording while keeping the extra round bounded and leaving the leaf state unchanged.
