# Brief: U4 — fixture conformance for rendered reachability

## 1. Goal

Implement plan decisions D6–D8 for leaf `rendered-reachability`: committed fixture dists, the chain seed's `home.md`, and the fixture builders in `fixture-ctx.ts`/`render-fixture-run.ts` all gain the links the new `check-reachability` audit check and the save check require. The new checks are already committed on your base (U1/U2 landed) — the fixtures must pass them.

## 2. Acceptance criteria

1. **D6** — `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-{1,2,3,4}/07-build/dist/**/*.html`: for every site, every sitemap `url_path` (excluding `/` and `/404`) that no existing same-origin `href` on the home page covers gets one `<li><a class="text-role-link" href="<route>">` appended inside the first `<nav aria-label="Site">` element's `</ul>` of EVERY `*.html` page under that site's dist (including `404.html`). Write a small script (bash/python/node) to do it; the result must be identical anchor hrefs across all pages of a site. Verify per site that the previously unlinked routes are covered — e.g. site-1 needs `poets-square`, `iron-horse`, both blog posts, `/awards-and-recognition`, `/contact`; site-2 needs every child route and `/contact`; sites 3–4 need every child article. Do not touch `sitemap.xml`, `robots.txt`, or non-HTML files.
2. **D7** — `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md`: append a short markdown link list covering every indexable sitemap route not reachable through `chrome.json` `nav_routes` — the sitemap is `03-ia/sitemap.json`; `nav_routes` covers `/`, `/water-heater-services`, `/plumbing-installation-services`, `/appliance-installation`. Required additions: `/helpful-resources`, `/water-heater-services/iron-horse`, `/plumbing-installation-services/poets-square`, `/awards-and-recognition`, `/why-you-should-consider-plumbing-as-a-career`, `/roto-rooter-jingle-turns-67` (exclude the noindex `thank-you` page and `/404`). Natural anchor text; a `## Site pages` heading is fine. Only append — do not rewrite existing bytes (the client link `[plumbing](https://cottonwood-plumbing.example/)` and the existing `/awards-and-recognition` link must stay).
3. **D8a** — `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` `canChrome` (~line 645): `nav_routes` becomes every sitemap `url_path` except `/` and `page_kind === 'not_found'` (sitemap order); `nav_labels` keeps `labelOf` per route (it already maps each route to a label — if `labelOf` only handles section roots, give non-root routes the same labelOf treatment).
4. **D8b** — same file `reconcileSiteContent` (~line 365): after the existing loop, append a `Site pages` markdown link list to the site's `home` page file (`pagesDir + 'home.md'`) covering every sitemap `url_path` except `/`, `not_found`, and routes already linked in that file — needed because pooled renderers (<1.12.0) ignore `nav_routes` and emit nav = depth-0 + sectionRoots only.
5. **render-fixture-run.ts** — `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` `writeFabricatedHeldSite` (~line 396): its dist pages (index + 404) must carry links to every sitemap route the fabricated sitemap declares (if the sitemap is home-only, add nothing and say so in the report).
6. Green: `timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` and `bun test --isolate ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`.

## 3. Read-first list

- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/*/07-build/dist/index.html` — the `<nav aria-label="Site"><ul>` structure (every page has it).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md` + `04-content/chrome.json` + `03-ia/sitemap.json`.
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts` — `canChrome` ~630, `reconcileSiteContent` ~365, `labelOf` (grep it).
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` — `writeFabricatedHeldSite` ~396.
- `.claude/skills/test-audit-satellite-network/scripts/link-payload-core.ts` — the committed `evaluateSiteReachability` (what "reached" means; do not edit it).
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — what the suite replays (recorded audits now include `check-reachability`; `site-design-chain.test.ts` runs `execChainDesignCheck` = the save check).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:

- `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-{1,2,3,4}/07-build/dist/**/*.html`
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-1/04-content/pages/home.md`
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`

Prerequisites landed: U1 (`check-reachability`, `UNREACHED_PAGE`) and U2 (`SITE_PACKAGE_REACHABILITY`). Interfaces: none new; you conform fixtures to the committed evaluator.

## 5. Do-not, reasons and exceptions

- Do not edit any test expectation, `run-fixture-network.ts`, `site-design-chain.test.ts`, `design-instructions.test.ts`, or the committed `check-site-design-reachability.test.ts`: tests are the proof; a red that persists with correct fixtures returns a mismatch. Exception: revised brief from A.
- Do not edit `audit-evidence/` or `manifest.json`: recapture is U5, a later wave.
- Do not re-render the fixture dists (no `render-sites`/`runRenderSites` output copy): patch the committed HTML in place, AC 1.
- Do not touch `seed/sites/site-2` or other seeds: only site-1's `home.md` is a bound input needing links (site-2's own coverage is checked during your run; if it also fails the save check with unreachable routes, link its `home.md` the same way and report it as a found gap).
- Do not run `akrogon verify` or `checks`: A owns them.
- Restating: fixture edits only, in place; no evidence or test edits; a persistent red is a mismatch return, not a test fix.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Write the D6 patch script under `$TMPDIR` (never commit it): for each site, parse `sites/<id>/03-ia/sitemap.json` → routes minus `/` minus `not_found`; collect existing hrefs in `dist/index.html`; append missing `<li>`s before the first `</ul>` inside the first `<nav aria-label="Site">` of every `*.html`; print per-site added routes.
3. Verify: run `runNamedCheck`-equivalent quickly — `grep -c 'aria-label="Site"' <file>` on every patched html and confirm each site home page now hrefs every sitemap route.
4. D7: append the link list to `home.md`.
5. D8a/D8b + fabricated-site check in `fixture-ctx.ts`/`render-fixture-run.ts`.
6. Run the section-7 commands; `test:satellite-fixture-network` is the authoritative proof (recorded audits run the new check).
7. Commit your files: split into two commits — `test(rendered-reachability): fixture dist and seed link coverage` for AC 1–2, and `test(rendered-reachability): fixture builders emit site coverage` for AC 3–5. Any commit touching files matched as tests needs `Test-Change:` trailers per file naming what was added and that no existing expectation changed (fixture-ctx.ts and render-fixture-run.ts are test files; the committed dist html and home.md are fixtures, not test sources).

Advisory size: ~6 owned paths + a temp script, ~30 turns.

## 7. Commands

- `akrogon run-check --name u4-fixture-network -- timeout --signal=KILL 75s bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts`
- `akrogon run-check --name u4-homepage-design -- bun test --isolate ./.claude/skills/design-satellite-homepage/test/ ./.claude/skills/_shared/libraries/site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design.test.ts ./.claude/skills/_shared/scripts/check-site-design-reachability.test.ts`
- `akrogon run-check --name u4-render-sites -- bun test --isolate ./.claude/skills/dev-render-satellite/test/`

## 8. Done-when, evidence and report

All three targeted runs green (fixture-network is the 75s bound; report if it needs more), per-site coverage verified, two commits. Report fills the four lines below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
