# Plan: noindex-dist-root

## Decisions

- D1. One scan-root authority. `assetsDirectoryFor` is the single resolver for
  "which directory under `project_root` holds the built pages". Its parameter
  narrows to `Pick<ProjectDeployConfig["worker"], "output_dir" | "repo_subdirectory">`
  so prep can call it on the raw handoff pair
  `{ output_dir: handoff.inputs.output_dir, repo_subdirectory: normalizeRepoSubdirectory(handoff.inputs.repo_subdirectory) }`.
  Both scan call sites become `path.join(handoff.inputs.project_root, assetsDirectoryFor(...))`.
  For `repo_subdirectory: "/"` the result is identical to today's join; for a
  subfolder project it resolves the same base the deploy's `assets.directory`
  uses. `assetsDirectoryFor`'s existing `INVALID_CONFIG` escape halt keeps the
  same message, phase (`validation/preflight`) and `expected_output_dir`
  suggestion, so the two escape tests are untouched.

- D2. Scan result gains a `status`. `detectAllNoindexDist` returns
  `{ status: "missing" | "empty" | "scanned"; allNoindex: boolean; pageCount: number }`
  (flat shape: `allNoindex` is always `false` for `missing`/`empty`; nothing
  indexes a missing folder as indexable or as all-noindex). `ENOENT`/`ENOTDIR`
  on the root read gives `status: "missing"`, an existing directory with zero
  `.html` pages gives `status: "empty"`, otherwise `"scanned"`. The read-error
  and per-page halt behavior is unchanged. No new registry, no second copy —
  the function stays the only sensor (design rule 4).

- D3. Prep keeps running with a missing or empty build folder and records the
  scan. `PrepEvidence` gains an optional `dist_scan?: { status, page_count }`
  field (schema `distScan` def added to `data/deploy-log.schema.json` and to
  `PrepEvidence`/`BringUpEvidence` in `scripts/libraries/contracts.ts`). Prep
  records `dist_scan` for every static run; `sitemap_skip` is still emitted
  only when `allNoindex`. A missing or empty folder therefore records
  `{ status: "missing" | "empty", page_count: 0 }`, claims no noindex skip and
  still runs `assertSitemapFinalizerPair` — satisfying the brief's "recorded
  as not scanned ... still requires the finalizer pair".

- D4. Bring-up fails a missing build folder by name. When
  `detectAllNoindexDist(join(project_root, assetsDirectoryFor(config.worker)))`
  returns `status: "missing"`, `runBringUp` halts
  `BUILD_OUTPUT_MISSING` (DeployHalt) with message
  `required build output folder is missing` and context
  `{ path: <resolved scan dir> }` in phase `validation/sitemap-host`. Empty
  records `dist_scan: { status: "empty", page_count: 0 }`, keeps
  `verifyDeployedSitemap`; scanned records `dist_scan` likewise and preserves
  today's `all_noindex`/`verifyDeployedSitemap` branch. `dry_run` and
  `runtime: emdash` never scan and record no `dist_scan` (unchanged).

- D5. Doc: `emit-deploy-config.md:49-50` `project_root` description becomes
  "Local build root where wrangler.jsonc is written and where the built pages
  are read from" (the `path_class: workspace-artifact-root` and sibling docs
  are out of leaf scope — design excludes them).

- D6. Real good case uses a real local Astro build. A minimal
  `src/pages/*.astro` is added inside the test fixture project, then
  `bun --cwd <projectRoot> run build` runs the real installed `astro build`,
  whose finalizer emits `dist/` HTML. The all-noindex proof writes
  `robots noindex` pages through the real build output; synthetic variations
  (one indexable page, missing folder, zero HTML) stay synthetic, labelled in
  test names, per design rule 3.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
  (`detectAllNoindexDist` ~752, `assetsDirectoryFor` ~409, `normalizeRepoSubdirectory` ~398,
  prep caller ~2174, evidence ~2233, bring-up caller ~3035)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
  (noindex suite ~2725-2870, subfolder suite ~2257-2380, live bring-up callers,
  fixture helpers ~688-860)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts`
  (`PrepEvidence` ~462, `BringUpEvidence` ~498, `SitemapVerification` ~377)
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json`
  (prep evidence ~80-102, `sitemapVerification` ~491)
- `.claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md`
  (`project_root` ~49-50, scan prose ~110)
