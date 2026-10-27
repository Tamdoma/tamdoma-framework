# Brief 5 — chain spine site-render stage (plan D13 + criterion 2/10, wave 3)

Worktree: /home/ivan/.akrogon/worktrees/framework/renderer-package-cutover-u5

## 1. Goal

The homepage-chain design lane gains `chain-per-site-site-render` (script, real) between `chain-per-site-design-check` and `chain-network-variety-review`; variety-review un-skips against package manifests and package-hash acceptance. Plan D13 + Implementation notes in the leaf folder are the contract. Criterion 2's audited path and criterion 10's spine registration land here.

## 2. Acceptance criteria

- `run-fixture-network.ts` registers `chain-per-site-site-render` `{kind:'script', run:{mode:'real'}}` after `chain-per-site-design-check` and before `chain-network-variety-review`; `runPhases('design')` returns the six steps in order; `buildSteps` resolves it.
- The step's executor runs the audited build for both seeded sites: the existing `chainRunBuild(ctx)` logic (dev-source pass + evidence + audited `renderSites` under `renderer-upgrade.json` rewritten to `RENDERER_VERSION`, then `runNetworkComparison` via the audited pass — replicate exactly what `execChainVarietyReview`'s `chainRunBuild` does today, moved into the new executor, or extract it shared if that is a smaller diff).
- `execChainVarietyReview` un-skips when `05-design-system/site-design/manifest.json` + `07-build/build-record.json` exist (`designRel` = `site-design`, not `homepage-design`); acceptance assertions use `sitePackageHash(siteRoot)`; the repaired site-2 design lands from a new committed fixture `site-packages/site-2-repair` (manifest `revision: 2`, `repairs_used: 1`, visually distinct palette — copy `site-packages/site-2` and change the palette accent values + revision fields).
- Seed cleanup (criterion 7): delete `03-ia/chrome-plan.json` and `04-content/chrome.json` from `homepage-chain/seed/sites/site-{1,2}/`.
- `chain-negative.ts` un-skips now that dists can render (update its skip condition/comment — it already filters out variety-review from `designSteps`; keep that).
- Green: `site-design-chain.test.ts` (all four cases incl. the new render-stage case asserting both build records `audit_status:'pass'`, `renderer_version:'1.12.0'`, dist index exists, acceptance unwritten), `homepage-chain-spine.test.ts`, `phases-run-fixture-network.test.ts`, `chain-negative.ts` runs (not skipped) and passes its negative leg.
- `test/fixture-network/README.md` chain stage table gains `chain-per-site-site-render` if a stage table exists there.

## 3. Read-first

