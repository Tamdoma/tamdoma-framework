# Plan: design-render-path

Debate off (`debate: "no"`); synthesis is direct from brief + locked design. Both prerequisites are landed: `satellite-renderer-1-10-3` closed, `home-display-copy` merged (its commits are on this branch).

## Decisions

- D1. Manifest schema module lives at `.claude/skills/_shared/libraries/homepage-design.ts`. It owns: `HOMEPAGE_DESIGN_DIR` (`05-design-system/homepage-design`), `parseHomepageDesignManifest(bytes): HomepageDesignManifest` (strict parse at the boundary, `manifest_version === 1` or throw `HomepageDesignHalt("DESIGN_MANIFEST_VERSION")`), `hasHomepageDesign(siteRoot)` (manifest file exists), `homepageDesignHash(siteRoot): Promise<string>` (criterion 6), and the `HomepageDesignManifest` type. Every consumer (renderer bundle code, build-record, review) imports it; the frozen bundle inlines it at freeze time. Font entries gain two fields the locked schema did not name: `role` ("heading" | "body") and `fallback` (string). Reason: criterion 7 requires the review check to derive heading and body expectations from the saved design; `role` is the only machine-readable carrier, and `fallback` pins the emitted stack byte-deterministically. homepage-design-route must write both.
- D2. Build record: add `design` to `BuildInputHashes`, `INPUT_HASH_KEYS`, `currentBuildInputHashes` (= `homepageDesignHash(siteRoot)`), and `input_hashes` in `buildRecordSchema` as optional string. Missing key reads as `EMPTY_SHA256` (chrome precedent, build-record.ts:147) so old records still read and `BUILD_RECORD_SCHEMA_VERSION` stays `1.0.0`. Site without design records `EMPTY_SHA256`; writing `acceptance`/`repairs_used`/`revision`/`binding-repair.json` leaves the hash (and build) fresh.
- D3. Design hash (D6): sha256 over a canonical concat of manifest_version, direction, palette (canonical JSON), fonts[] entries with files[] {path,sha256}, home.html bytes, home.css bytes, every font file + licence file bytes (sorted by path), and `04-content/home-display.json` bytes. Excludes `revision`, `repairs_used`, `acceptance`, `binding-repair.json`.
- D4. Binding syntax, published as the rule definition homepage-design-route reads: `{{ kind.id }}` with optional inner whitespace. Kinds: `copy.<sectionId>`; `copy.opening` for the pre-h2 block group; `display.headline`; `display.line.<n>` (1-based); `nav.<route-id>` (root url_path without leading slash); `route.<slug>` (any sitemap slug → url_path); `contact` (contact url_path); `photo.<slot>` (slot = photo `target` id: `hero`, a section id, or `<block>:before|after`) and `photo.<slot>.alt`.
- D5. Binding resolution is section-granular, not block-granular: `copy.<sectionId>` renders the concatenated `block.html` of every `parseBodyBlocks` block in that section through the existing Markdown renderer, so links keep `text-role-link` and structure stays. Reason: per-block ids make ordinary content edits stale (contradicting upgrade-path D21); per-section is stable. Every section group and the opening (when blocks exist, which write-satellite-content guarantees, page-kind-home.md:20) must be bound exactly once; a `copy.*` binding naming another id is stale. Copy bindings must be the element's sole text child; the element keeps its tag/classes and receives the blocks as innerHTML.
- D6. Context rules: `photo.<slot>` allowed only in `src`/`href` attributes (resolves to the placed photo's dist href, escAttr); `photo.<slot>.alt` only in `alt` (decorative → empty); `route.<slug>`/`contact` in `href`; `nav.*`, `display.*` in text position (esc). Any other position halts `DESIGN_BINDING_INVALID`. Missing or stale ids halt `DESIGN_BINDING_UNRESOLVED`; a design section id absent from the page body halts `DESIGN_BINDING_UNBOUND`; both write `binding-repair.json` and halt before any write (see D10).
- D7. `binding-repair.json` payload `{site, binding, evidence, missing}`; `missing` ∈ `copy` (display sidecar absent / `display.line.<n>` out of range), `photo` (unknown photo slot), `design` (everything else: stale/unknown copy id, unknown nav/route, invalid position, h1 rule violation). Written to `homepage-design/binding-repair.json` before the halt propagates.
- D8. H1 rule: exactly one `<h1>` in `home.html`, whose sole text child is `{{display.headline}}`. Violations halt (missing = `design`, sidecar absent = `copy`).
- D9. Script scan on `home.html` before any write (D6 design): `<script` (ci), `on\w+=` attributes, `javascript:` in attribute values → halt `DESIGN_SCRIPT_FORBIDDEN` naming the file. Unreadable `manifest_version` halts `DESIGN_MANIFEST_VERSION` before any write.
- D10. Pipeline order in `runPipeline` (site-dist.ts): `loadSiteInputs` → (not prepare) design load + checks D9 + resolution validation D5–D8 (photo catalog from `listPhotoTargets`, display sidecar, sitemap/nav/contact ids — all pure reads, no writes) → tokens (designed: serialize manifest palette to tokens.yaml instead of `generateSatelliteTokens`, then `stampTokensFile` + `parseTokensYaml` unchanged) → photos/bootstrap/assignment → dist. Halts therefore precede `rmSync(distDir)` (:882) and tokens.yaml.
- D11. Design stylesheet + fonts: one generated asset `home.<hash16>.css` in `dist/assets/` containing generated `@font-face` blocks + `:root { --design-font-heading: '<family>', <fallback>; --design-font-body: '<family>', <fallback>; }` then verbatim `home.css`. Homepage `<head>` links it after the site stylesheet and preloads the body-role face's first file. Font files + licence copied to `dist/assets/fonts/<family>/` with sha256 verification (copyProfileFonts pattern); missing/drifted file halts `DESIGN_FONT_MISSING`. Inner pages unchanged: site stylesheet only, profile faces.
- D12. `renderPage` (render-page.ts): `PageContext.design?: ResolvedDesign` carrying `bodyHtml`, `stylesheet` href, `fontPreloads`. When `source.urlPath === '/'` and `ctx.design` present: head gains the design stylesheet link + design preloads; body emits `<main id="main">` + resolved design fragment (no `.container`, no `heroModule`, no `contentModule`, no breadcrumbs). Skip link, `headerModule`, `siteMenu`, `footerModule`, `jsonLdBlock`, head meta all unchanged. `heroModule` still serves inner pages so `variant-assignment` hero slot stays required.
- D13. Version gate: a frozen bundle below `1.11.0` (`DESIGN_MIN_RENDERER` constant in site-dist.ts) rendering a site with a manifest halts `DESIGN_VERSION_UNSUPPORTED` naming site + version. Rationale: a designed site pinned old would silently render without its design; upgrade-path D19 routes entry through `renderer_upgrade`, whose `ensureNetworkAssignments` pre-pass already migrates `variant-assignment.json` (answers the open variant-mismatch question: no special case needed — the existing pre-pass rewrites the record for upgrade-listed sites).
- D14. Review check (`verify-rendered-review.ts`): export `expectedDesignProfile(siteRoot, urlPath, profile)` used by `requireProfileMeasured` per captured page. Designed homepage (`urlPath === '/'` + manifest exists): `heading_family`/`body_family` from the manifest font with `role` heading/body formatted via `fontStack` (falls back to profile stack when the design declares no face for that role); `spacing`/`radius` stay the profile expectations because the site stylesheet still emits `--profile-*` on the homepage and the design declares no spacing/radius axis. Inner pages and undesigned sites: unchanged profile expectation. `measuredProfileFailures` and `RENDERED_PROFILE_DEFECT` wiring untouched.
- D15. Fixture/test route: new test file `dev-render-satellite/test/design-render-e2e.test.ts` drives the existing runner with a cloned `--seed` whose site-1 root gains `05-design-system/homepage-design/` + `04-content/home-display.json` written by the test (upgrade-seed precedent, run-render-sites.test.ts:470). Binding ids are derived from real site inputs in the seed (parseBodyBlocks over `04-content/pages/home.body.md`, sitemap slugs, photo targets) — never guessed literals. Font fixture reuses real woff2 bytes from `renderers/1.10.3/fonts/`. Palette fixture derives from `generateSatelliteTokens(persona)` output so `stampTokensFile` contrast passes.
- D16. `modules.json`: version field moves to `1.11.0`; variant tables identical (no new modules). `RENDERER_VERSION` → `"1.11.0"`; `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` produces `renderers/1.11.0/` and records `fixtures/renderer-expectations/1.11.0.json`. Fixture sites carry no design, so 1.11.0 expectations equal 1.10.3's; earlier folders stay byte-identical (closure check in `test:renderer-expectations`).
- D17. `page-measure`/capture: unchanged. `--profile-spacing`/`--profile-radius` on the homepage come from the site stylesheet; measured heading/body families on the designed homepage resolve to the manifest families because `home.css` (and any design text) applies the `--design-font-*` vars. A design that never applies them measures the profile stack and fails the check, which is the intended defect surface.
- D18. prepare (photo-gate preview) mode skips the design path entirely: previews keep `generateSatelliteTokens`, heroModule, and profile fonts.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — runPipeline, loadSiteInputs, collectSources, tokens write (:756), dist clear (:882), font copy (:696–739)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` — renderPage (:530+), parseBodyBlocks (:142), heroModule/contentModule, photo emission
- `.claude/skills/dev-render-satellite/templates/context.ts` — PageContext, esc/escAttr
- `.claude/skills/_shared/libraries/build-record.ts` — INPUT_HASH_KEYS, currentBuildInputHashes, parse schema
- `.claude/skills/_shared/libraries/homepage-design.ts` — new module (D1)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts` + `render-sites.ts:520–560` — upgrade pre-pass / version resolution
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` + `test/record-expectations.ts` — freeze + expectation recording
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:269–360` — profile check
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts:349` — validateStaticSemanticCarrier
- `.claude/skills/write-satellite-content/scripts/home-display.ts` — sidecar schema (`schema_version 1`, `headline`, `lines[]` {text, claims})
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` + `run-render-sites.test.ts` — runner flags and seed-clone precedent
- `.claude/skills/design-create-design-system/scripts/generate-satellite-tokens.ts` — palette YAML shape
- `learnings/LESSONS.md` 2026-09-29 frozen-mirror-sync + 2026-09-29 last-leaf-integration (byte-compat + early end-to-end proof)

## Waves

Tests below are committed first (this pass); units make them pass.

- W1·U1 — `_shared` design module + build-record key.
  - Owns: `_shared/libraries/homepage-design.ts` (new), `_shared/libraries/build-record.ts`, its schema/fixture files if schema JSON lives beside it.
  - Proves: `test/design-hash.test.ts` (new, committed this pass) + `test/design-manifest.test.ts` (new).
- W2·U2 — renderer 1.11.0.
  - Owns: `dev-render-satellite/scripts/site-dist.ts`, `render-page.ts`, `templates/context.ts` (PageContext.design), `render-sites.ts` (RENDERER_VERSION), `modules.json`, `renderers/1.11.0/` (freeze output), `test/fixtures/renderer-expectations/1.11.0.json`, `test/design-render-e2e.test.ts` fixture helpers if extended, `dev-render-satellite/SKILL.md` + process docs (design folder, binding-repair contract).
  - Needs: U1 (imports homepage-design.ts).
  - Proves: `test:render-satellite` incl. `design-render-e2e.test.ts`, `design-render.test.ts`; `test:renderer-expectations`.
- W2·U3 — review check.
  - Owns: `test-audit-satellite-network/scripts/verify-rendered-review.ts`, `test/design-review-profile.test.ts` fixtures.
  - Needs: U1 (imports manifest parse).
  - Proves: `test/design-review-profile.test.ts` (new, committed this pass) + `test:audit-satellite-network`.
  - W2 holds U2+U3 (disjoint paths, no shared fixture) → not serial-solo.

Doc line: `dev-render-satellite/SKILL.md` gains the `homepage-design/` folder, binding kinds (D4–D6), halt codes; `arch-differentiate-satellite-anatomy` site-folder doc gains the design folder under `05-design-system/`; `test-audit-satellite-network` docs gain the designed-homepage expectation rule (D14). One line each; no other docs affected.

## Criterion → proof

| # | Observation proving it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `renderers/1.11.0/` exists, RENDERER_VERSION `1.11.0`; earlier frozen dirs byte-identical (closure check) and earlier expectations still reproduce | `bun test dev-render-satellite/test/design-render.test.ts` + `bun run test:renderer-expectations` | min | renderer source or freeze inputs change |
| 2 | Designed site-1 (upgrade) renders `index.html` from home.html: every section block present via markdown renderer (link classes kept), h1 = sidecar headline, tokens.yaml = manifest palette, `/assets/fonts/<family>/` + licence + `--design-font-*` vars in home css, inner page keeps profile fonts; head/schema/menu/skip-link substrings equal the undesigned peer's; `validateStaticSemanticCarrier(dist/index.html)` = [] and a classless design element fails it | `bun test dev-render-satellite/test/design-render-e2e.test.ts -t 'design render'` | min | render/binding/font code changes |
| 3 | Broken binding run: `ok:false`, code `DESIGN_BINDING_UNRESOLVED`, message names site + binding, `treeAfterHalt === treeBeforeHalt`, `binding-repair.json` has site/binding/evidence/missing | e2e test `'binding halt'` | min | binding or halt path changes |
| 4 | `<script>`/inline-handler/`javascript:` variants: `DESIGN_SCRIPT_FORBIDDEN` naming home.html, tree identical | e2e test `'script halt'` | min | scan changes |
| 5 | `manifest_version:99`: `DESIGN_MANIFEST_VERSION`, tree identical | e2e test `'manifest halt'` | min | manifest parse changes |
| 6 | Unit-level hash vectors (change each render input → hash differs; write acceptance/repairs_used/revision → same hash; same inputs → same hash) + `parseBuildRecord` reads a record without `design`; e2e `--rerender` on designed site gives `firstHashes === secondHashes`; mutate home.html then `staleBuildInputs`/`--deploy` reports `design` stale; review/deploy consumers read `staleBuildInputs` (no new code path) | `bun test _shared/libraries/homepage-design.test.ts` (+ build-record cases) and e2e `'freshness'` | min | hash/record code changes |
| 7 | `expectedDesignProfile`: designed home → manifest families, inner + undesigned → profile; `requireProfileMeasured` end-to-end on a capture fixture fails `RENDERED_PROFILE_DEFECT` on a planted mismatch and passes the matching case | `bun test test-audit-satellite-network/test/design-review-profile.test.ts` | sec–min | review check or manifest schema changes |
| 8 | One runner invocation: `--sites site-1,site-2 --pin-version 1.10.3:site-2 --upgrade <file>` where site-1 has design files: site-2 renders on 1.10.3 (frozen bundle path exercised; historical expectation for 1.10.3 separately proven by `test:renderer-expectations`), site-1 renders its design on 1.11.0 — one result payload asserting both `rendererVersion`s | e2e test `'production path'` | min | version resolution or upgrade flow changes |

Criterion 8 note: the brief wants the three cases observed together through the production path; `--pin-version`+`--upgrade`+`--sites` on the real runner gives the mixed network in one run, and criterion 1's expectation sweep covers the untouched-historical-site leg. No new runner machinery needed (standing-design machinery rule satisfied — every case uses existing flags).

## Open design questions resolved

- Manifest schema module location → `_shared/libraries/homepage-design.ts` (D1).
- Literal placeholder syntax → `{{ kind.id }}` (D4–D6).
- Variant mismatch on upgrade → existing `ensureNetworkAssignments` pre-pass; designed sites keep hero assignment for inner pages (D13).

## Verification

- New tests above run red this pass (expected: import errors on `homepage-design.ts`, absent `renderers/1.11.0`, runner halts `RENDERER_VERSION_UNAVAILABLE`, `expectedDesignProfile` missing).
- Full gate at merge: `checks.cheap` (`bun run framework:verify:cheap`) + `test:render-satellite` + `test:renderer-expectations` + `test:audit-satellite-network`.

## Implementation notes

2026-10-23 — check.fix (review-B F1): the rendered-review expectation for a designed homepage must equal the stack `designStylesheet` emits into `--design-font-<role>` — manifest family plus the manifest's own fallback — so `_shared` exports `designFontStack` and both emitters call it; `fontStack` keeps serving profile-pool expectations only. The runner's pre-render resolver pre-pass is removed; the permitted `binding-repair.json` write inside the observation window is asserted as the only tree change. Criteria 4/5 output-preservation cases run through `render-fixture-run.ts`.

2026-10-23 — check.repair: successful binding resolution clears the obsolete binding-repair.json request, completing the request lifecycle required by design D13 (review-A F1).

2026-10-23 — interfaces the committed tests pin (implementation-only detail, refines no locked decision):

- `_shared/libraries/homepage-design.ts` exports `HOMEPAGE_DESIGN_DIR` (`join("05-design-system","homepage-design")`), `hasHomepageDesign(siteRoot)`, `parseHomepageDesignManifest(jsonText)`, `homepageDesignHash(siteRoot): Promise<string>`, and a `HomepageDesignHalt` whose message carries the halt code. `parseHomepageDesignManifest` throws `DESIGN_MANIFEST_VERSION` for bad JSON or `manifest_version !== 1`.
- `dev-render-satellite/scripts/homepage-design-render.ts` (new) exports `DesignRenderHalt extends Error { code }` and `resolveHomepageDesign(input: { siteRoot: string; facts: DesignSiteFacts }): { bodyHtml: string }`. `DesignSiteFacts` = `{ siteId, copySections: (string|null)[], copySectionHtml: Record<string,string>, headline, lines: string[], navEntries: {id,label,urlPath}[], routePaths: Record<string,string>, contactUrlPath, photoSlots: Record<string,{href,alt,decorative}> }`. It parses home.html with parse5, validates per D5–D9, throws `DesignRenderHalt` with codes `DESIGN_MANIFEST_VERSION` | `DESIGN_SCRIPT_FORBIDDEN` | `DESIGN_BINDING_UNRESOLVED` | `DESIGN_BINDING_UNBOUND` | `DESIGN_BINDING_INVALID`, and writes `binding-repair.json` for binding halts before throwing.
- `verify-rendered-review.ts` exports `expectedDesignProfile(siteRoot, urlPath, profile): {heading_family,body_family,spacing,radius}`; `requireProfileMeasured` calls it per captured page.
- `parseBuildRecord` fills missing `input_hashes.design` with EMPTY_SHA256 (chrome precedent); `buildRecordSchema` lists `design` as optional string; `currentBuildInputHashes` returns `design` = `homepageDesignHash(siteRoot)`.
- e2e fixture facts: `nav.<route-id>` id = root url_path minus leading slash (`/services` → `services`); `route.<slug>` id = sitemap `slug` field; copy ids = `parseBodyBlocks` section ids with literal `opening` for the null group. Design css must apply `--design-font-*` vars for measured families to match (D17).

## Test run evidence (this pass)

Each new test ran via `akrogon run-check`; intended red:

- `check design-hash-red: 1 implementation/check-design-hash-red-1792758509950-1650055.log` — `Cannot find module './homepage-design'` (U1 module absent).
- `check design-render-red: 1 implementation/check-design-render-red-1792758511536-1650162.log` — `Cannot find module '../scripts/homepage-design-render'` (U2 resolver absent).
- `check design-review-red: 1 implementation/check-design-review-red-1792758513091-1650474.log` — `Export named 'expectedDesignProfile' not found` (U3 export absent).
- `check design-e2e-red: 1 implementation/check-design-e2e-red-1792758516356-1650589.log` — all 4 e2e tests red with `RENDERER_VERSION_UNAVAILABLE` (frozen `renderers/1.11.0` absent), the product failure criteria 1/2/3/6/8 catch.
