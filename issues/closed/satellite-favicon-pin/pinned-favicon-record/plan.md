# Plan: pinned-favicon-record

Direct synthesis (debate off). Two locked design picks: the site's favicon
record decides verify+commit on any renderer (1a), and the per-site audit
checks local `rel="icon"` hrefs for every site with or without a record (2a).

## Decisions

- D1 (1a): In `renderSiteRecorded`, drop `input.rendererVersion === RENDERER_VERSION` from the `verifyFaviconRecord` call and both `commitFavicon` calls. `verifyFaviconRecord` returns null when a plan entry exists or no record file exists; `commitFavicon` returns null with no plan entry and no record — the record/plan-entry pair is the single predicate. Commit stays before `treeHash` in both the dev-source and frozen branches. `planFavicons` is unchanged: `currentVersion` restricts fresh marks to current-version targets, so pinned sites gain no mark (criterion 3).
- D2 (2a): New `verifyIconLinks(siteRoot, siteId)` in `audit-core.ts`, called from `runPerSiteStrict` only when `verifyFavicon` returns null (recordless site). Recorded sites keep `verifyFavicon`'s exact checks/codes/messages — including the recorded-site missing-file `FAVICON_RECORD_MISMATCH` — so ordering is `payload.favicon = await verifyFavicon(...)` then `if (payload.favicon === null) verifyIconLinks(...)`. The pre-1.7.0 comment on `verifyFavicon` is updated.
- D3: New halt code `ICON_LINK_TARGET_MISSING` (plain string on `AuditHalt`; no registry). Message: `${siteId}: ${filePath} links ${href} resolved to ${target}, <missing|outside dist>`; a malformed percent sequence uses the same code with `unparseable href`. It is intentionally not `FAVICON_RECORD_MISMATCH`.
- D4: Resolver (criterion 5): strip `?`/`#` suffix, skip external (`scheme:`) and `data:` and empty hrefs, `decodeURIComponent` then resolve — leading `/` against `dist`, otherwise against `dirname(filePath)`. `resolve()` the candidate; anything not under `dist` + sep halts, and `!existsSync` or a non-file halts. Zero icon links passes.
- D5: `favicon-assign.ts` unchanged except comments: the `commitFavicon` "old-pin site: no favicon" comment becomes "no record"; the stale renderSiteRecorded comment is replaced by the record rule.
- D6: Fixture accommodation in `run-fixtures.ts`: `writeSiteDist` writes a placeholder `dist/favicon.png` (the fixture HTML already links `/favicon.png`; `faviconize()` overwrites with the recorded PNG). Without it every recordless fixture would halt under D2. This is test-side only, no product change.
- D7: No recorded expectations change. `record-expectations.ts` runs `render.js` directly and never goes through `render-sites.ts`, so `renderer-expectations/<v>.json` `dist_tree_hash` values are unaffected.

## Open-for-the-plan answers (from design)

- Renderer expectations: no re-record needed — the runner bypasses `render-sites.ts` (D7).
- Existing e2e expectations: only `favicon-e2e.test.ts` `fav-oldpin` and `run-render-sites.test.ts` `missing-version` use `--pin-version`. `missing-version` pins 0.0.0 (no dist, audit never runs) — unchanged. `fav-oldpin` (1.6.3, logo SVG exists in dist) still renders, still hits comparison `FAVICON_RECORD_MISSING`; extended to also assert the per-site audit completed (proves the new check passed the SVG dist). Nothing else changes.
- Criterion-1 proof route confirmed: `--pin-version <v>:<site>` writes a prior `build-record.json` before the render, `resolveRendererVersion` returns 1.8.4, and `ensureNetworkAssignments` seeds `variant-assignment.json` at the resolved version — the pinned child renders without `VARIANT_ASSIGNMENT_INVALID` (verified by the red runs; no `render-fixture-run.ts` edit needed). Held dissent C noted.