- `plan.md` D13 + Implementation notes — leaf folder.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — step table (~line 1100+), `execChainVarietyReview` (~line 937), `chainRunBuild`, `execChainSiteDesign`, `execChainDesignCheck`, `chainConfigSites`, `findDesignSource`, `chainStage`, `replayChainReviewLeg`, `chainGateHandoff`, `renderer-upgrade.json` handling in `chainRunBuild`, `seedChain`, `CHAIN_NETWORK_ID`.
- `.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts` — committed tests incl. the new render-stage case (read its exact assertions).
- `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts`, `phases-run-fixture-network.test.ts` — committed expected tables.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts` — skip condition.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-{1,2}/` — the files to delete.
- `site-packages/site-2/` — the package to copy for `site-2-repair`.
- `.claude/skills/_shared/libraries/site-design.ts` — `sitePackageHash` (unit 1 landed).
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` — the acceptance-write surface unit 3 wired to `site-design` manifests (read, don't assume).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Prerequisites landed on the leaf branch: unit 1 (`RENDERER_VERSION='1.12.0'`, package render, `SITE_PACKAGE_*` refusals, `hasSitePackage`, `sitePackageHash`, `commitPackageFavicon`); unit 3 (`verify-rendered-review` package manifests + `sitePackageHash` acceptance). You own:

- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — new step row + `execChainSiteRender` executor + `execChainVarietyReview` `designRel`/un-skip/hash rewires + repair-package copy replacing the r4 homepage-design stage consume.
- `site-packages/site-2-repair/` — new committed fixture dir.
- `homepage-chain/seed/sites/site-{1,2}/` — deletions only.
- `phases/chain-negative.ts` — skip-text/comment update only.
- `test/fixture-network/README.md` — one table row if the table exists.

`execChainSiteRender` shape (mirror `execChainVarietyReview`'s build internals):
```
export const execChainSiteRender = async (ctx: RunCtx): Promise<string> => {
  seedChain(ctx);
  const siteIds = chainConfigSites(ctx);
  for (const siteId of siteIds) {
    if (!existsSync(join(chainRoot(ctx), siteId, '05-design-system', 'site-design', 'manifest.json'))) {
      return 'skipped: ' + siteId + ' has no site design package (site-design step did not run)';
    }
  }
  await chainRunBuild(ctx); // or the extracted equivalent
  return 'rendered ' + siteIds.length + ' package sites';
};
```
Check `chainRunBuild`'s upgrade file: the recorded `renderer-upgrade.json` pins `to_version` — rewrite/read it as `RENDERER_VERSION` (import from render-sites or the plan's `PACKAGE_MIN_RENDERER`) before the audited pass so resolveTargetVersions lands on 1.12.0, else every site resolves to its recorded pooled version and refuses `SITE_PACKAGE_VERSION_UNSUPPORTED` (that refusal IS what unit 1 built — the chain must show the fix is the new pin, which is exactly what `renderer-upgrade.json` is for).

In `execChainVarietyReview`: `designRel` becomes `join('05-design-system','site-design')`; the un-skip checks that manifest path; `homepageDesignHash` → `sitePackageHash` import swap; the repair consume `findDesignSource(repairStage)` currently reads an r4 recording stage's homepage-design output — replace with `copyTree(join(FIXTURE, 'homepage-chain', 'site-packages', 'site-2-repair'), join(chainRoot(ctx), 'site-2', designRel))` and keep `r4-site-2-repair` in the run's `paths` list only if the recordings replay still needs it (inspect what `chainStage('r4-site-2-repair')` consumes; if only `findDesignSource`, the recording path entry may drop or stay as an unused archive — prefer deleting the obsolete consume, keep the `paths` array honest).

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file — `site-design-chain.test.ts`, `homepage-chain-spine.test.ts`, `phases-run-fixture-network.test.ts`, `chain-negative.ts` (skip-text edits in `chain-negative.ts` are allowed ONLY for its skip reason string/comment, never an expectation). A red committed test with correct product code returns a mismatch.
- Do NOT touch `renderers/`, `site-packages/site-{1,2}`, `recordings/` (the recorded review legs stay verbatim), `verify-rendered-review.ts` (unit 3 owns), or renderer sources (unit 1/2 own).
- Do NOT reorder steps beyond inserting `site-render` between `design-check` and `variety-review`.
- Do NOT delete `chain-per-site-display-copy`/`design-plan` stages or their recordings — the producer leaf owns them.
- Do NOT run `akrogon verify` or other units' tests.

## 6. Ordered steps

Advisory: ~4 files + one new fixture dir, ~35 turns.

1. Read `run-fixture-network.ts` 690–1140 end to end; map `chainRunBuild`, `chainConfigSites`, `chainGateHandoff`, the upgrade file rewrite, and the step table.
2. Add `execChainSiteRender` + the step-table row (script/real, group `design` if rows carry a group field).
3. Seed deletions; `site-2-repair` fixture copy with revision/repairs/palette edits.
4. `execChainVarietyReview` rewires.
5. `chain-negative.ts` un-skip; README row.
6. Run §7 commands; fix failures in scope or return mismatch.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/workspaces/seo/satellite-network/test/site-design-chain.test.ts`
- `bun test ./.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts ./.claude/workspaces/seo/satellite-network/test/phases-run-fixture-network.test.ts`
- `bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/chain-negative.ts` (its own runner — check how other phase files are invoked; if it has a `.test.ts` wrapper use that)
- `bun test ./.claude/workspaces/seo/satellite-network/test/` for the broad suite state — report any collateral red by name
- `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json` (run `bun install` first if needed)

## 8. Done-when, evidence and report

The design lane runs six steps green on the committed packages; the render stage writes audited `audit_status:'pass'` build records at `1.12.0`; variety-review's negative+accept legs pass against `site-design` manifests with `sitePackageHash` acceptance; `chain-negative` runs un-skipped. Commit on branch `renderer-package-cutover`. Commits deleting seed files or the new fixture dir are not test files but name them anyway; a commit touching an existing `src/test-files.ts`-matched file needs a `Test-Change:` trailer (the seed `chrome-plan.json`/`chrome.json` deletions and `chain-negative.ts` skip text count — cite criterion 7 + brief line).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