- `.claude/skills/dev-cf-workers-deploy/test/fixtures/artifact-authority-project/`
- `learnings/LESSONS.md` (2026-09-18: fixture casts vs contract types — use
  `satisfies`/typed helpers, no `as unknown` casts on new evidence fields)

## Interfaces

- `assetsDirectoryFor(worker: Pick<Worker, "output_dir" | "repo_subdirectory">): string`
  — unchanged behavior, narrowed parameter (all existing callers still satisfy it).
- `detectAllNoindexDist(distDir, phase): Promise<DistScanResult>` where
  `DistScanResult = { status: "missing" | "empty" | "scanned"; allNoindex: boolean; pageCount: number }`.
- `dist_scan` evidence member `{ status: string; page_count: number }` on prep
  and bring-up evidence; absent when no scan ran (emdash, dry_run).
- DeployHalt code `BUILD_OUTPUT_MISSING`, phase `validation/sitemap-host`.

## Work units

### Wave 1

- U1 `deploy-core.ts` + `contracts.ts` + `deploy-log.schema.json`: D1–D4
  (scan root join, result status, `dist_scan` evidence + schema, bring-up
  `BUILD_OUTPUT_MISSING` halt). Owns all three files; other units touch none
  of them.
- U2 `emit-deploy-config.md`: D5 wording. Disjoint path from U1 and U3.
- U3 test fixture: add `src/pages/` Astro source (with a noindex variant
  page source) under `test/fixtures/artifact-authority-project/` for the real
  build. Disjoint path; its consumer tests land in Wave 2 (they already exist
  in the committed test file and only need the product fix to pass).

### Wave 2

- U4 none — the wave-2 gap is the product fix of U1 landing before the new
  tests pass; no further work unit. The doc fix (U2) and fixture (U3) have no
  ordering against U1; the whole leaf is a single small change set, so the
  implementer may land U1–U3 in one or two commits after the red-first test
  commit.

Docs: only `emit-deploy-config.md` `project_root` is an affected human doc.
No agent doc (`SKILL.md`, AREA files) describes the scan root; no change.

## Implementation notes

- 2026-10-17: U3's fixture `src/pages` add is folded into the committed test
  helpers (`writeNoindexAstroPages` writes the same `src/pages/index.astro` and
  `about.astro` into each materialized fixture project). The committed
  fixture gains no files; no test is edited, so no test-lock exception is
  needed. Work left: U1 (product) and U2 (doc), one wave of two workers.
- 2026-10-17: U1 required `halt-codes.ts`, `deploy-error.schema.json` and
  `kit/quickref.md` alongside the three owned files: `BUILD_OUTPUT_MISSING`
  is a `HaltCode`, the error writer validates against the schema enum, and a
  test enforces enum/quickref parity.
- 2026-10-17: criterion 6's proof command is corrected to
  `grep -ni "local build root"` — the YAML description starts a sentence, so
  `Local build root` carries a capital L; the criterion requires the wording,
  not case-sensitive search.

## Done-criterion proofs

