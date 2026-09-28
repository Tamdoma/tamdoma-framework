# Brief U3: regen stale satellite fixture url_paths (base-red prerequisite)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/variant-geometry-u3`
Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/satellite-network-simplify/satellite-render/variant-geometry/plan.md` (see N3)

## 1. Goal

Repair the stale `url_path`-keyed fixture content described in plan N3 so fixture-network e2e paths run green again. Unblocks AC5/AC7; no plan decision changes.

## 2. Numbered acceptance criteria

- R1: Every fixture site's recorded content agrees with a real `execNetworkPlan` sitemap by slug: `sites/*/04-content/pages/*.md` frontmatter `url_path`, `sites/*/04-content/link-plan.json` routes, and any other `url_path`-keyed fixture JSON (check `dilutors.json`, `02-schema/schema.json`, `06-images/slot-plan.json`, `06-images/image-manifest.json`) remap to the generated routes. The remap is produced by a scratch script (uncommitted, under `.temp/`) that runs the real producers and rewrites by slug; no hand edits, no producer changes.
- R2: `bun run test:satellite-fixture-network` passes fully in the worktree.
- R3: `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "dev-source"` passes (proves INPUT_MISSING is gone through the real render path).
- R4: The diff touches only fixture content under `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/`; no producer, renderer, harness, or recorded `07-build`/`07-project` bytes change. If R2/R3 cannot pass without rebuilding recorded `07-build`/`07-project` artifacts, stop and return a mismatch with the exact failing check and bytes, instead of rebuilding them.

## 3. Read-first list

- Plan N3; `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`execNetworkPlan`, `execWeaveCopy`, `execAuditSites`)
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` (`buildFixtureSites`)
- One fixture site dir: `test/fixture-network/sites/site-1/04-content/pages/mitman.md` (stale: `/valve-maintenance/mitman`, generated: `/plumbing-fixtures-and-appliances-repair/mitman`)
- This skill folder's `ponytail.md`; open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths: `test/fixture-network/sites/*/04-content/**`, plus other `url_path`-keyed fixture JSON under `test/fixture-network/sites/*/` proven stale by R2/R3 output. Chunks that must land first: none (works from lane HEAD containing U1+U2). Shared resources: none. Consumed output: none.

Needed interfaces: `execNetworkInit/execProviderBuild/execPoolBuild/execNetworkPlan` from `run-fixture-network.ts` to produce reference sitemaps in a scratch root; slug is the join key between generated routes and recorded files (md filename stem, frontmatter `slug`, schema keys).

## 5. Do-not, reasons and exceptions

- Do not touch any producer (`generate-sitemap.ts`, `network-plan.ts`, sitemap schema): new output is intended per u3's byte-freeze update. Exception: none.
- Do not touch renderer, harness, or `render-fixture-run.ts` code: this unit is fixture data only. Exception: none.
- Do not rebuild recorded `07-build`/`07-project` bytes: that is a different leaf's surface; return a mismatch instead. Exception: a revised brief from B.
- Do not hand-edit routes: the remap must come from real producer output or it will drift again. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: producers are correct, the unit stays data-only, and recorded-build scope needs an explicit decision; the only way past any exclusion is a revised brief from B.

## 6. Ordered steps

1. Reproduce R3 red in the worktree; census stale routes per site (generated sitemap vs recorded md/link-plan by slug) (R1).
2. Write the scratch remap script under `.temp/`; run it; inspect the diff for slug mismatches (R1).
3. Run R3 to green; run R2 to green, iterating on further stale JSON the failures name (R2, R3).
4. If a failure names recorded `07-build`/`07-project` bytes, stop and return the R4 mismatch with evidence.
5. Run section 7 commands; verify `git status` shows only owned fixture paths; commit only them.

Advisory size: fixture files only, under 12 turns; the two verification suites are slow, run each once per iteration.

## 7. Commands

Run in the worktree. First `bun install`. Then with the base exported:

```text
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts -t "dev-source"
bun run test:satellite-fixture-network
```

## 8. Done-when, evidence and report

Done when R1-R4 hold with pasted green runs for both suites, the commit touches only owned fixture paths, and the report names every remapped file group plus the scratch script path (left uncommitted in `.temp/`).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
