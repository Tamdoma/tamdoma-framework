# Final-shape check E: satellite-build-blockers

Checked 2026-11-18 against final-check-shapes.md.

## Round 1 (1a)

One defect, line 1: the stated predicate `snapshot !== null` does not by itself guarantee the snapshot sitemap file exists. Current code treats that case as reachable: `recordedPath` falls back to the artifact sitemap when `snapshotPath` is set but `existsSync(snapshotPath)` is false (`.claude/skills/_shared/scripts/site-draws.ts:900-904`, read 2026-11-18). As written, a snapshot-covered site whose `03-ia/sitemap.json` is missing would skip `generateSitemap` and draw from a file that is not there, with no named recovery (against signpost 5a). Fix in wording only: coverage means `snapshot !== null` and the snapshot sitemap file exists; otherwise the site draws as uncovered under line 4. No other objection: lines 2, 3 and 7 match the mechanisms I verified (new_article slug set built at `network-plan.ts:1424-1428`; covered sites' ids are not reserved before draws today, E-M1).

## Round 2 (2a)

No objection to the shape as written. My rebuttal against 2a stands and is not reargued. New content checked: the line 4 probe expectation holds, because blepsis throws `browser_already_running` for any running browser regardless of mode (`/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs:752-764`, read 2026-11-18), and the decision rule line 1 relies on already exists in the current text (halt with mode and named repair, `search-providers.md:16`).

## Round 3 (3a)

No objection. New content checked: the named module home is already imported by both skills (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:13-17` and `.claude/skills/arch-discover-providers/scripts/build-pools.ts:42-51` import from `workspaces/seo/satellite-network/lib/`, read 2026-11-18), and `fetchDilutorOnce` fetches in a manual redirect loop from one call site (`audit-core.ts:1136-1146`), so one imported header constant covers every hop as line 1 claims.