| # | Criterion | Test / command | Observes | Size | Rerun trigger |
|---|-----------|----------------|----------|------|----------------|
| 1 | Subfolder all-noindex takes noindex path at prep and bring-up | `prep and bring_up read a subfolder project's real astro build through assetsDirectoryFor` in `deploy-core.test.ts`, run via `bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "subfolder"` | `PrepEvidence.sitemap_skip == {all_noindex, page_count:N}` and `BringUpEvidence.sitemap_verification == {skipped, all_noindex}` with `dist` under `projectRoot` — before: prep records `missing`, bring-up fetches sitemap | minutes | edits to `assetsDirectoryFor`, scan callers, evidence shape |
| 2 | Same project with one indexable page takes indexable path at both callers | same test file, `-t "indexable"` (subfolder variant) | `sitemap_skip` absent + `dist_scan.status "scanned"`, `assertSitemapFinalizerPair` still applied (valid pair keeps prep green); bring-up runs `verifyDeployedSitemap` (sitemap fetch observed) | minutes | edits to scan status or skip branches |
| 3 | Root layout unchanged at both callers | existing tests `prep anchors the local build root...`, `prep skips the finalizer pair only for an all-noindex dist`, `bring_up skips the live sitemap check for an all-noindex dist`, `bring_up keeps the live sitemap check when a built page stays indexable`, `bring_up dry run records the dry_run skip` | identical evidence fields as today plus `dist_scan` | minutes | any edit under deploy-core scan path |
| 4 | Missing build folder: bring-up named failure with resolved path; prep records not scanned, keeps finalizer pair, no skip, no indexable verdict | `-t "missing build"`: bring-up rejects `BUILD_OUTPUT_MISSING` with `context.path == projectRoot/dist`; prep with no dist resolves with `dist_scan {missing,0}`, no `sitemap_skip`, and with a stale finalizer still halts `SITEMAP_FINALIZER_STALE` | the DeployHalt code/phase/path and the prep evidence | seconds | edits to missing-branch or halt code |
| 5 | Existing folder with zero HTML: reported empty at both callers, no skip, never indexable | `-t "empty build"`: `dist_scan {empty,0}` in both evidences; prep still enforces pair; bring-up still runs `verifyDeployedSitemap` (sitemap fetch observed) | `dist_scan.status` + downstream evidence | seconds | edits to empty-branch or evidence schema |
| 6 | Docs describe `project_root` as local build root | `grep -n "local build root" .claude/skills/dev-cf-workers-deploy/subroutines/prep/emit-deploy-config.md` | doc wording | seconds | edits to emit-deploy-config.md |

Restart boundaries: not a slow-run leaf.

## Planned red tests (written this pass, run through `akrogon run-check`)

- T-scan: extend `detectAllNoindexDist reports all-noindex...` — missing dir
  now `{ status: "missing", allNoindex: false, pageCount: 0 }`, non-HTML dir
  `{ status: "empty", ... }`. Red: current code returns no `status`.
- T-prep-subfolder-allnoindex: real `astro build` dist with noindex pages,
  `repo_subdirectory: "website"`, `output_dir: "website/dist"` →
  `sitemap_skip {all_noindex}`, `artifact_authority` without
  `finalizer_contract_version`. Red: scan misses the dist, pair check runs,
  no skip recorded.
- T-bringup-subfolder-allnoindex: same project through live bring-up →
  `sitemap_verification {skipped, all_noindex}`, no sitemap fetch. Red:
  `SITEMAP_MISSING` (sitemap fetched) or different verdict.
- T-prep-missing-dist: no dist → resolves, `dist_scan {missing,0}`, no
  `sitemap_skip`; plus stale-finalizer variant halts `SITEMAP_FINALIZER_STALE`.
  Red: `dist_scan` member absent.
- T-bringup-missing-dist: live bring-up without dist → `BUILD_OUTPUT_MISSING`
  with `context.path` the resolved `projectRoot/dist`. Red: today reaches
  `SITEMAP_MISSING`/`verifyDeployedSitemap` instead.
- T-empty: `mkdir dist` only → prep `dist_scan {empty,0}` + pair still
  enforced; live bring-up `dist_scan {empty,0}` + sitemap fetch observed.
  Red: `dist_scan` absent.
- T-indexable-subfolder: one indexable page in a real subfolder build → prep
  keeps pair requirement (`finalizer_contract_version` present), bring-up
  fetches sitemap. Red: prep halts `SITEMAP_FINALIZER_STALE` before/without
  recording `dist_scan {scanned}` — wait: no. Red is `dist_scan` absent on
  success and, before D1, scan misses dist so `dist_scan` reads `missing` not
  `scanned`; with D1 alone it would read `scanned`. Either way red this pass.

Existing-test edits required by D2/D4 (same commit, `Test-Change` trailer):
1. `detectAllNoindexDist` tests gain `status` in expected objects.
2. Live bring-up tests without a dist (`bring-up-subfolder-trigger`,
   `bring-up-partial-provisioning`, `bring-up-legacy-complete`,
   `bring-up-marker-before-trigger`, `bring-up-rerun`, `bring-up-smoke`,
   `greenfield-no-smoke-fixture`) get one `writeDistPages` noindex page so
   they keep exercising their own target behavior; cited source: the new
   `BUILD_OUTPUT_MISSING` contract they do not test.
3. `prep keeps the finalizer pair for an indexable or empty dist` gains
   `dist_scan` assertions on the empty fixture.

No credentials, env values or grants are needed; the design names none and
`akrogon status` prints no `Missing:` lines.
