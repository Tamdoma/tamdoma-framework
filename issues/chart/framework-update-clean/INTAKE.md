# Intake: framework-update-clean

## Scope
framework:update removes framework files that a published release shipped and a later release dropped, on first adoption and on repos that already carry the installed-release marker, and the release stops shipping the framework's own release workflow.

Grouping approved by operator 2026-10-15 ("1a | 2a |").

Autopilot split 2026-10-17, A's pick "1a 2a 3a" (not an operator answer), recorded in [sysmap-merged](slots/sysmap-merged.md): adds #283 (A,B). Worked first, because the stale-file loop limits how fast every other fix reaches consumers.

Split 2026-10-17 by A under autopilot: #283 moved to [stray-rule-loading](../stray-rule-loading/INTAKE.md), because its four rule files predate the release genesis and the fix that removes the block changes what blocks, which the operator decides.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#250
- GitHub: Tamdoma/tamdoma-framework#255
- GitHub: Tamdoma/tamdoma-framework#249
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".
- Operator: 2026-10-17 chart-issues door, autopilot switch-on (verbatim under Source: operator 2026-10-17 autopilot).

## Source: Tamdoma/tamdoma-framework#250
# Release snapshot ships the framework's own .github/workflows/release-branch.yml into consumer repos

Source: Tamdoma/tamdoma-framework#250
URL: https://github.com/Tamdoma/tamdoma-framework/issues/250

Unverified intake.

## Observation
The `tamdomasource/release` snapshot (54fb57865e2dd475e487320456f73af47f2a7e2b) contains `.github/workflows/release-branch.yml`. That workflow is the framework repo's own release automation: on push to `main` it publishes `main` (without `issues/`) to a release branch.

`framework:update` treats it as a framework-owned path and installs it into consumer repositories. In a consumer repo it has no purpose, would push a stray release branch if it ever fired on the consumer's `main`, and its presence blocks `git push` for tokens without the OAuth `workflow` scope.

A consumer deleted it locally (commit message: "framework update: drop the upstream release-branch workflow"). `bun run framework:update --check` now lists it as a local edit, and `--overwrite` restores it.

## Location
`admin-factory-update` / `bun run framework:update`, release snapshot contents, `.github/workflows/release-branch.yml`.

## Reproduction
1. Run `bun run framework:update` in a consumer repo. The workflow is installed.
2. Delete it and commit.
3. Run `bun run framework:update --check`. It appears in the local-edit list. `--overwrite` brings it back.

Frequency: every update.

## Expected behavior
Framework-internal CI is not part of the consumer snapshot, so consumers never receive it and never see it as a local edit.

## Urgency
Every update stops on this file and needs `--overwrite`, which reinstalls it. Workaround: delete it again after each update.

## Source: Tamdoma/tamdoma-framework#255
# framework:update leaves retired framework files behind permanently when migrating from merge-based updates (no installed-release marker)

Source: Tamdoma/tamdoma-framework#255
URL: https://github.com/Tamdoma/tamdoma-framework/issues/255

Unverified intake.

## Observation
The first `bun run framework:update` run on a project with no `.claude/installed-release` marker (a project moving from merge-based updates to the snapshot updater) removes no retired framework files. After that run the marker names the new release, whose tree does not contain those files, so later updates never remove them either.

Observed on a consumer project updated to release `54fb57865e2dd475e487320456f73af47f2a7e2b` (previous state: merge of framework commit `dac218de3`):
- 363 tracked files under `.claude/` exist in the project but not in release 54fb57865. All 363 were in the dac218de3 framework tree, so they are retired framework files, not project files.
- Largest groups: `.claude/browser-core/` (47), hook tests (47), test-content-quality (87), dev-build-astro (36), test-audit-satellite-network (23), arch-create-analytics-config (21), test-audit-backlink-portfolio (21).
- Stale hook sources include `checksum-utils.ts`, `log-coverage.ts`, `pretool-web-surface.ts`, `pretool-bash-astro-init.ts`, `generate-checksums.ts`, `verify-astro-checksums.ts`, `classify-spec-bash-mutation.ts`, `validate-paragraph-rhythm.ts`, `validate-placeholders.ts`, `checksums.json`, and enforcement rules `integration-write-non-canonical.ts` and `variant-builder-no-browser.ts`.

Resulting failures:
1. Hook engine load error: `enforcement/engine.ts:58` loads every `.ts` in `rules/`. Stale `integration-write-non-canonical.ts` imports `splitShellSegments`, which the new `browser-policy.ts` no longer exports.
2. `bun run hooks:typecheck` fails with 21 errors, all in stale `classify-spec-bash-mutation.ts` (missing exports from `browser-policy`).

Reporter-cited code: `run-factory-update.ts:194-198` (readMarker, hasMarker=false), `:325-341` (ownedPaths = new release paths only), `:368-370` (markerless branch skips paths missing from new release), `:404-412` (removal only for paths in installed tree), `:755` (installedTree=null). The no-removal behavior on first adoption is documented in `issues/closed/framework-update-snapshot/snapshot-updater/plan.md:12`. Not OS-specific.

## Location
`bun run framework:update` (`admin-factory-update`, `run-factory-update.ts`), first adoption of the snapshot updater on a project previously updated by git merge.

## Reproduction
1. Project last updated by merging framework `main` at `dac218de3` (already containing the snapshot updater), so no `.claude/installed-release` marker exists.
2. Run `bun run framework:update` against release `54fb57865`.
3. Compare tracked `.claude/` files in HEAD with the release tree: files retired between dac218de3 and the release remain.
4. Run `bun run hooks:typecheck` and trigger hooks: typecheck errors and an engine rule load error.

