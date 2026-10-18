# Release workflow

## Question
Q1: Does the release snapshot stop shipping `.github/workflows/release-branch.yml`, amending the closed lock "Foreclosed: producer strip list beyond issues/"?
- Remove only release-branch.yml (B,C).
- Keep shipping it, and consumer pushes keep failing without the workflow token scope.

### Carries
- Closed lock: issues/closed/framework-update-snapshot/chart/forks/ownership.md line 10, ".github/ ship" and "Foreclosed: producer strip list beyond issues/".

## Findings
- `release-branch.yml:39` removes only `issues` from the release index (C).
- New evidence since that lock: consumer pushes fail without the GitHub workflow token scope, and deleting the file locally halts update with localEdits (#250).
- The strip list exists three times: `.github/workflows/release-branch.yml:39`, the test publisher `.claude/skills/admin-factory-update/test/release-publisher.ts:36` ("exactly as release-branch.yml"), and the replay build `.claude/skills/admin-factory-update/test/replay-consumer.ts:244`. Changing only the workflow lets the fixtures keep shipping the file (A).
- Installed copies retire through normal update ownership (`run-factory-update.ts:404-412`) (B,C). Map A's whole-.github variant is dropped (A spot-check).
- Local proof 2026-10-17 (A): on a throwaway `git clone --shared` of HEAD ef896529d (git 2.56.0), with a temporary index, `git read-tree`, then `git rm -rq --cached --ignore-unmatch -- issues .github/workflows/release-branch.yml`, then `git write-tree` gave a tree with no `.github` path and no `issues` path, exactly one file fewer than HEAD without `issues/`. The clone was deleted and its absence checked. Limits: no push and no Actions run, so the workflow's own runner environment is not exercised.
- Read-only proof 2026-10-17 (A): `gh run list -R Tamdoma/tamdoma-framework --workflow release-branch.yml -L 3` as the operator's gh login showed runs 39051462600, 39050566543 and 39049350484 completed with success, the latest on ef896529d. The job checks out full history and sets up bun 1.4.2 (`release-branch.yml:18-23`) but installs no packages (`bun install --lockfile-only`, `:27`), so a shared builder run there may use only bun built-ins. Limits: no workflow was triggered, so the changed step itself runs first at merge.

## Taken
2026-10-17, A's pick under autopilot (not an operator answer), after [forks-merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md):
1. The release index drops exactly `.github/workflows/release-branch.yml` next to `issues`. Main keeps the file. Amends the closed strip-list lock for this one file (A,B).
2. One release-tree builder is used by the workflow's publish step and by both test builders (`test/release-publisher.ts`, `test/replay-consumer.ts`), so the proof runs what the workflow runs. The proof shows the exact file excluded, main still holding it, `issues` excluded and an unrelated workflow kept (A,B after B R6).
3. Installed copies leave through installed ownership. A consumer that deleted the file by hand gets no local edit (A,B).
- Rejected: keep shipping it, because consumer pushes fail (#250). Strip all of `.github/` or every workflow, because no evidence covers other files (B).
- Standing dissent: none.
