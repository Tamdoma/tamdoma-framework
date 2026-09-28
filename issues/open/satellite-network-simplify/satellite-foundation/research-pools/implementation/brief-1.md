# Brief 1: explicit per-site region source

## 1. Goal

Give every reader one explicit per-site region source so research, plan, and the fixture runner compute identical persona cells. Refines plan D2 plus Implementation notes 1 and 2. No behavior change on the fixture: values stay AZ, AZ, NM, NM.

## 2. Numbered acceptance criteria

1. Site schema accepts optional `region` matching `^[A-Z]{2}$`. Control config carries `region` AZ on site-1 and site-2, NM on site-3 and site-4. No other config value changes.
2. `pool-paths.ts` exports `siteRegion(site, networkRegion)` returning the explicit site region or the network fallback, and `siteGeography(network, site)` returning `{city, region, country}`.
3. Runner `SITES` regions come from the control config through the helper. Same four values. No hardcoded city map remains on the runner path.
4. Phase-lib `REGION_BY_CITY` is deleted. `configSites` uses the helper. Same four values.
5. Before/after proof: persona ids plus sitemap page counts from a seeded run through `per-site-ia` are identical before and after the change. Evidence is pasted scratch output from both runs. Scratch files are deleted after.
6. `boundary-test.ts` standalone passes and the resolved changed-test command passes.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/lib/pool-paths.ts` (copy `geoKey` style)
- `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`$defs.site`, `additionalProperties: false`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` (sites array)
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (`SITES`, `execPersonas`, `execSitemaps`)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/phases/phase-lib.ts` (`configSites`, `REGION_BY_CITY`)
- Leaf `plan.md` D2 plus Implementation notes 1 and 2 (in the registered checkout, read only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the repo index only for a gap in this list.

## 4. Change list and needed interfaces

- Schema `$defs.site`: add optional property `region` (`type string`, `pattern ^[A-Z]{2}$`). Keep `additionalProperties: false` and every other key.
- Control config: add `"region"` to each of the 4 sites. Nothing else.
- `pool-paths.ts`: add `export function siteRegion(site: { region?: string }, networkRegion: string): string` returning `site.region ?? networkRegion`, and `export function siteGeography(network: { geography: SiteGeography }, site: { target_city: string; region?: string }): SiteGeography` returning `{city: site.target_city, region: siteRegion(site, network.geography.region), country: network.geography.country}`.
- Runner: derive `SITES` region entries from the fixture control config through `siteRegion`. Minimal diff: read the control file once near the top, map regions onto the existing table.
- Phase-lib: `configSites` reads `region` from config sites through `siteRegion` with the network fallback. Delete `REGION_BY_CITY`. Extend the local `ConfigSite` type with `region?: string` and read network region from the same control file.

## 5. Do-not, reasons and exceptions

- Do not change any config value besides the four added `region` fields. Reason: recorded artifacts downstream assume every other byte.
- Do not change country handling. Reason: no multi-country case exists; YAGNI.
- Do not touch recorded artifacts, seed or cell formulas, or pool files. Reason: this unit changes sourcing only, values stay identical.
- Do not write under `issues/` in the worktree. Reason: lifecycle gates reject it; leaf artifacts live in the registered checkout.
- Return a mismatch with evidence instead of changing scope or an interface. Exception: a revised brief from B authorizing that change.
- Restated: only the listed files change for the listed reason, values stay identical, scope changes come back as a mismatch unless B revises this brief.

## 6. Ordered steps

1. Capture before-state: run `bun .claude/workspaces/seo/satellite-network/test/fixture-network/phases/boundary-test.ts` and a scratch script printing persona ids plus sitemap page counts from a seeded run through `per-site-ia`. Save output. (Criteria 5, 6)
2. Edit the schema `$defs.site` to add optional `region`. (Criterion 1)
3. Edit the control config sites to add the four `region` values. (Criterion 1)
4. Add the two helpers to `pool-paths.ts`. (Criterion 2)
5. Edit the runner `SITES` region derivation. (Criterion 3)
6. Edit phase-lib `configSites` and delete the map. (Criterion 4)
7. Rerun step 1 captures, diff identical, delete scratch files, run section 7 command. (Criteria 5, 6)

Advisory size: 5 files, under 20 turns, at least four turns per file. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Run from the worktree root `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/research-pools`:

```bash
export AKROGON_BASE=409eb0264bed608b81e73869399b78ee3724aa9e
bun run hooks:parity && bun run contracts:verify
```

Targeted checks for red/green evidence in section 6 (`bun <phase file>`, scratch scripts) are steps, not substitutes for this command.

## 8. Done-when, evidence and report

Done when criteria 1 to 6 hold with pasted before/after captures plus boundary-test output plus the section 7 result. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
