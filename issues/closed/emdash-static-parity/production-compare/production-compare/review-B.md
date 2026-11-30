# Slot B review

- Phase reviewed: `check.review`, initial pass.
- Base: `70c01326cbb16d13cc188727123c3522e10bd737` (merge base with tracked main `3674ca9aca8abbfb7e13020839a0675c1b05f3a3` at review start).
- Head: `7b657d85a56e8b84eabb6841fdab7cb7dedb74a1`.
- Verdict: **fix**.

## Fixes

### F1. Crawl snapshots rewrite real asset URLs into unusable references

`scripts/lib/compare.ts:460–475` replaces hashed URLs throughout the captured HTML with `asset:<hash>`. `scripts/crawl-compare.ts:269–280` writes that same string to `dist-emdash`. The main fixture emits hashed links for its real stylesheet and Svelte island. The implementation's saved production crawl, `/tmp/cc-v4/fixture/dist-emdash/index.html`, contains three `asset:` values. They are comparison keys with no handler in the HTTP server, so the saved route omits the actual stylesheet and island URLs and cannot serve as the route HTML promised to verification consumers. This breaks D2 and the design's unchanged consumer output contract. Preserve the served HTML in the published snapshot and use comparison keys only when computing the diff. Extend the crawl test to check that the saved route retains its served asset references.

### F2. Module fingerprints accept a behavior change in the fixture's real motion script

The approved fixture's `src/scripts/motion-observer.js:50` configures `IntersectionObserver` with `threshold: 0.1`. The built `dist/_assets/motion-observer.BVPJ5otb.js` contains `threshold:.1` and the homepage's external module imports it. `scripts/lib/compare.ts:241–293` hashes sets of strings and selected names, discarding numeric arguments, control flow and call ordering. A production build with the motion threshold changed to 0.9 can pass the scripts check even though it reveals elements at a different time. This breaks D3/D11's exact content check after the banner strip. Handle the known inline-versus-chunk packaging difference without treating changed script behavior as equivalent. Cover the motion threshold change with the real emitted module graph.

### F3. A fractional Tailwind class masks a missing integer class

`scripts/lib/compare.ts:618–624` unescapes the entire stylesheet and then treats the dot in the resulting selector as a valid end of the candidate class. Tailwind emits `.py-1\.5` for `py-1.5`, a utility used by the kit's small button at `dev-build-astro/kit/pattern-button-template.astro:45`. A converted page using `py-1` can lose that rule while retaining the small-button utility. The scan reads `.py-1\.5` as a definition of `py-1`, so criterion 2 can pass while the page misses its padding. Match class-selector tokens before decoding escapes. Keep a case using the actual emitted selectors.

### F4. Two delegated worker launches lack budget records

The implement timing log and the kept worker logs record one U4 run (`check-u4-chain-contract-1795901021889-3726563.log`, 459.078 s) and one U5 run (`check-u5-island-compare-1795900888387-3726564.log`, 325.572 s). The report names both workers' results, but its worker budget section records only U1–U3. The lifecycle budget review cannot reconcile the count, command bounds and reasons for these launches. Record the existing U4 and U5 commands, session/time bounds and reasons from their run records.

### F5. The no-dev proof checks a file that normal shutdown removes

`test/crawl-compare.test.ts:250–266` removes `.astro` after fill, runs the crawl to completion, and checks that `.astro/dev.json` is absent. The real dev helper stops Astro with `bunx astro dev stop` (`dev-build-astro/kit/emdash/local-dev.ts:195–203`). The installed Astro 7.3.3 stop handler removes the lock, and the manual banner project from the implementation has an `.astro/dev.log` showing Astro started and no remaining `.astro/dev.json`. A crawl that runs the production build and starts and stops Astro dev would still pass both filesystem checks. Criterion 1 says no dev starts. Check a durable record of the launch, or observe the launch itself, and demonstrate that the corrected proof catches a dev start even when a production build also ran.

### F6. The root-routes fixture fails the production crawl on its mapped offer

Plan U4 calls for production crawl parity on all three converted fixtures. The implementation records green full-chain crawls for the main and banner fixtures. The root-routes fixture's checked-in `.page-map.json:120` includes `/spring-sale`. Its ordinary fixture conversion uses `--offer-slug spring-sale` for write-profile and build-seed, as in `test/served-rest-routes.test.ts:44–57`. The third fixture's production crawl returned 200 on EmDash and 404 on the approved side for that route, with `TEXT_NOT_ON_STATIC`. All 11 other compared routes had no issues. The approved build omits the offer HTML on both base and head, despite listing it in the approved page map. The fixture is therefore an invalid third parity input today. Bring the rebuilt fixture's approved output and route list into agreement with its conversion inputs, then record a green production crawl for it.

