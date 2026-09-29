# Review A — site-nav w3 (e2e surface)

Scope: site-nav-e2e.{test,run}.ts + site-nav fixtures, test-suite edits (render-page, run-render-sites, site-dist-client-link, chrome-copy-e2e-run, photo-emission, operator-photos-e2e, variant-geometry, no-photos-page.html), renderer-expectations/1.4.0.json, renderers/1.4.0/{closure,modules,runtimes}.json, SKILL.md, kit/quickref.md, check-colour-allowlist.ts. Base e159f17.

## Verdict

No defects in the inspected surface. Required tests pass: 33/33 (render-page.test.ts + run-render-sites.test.ts, 11.77s).

## Verified

F1. Real units, not mocks. site-nav-e2e-run.ts imports the real producers: upstream run-fixture-network execNetworkInit/execProviderBuild, arch-discover-providers build-pools main, arch-plan-satellite-network runPlan (which internally calls planChrome with peer reservation, network-plan.ts:682), dev-render-satellite renderSites (frozen 1.4.0 via variant-assignment renderer_version), shared satellite-site-capture captureSite on page-measure launchIsolatedBrowser, real verifyRenderedReview gate (test-audit-satellite-network:282), real build-record staleBuildInputs. Fixture substitutions are confined to authored content, tokens, and recorded audit-tool evidence — not the units under test.

F2. Acceptance criteria asserted. EXPECTED_MIX (run.ts:162-170) covers all six sites + peer; plan.mix asserts exact quotas pinned 3 / pinned-bar 3 / static 1 and drawer 3 / overlay 2 / sheet 2, matching planChrome N=7 math. nav.label asserts every 22-char label (MAX_LABEL_LENGTH in chrome-copy.ts:39) on home + every section-root page; nav.about_last asserts last href = about route and href count = root count. cap.menu_open@390 (open, controls>0, last_link_visible), cap.header_1440 rows===1/overflow 0, cap.header_1024 rows===0, cap.scrolled pins only non-static, cap.anchor target visible + not covered, cap.overflow_x===0 on the real default capture. ix.* Playwright asserts at 1024: details open, Tab reaches last nav link, Escape closes + refocuses summary, menu opens with JS disabled. rerender.hash asserts byte-identical dist trees for all 6 affected; peer.readonly asserts site-7 dist hash + ledger phase_log unchanged. stale.chrome_plan asserts a chrome-plan.json content edit yields exactly ['chrome_plan'] (build-record.ts:113 names the input) and restores cleanly.

F3. Negatives check named errors. neg.menu_evidence drops menu-open P1 entries from site-1's review and requires error message matching REVIEW_MENU_EVIDENCE_MISSING + 'site-1' (verify-rendered-review.ts:179). neg.chrome_mix narrows the cycle to sites 1-3, rewrites peers 4-7 to mobile_menu sheet (sheet quota 2, four holders) and requires thrown code === 'CHROME_MIX_IMPOSSIBLE' + message naming 'sheet' and 'site-4' (chrome-plan.ts:121). Both restore state after.

F4. Fixture coverage. extra-sites.json adds sites 5-7 (info_or_blog); page-records a/b/c feed pool construction (distinct slug namespaces entry/folio/prefixed). variant-assignment fixtures rotate brand-left/brand-center/nav-minimal so combined with EXPECTED_MIX every variant is rendered under pinned and pinned-bar; static is quota-limited to 1 (peer site-7). label22() pins every nav label at the 22-char cap; layout_variance_seed_offset=14 reseeds sitemap draws to root counts the header row can hold.

F5. Other-suite edits consistent with new markup, none weakened. render-page.test.ts adds a dedicated site-nav describe block asserting the spec'd markup verbatim against render-page.ts emission (details.site-menu menu-<kind>, summary carries menuLabel, nav class bg-surface-card + aria-label Site, no menu role, data-behaviour pinned only for pinned, pinned-bar topbar+static header nav row, single inline Escape script). run-render-sites.test.ts replaces '1.3.0' literal with CURRENT_RENDERER (read from modules.json) and the blanket no-script rule with exactly-one-inline-script + menu.open=false content check; the nav-minimal exclusion assert is correctly replaced by unconditional nav presence. site-dist-client-link.test.ts gains chrome-plan halt coverage (CHROME_PLAN_MISSING/INVALID incl. site_id mismatch) — strengthening, plus required fixture inputs (site_type, chrome.json, chrome-plan.json). fixture-ctx canChromePlan cycles all 9 combos; chrome-copy-e2e-run writes equivalent plans. photo-emission/operator-photos literals updated for h2 ids and footer line; no-photos-page.html regenerated to new markup.

F6. Frozen metadata consistent. renderers/1.4.0/modules.json renderer_version=1.4.0 = skill modules.json = RENDERER_VERSION. closure.json lists modules.json + render.js + 10 assets with hashes; runtimes.json bun 1.4.2 = renderer-expectations/1.4.0.json recorded_with_bun. Verified transitively: 'renderer deploy preflight passes and refuses each mutated input e2e' passed (record-expectations.ts verifies closure file list + hashes and replays expectations against the frozen bundle).

F7. Docs match implementation. SKILL.md purpose section matches render-page.ts: chrome-plan.json as sole source, three behaviours, three menus, one details.site-menu, single inline Escape handler, JS-off works. quickref halt claims match site-dist.ts: CHROME_PLAN_MISSING (absent), CHROME_PLAN_INVALID (unparseable/shape/site_id mismatch). check-colour-allowlist.ts sample ctx gains required chromePlan.

F8. No stray temp files. git status clean; runner writes only under mkdtemp runRoot + result.json consumed by the parent test.

## Non-blocking observations

O1. templates/styles.ts (outside inspected surface, flagging only): media queries use max-width:70rem and min-width:70rem, so at exactly 1120px both apply — the desktop row is forced visible while positioned as a fixed panel and the pinned-bar static header is hidden. No e2e capture probes 1120px (only 1024/1440/390), so the claimed 'collapse breakpoint 70rem' is verified only one-sided. Worth a one-char fix (69.99rem or 1120px-overlap removal) and a 1120px capture later.

O2. run-render-sites.test.ts:185 has a stray leading space (' expect(inlineScripts.length)') — cosmetic only.

O3. render-page.test.ts 'one inline script' asserts page.html does not contain 'scroll' anywhere — over-broad substring (would trip on unrelated 'scroll' text), but it is strict, not weakened.

O4. site-nav-e2e check() throws on first failure, so result.json is only written on full pass; the parent test handles missing result.json correctly by dumping child output.

## Test results

bun test ./.claude/skills/dev-render-satellite/test/render-page.test.ts ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts
33 pass, 0 fail, 261 expect() calls, 11.77s. 328s e2e not run per instructions.
