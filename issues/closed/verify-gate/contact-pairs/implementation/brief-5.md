# Brief U5: site-nav e2e — return the fixture network to 10 sites

## 1. Goal

Implement plan D5-D7: `site-nav-e2e-run.ts` goes from 6 sites (5 affected + peer site-7) back to a real package size: 10 sites (9 affected + peer). Made possible by `contactPairs()` now returning 16 (was 6 — the reason the fixture was shrunk in commit 653e3c604). Brief criterion 4: `bun run test:render-satellite` passes with the site-nav e2e network at 10 sites.

## 2. Numbered acceptance criteria

1. `fixtures/site-nav/extra-sites.json` lists 6 entries ordered `site-5, site-6, site-7, site-8, site-9, site-10`, each `{site_id, site_type, working_title, persona_angle, region, target_city, target_keywords, domain:{mode:'new', preferred_name}}` matching the existing two entries' shape. Use ONLY Tucson/AZ or Albuquerque/NM (pools are recorded per geography). Suggested type spread: site-6 `review_or_comparison`/Tucson, site-8 `local_qa`/Albuquerque, site-9 `partner_business`/Tucson, site-10 `info_or_blog`/Albuquerque — adjust if the run proves a type causes pool starvation (return evidence).
2. `site-nav-e2e-run.ts`:
   a. `AFFECTED` = `["site-1","site-2","site-3","site-4","site-5","site-6","site-8","site-9","site-10"]`; `PEER` stays `"site-7"`; header comment "six-site fixture network (five affected…)" → "ten-site fixture network (nine affected…)".
   b. After loading config: `config.package.size = 10` (real package size; was implicit 5).
   c. `EXPECTED_MIX` is this exact table (derived by running the real `planChrome` with N=10, peer site-7 holding static+sheet — do not "fix" it, the seat math is deterministic):

      site-1: static/drawer, site-2: pinned/overlay, site-3: pinned-bar/sheet, site-4: pinned/drawer, site-5: pinned-bar/overlay, site-6: pinned/sheet, site-8: pinned-bar/drawer, site-9: pinned/overlay, site-10: pinned-bar/drawer, site-7: static/sheet.

   d. `plan.mix` check → `mixes.pinned === 4 && mixes["pinned-bar"] === 4 && mixes.static === 2 && mixes.drawer === 4 && mixes.overlay === 3 && mixes.sheet === 3`.
   e. `SENTINEL` gains entries for sites 6, 8, 9, 10 (invent unique proper nouns, e.g. "Tarnwick", "Solmere", "Briskline", "Cinderhold").
   f. `render.all` check: `summary1.sites.length === 10`. `gate.pass`: `review_results.length === 10`. Update every remaining "six"/"6-site"/"N=6"/"five affected" comment.
   g. Negative `neg.chrome_mix`: peers are every site except 1,2,3 → set chrome-plan `mobile_menu: "sheet"` for `["site-4","site-5","site-6","site-7","site-8","site-9","site-10"]` (7 peers > sheet quota 3 at N=10). Comment updates: N=10 sheet quota is 3.
   h. `layout_variance_seed_offset`: re-derive empirically (D7). Start at 41; if `cap.header_*`/`nav.label` checks fail from section-root counts, try nearby values until all 10 sites fit the same band the 6-site run had (~4 roots shared-row, ~5 own-row). Document the final value in the existing comment.
   i. Add one check after stage 2: the ten sites' contact `contact_pair` (`field_profile:layout`) values are all distinct (folded criterion — real pool now has 16).
