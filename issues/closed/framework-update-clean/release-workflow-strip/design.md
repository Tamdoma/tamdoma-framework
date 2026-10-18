# Design: release-workflow-strip

## Binding decisions, verbatim

### Release workflow (Q1: Does the release snapshot stop shipping `.github/workflows/release-branch.yml`, amending the closed lock "Foreclosed: producer strip list beyond issues/"?)
2026-10-17, A's pick under autopilot (not an operator answer), after [forks-merged](../slots/forks-merged.md) and [B's rebuttal](../slots/forks-rebuttal-B.md):
1. The release index drops exactly `.github/workflows/release-branch.yml` next to `issues`. Main keeps the file. Amends the closed strip-list lock for this one file (A,B).
2. One release-tree builder is used by the workflow's publish step and by both test builders (`test/release-publisher.ts`, `test/replay-consumer.ts`), so the proof runs what the workflow runs. The proof shows the exact file excluded, main still holding it, `issues` excluded and an unrelated workflow kept (A,B after B R6).
3. Installed copies leave through installed ownership. A consumer that deleted the file by hand gets no local edit (A,B).
- Rejected: keep shipping it, because consumer pushes fail (#250). Strip all of `.github/` or every workflow, because no evidence covers other files (B).
- Standing dissent: none.

### Retired files
Excluded: owned by the sibling leaf retired-file-removal. This leaf relies on today's installed-owned removal for stamped consumers and claims nothing about markerless-origin copies.

### Lens pull-asset
Excluded: #249 is under the chart's Off route.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof route is the leaf's own fixtures, run by `bun run test:factory-update`, which is neither a blocking check nor a merge check. No new runner and no change to `issues/config.yaml` (A,B).
- The proof runs the publish-step command taken from the changed workflow file, against a disposable local framework repo and origin with no installed project packages, and checks the resulting release tree. A deliberate bypass of the builder in that step must turn the proof red. This boundary is settled before merge and does not rely on the later GitHub run (A,B).
- The updater fixture harness consumes the built releases. No outside call is needed (A).
- The three copies of the drop list become one definition. Tests keep independent expected results: they name the paths that must be absent and present, never a copied list.
- No auth, secrets or browser is involved.

## Leaf architecture
Owned surfaces: `.github/workflows/release-branch.yml` (the publish step), one new shared release-tree builder under `.claude/skills/admin-factory-update/scripts/`, `.claude/skills/admin-factory-update/test/release-publisher.ts`, `.claude/skills/admin-factory-update/test/replay-consumer.ts`, and new or extended `*.fixtures.ts` files under `.claude/skills/admin-factory-update/test/` that `test/run-fixtures.ts` discovers (A,B).

Literal interfaces:
- The release drops exactly `issues` and `.github/workflows/release-branch.yml`.
- The workflow keeps its trigger, permissions, concurrency, bun 1.4.2 setup, lockfile step, bot identity, parents (previous release first, then the main commit), its "release already matches" no-op and its push to `refs/heads/release`.

States and preconditions this leaf changes:
- The publish step runs on `ubuntu-latest` with full history and bun 1.4.2 but no installed packages (`release-branch.yml:18-27`), so the builder uses only bun built-ins and git.
- `test/replay-consumer.ts` builds a release with one parent and no previous release, while the workflow and `test/release-publisher.ts` use two. Open for the plan: the builder's parameters that serve all three without changing what each test proves.
- Once the publishers strip the workflow, an ordinary fixture pair no longer ships it in either release, so the installed-copy case (criterion 3) needs an old release that actually contains `release-branch.yml`. Open for the plan: building that old release with the existing temporary-repo setup, without a new harness mode (B).
- Release history walked by the updater (`readShippedTuples`) follows first parents, so the parent order must not change.

Exclusions: no other `.github/` file, no change to the updater, no new workflow, no change to what consumers do with `issues/`.

Dependencies: none.
