# Brief U3: contact-page e2e — 15-site plan + pool-one-smaller exhaustion

## 1. Goal

Implement plan D3/D4: extend `contact-page-e2e` so a 15-site network plans with 15 distinct contact pairs (brief criterion 1, first half), a 17-site network halts `CONTACT_PAIRS_EXHAUSTED` (second half), and the stale 9-site exhaustion test is made honest (9 <= 16 would now plan successfully).

## 2. Numbered acceptance criteria

1. `contact-page-e2e.fixtures.ts` `peerCities` grows from 7 to 12 entries, alternating `['Tucson','AZ']` / `['Albuquerque','NM']` (the only geographies with recorded pool observations). `buildConfig(networkId, extraPeers)` with `extraPeers = 12` must produce 17 valid site entries.
2. `buildConfig` stamps `package.size` to the nearest supported enum (`<=5 → 5`, `<=10 → 10`, else `15`), so 15- and 17-site configs stay schema-valid. Existing callers (0 and 4 extra peers → sizes 5 and 10) must still behave identically — check the current `package` value in the fixture base config is `{size:5, tier:'starter'}` and that setting size 5 there is a no-op; the 9-site test (size 10) must keep planning.
3. Update the existing test "a network larger than the contact pair count halts naming both counts": change `seedRoot(root, NETWORK_ID_PAIRS, 4)` → `seedRoot(root, NETWORK_ID_PAIRS, 12)` (17 sites > 16 pairs) and assertions `message.includes('9') && message.includes('6')` → `message.includes('17') && message.includes('16')`. Update the stale comment ("Six pairs exist; nine sites…").
4. Add one new test (same file, same `describe`), id like "a 15-site network draws 15 distinct contact pairs": `seedRoot(root, 'contact-page-e2e-15-2026-q1', 10)` → `buildNetworkInputs` → `runInit` + `runPlan` → for each of the 15 config site ids read `<site>/03-ia/sitemap.json`, take `contact_pair` off the `contact` page, assert all 15 `field_profile:layout` keys are distinct. Follow the file's existing helpers (`seedRoot`, `buildNetworkInputs`, `runInit`, `runPlan`, `contactEntry`, `sitemapPages`, `pairKey` — reuse, don't duplicate).
5. `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` passes in your worktree (whole file, ~4 tests).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts` (buildConfig, peerCities, seedRoot, buildNetworkInputs, CLONE_WORDS)
- `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` (helpers + existing exhaustion tests near the end)
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` lines ~695-710 (identity-pool and contact-pair checks run before any site write)
- `.claude/workspaces/seo/satellite-network/lib/satellite-vocabulary.ts` — `contactPairs()` now returns 16 at HEAD
- The base fixture config: `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` (`package`, `sites`, `strategy.site_type_distribution`)
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-render-satellite/test/contact-page-e2e.fixtures.ts`, `.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts`.
- Prerequisite landed: `contactPairs()`.length = 16 at HEAD (was 6).
- Shared test resource: none (each `seedRoot` makes its own temp network; the fixture-network observation files are read-only).
- Interfaces you use: `seedRoot(root, networkId, extraPeers) → RunNet`, `buildNetworkInputs(net)`, `runInit({config, controlRoot, artifactRoot, now: FROZEN})`, `runPlan(same)`, `sitemapPages(net, siteId)`, `contactEntry(net, siteId)`, `pairKey(contact_pair)`.
- RunNet: `{ root, networkId, controlRoot, artifactRoot, configPath }`. Site ids are `site-1`…`site-N` where N = 5 + extraPeers.

## 5. Do-not, reasons and exceptions

- Do not touch `satellite-vocabulary.ts`, `network-plan.ts`, or the fixture-network control/observation files — they are the system under test.
- Do not weaken or delete the existing 5-site e2e, CONTACT_POOL_MISSING or CONTACT_POOL_TOO_SMALL tests.
- Do not assert specific drawn pairs (draws are seeded but that would over-pin); assert distinctness and counts only.
- Do not shrink the new tests to a stubbed pool — the brief requires "the real pair and identity pools".
- A pool exhaustion that is NOT `CONTACT_PAIRS_EXHAUSTED` (e.g., QA pool too small on a clone site) is a real defect signal: if the 15-site plan halts on another pool, return a mismatch with the halt name and evidence rather than working around it (e.g., by changing site types).
- Restating: extend fixtures + two test edits + one new test in the two owned files only; anything else is a mismatch return.

## 6. Ordered steps

1. Read the read-first files (ac 1-4).
2. Extend `peerCities` to 12 entries; add the `package.size` stamping in `buildConfig` (ac 1-2).
3. Update the existing exhaustion test to 17 sites / 16 pairs (ac 3).
4. Add the 15-site distinct-pairs test (ac 4).
5. Run `bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts` (ac 5). This is the slow test (~2-4 min). Paste the tail.

Advisory size: 2 files, under 20 turns.

## 7. Commands

`bun test ./.claude/skills/dev-render-satellite/test/contact-page-e2e.test.ts`

## 8. Done-when, evidence and report

All tests in the file pass, including the new 15-site distinct-pairs assertion and the 17-site `CONTACT_PAIRS_EXHAUSTED` halt naming 17 and 16.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