3. `site-nav-e2e.test.ts` docstring: "five affected sites" → "nine affected sites" (and any other stale counts).
4. The runner completes green: `bun site-nav-e2e-run.ts <tmp>` exits 0 with `checks all_pass=true` in result.json, and `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` passes.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts` (the whole file — stages 1-8)
- `.claude/skills/dev-render-satellite/test/fixtures/site-nav/` (extra-sites.json, peer-chrome-plan.json, page-records-*.json)
- `.claude/skills/arch-plan-satellite-network/scripts/chrome-plan.ts` (seat math — read lines 1-13 and 85-160 to sanity-check the EXPECTED_MIX table above)
- `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` (base config sites 1-4)
- ponytail.md in the implement-issue skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/dev-render-satellite/test/site-nav-e2e-run.ts`, `.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`, `.claude/skills/dev-render-satellite/test/fixtures/site-nav/extra-sites.json`.
- Shared test resource: none inside this worktree (runner builds its own temp network; fixture inputs are read-only).
- Prerequisite landed: `contactPairs()` = 16.
- `planChrome(networkId, configSiteIds, readPeerPlan, isAffected)` — deterministic; the EXPECTED_MIX table above was produced by invoking it with the final site list.
- The runner takes ~5-10 min (real planner + frozen renderer + headless-Chromium capture + Playwright). Run it in the background with a log and poll; do not sit on a single foreground command if it risks your command timeout.

## 5. Do-not, reasons and exceptions

- Do not touch `network-plan.ts`, `chrome-plan.ts`, `render-page.ts`, `satellite-vocabulary.ts` or the fixture-network control/observation files — system under test.
- Do not weaken any check (header overflow, nav labels, peer read-only, both negatives stay real).
- Do not change `peer-chrome-plan.json` — site-7 keeps static+sheet.
- Do not add cities outside Tucson/Albuquerque — recorded pools don't cover them.
- A mismatch (e.g., a type assignment starves a real pool, or quota math contradicts the EXPECTED_MIX table) returns a mismatch with the halt name and evidence, not a workaround.
- Restating: three owned files, runner must end green; anything else is a mismatch return.

## 6. Ordered steps

1. Read the read-first files; sanity-check EXPECTED_MIX against chrome-plan.ts seat math (ac 2c-2d).
2. Extend `extra-sites.json` (ac 1); edit `site-nav-e2e-run.ts` (ac 2a-2i); update `site-nav-e2e.test.ts` docstring (ac 3).
3. Run `bun site-nav-e2e-run.ts <mkdtemp dir>` in background, poll for `result.json`; iterate on `layout_variance_seed_offset` until `cap.header_*`/`nav.label`/`cap.overflow_x` all pass (ac 2h).
4. Run `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` (ac 4). Paste the tail.

Advisory size: 3 files, under 30 turns (most are runner iterations).

## 7. Commands

`bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts`

## 8. Done-when, evidence and report

result.json `all_pass=true` on a 10-site network and the bun test passes; paste final `checks N all_pass=true` line and the chosen seed offset.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Addendum (A, 2026-10-03): renderer re-freeze is step 0

Confirmed defect found by U3: e2e renders spawn `renderers/1.6.2/render.js`, which embeds the OLD 3-profile `CONTACT_FIELD_PROFILES`. Any drawn pair using a new profile halts `CONTACT_PAIR_INVALID` → `NETWORK_BUILD_FAILED` at render. Your 10-site run will hit this.

Step 0, before editing extra-sites.json:
1. Bump `RENDERER_VERSION` "1.6.2" → "1.6.3" in `.claude/skills/dev-render-satellite/scripts/render-sites.ts:65` and `"renderer_version"` in `.claude/skills/dev-render-satellite/modules.json`.
2. Run `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` (bundles render.js with the 8-profile vocabulary, copies assets, writes closure.json/runtimes.json, re-records test/fixtures/renderer-expectations/1.6.3.json).
3. Include the new `renderers/1.6.3/` dir, `test/fixtures/renderer-expectations/1.6.3.json`, and both version edits in your commit — they are now owned paths for U5.

Sanity check on the old failure mode: `git show 86d495086 --stat` shows the same bump pattern used when the contact-page leaf last changed render surface. Precedent also exists for keeping older bundles committed (1.4.0/1.5.0/1.6.x dirs all present) — leave them.