## Read-first paths

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (`renderSiteRecorded` ~L285-340)
- `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` (`verifyFaviconRecord`, `commitFavicon`)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` (`runPerSiteStrict` ~L442-490, `verifyFavicon` ~L664, `siteDist`/`htmlFiles` ~L861-889)
- `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts` (`writeSiteDist`, `faviconize`, `iconAudit` pattern, `perSiteHandoff`)
- `.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts` + `test/render-fixture-run.ts` (`--seed`, `--pin-version`)
- `.claude/skills/test-audit-satellite-network/kit/quickref.md`, `subroutines/phases/per-site.md`

## Interfaces

- `verifyIconLinks(siteRoot: string, siteId: string): void` — sync, throws `AuditHalt('ICON_LINK_TARGET_MISSING', ...)`. Reuses existing `siteDist`, `htmlFiles`, `parse` (node-html-parser), `resolve`/`dirname`/`join`/`existsSync`/`statSync`, all already imported in audit-core.ts. Not exported through `runNamedCheck`.

## Waves

Every unit owns disjoint paths; no shared test resource; no dependency → one wave of 2 units.

Wave 1 (parallel):
- U1 render-side: `.claude/skills/dev-render-satellite/scripts/render-sites.ts`, `.claude/skills/dev-render-satellite/scripts/favicon-assign.ts` (comment). Proves criteria 1, 3.
- U2 audit-side: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `kit/quickref.md`, `subroutines/phases/per-site.md`. Proves criteria 4, 5, 6 (with criterion 2 via the shared e2e surface once U1's fixture check passes — see tests).

Docs checklist: `kit/quickref.md` halt-code row; `subroutines/phases/per-site.md` per-site halt list. No other agent/human doc affected (`dev-render-satellite/SKILL.md` already describes the record as authoritative for re-renders).

## Verification (committed tests, red on base)

| # | Criterion proof | Test / command | Size | Rerun trigger | Base red evidence |
|---|-----------------|----------------|------|---------------|-------------------|
| 1 | Recorded site pinned 1.8.4 rebuilds: `favicon.png` sha == record `png_sha256`; record byte-identical; `renderer_version` stays 1.8.4; `dist_tree_hash` == `treeHash(dist)` incl. PNG; per-site audit `audit.log.json` `status: completed` | New test `a recorded site pinned to 1.8.4 rebuilds…` in `favicon-e2e.test.ts`; `bun test ./.claude/skills/dev-render-satellite/test/favicon-e2e.test.ts -t "pinned"` | minutes | code under render-sites/favicon-assign | FAIL: `08-audit/audit.log.json` absent — audit halted `FAVICON_RECORD_MISMATCH` (file missing) on base (log: check-favicon-e2e-pinned-2-1792601695146-3377543.log) |
| 2 | Recordless 1.6.3 pin: no PNG/record, SVG icon link, per-site audit passes | Extended `fav-oldpin` test: adds `audit.log.json status === completed` | minutes (with #1) | icon-link check or bundle change | Existing path; new assertion green on base (SVG resolves inside dist) |
| 3 | Pinned rebuild allocates no marks | Same `fav-pin-recordless` test asserts no `favicon-assignment.json`/`favicon.png` after render | minutes | planFavicons/commit change | FAIL on base: audit `status: completed` vs expected `failed` (no icon check exists) |
| 4 | Recordless site: local `rel="icon"` href to a file missing from dist halts non-`FAVICON_RECORD_MISMATCH` naming site+page; zero links passes | `fav-pin-recordless` e2e (`ICON_LINK_TARGET_MISSING` in audit log) + `icon-link check halts ICON_LINK_TARGET_MISSING…` run-fixtures case | e2e minutes; fixtures seconds | audit-core icon check | FAIL: `runPerSite did not halt` (log: check-icon-link-cases-2-1792601670032-3375475.log) |
| 5 | Resolver: root-relative vs page-dir relative, `?`/`#` stripped, external/`data:` skipped, outside-dist halts, percent-decode, malformed halts | `icon-link resolver: relative, query/fragment, external, data:, percent-decode` run-fixtures case (positive matrix + deliberate missing-target break) | seconds | resolver change | FAIL on base via deliberate break: `runPerSite did not halt for missing nested relative icon` |
| 6 | Recorded site keeps today's checks/codes/messages | Existing `FAVICON_RECORD_MISMATCH halts the per-site audit` case in run-fixtures.ts | seconds | verifyFavicon/ordering change | Existing coverage; ordering D2 preserves it |

`check <label>: <exit> <log>` lines cited from `akrogon run-check` runs:
- `check icon-link-cases-2: 1 …/check-icon-link-cases-2-1792601670032-3375475.log` — both new fixture cases red on base.
- `check favicon-e2e-pinned-2: 1 …/check-favicon-e2e-pinned-2-1792601695146-3377543.log` — both new e2e tests red on base.

Full-suite gate: `akrogon run-check --name 'verify' -- sh -c 'bun run framework:verify'` per configured `merge_checks` stays as the merge gate (merge_covers: cheap); the leaf adds no new whole-suite requirement.

Restart boundaries: none — all runs are short fixtures/child spawns, resumable by rerunning the same commands.
