# Plan: site-nav-routes

Synthesis of `brief.md` + locked `design.md` (nav-composition 1a: prep writes each site's ordered header nav routes into `chrome.json`; parser, gates and the 1.12.0+ package renderer accept the selection; pinned pooled sites keep section roots + About).

## Decisions

- **D1 — Ordered format is `nav_routes` (explicit array), not ordered `nav_labels`.** Open question in the design, answered for the plan. `chrome.json` gains an ordered `nav_routes: string[]` beside `nav_labels`. Rationale: criterion 2 refuses a route "listed twice"; object key insertion order silently drops a duplicated key, so a duplicated route inside `nav_labels` is unobservable. An array makes duplication checkable and order explicit. `nav_labels` stays the label map for every nav route (labels also still feed `chrome_copy_repeat`).
- **D2 — One nav rule, one version resolution.** `parseChromeJson` gains a second nav expectation shape beside today's `rootRoutes?: string[]`:
  - `{ kind: 'roots'; routes: string[] }` — today's contract (exact section-root set, About last). Used below `PACKAGE_MIN_RENDERER` (1.12.0).
  - `{ kind: 'routes'; sitemap: { url_path: string; noindex?: boolean }[] }` — new contract: `nav_routes` required (array of non-empty unique strings); each route must appear in the sitemap and must not be `noindex`; `nav_labels` keys must be exactly the `nav_routes` set, one ≤22-char non-blank label each. Refusals name site + route via `ChromeCopyHalt` (`nav_routes:<route>` / `nav_labels:<route>` fields).
  - No arg (undefined): parse accepts either shape without enforcing the nav rule (repeat-dedupe `chromeSource`, `dedupe-chrome.test.ts` callers).
  - Version resolution reuses `resolveRendererVersion` exported by `render-sites.ts` (upgrade intent → build record → `RENDERER_VERSION`), fed by `<network_root>/00-network/renderer-upgrade.json` when present. `check-chrome-set.ts` and `verify-network.ts` are the only callers needing it; `render-sites.ts` gains a small `siteUsesNavRoutes(version)` helper (or callers compare with `versionLt` against `PACKAGE_MIN_RENDERER`). This is the "one version resolution" the design names.
- **D3 — Below-floor `chrome.json` refuses `nav_routes`.** In roots mode a present `nav_routes` halts `CHROME_COPY_INVALID` (`nav_routes`): a pinned site's written routes can never reach its frozen renderer, so the file must not carry them.
- **D4 — Renderer reads `04-content/chrome.json` once, inside `loadSiteInputs`.** `SiteInputs` gains `chrome?: ChromeJson`. File absent → `chrome` undefined → `packageNav` keeps today's fallback (depth-0 + sectionRoots, `display_title` labels); file present → `parseChromeJson(value, siteId, { kind: 'routes', sitemap })`, `ChromeCopyHalt` surfaced as `SiteRenderHalt(code=CHROME_COPY_INVALID)`. `renderSitePackage`/`checkPackagePagesRender` build `packageNav` from `chrome.nav_routes` (order preserved, labels from `nav_labels`, `display_title` fallback absent — parser guarantees the label). No version arg inside: package renders only resolve ≥ `PACKAGE_MIN_RENDERER` (the pre-pass enforces it); the frozen bundle is compiled for one version so "resolved ≥ 1.12.0" holds unconditionally there.
- **D5 — Re-freeze renderer 1.12.0.** `renderers/1.12.0/render.js` is regenerated from the changed `site-dist`/`site-package-render`/`chrome-copy` source (delete dir + `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`, after removing `test/fixtures/renderer-expectations/1.12.0.json` so the runner re-records). Established move: the dependency leaf re-froze 1.12.0 twice. Runtimes/closure regenerate by the freeze script.
- **D6 — Omitted-root reachability lives in writer verify only.** `checkChrome` in `verify-network.ts`, after a nav-mode parse succeeds: for every `sectionRoots` route absent from `nav_routes`, the home page body (`siteBody(site, homeSlug)` + `bodyLinks` + `targetPath`) must link that route; each unlinked omitted root is one `chrome_copy_invalid` item naming the root. The prep gate cannot check it (home page bodies do not exist at prep time) — matching the brief's split: gate+verify refuse bad routes, only verify refuses omitted unreachable roots.
- **D7 — `nav_routes: []` is valid.** Criterion 1 requires "without About"; nothing forbids an empty selection. An empty nav is a legal (if useless) selection, refused nowhere.
- **D8 — Shape decides nothing by itself.** A below-floor site with `nav_routes` present is refused (D3); a ≥1.12.0 site without `nav_routes` is refused (`nav_routes` required under routes mode). The version gate, not the file's keys, picks the contract.
- **D9 — Hand-written `chrome.json` fixtures ride the committed chain seed.** `fixture-network/homepage-chain/seed/sites/site-1/04-content/chrome.json` and `site-2/…` land with selections that cover the brief's disjunctions:
  - site-1 (`partner_business`): `nav_routes` = `[/, /water-heater-services, /plumbing-installation-services, /appliance-installation]` — reordered vs sitemap, includes Home, omits About (`/awards-and-recognition`) and Contact. Contact (`/helpful-resources`) is `noindex` in this site's sitemap, so it can never be selected — the "includes Contact" disjunction is carried by site-2 instead. Omitted About is linked from the home page: `pages/home.md` and `bodies/home.body.md` gain one `[Awards](/awards-and-recognition)` link (kept in sync; `rebuildSessionBodies` rebases the home `body_sha256` from `pages/` at seed time, and the committed `weave-manifest.json` is restamped with the same bound-body formula).
  - site-2 (`review_or_comparison`): `nav_routes` = all four `topn_list` roots permuted + About + Contact: `[/water-heater-installers, /leak-detection-services, /drain-specialists, /tank-water-heater-sizing, /licensed-bonded-and-insured, /24-7-services]`.
- **D10 — Test-side stops deleting `chrome.json`.** `site-package-render.test.ts` and `record-expectations.ts preparePackageRoot` drop their `chrome.json` rmSync (criterion-7 comment stays true for `chrome-plan.json`, which is still deleted). `client-voice-spine.test.ts` injects `nav_routes` = `nav_labels` key order into the placed recorded `chrome.json` (test-side, not a recording edit) for the two legs that reach real verify.

## Read-first paths

- `.claude/skills/_shared/libraries/chrome-copy.ts` — `parseChromeJson`, `sectionRoots`, `ChromeJson`, `SECTION_KINDS`, `ChromeCopyHalt`.
- `.claude/skills/write-satellite-content/scripts/check-chrome-set.ts` — prep gate `chrome-copy-complete`.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `loadSite`/`chromeRoots` (~line 380), `checkChrome` (~line 774), `chromeSource` (~line 813); `bodyLinks`/`targetPath`/`sitemapChildren` helpers.
- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadSiteInputs`, `runPipeline`, local `PACKAGE_MIN_RENDERER`.
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` — `packageNav` (~line 408), `renderSitePackage`, `checkPackagePagesRender`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — `RENDERER_VERSION`, `PACKAGE_MIN_RENDERER`, `versionLt`, `resolveRendererVersion`.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` + `test/record-expectations.ts` — re-freeze mechanics, `preparePackageRoot` (~line 159 deletes `chrome.json`).
- `.claude/skills/_shared/libraries/build-record.ts` + `.test.ts` — `staleBuildInputs`, `input_hashes.chrome` (line ~94) — criterion 5 already lands here.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `seedChain`, `runPhases('design')`, `execChainSiteRender`/`chainRunBuild`.
- `fixture-network/homepage-chain/seed/sites/{site-1,site-2}` — sitemap.json, `04-content/pages/home.md`, `04-content/weave-manifest.json` (body_sha256 rebasing), `06-images/photos.json` (empty — no hash rebasing needed).
- `.claude/skills/write-satellite-content/test/{chrome-gate,verify-network,expected-work,content-batch-negative,readable-outbound-links-e2e}.test.ts` — fixture helpers that write `chrome.json`.
- `.claude/skills/write-satellite-content/subroutines/{phases/prep.md,shared/chrome-copy-instruction.md,targeted/repair-chrome.md}`, `write-satellite-content/SKILL.md`, `data/chrome.schema.json` — the stated-rule docs.
- `.claude/hooks/tests/client-voice-spine.test.ts` — recorded `chrome.json` legs that reach real verify.

## Interfaces

```ts
// chrome-copy.ts
interface ChromeJson { …; nav_routes?: string[] }
type ChromeNavRule =
  | { kind: 'roots'; routes: string[] }
  | { kind: 'routes'; sitemap: { url_path: string; noindex?: boolean }[] };
parseChromeJson(value: unknown, siteId: string, nav?: ChromeNavRule | string[]): ChromeJson
// — `string[]` kept as shorthand for { kind: 'roots', routes } so existing
//   callers keep compiling; all leaf call sites pass the object form.

// render-sites.ts (host-side)
siteUsesNavRoutes(version: string): boolean   // !versionLt(version, PACKAGE_MIN_RENDERER)
// callers resolve versions via resolveRendererVersion({ siteRoot, siteId, upgrade? })
// reading <network_root>/00-network/renderer-upgrade.json when present.

// site-dist.ts
interface SiteInputs { …; chrome?: ChromeJson }   // parsed under routes mode when the file exists
```

## Units and waves

Every wave holds one unit — the renderer consumer (U3) and the fixture surface (U4) both need U1's contract, and U2's two call sites share `checkChrome` edits on `verify-network.ts` with nothing else independent. The run is **serial-solo**: A implements.

- **Wave 1 / U1 — nav contract in `chrome-copy.ts` + host call sites.** Owns: `chrome-copy.ts` (`nav_routes` parse + roots-mode refusal of `nav_routes` + `ChromeJson`/`ChromeNavRule`), `render-sites.ts` (`siteUsesNavRoutes`), `check-chrome-set.ts` (version resolve → rule), `verify-network.ts` (version resolve → rule + omitted-root reachability inside `checkChrome`), `data/chrome.schema.json`. Makes T2/T3 cases pass.
- **Wave 2 / U2 — package renderer nav input.** Owns: `site-dist.ts` (`SiteInputs.chrome`), `site-package-render.ts` (`packageNav` selection + fallback), `renderers/1.12.0/` re-freeze + `test/fixtures/renderer-expectations/1.12.0.json` re-recorded, `record-expectations.ts`/`site-package-render.test.ts` rmSync removal is test-side (lands with T). Makes T1 pass.
- **Wave 3 / U3 — stated-rule docs.** Owns: `chrome-copy-instruction.md`, `prep.md`, `repair-chrome.md`, `write-satellite-content/SKILL.md`, plus `dev-render-satellite/SKILL.md` nav line if it states the menu source (line ~72 describes `{{{nav}}}` layout only — add the selection source). No tests; lands with U2 or after.

Doc checklist (one line each): `chrome-copy-instruction.md` — nav rule restated (routes exist, non-noindex, unique, labels per route, below-floor keeps roots); `prep.md` — writes `nav_routes` + `nav_labels`, cites the shared instruction; `repair-chrome.md` — adds `nav_routes` fixes to the chrome repair list; `write-satellite-content/SKILL.md` — `chrome-copy-complete` gate description names the selection; `dev-render-satellite/SKILL.md` — `{{{nav}}}` source named; `data/chrome.schema.json` — `nav_routes` property added. No agent doc under `.claude/agents/` is affected.

## Criterion → observation

Each observation names the real boundary, before/after state, the product failure it catches, and the command.

### C1 — 1.12.0 fixture site renders `nav_routes` order on every page
- **Test**: new `.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` — `executeSteps(runPhases('design').filter(name ≠ 'chain-network-variety-review'), ctx)` over the seeded chain network carrying D9 `chrome.json` fixtures; then for every `07-build/dist/**/*.html` of both sites assert the `<details class="site-menu">` `<li><a href=…>label</a>` sequence equals `nav_routes` order with `nav_labels` text (every page = same list, including 404).
- Boundary: real frozen-bundle render inside `executeSteps` (the audited pass of `chainRunBuild`), not a composed document.
- Before: bundle emits depth-0 + sectionRoots nav with `display_title` labels (no `/`, About present, Contact absent). After: emitted order = written selection, labels = `nav_labels`.
- Catches: renderer ignoring `chrome.json`, wrong order, label source drift, per-page nav divergence.
- Command: `bun test ./.claude/workspaces/seo/satellite-network/test/site-nav-routes.test.ts` — size: **minutes** (real lighthouse in the audited pass; same cost class as `site-design-chain.test.ts`).
- Rerun trigger: none (no model/outside stage — fixtures and render are deterministic).

### C2 — bad routes refused by prep gate and writer verify; passing selection renders
- **Prep gate**: extend `chrome-gate.test.ts` — unbuilt (≥1.12.0) site with `nav_routes` naming a route absent from the sitemap → `CHROME_SET_INVALID` naming site + `nav_routes:<route>`; a `noindex` route (thank-you) refused; a duplicated route refused; `nav_routes` missing refused; a valid selection exits 0. Command: `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`. Size: seconds.
- **Writer verify**: extend `verify-network.test.ts` — nav-mode site with `nav_routes` naming a non-sitemap route emits `chrome_copy_invalid` naming site + route in the chrome bucket. Command: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Size: seconds.
- "The same selection that passes both renders" is C1's seed fixture parsed by `loadSiteInputs` through the same routes rule.

### C3 — omitted unlinked section root refused naming the root
- **Test**: `verify-network.test.ts` — site whose `nav_routes` omits a section root while `home.md` carries no link to it → `chrome_copy_invalid` naming the omitted route; control leg: same fixture with the home body linking it → verifies clean. Command: `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`. Size: seconds.

### C4 — below-1.12.0 site keeps section roots + About, checked as today
- **Gate half**: `chrome-gate.test.ts` — site with a `07-build/build-record.json` pinning `1.11.3`: old-shape `chrome.json` (roots keys only, no `nav_routes`) passes; the same file with `nav_routes` added is refused (D3); a missing `/about` label refuses naming `nav_labels:/about`.
- **Render half**: new `.claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts` (pattern of `render-frozen-titles.test.ts`) — build site-1 via `buildFixtureSites`, render `renderers/1.11.3/render.js` directly, assert dist HTML nav = sectionRoots + About labels, unchanged by the leaf. Size: minutes (fixture build). **Note**: this leg is green at test-commit time — the behavior exists today; the red leg is the gate half.
- Commands: `bun test ./.claude/skills/dev-render-satellite/test/render-frozen-nav.test.ts`, `bun test ./.claude/skills/write-satellite-content/test/chrome-gate.test.ts`.

### C5 — nav-order-only change marks the built site stale
- `input_hashes.chrome` already hashes `04-content/chrome.json` bytes (`build-record.ts:94`), so a reordered `nav_routes` array changes the hash.
- **Test**: extend `build-record.test.ts` — mirror the existing "chrome.json-only change" case but reorder only `nav_routes`; assert `staleBuildInputs` reports `chrome`. Command: `bun test ./.claude/skills/_shared/libraries/build-record.test.ts`. Size: seconds. This case passes today (hashes are order-sensitive); it locks the criterion's observation.

## Condition coverage (per skill rule: each decision traced against its done-criterion)

| Decision | Criterion | Condition it could break | Case / traced reason |
| --- | --- | --- | --- |
| D1 (array, not ordered map) | C2 | Duplicate route unobservable | `chrome-gate.test.ts` dup-route case fails only if the rule sees `nav_routes` twice — impossible under `nav_labels` keys. |
| D2 (version resolution) | C2, C4 | A pinned site checked in nav mode, or a new site checked in roots mode, swaps the contract silently | `chrome-gate.test.ts` pinned-leg cases (old-shape pass, `nav_routes` refusal, missing-root refusal) + `verify-network.test.ts` nav-mode cases. |
| D2/D8 (`nav_routes` required ≥1.12.0) | C2 | Legacy-shape file passes on a new site | `chrome-gate.test.ts` "nav_routes missing" refusal case. |
| D3 (`nav_routes` refused <1.12.0) | C4 | Written-but-ignored routes on pinned sites | `chrome-gate.test.ts` pinned + `nav_routes` refusal; `build-record.test.ts` pinning the version. |
| D4 (chrome read in `loadSiteInputs`) | C1 | Nav input read under the wrong mode or parsed with the wrong rule | C1 e2e (order+labels on every page); `site-package-render.test.ts` fallback path (no `chrome.json` → old nav) stays green. |
| D4 fallback (absent `chrome.json`) | — | `check-site-design`/photo-gate prepare on a package site with no `chrome.json` must not halt | Traced: `preparePackageRoot`/`seedPackageRun` previously deleted `chrome.json` proving the renderer ran without it; fallback preserves that. `site-package-render.test.ts` green leg. |
| D5 (re-freeze) | C1 | Frozen `render.js` emits stale nav code | C1 runs `chainRunBuild`'s audited pass which invokes the frozen bundle, not dev source — a missed re-freeze fails C1 directly. |
| D6 (reachability in verify only) | C3 | Gate refuses what verify must catch, or vice versa | C3 cases run `verify-network.ts` only; prep-gate file set unchanged (gate can't see home bodies). |
| D7 (empty `nav_routes` valid) | — | Nothing forbids it; traced as permitted by criterion scope | `content-batch-negative.test.ts` helper writes `nav_routes: []` and must stay green. |
| D9 (seed fixtures) | C1 | Seed `chrome.json` out of sync with sitemap or package chrome | C1 asserts every dist page's emitted list against the committed `nav_routes`; a fixture violating its own rule halts the render. |
| D10 (test-side stops) | — | Deleting `chrome.json` hides the new contract from the recorded-expectations and package-render surfaces | rmSync removal is part of the test commit; package-freeze test renders through `render.js` and would surface a halt if the bundle required chrome. |

## Red evidence plan (what must fail at test commit, per skill rule)

- T1 (C1): red — nav emits fallback list, not the selection (bundle not yet re-frozen / source unread).
- T2 gate cases (C2/C4): red — `nav_routes` unknown to the roots-mode parser (extra-key refusal absent) and pinned-shape cases don't exist.
- T2 verify case (C2): red — old `parseChromeJson` call signature can't express the routes rule.
- T3 (C3): red — omitted-root reachability does not exist; old code instead flags the omitted root's missing label under a different code, and the linked-home control leg fails on `nav_labels` extra-key rules.
- T4 gate half (C4): red for the `nav_routes`-on-pinned refusal; green for the frozen-render leg (existing behavior) — recorded as such.
- T5 (C5): green — existing hash surface; locks the observation (no red required: nothing is missing).

## Plan-time check record (test commit e610403d2)

- C1 e2e: `check site-nav-routes-e2e2: 1` — `implementation/check-site-nav-routes-e2e2-1793066184640-553603.log`. Red as planned: dist nav emits depth-0 + sectionRoots + display_title/About fallback (8 anchors) instead of the 4-route `nav_routes` selection; bundle ignores `chrome.json`.
- C2 gate cases: `check chrome-gate-nav-routes: 1` — `implementation/check-chrome-gate-nav-routes-1793065876204-544492.log`. All 7 new cases red (route-outside-sitemap, noindex, duplicate, missing `nav_routes`, subset, pinned `nav_routes` refusal, upgrade resolution); pre-existing cases green including the pinned old-shape and missing-label legs.
- C2/C3 verify: `check verify-network-nav-routes: 1` — `implementation/check-verify-network-nav-routes-1793065883828-545038.log`. Red via the new variants (`nav_routes route outside sitemap` emits `nav_labels:/ghost` today) and the C3 pair (`nav_routes:/about` vs emitted `nav_labels:/about`).
- C4 render half: `check frozen-nav-1113: 0` — `implementation/check-frozen-nav-1113-1793066040647-554004.log`. Green: existing 1.11.3 behavior; the red for this criterion lives in the gate half above.
- C5: `check build-record-nav-order: 0` — `implementation/check-build-record-nav-order-1793065872855-544394.log`. Green: `input_hashes.chrome` already hashes the file bytes; the new case locks the observation.

## Open limitations (preserved, per design)

- Whether real prep sessions pick different, useful menus stays unproven until the live run (design.md).
- `renderer-upgrade.json` as the upgrade carrier for gate-time resolution only holds where the file exists (design-prep, fixture design-plan); a `--upgrade` CLI flag alone leaves gates reading the build record — same reachable resolution `renderSites` applies at build time.
- `checkPackagePagesRender`/`prepareSiteDist` on a package site without `chrome.json` renders the fallback nav (D4): correct for design-check previews produced before content prep.

## Implementation notes for implement phase

- `parseChromeJson` third arg keeps the `string[]` shorthand for roots so `dedupe-chrome`/`chromeSource`/test callers compile unchanged; the two gate call sites switch to the object form.
- `check-chrome-set.ts` `checkSite` gains the network-root + build-record reads; failure to read the record falls back to nav mode only when the file is absent (malformed record propagates like sitemap `ArtifactLoadStop` — actually a `BuildRecordHalt`; record it as a `CHROME_SET_INVALID` row with the record's code rather than inventing a version).
- `verify-network.ts` `loadSite` resolves the version once into `SiteCtx` (e.g. `usesNavRoutes: boolean`) so `checkChrome` stays a pure check over ctx.
- Re-freeze procedure: `rm -rf .claude/skills/dev-render-satellite/renderers/1.12.0 .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.12.0.json` then `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`; the script re-records expectations through `record-expectations.ts --record 1.12.0` itself.
- Fixture seed edits: `seed/sites/site-1/04-content/pages/home.md` + `bodies/home.body.md` gain the same `/awards-and-recognition` link line. Restamp the committed `weave-manifest.json` home `body_sha256` as `sha256(finalBodyFor(home-session-body-with-sentinel-for-its-body-client-link).final_body)` — run it through `bun -e` importing `assemble-page.ts`+`content-weaver-contract.ts` rather than hand-computing. Manifest `links:` rows unchanged (they record client/dilutor entries only).
- `client-voice-spine.test.ts`: after each `place('chrome.json')` in verify-reaching legs, add `nav_routes` from `nav_labels` key order (comment: nav-rule migration, not a recording rewrite).
- Helpers to update to emit `nav_routes` (all compile under the old contract since extra keys are ignored): `chrome-gate.test.ts` `writeChrome`, `verify-network.test.ts` `writeChrome`, `expected-work.test.ts` chrome block, `content-batch-negative.test.ts` `chromeJsonFor` (`nav_routes: []`), `readable-outbound-links-e2e.test.ts` `chromeJsonFor` (`nav_routes: Object.keys(navLabels)`), `editorial-identity-e2e.fixtures.ts`, `one-client-link-e2e-runner.ts`, `dedupe-chrome.test.ts` (no change needed — no nav rule arg).
- `site-package-render.test.ts` `seedPackageRun` and `record-expectations.ts` `preparePackageRoot`: remove only the `chrome.json` rmSync line; keep `chrome-plan.json` deletion.
- `parseChromeJson` call sites that pass `{ kind: 'routes', ... }` before the product lands: cast the arg `as never` in the test files (and remove the casts in U1) so the committed tests still run under the old signature — an object literal won't typecheck as `string[]`.
- `render-frozen-nav.test.ts` follows `render-frozen-titles.test.ts` exactly: `buildFixtureSites(ctx, REPO, ['site-1'])`, `stagePersonaFor('1.11.3')`, spawn `renderers/1.11.3/render.js`, parse dist nav. Its `chrome.json` is the old shape — the site-1 fixture under `test/fixture-network/sites/site-1/04-content/chrome.json` already is.