The local diagnosis used a disposable fixture copy and the real write-profile, build-seed, fill-local and crawl-compare CLIs. Both runs exited 1 at crawl-compare after the first three steps passed. The retry reproduced the same route, statuses and issue set.

- `check review-b-root-routes-crawl: 1 implementation/check-review-b-root-routes-crawl-1795911625079-2748111.log`
- `check review-b-root-routes-crawl-retry: 1 implementation/check-review-b-root-routes-crawl-retry-1795911703444-3101165.log`

## Verification

- `akrogon verify` returned exit 0 and reused receipt `4186ba07-f5c9-4264-b39e-e17bdf03e317` for tree `26f6e65d85afdb2ebfdc0bafa7d56398dc100480`. The receipt's head `480ace974fe9681bd86fb3f62cafd8da1016b993` has the same tree as the reviewed head. The final commit changed only trailer metadata. `git diff --check` passed.
- Read the kept rebased runs. C1 crawl-compare 8/8, C2 compare/capture/normalize 45/45, C3 write-profile 62/62 including C4's package-merge cases, C4 kit baseline and block map 21/21, build-seed 19/19, and simple-banner 1/1. All exited 0. C2 and C4 add files to the planned commands, and C3 runs the full planned package-merge file. There are no test filters, disabled cases or runner config changes. These runs cover the files on the reviewed tree.
- Followed the reference index and reviewed the EmDash skill and conversion procedure, plus the Astro kit README and quick reference. The conversion procedure still invokes the same CLI and reads the same build pointer. F1 records the changed snapshot behavior, and the kit's generated block-map path resolves. No `AREA.md` changed.
- This review ran local checks only. It launched no paid sessions or covered live operations.

- `check review-b-production-parity: 0 implementation/check-review-b-production-parity-1795911531060-2627320.log`. Served the committed Astro homepage and assets over local HTTP. Capture turned its module, stylesheet and island component URLs into `asset:` keys (F1). Serving the same built module with only its numeric threshold changed returned no scripts issues (F2). The pinned Tailwind 4.3.3 compiler emitted the expected integer and fractional selectors. Feeding the comparator the fractional-only CSS returned no CSS issues for a page using the integer class (F3). Exit 0 means the three defects were reproduced.

## Test-change audit

Compared all 47 modified/deleted test paths with the exact-path trailers in `3674ca9aca..7b657d85a5` using the installed path rule. All have citations.