Every project migrating from merge-based updates is expected to hit this.

## Expected behavior
Framework files retired upstream are removed by the update, or a supported cleanup path exists, so stale framework code does not break hooks or typecheck.

## Urgency
Breaks hook enforcement (rule load error) and leaves typecheck red until the stale files are found and deleted by hand. The condition is permanent once the marker is written. Workaround: manually `git rm` the files present in HEAD but absent from the release tree.

## Source: Tamdoma/tamdoma-framework#249
# Lens integration does not register existing pull-asset command, so framework updates drop it

Source: Tamdoma/tamdoma-framework#249
URL: https://github.com/Tamdoma/tamdoma-framework/issues/249

Unverified intake.

## Observation
`integrations/lens/commands/pull-asset.ts` exists (added in 76b36b75f, GET-only), but release 54fb57865 does not register it in the Lens integration. Every framework update removes the registration, and consumers re-add it locally (consumer commit 5c0c52517). `bun run framework:update` then stops with exit 2 listing these local edits:

- `integrations/lens/config.yaml`
- `integrations/lens/index.ts`

Consumer diff:

```diff
--- a/integrations/lens/config.yaml
+++ b/integrations/lens/config.yaml
@@ -31,6 +31,7 @@ commands:
   - partner
   - project
   - pull
+  - pull-asset
   - refresh-mockup-host
--- a/integrations/lens/index.ts
+++ b/integrations/lens/index.ts
@@ -9,6 +9,7 @@
 import pull from './commands/pull';
+import pullAsset from './commands/pull-asset';
 import refreshMockupHost from './commands/refresh-mockup-host';
@@ -30,6 +31,7 @@ const lens: IntegrationModule = {
     pull,
+    'pull-asset': pullAsset,
     'refresh-mockup-host': refreshMockupHost,
@@ -37,7 +39,7 @@ const lens: IntegrationModule = {
-  artifactScopedCommands: ['pull', 'verify-closures'],
+  artifactScopedCommands: ['pull', 'pull-asset', 'verify-closures'],
```

## Location
Lens integration (`integrations/lens/config.yaml`, `integrations/lens/index.ts`), `bun run framework:update` / admin-factory-update.

## Reproduction
1. In a consumer with the local `pull-asset` registration, run `bun run framework:update` against release 54fb57865.
2. Updater exits 2 listing the two Lens files as local edits.
Happens on every framework update.

## Expected behavior
The release registers `pull-asset` so `bun run integration lens pull-asset` works after an update without local edits.

## Urgency
Blocks clean framework updates. Workaround: rerun with `--overwrite` and re-apply the registration locally.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Source: operator 2026-10-17 autopilot
Before we continue charting onI pulled another series of issues. I want you to use autopilot mode from now on for these charts. Make sure you consolidate everything and do systemic fixes without changing or the framework or breaking anything. Look at these issues as systemic issues and think like a system stinker. Look at all the reinforcing loops and all of the balancing loops and fix all the issues. What are the wrong inflows and outflows and what actually makes the stock and flow analysis go wrong? Also look at the sensors for balancing loops and look at if the targets are wrong in the balancing loops. Consult with slot B (codex)

## Agent findings
Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #255 (A,B,C): with no marker, `run-factory-update.ts:368-370` skips paths absent upstream and ownedPaths covers only incoming paths (`:325-340`). readShippedTuples (`:555`) already walks release history (C). Locks: `issues/chart/legacy-update-adoption/forks/first-adoption.md:21` forecloses trusting main history (B, A spot-check), and closed `framework-update-snapshot/chart/forks/ownership.md` round 2 says "First adoption without a marker removes nothing retired." Consumers already stamped keep the retired files unless repaired (C). Retired enforcement rules keep loading through `enforcement/engine.ts:58` (C). Map A's pick (last merged main commit as installed tree) is dropped for breaking the first-adoption lock.
- #250 (A,B,C): `release-branch.yml:39` removes only `issues` from the release index. Closed ownership.md Taken: ".github/ ship" and "Foreclosed: producer strip list beyond issues/" (C, A spot-check). New evidence: consumer pushes fail without the GitHub workflow token scope, and deleting the file locally halts update with localEdits. Remove only release-branch.yml (B,C). Installed copies retire through normal update ownership (`run-factory-update.ts:404-412`, B,C).
- #249 (A,B,C): `integrations/lens/commands/pull-asset.ts` is absent on main and `index.ts:12,32,40` registers no pull-asset. Commit 76b36b75f is absent from local history. A and C read it as consumer-local, B holds that absence does not prove provenance (B rebuttal R3). Registration alone would import a missing file (B).

Systems map by A and B at ef896529d, 2026-10-17, covering the autopilot handed list (seeds #269 to #298 except #296, and the 17 open charts): [sysmap-merged](slots/sysmap-merged.md), [sysmap-A](slots/sysmap-A.md), [sysmap-B](slots/sysmap-B.md), rebuttal [B](slots/sysmap-rebuttal-B.md), handed list [sysmap-index](slots/sysmap-index.md). The cross-chart rules are in sysmap-merged under `## Cross-chart rules`, as corrected by rebuttal R2 and R3.
- Stale-file loop (A,B): no retirement leaves stale rules that block Skill calls, which leads to hand deletes and local edits, then updates that halt on local edits, then consumers running older code that re-hits fixed defects.
- Leanings from the map, not yet forks: retire exact shipped tuples on markerless and stamped repos while keeping local edits (A,B), stop shipping only the release workflow (B), keep #249 held on provenance (B).