- The baseline/config and fixture source changes map to brief criteria 1–4. The generated CSS and Svelte/hoisted-module files trace back to the Tailwind import, ProbeCounter mount and layout script shape. The old chunk and directory-form HTML deletions have rebuilt asset/file-form replacements from the fixture config. Canonicals trace to the kit page-URL helper and the observed Astro output paths. The simple-banner consent and GTM changes align that fixture's inputs and built output.
- The dev-only comparator and normalizer test deletions trace to D3/D5. The write-profile src-attribute correction traces to the actual linked module output. The island UID and chunk-filename tests trace to the observed Astro build pair (#947), and the block-map golden changes and hero-body assertion trace to actual fixture fields consumed by the seed and renderer. The graph-fingerprint changes address a real bundler shape difference. F1 and F2 record the behavior those updated tests now accept without sufficient checks.
- The fixture directory trailers are explanatory. Exact file trailers supply the path-level citations for the gate.

```text
7b657d85a5 test-change citations for the remaining fixture dist pages
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/about.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/categories/widgets.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/index.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/north-town.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/south-ville.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/products/widget-a.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/.build-origin.json real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/index.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/index.html real build output — fixture dist rebuilt from the corrected fixture sources (page-url canonical copies, wiring placement): committed dists must be regenerated from their sources, never hand-edited
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/locations/north-town.html real build output — fixture dist rebuilt from the corrected fixture sources (page-url canonical copies, wiring placement): committed dists must be regenerated from their sources, never hand-edited

480ace974f test-change citations for fixture edits across the pass
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/404.astro_astro_type_script_index_0_lang.BC5dnDeR.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/client.Dug_4nB9.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/client.svelte.E47Y3Rq8.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/Footer.D3U8pz4V.css real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/motion-observer.BVPJ5otb.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/ProbeCounter.-oAF1Y6s.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/og-image.jpg real build output — fixture dist rebuilt after copying kit pattern-page-url.ts and inlining the 404 action-bar markup in the corrected sources, proven on real Astro output
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/3d-printing/amherst-ny.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about/team.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/ants.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/_assets/404.astro_astro_type_script_index_0_lang.BC5dnDeR.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/_assets/BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/_assets/client.svelte.Dc2KktVu.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/_assets/motion-observer.BVPJ5otb.js real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs/amherst-ny.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/contact.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/offers/spring-sale/hero.jpg real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/og-image.jpg real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/products/skillet.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/services/termites/amherst-ny.html real build output — fixture dist rebuilt after copying kit pattern-page-url.ts into its source pages (canonical pathname correction, in-pass discovery proven on real Astro output)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/404.astro_astro_type_script_index_0_lang.BC5dnDeR.js real build output — fixture dist rebuilt from the corrected 404 source (wiring script moved to body) under the existing build-fixture rule: committed dists must be regenerated from their sources, never hand-edited
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/BaseLayout.astro_astro_type_script_index_0_lang.BC5dnDeR.js real build output — fixture dist rebuilt from the corrected 404 source (wiring script moved to body) under the existing build-fixture rule: committed dists must be regenerated from their sources, never hand-edited
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/client.svelte.Dc2KktVu.js real build output — fixture dist rebuilt from the corrected 404 source (wiring script moved to body) under the existing build-fixture rule: committed dists must be regenerated from their sources, never hand-edited
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/_assets/motion-observer.BVPJ5otb.js real build output — fixture dist rebuilt from the corrected 404 source (wiring script moved to body) under the existing build-fixture rule: committed dists must be regenerated from their sources, never hand-edited
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/scripts/page-url.ts real build output — Astro exposes output file paths in Astro.url.pathname under format file; the kit pattern-page-url.ts exists for exactly this and is copied verbatim into fixture sources
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/scripts/page-url.ts real build output — Astro exposes output file paths in Astro.url.pathname under format file; the kit pattern-page-url.ts exists for exactly this and is copied verbatim into fixture sources
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/scripts/page-url.ts real build output — Astro exposes output file paths in Astro.url.pathname under format file; the kit pattern-page-url.ts exists for exactly this and is copied verbatim into fixture sources
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/ProbeCounter.svelte the island-noise repro requires the fixture to carry a real island component — without one no astro-island markup exists to compare; proven in the red-first capture tests committed in 53a6aeef28

b3790209a4 test-change citations for first-pass fixture edits
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/astro.config.mjs brief outcome baseline tailwind wiring (U1) — faithful e2e copies of the kit astro config and package template must track kit changes verbatim
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/site/package.json brief outcome baseline tailwind wiring (U1) — faithful e2e copies of the kit astro config and package template must track kit changes verbatim

ba18aa7415 fix(production-compare): move the conversion field drift fix into the shape contract
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/block-map.test.ts source corrected in-branch; golden EXPECTED_MAP, hero pageFields pin and the flat-repeater shape rule updated to the contract-proven conversion shapes with the body-prose blocks exception documented

4ed3ab0205 fix(production-compare): banner fixture 404 carries the wiring script in body
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/pages/404.astro fixture input corrected in-branch; the wiring script moves to body for placement consistency with the layout pages
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/404.html fixture input rebuilt in-branch from the corrected 404.astro
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/.build-origin.json fixture input rebuilt in-branch as build metadata of the dist rebuild

a87011b14e fix(production-compare): module script graph fingerprints, hero body field, production build env
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts source written in-branch red-first; reproduces the bundle-shape divergence of one hoisted script emitted as external chunk pair vs inline body
Test-Change: .claude/skills/dev-build-emdash/test/unit/capture.test.ts source corrected in-branch; the hashed-asset key derivation moved from canonicalized-body hash to the module graph fingerprint
Test-Change: .claude/skills/dev-build-emdash/test/build-seed.test.ts source written in-branch red-first; pins the hero body field carry dropped by the block-map hero row
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/pages/404.astro fixture input corrected in-branch; adds the action-bar markup the kit layout renders on every route, needed for converted 404 chrome parity
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/404.html fixture input rebuilt in-branch from the corrected 404.astro
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/.build-origin.json fixture input rebuilt in-branch as build metadata of the dist rebuild

cbe2f7625d production-compare U5: strip island uids in normalize, content-key hashed asset references in capture

45f53ca6e7 fix(production-compare): declare carried fields on cta, body-prose and client-gallery block-map rows

50a8a93dea test(production-compare): reproduce island comparison noise red-first
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts reproduction of the proven product bug filed as Tamdoma/tamdoma-framework#947 (astro-island uid attributes are random per build — verified by building the identical fixture twice yielding 13jBp4 vs 17AvFO — so two renders of the same island never compare equal when the island sits inside a nav, as the converted fixture's MobileNav does; the second test keeps the SSR-content signal)
Test-Change: .claude/skills/dev-build-emdash/test/unit/capture.test.ts reproduction of the same bug's hashed-chunk half (component-url/renderer-url differ across the static and EmDash pipelines — /_assets vs /_astro prefixes and independent content hashes — while the chunk bodies are byte-identical after the adapter banner strip, verified on the real builds of the debug conversion; content-keying extends the locked D11 mechanism to asset references)

3a7d9b1b6a test(production-compare): fixture canonicals follow the kit page-url contract
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro real build output (Astro 7.3.3 exposes output file paths in Astro.url.pathname under format:'file', so the raw new URL(Astro.url.pathname) construction produced /index.html and /about.html canonicals while the production conversion emits route paths; the kit's own pattern-page-url.ts exists for exactly this and is now copied into the fixtures, mirroring pattern-layout-template.astro)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/layouts/BaseLayout.astro same source and reason as the main fixture layout
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/layouts/BaseLayout.astro same source and reason as the main fixture layout
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/ rebuilt dist trees from the corrected sources (canonical link output only)
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/ same
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/ same

03f1ae56bc test(production-compare): correct input-side module-script assertion to the real build shape
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts real build output (plan D6a build fact: Astro externalizes hoisted module scripts into shared chunks, so the rebuilt fixture's pages carry '<script type="module" src="...">' and never the inline '<script type="module">' form the assertion pinned; the corrected assertion matches both forms, preserving the input-side proof that module scripts exist for the capture skip; no other expectation changed).

8c1851794b production-compare U3: write-profile skips astro-emitted scripts, baseline tailwind merge

88ffb8159b test(production-compare): delete dev-era script comparison tests contradicted by D3/D5
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts plan decisions D3 and D5 (design-locked deletions of the motion-marker skip and stripDevNodes): the three deleted tests pinned exactly those mechanisms — vite dev-node stripping and motion-marker skipping — which the production-compare design retires; no surviving expectation changed.

21e11ae30c production-compare U2: production serve, css check, module-chunk keying, normalize deletions
Test-Change: .claude/skills/dev-build-emdash/test/unit/normalize.test.ts plan decision D5: stripDevNodes and its normalizeHtml call are deleted there, so the tests whose only subject is the deleted rules are deleted with the function; surviving-behavior tests untouched

b65637e064 feat(production-compare): U1 emdash kit tailwind parity with static template

952c4e9d6d test(production-compare): red criterion tests and production-shape fixture rebuilds
Test-Change: .claude/skills/dev-build-astro/test/emdash-kit/baseline.test.ts criterion 4 red: nine-key baseline, tailwind pins equal astro baseline, vite plugin parity, pattern package entries
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts criterion 1/3 red: production-serve assertions, no dev lock, module script and island runtime counts, startProductionEmDash for base-url half
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/404.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/about.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/_assets/client.svelte.DkxaZ191.js criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/.build-origin.json criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/categories/widgets.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/north-town.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/locations/south-ville.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture/dist/products/widget-a.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/3d-printing/amherst-ny/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/404.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/about/team/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/ants/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/_assets/client.svelte.DkxaZ191.js criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs/amherst-ny/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/bed-bugs/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/.build-origin.json criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/contact/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/products/skillet/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/services/termites/amherst-ny/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/sitemap.xml criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/layouts/BaseLayout.astro criterion 1 input: same inline motion and is:inline analytics treatment as the main fixture
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/src/pages/404.astro criterion 1 input: same 404 script parity treatment as the main fixture
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/404.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/.build-origin.json criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/gtm.js criterion 1 input: dist rebuild corrects the stub container id to GTM-BANN01 matching the fixture source
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/index.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/locations/north-town.html criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/dist/sitemap.xml criterion 1 input: dist rebuild from the corrected fixture sources carries production script shapes the compare reads
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/layouts/BaseLayout.astro criterion 1 input: same inline motion and is:inline analytics treatment, banner wiring script preserved
Test-Change: .claude/skills/dev-build-emdash/test/fixture-simple-banner/src/pages/404.astro criterion 1 input: same 404 script parity treatment, banner controls kept
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/components/MobileNav.astro criterion 3 input: mounts ProbeCounter island with client:load so the rebuilt static output carries island machinery
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro criterion 1/3 input: inline kit motion script and is:inline analytics so static output matches production script shapes
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/pages/404.astro criterion 1 input: byte-identical motion copy and layout-mirrored script/noscript set with deny-first consent so the 404 carries production script parity
Test-Change: .claude/skills/dev-build-emdash/test/fixture/src/styles/app.css criterion 2/4 input: tailwind import so the static build emits utility css the css check reads
Test-Change: .claude/skills/dev-build-emdash/test/unit/capture.test.ts criterion 2 red: capturePage collects linked and inline css, failed stylesheet recorded
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts criterion 2 and d11 red: css aspect cases and module chunk content-hash keying cases
Test-Change: .claude/skills/dev-build-emdash/test/write-profile.test.ts criterion 3/4 red: layout capture skips astro-emitted scripts, package merge tailwind absent-write and own-version-keep cases
```

## 2026-11-29 check.repair

Reviewed both initial records for `7b657d85a5`. Slot A reported no Fixes. The numeric scanner concern in A's N1 is covered by the real motion threshold reproduction in F2.

### Repaired

- F4. The implementation report's worker budget section formerly stopped at U3. Its retry-pass section now records U4 and U5, including the recovered commands, one session and 40-minute limit each, observed durations, run IDs and a retrospective rationale marked as such. The original launch tool call and kept logs support the commands and limits. This issue artifact lives in the registered checkout.
- F5. Commit `ea8af75b1c0d369bf546094e89e7dc773502464c` makes criterion 1's existing integration test assert that `.astro/dev.log` stays absent after the crawl. The old `.astro/dev.json` check lost its evidence at shutdown. The production artifact assertion and the rest of the test stay in place.
  - `check c1-repair-no-dev-deliberate-break: 1 implementation/check-c1-repair-no-dev-deliberate-break-1795912655222-3141180.log`. A temporary CLI edit started and stopped a real Astro dev process after starting the production build. The build artifact and original lockfile assertions passed. The new log assertion failed because the dev log existed. The full suite ran, with seven other cases passing. The temporary edits were then restored.
  - `check c1-repair-no-dev: 0 implementation/check-c1-repair-no-dev-1795913210072-3749483.log`. The same unfiltered command `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` passed all eight cases on the committed test's contents and the restored product code. This reruns the changed criterion 1 proof and criterion 3's shared crawl evidence.

## Handed to A

- F1. Preserve served asset URLs in the crawl snapshot. The capture and snapshot code need repair together with a regression proof that checks published HTML.
- F2. Detect the real motion threshold change across built module graphs. The script comparison code and its accepting proof need to change together.
- F3. Recognize escaped class selectors without letting `py-1.5` satisfy `py-1`. The CSS selector logic and its regression proof need to change together.
- F6. Repair the root-routes approved build for its mapped offer and add the missing production crawl coverage. The fixture inputs and their accepting proof need to change together. The B review probe supplies red evidence and the existing fixture copy and CLI helpers can run the regression.

## 2026-11-29 check.review after repair

- Prior reviewed base and head `70c01326cbb16d13cc188727123c3522e10bd737` and `7b657d85a56e8b84eabb6841fdab7cb7dedb74a1`.
- Reviewed base and head `6c96e32c85d08c318036c40e3e49a171198e268f` and `1ce28fef9105801abec3c7b7d3c38b298ae8661b`.
- `git range-diff 70c01326cbb1..7b657d85a5 6c96e32c85d0..1ce28fef9105` matched all 16 prior patches and showed 11 repair commits added. Reviewed the added commits, `8d71b5ca81` through `1ce28fef91`, across eight paths. `git diff --check 63737a6d39..HEAD` passed.
- Verdict **fix**.

### F7. Tailwind classes followed by an ID selector can disappear without a mismatch

The static kit layout has `<main id="main-content">` in `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro:178`. A site author can scope a Tailwind utility to that ID with `[&#main-content]:flex`. The fixture's pinned Tailwind 4.3.3 compiler generated `.\[\&\#main-content\]\:flex#main-content{display:flex}` for that class. In `.claude/skills/dev-build-emdash/scripts/lib/compare.ts:594`, the scanner introduced by `8fb9668541` includes the unescaped `#main-content` suffix in the class token. `compareCss` then skips the class because it appears undefined on the static side. A converted page missing that rule passes the CSS check, breaking criterion 2.

Both comparator revisions crawled the same local HTML and stylesheet responses. With the rule absent on EmDash, pre-repair `63737a6d39` reported a CSS mismatch naming the route and class. Head `1ce28fef91` returned zero issues. Both accepted the case with the rule present. The local probe's exit 0 means it reproduced the regression. Treat an unescaped ID delimiter as the end of the class token and keep the fractional-selector case alongside the compiler-emitted selector case.

`check review-b-css-id-before-after: 0 implementation/check-review-b-css-id-before-after-1795942945205-3390626.log`

### Earlier findings

- F1. Capture keeps real URLs in the served HTML. Keyed HTML goes only to the comparator. The regression fails for the rewritten URL on `ba6525a308` and passes in the final capture suite. The final crawl also verifies that the saved homepage retains its `/_astro/` URLs. `check review-b-f1-red-repro: 1 implementation/check-review-b-f1-red-repro-1795942979401-3394245.log`
- F2. The actual emitted motion graph with threshold 0.9 replacing 0.1 now reports a scripts mismatch. The regression fails on `d2313a8efe` and passes on head. `check review-b-f2-red-repro: 1 implementation/check-review-b-f2-red-repro-1795942979400-3394247.log`
- F3. The fractional selector no longer satisfies the integer utility. The regression fails on `342d9bc9bf` and passes on head. F7 covers the new failure introduced by this repair. `check review-b-f3-red-repro: 1 implementation/check-review-b-f3-red-repro-1795942979422-3394246.log`
- F4 and F5. The report carries the two worker budgets. The rebased crawl retains the durable dev-log assertion and the earlier deliberate-break proof.
- F6. The root-routes fixture had an orphan offer row without approved HTML. Both page-map copies now match the approved build. The production crawl passes for the fixture with `--offer-slug spring-sale`. The served-rest suite still verifies the real offer route, and the negative crawl case still exercises `TEXT_NOT_ON_STATIC`.

### Final-head evidence and test changes

Read the final kept runs. Crawl 9/9 (`check-c1-final-1795942559511-3266384.log`), compare/capture/normalize 47/47 (`check-units-final-1795942340299-3261972.log`), write-profile with both package merge cases 62/62 (`check-c3-final-1795942414230-3266386.log`), kit baseline and block-map 21/21 (`check-c4-final-1795942574314-3292895.log`), build-seed 19/19 and simple-banner 1/1. The report and kept setup/cheap logs record a green `akrogon verify` on the reviewed head. The planned test files ran in full. The combined runs add files or share the full write-profile run, retaining the planned cases and runner behavior. The focused red reproductions above supplement those full runs.

All seven modified test paths in the repair range have exact-path trailers under the installed test-file rule. The capture edits follow the served-HTML contract. The numeric and fractional CSS regressions use the observed fixture chunks and pinned compiler selectors. The fixture edits remove the orphan offer map row, and the four no-offer cases omit input intended for an offer conversion. Their existing behavioral assertions still run.

Reviewed the conversion procedure and kit quick reference. The save and comparison behavior now matches their documented crawl output. No area document changed. Review probes used local HTTP and launched no paid sessions or covered live operations.

Repair-range trailers. The prior patch-identical commits are audited in the initial entry above.

```text
1ce28fef91 fix(production-compare): F2 — source is optional in babel's export typing

68bcf16050 fix(production-compare): F6 — no-offer test runs drop the offer composition input
Test-Change: .claude/skills/dev-build-emdash/test/build-seed.test.ts review finding F6 conversion input correction — a no-offer conversion never carries the offer composition; no existing expectation changed
Test-Change: .claude/skills/dev-build-emdash/test/route-buckets.test.ts review finding F6 conversion input correction — a no-offer conversion never carries the offer composition; no existing expectation changed

30a605741c fix(production-compare): F6 — drop the offer row the static page map can never carry
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/.page-map.json conversion input corrected — a static page map never carries offer rows: OFFER_URL_TAKEN refuses any static route at the offer URL, so offers are conversion additions by construction
Test-Change: .claude/skills/dev-build-emdash/test/fixture-root-routes/dist/.page-map.json conversion input corrected — same row removed from the dist copy the build records
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts review finding F6 — regression comment corrected to the conversion inputs; no existing expectation changed

f20603aa51 test(production-compare): F6 repro — root-routes production crawl red on the mapped offer
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts review finding F6 — the third fixture's production parity proof the leaf plan U4 required and the suite lacked

8fb9668541 fix(production-compare): F3 — class selector tokens decode before comparison

342d9bc9bf test(production-compare): F3 repro — fractional class satisfies the integer class
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review finding F3 realistic source — B reproduced with the pinned Tailwind 4.3.3 compiler's actual emitted selectors

66dc67414b fix(production-compare): F2 — fingerprints carry literals and names from a real AST walk

d2313a8efe test(production-compare): F2 repro — motion threshold change passes compare
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review finding F2 realistic source — the fixture's real emitted chunk pair with B's demonstrated threshold substitution

7ee24072a8 fix(production-compare): F1 — snapshots keep served asset URLs, keys stay in compare
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review finding F1 — synthetic CapturedPage values gain the keyedHtml field the corrected capture contract requires
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts review finding F1 — the saved-route assertion pins real served asset references per B's demand

ba6525a308 test(production-compare): F1 repro — captured html must stay the served bytes
Test-Change: .claude/skills/dev-build-emdash/test/unit/capture.test.ts review finding F1 realistic source — the real crawl writes captured.html verbatim into dist-emdash, proven by B's /tmp/cc-v4 snapshot read

8d71b5ca81 test(emdash): detect Astro dev launches after shutdown
Test-Change: .claude/skills/dev-build-emdash/test/crawl-compare.test.ts Brief criterion 1 requires zero Astro dev launches. A real launch and stop leaves .astro/dev.log after removing .astro/dev.json, reproduced after a production build in c1-repair-no-dev-deliberate-break.


```

## 2026-11-29 check.repair after F7 review

Reviewed head `1ce28fef9105801abec3c7b7d3c38b298ae8661b`. F7 is the sole open Fix.

### Handed to A

- F7. Repair the shared CSS selector scanner and add the accepting criterion 2 case together. The F3 test exercises an escaped dot, so it passes on the broken head and leaves the unescaped ID boundary uncovered. The same scanner runs for both stylesheets. Use the pinned Tailwind selector from `check-review-b-css-id-before-after-1795942945205-3390626.log` and assert the missing rule reports the route and class, then the same case passes with the rule present. Keep the fractional test.

## 2026-11-29 check.review after F7 repair

- Base `6c96e32c85d08c318036c40e3e49a171198e268f`.
- Prior reviewed head `1ce28fef9105801abec3c7b7d3c38b298ae8661b`. Reviewed head `286fd414f71bd11b2a5d06fb47c1f252205d391a`.
- Range-diff matched the prior 27 patches and added the F7 test and fix. The repair diff passed `git diff --check`.
- Verdict **ready**.

F7 is resolved. The scanner ends the class token at the unescaped ID delimiter and still consumes the escaped hash inside the class name. The regression uses the same selector as the pinned Tailwind probe. It checks that the missing rule reports the class and that the present rule passes. The existing criterion 2 test checks the route on the same mismatch path. The fractional regression still passes.

- `check f7-repro-red: 1 implementation/check-f7-repro-red-1795943473065-3630471.log` failed on `dfc734f788` because the comparator returned zero CSS issues for the missing rule.
- `check f7-fixed: 0 implementation/check-f7-fixed-1795943499583-3816536.log` passed all 31 compare cases on the fixed head.
- Final kept runs passed in full. Compare/capture/normalize 48/48, production crawl 9/9, write-profile 62/62, baseline and block-map 21/21, build-seed 19/19, simple-banner 1/1, and route-buckets 6/6. The combined unit and kit runs add files to the planned commands. The write-profile run covers the package merge cases.
- `akrogon verify` reused green receipt `e2ebf573-95fe-4868-82a0-ebd7c4c577dd` for reviewed tree `44c06558b20885f488effc3a75571762099d3b28`.

The repair changes one existing test file and adds a case. The trailer cites the real Tailwind output in B's kept probe. No documented behavior changed in the conversion procedure or kit quick reference. The pass used local evidence with no paid or live runs.

```text
dfc734f788 test(production-compare): F7 repro — ID-scoped class disappears without a mismatch
Test-Change: .claude/skills/dev-build-emdash/test/unit/compare.test.ts review finding F7 realistic source — the pinned Tailwind 4.3.3 compiler's actual emitted selector for the kit layout's id-scoped utility, proven in B's before/after comparator probe
```

## 2026-11-29 check.repair after red merge

- Merge exit `red`, run `5528d8b9-578d-4af1-ad88-4b7505a38a3e`, attempt `bac0fac7-4185-424b-a7bc-c4c9a6eb24f2`, rejected top `5ae10d545a67a0e8715808513165b93dc9e650a5`. No refusal or base verdict was attached to the exit. The merge receipt identifies patch base `9ee0f9594edf31c6ecfcd5fca254bf850f00f1ce`, with setup exit 0 and `bun run framework:verify` exit 1.
- Read `implementation/check-setup-1795944199777-115455.log` and `implementation/check-verify-1795944611994-115455.log` through `akrogon log`. The range-diff across the land rebase matched all 29 previously reviewed patches. The worktree started clean on the rejected top.

### Repaired

- F8. The leaf added Tailwind to the kit site manifest and Vite config. Its fixture lock and dependency assertions still reflected the earlier baseline. The frozen install failed before the kit tests, browser suite, and two deploy builds could reach their behavior. Regenerated the fixture lock for the two pinned dependencies and made the existing dependency map read both pins from `EMDASH_BASELINE` in `780298d7ad`. The before run reproduced the missing pins and frozen lock on the rejected top. The corrected test failed when `tailwindcss` was removed from a scratch manifest. The complete browser suite passed 16/16 and both deploy build tests passed on repaired head `459ce95f2339d15da63596f76e32caf8768672c3`.
- F9. The leaf added `startProductionEmDash` to the kit launcher. The existing byte-identity test failed because the fixture launcher was still the old copy. The before run reproduced it. The fixture now copies the kit launcher verbatim in `4d03d2c91d`.
- F10. The section vocabulary tests expected the pre-conversion prop set and rejected all blocks paths. The real fixture needs hero body, CTA headline, body-prose blocks, and gallery items/images to survive the seed and production crawl. Updated those expectations in `459ce95f23`, retaining the exact prop checks, the extractor projection prohibition, and the blocks prohibition for every other role. The body-prose assertion checks the exact three paths. The original test failed twice on the rejected top. Running the corrected test against the old vocabulary in scratch failed at both corrected assertions. It passed all seven cases on the repaired head.

### Kept evidence

- `check merge-red-kit-contract: 1 implementation/check-merge-red-kit-contract-1795944706872-567640.log`
- `check merge-repair-kit-lock: 0 implementation/check-merge-repair-kit-lock-1795944756807-577698.log`
- `check merge-repair-kit-deliberate-break: 1 implementation/check-merge-repair-kit-deliberate-break-1795944820374-586313.log`
- `check merge-repair-deploy-build: 0 implementation/check-merge-repair-deploy-build-1795944865559-590417.log`
- `check merge-repair-kit-e2e: 0 implementation/check-merge-repair-kit-e2e-1795944879855-590424.log`
- `check merge-red-section-roles: 1 implementation/check-merge-red-section-roles-1795944706283-567644.log`
- `check merge-repair-roles-deliberate-break: 1 implementation/check-merge-repair-roles-deliberate-break-1795944820446-586312.log`
- `check merge-repair-section-roles: 0 implementation/check-merge-repair-section-roles-1795944848824-590419.log`

### Other merge output

The two satellite v2 close-order tests timed out at five seconds during the parallel merge run. The leaf diff touches neither the satellite runner nor its inputs. Both timed cases passed in 2.20 seconds total on a focused rerun of the rejected top. The patch base has completed green verify receipt `2c406783-7856-4b85-8945-325e58c456e2`. Its archived log path did not resolve through `akrogon log`. The green receipt and focused rerun support an inconsistent timeout, with no traced main or leaf defect.

`check merge-red-satellite-close: 0 implementation/check-merge-red-satellite-close-1795944708406-567641.log`

The remote-image failure text is the proxy-control test's intentional blocked fetch. Its parent asserts the child exits 1, the normal run reports all assertions passed, and the command has no failure in the merge receipt.

The complete kit suite reran on repaired head `459ce95f2339d15da63596f76e32caf8768672c3` with 157 passed and zero failures. It covers the original frozen installs, byte-identical launcher, deadline and restart tests, and criterion 4's baseline and Vite parity assertions. The prior production crawl and package-merge proofs exercise separate fixtures. Their source and inputs are unchanged by this repair and the land rebase.

`check merge-repair-kit: 0 implementation/check-merge-repair-kit-1795945031540-590421.log`

The first post-repair `akrogon verify` caught TS2769 in the new block-path assertion. Bun's matcher inferred the actual array's literal union, while the expected array was inferred as `string[]`. Commit `9be556ece6` gives both arrays the same explicit type and preserves the assertion. The full seven-case file passed on that committed head.

- `verify cheap: 2 implementation/check-cheap-1795945325284-608288.log`
- `check merge-repair-roles-final: 0 implementation/check-merge-repair-roles-final-1795945355471-1018819.log`

Final head `9be556ece687cfc5a3598d88db1f8834cca1c3ab` holds green leaf receipt `ad270f10-98a3-45e0-bf58-5fa63d391055`. Setup and the configured cheap check both exited 0. All reproduced leaf-caused failures have a passing focused rerun. The worktree is clean and the repair diff passes `git diff --check`. Returning to merge.

- `verify setup: 0 implementation/check-setup-1795945356970-1018987.log`
- `verify cheap: 0 implementation/check-cheap-1795945379278-1018987.log`
