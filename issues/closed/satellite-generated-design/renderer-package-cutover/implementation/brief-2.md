# Brief 2 — pooled retirement (design removal list + Implementation notes, wave 2)

Worktree: /home/ivan/.akrogon/worktrees/framework/renderer-package-cutover-u2

## 1. Goal

Remove every pooled-render path, data file and test that the 1.12.0 package renderer made dead, keeping only what legacy consumers and frozen-bundle rebuilds still need. Design section "Leaf architecture → Owned surfaces" and "Removed from the 1.12.0 path" plus plan Implementation notes 2026-10-26 (pooled-deletion item) are the contract — read `plan.md` and `design.md` in the leaf folder first.

## 2. Acceptance criteria

- Deleted: `render-page.ts` pooled modules (`RENDERED_MODULES`, `headerModule`, `heroModule`, `footerModule`, `contentModule`, `bodyAsCards`, `siteMenu`, `navList`, `renderPage`, `render404`, the `PageContext` fields they consumed); `homepage-design-render.ts` (only after its surviving exports move or callers rewire — see step 2); `write-fonts.ts`; `measure-header-offsets.ts`; `check-colour-allowlist.ts`; root `modules.json`, `profiles.json`, `fonts.json`, `header-measurements.json`, `fonts/`; `arch-plan-satellite-network/scripts/chrome-plan.ts` plus its `network-plan.ts` call and `chrome-plan.json` write, `chrome-plan.test.ts`, and `chrome-plan.schema.json` if unreferenced.
- Deleted tests (each with `Test-Change:` trailer citing B-package or B-contact): `render-page.test.ts`, `contact-page-e2e.test.ts`, `phone-chrome.test.ts`, `design-render.test.ts`, `chrome-plan.test.ts`, any `renderer-colour`-named script/test entry, `homepage-design-render`-only tests.
- `site-dist.ts` has no pooled branches left: no `hasHomepageDesign` block, no `generateSatelliteTokens`, no `runBootstrap`, no `resolveVariantAssignment`/`fontFacesFor`/`loadProfilePool`/`loadHeaderMeasurements`/`parseChromePlan`/`parseChromeJson` reads, no bootstrap stamp/SVG logic — the package path is the only render path it owns, with `<1.12.0` always served by `runFrozenBundle`.
- `render-sites.ts` keeps `profiles`/`variant-assignment`/`loadProfilePool` imports ONLY where a frozen or legacy consumer needs them; `ensureNetworkAssignments` still works for `<1.12.0` targets.
- `variant-assignment.ts`, `profiles.ts`, `photo-gate.ts`, `apply-review-repair.ts`, `satellite-site-capture.ts`, `verify-rendered-review.ts`, `satellite-review-records.ts`, `record-homepage-chain.ts`, `check-design-instructions.ts`, `design-prep.ts` all still typecheck — every export those files import survives (legacy-only callers keep compiling per design line 60).
- `run-render-sites.test.ts` suite is green: its seeded pooled sites render through frozen bundles because `render-fixture-run.ts` writes each site a build record pinning the frozen previous version (write `07-build/build-record.json` with a schema-valid record naming the prior `RENDERER_VERSION` after seeding — check `build-record.schema.json`/`parseBuildRecord` for the minimal valid shape; if the schema demands full input hashes, generate one by first rendering the site at the pinned version via the frozen bundle, which produces a real record).
- `package.json`: `skills:typecheck` list drops deleted files; `test:renderer-colour` entry removed.
- `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json` green and `bun run skills:typecheck` green.

## 3. Read-first

- `design.md` Leaf architecture (binding removal list + "Imports owned by later leaves stay compiling") and `plan.md` Implementation notes 2026-10-26 — both in the leaf folder.
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `site-dist.ts`, `render-sites.ts` (as left by unit 1 — package path already landed).
- `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — full file; its export surface (`DESIGN_MIN_RENDERER`, `BINDING_RULE`, `designVersionLt`, `loadDesignFacts`, `resolveHomepageDesign`, `verifyDesignFonts`, `designStylesheet`, `readDesignManifest`, `assertBodyBindings`-adjacent helpers).
- All importers of `homepage-design-render`: `design-prep.ts:37`, `check-design-instructions.ts:12`, `record-homepage-chain.ts:65`, `render-sites.ts`, `site-dist.ts`, `design-render.test.ts`, `design-instructions.test.ts`.
- `run-render-sites.test.ts` + `render-fixture-run.ts` (the seeded-network harness).
- `variant-assignment.ts`, `profiles.ts`, `photo-gate.ts`, `apply-review-repair.ts`, `verify-rendered-review.ts`, `satellite-site-capture.ts`, `satellite-review-records.ts`.
- `arch-plan-satellite-network/scripts/network-plan.ts` chrome-plan call/write region.
- `package.json` lines ~189 (skills:typecheck) and ~213 (test:renderer-colour).
- `ponytail.md` in the implement-issue skill folder.

## 4. Change list and needed interfaces

Prerequisite: unit 1 commits on the leaf branch (package render path green; `renderSiteDist` package-only; `<1.12` already routed to `runFrozenBundle` in dev_source). You own the deletion and rewire surface; do not touch the files U3/U4 own: `audit-core.ts`, `chrome-repeat.ts`, `verify-rendered-review.ts`, `prepare-rendered-review.ts`, `satellite-site-capture.ts`, `package-audit.test.ts`, `freeze-renderer.ts`, `record-expectations.ts`, `fixture-ctx.ts`, `package-freeze.test.ts`, `design-prep.ts` (U1 owns), `run-fixture-network.ts`, chain tests/seed. Note: `verify-rendered-review.ts` and `satellite-site-capture.ts` are listed above only as compile-compat consumers — U3 edits their package branches; you keep their imports compiling, nothing more.

For `homepage-design-render.ts`: its consumers import `DESIGN_MIN_RENDERER`/`BINDING_RULE`/`loadDesignFacts`/`resolveHomepageDesign`/`verifyDesignFonts`/`designStylesheet`/`readDesignManifest`/`designVersionLt`. Two acceptable shapes, pick the smaller diff: (a) the file stays but shrinks to the export surface those consumers need with the render machinery deleted; (b) exports move to `_shared/libraries/homepage-design.ts` and the file is deleted. Option (a) is the lazy senior answer unless (b) is smaller. `site-dist.ts`/`render-sites.ts` simply drop their imports once the package path is the only one.

`render-fixture-run.ts` pin approach (choose whichever is smallest and keeps the suite green): after `buildFixtureSites`/`cloneFixtureSites` seeding, write each site `07-build/build-record.json` — if `parseBuildRecord` accepts a minimal record, synthesize `{schema_version, renderer_version: '1.11.3', …}`; if it requires input hashes, seed sites render once at `1.11.3` through `runFrozenBundle` during `--prepare-seed` so real records exist for clones. The seeded sites must then resolve `1.11.3` forever — `resolveRendererVersion` reads the build record first.

## 5. Do-not, reasons and exceptions

- Do NOT edit frozen `renderers/` directories or recorded expectations — lesson 2026-09-29 frozen mirror sync; frozen output must not change.
- Do NOT edit test files other than deleting them or adding the pin mechanics to `render-fixture-run.ts` (a test helper, not a test expectation). A red test whose expectation is wrong returns a mismatch, never a rewrite.
- Do NOT delete `site-design.ts`, `check-site-design.ts`, `homepage-design.ts` (library), `satellite-review-records.ts`, `satellite-site-capture.ts`, `apply-review-repair.ts`, `variant-assignment.ts`, `profiles.ts`, `photo-gate.ts`, `photo-targets.ts`, `photo-image.ts`, `tokens-css.ts`, `fixture-ctx.ts` or frozen bundle support — every one has a living caller.
- Do NOT delete `favicon-assign.ts`, `favicon-marks` schemas/draw — catalog favicons still verify pinned pooled sites; `commitPackageFavicon` lives there too.
- Do NOT touch `network-plan.ts` outside the chrome-plan call/write removal — other output stays.
- Do NOT weaken the refusals: `SITE_PACKAGE_MISSING`/`SITE_PACKAGE_VERSION_UNSUPPORTED` must still halt where unit 1 put them.
- Do NOT run `akrogon verify` or criterion tests owned by other units.

## 6. Ordered steps

Advisory: ~15 files touched/deleted, ~50 turns.

1. `homepage-design-render.ts`: classify each export's surviving callers; shrink or relocate (option a preferred). Update `render-sites.ts`/`site-dist.ts` imports. Check `design-prep.ts`, `check-design-instructions.ts`, `record-homepage-chain.ts`, `design-instructions.test.ts` still compile.
2. `site-dist.ts`: delete pooled branches (design, tokens-gen, bootstrap, assignment, chrome-plan/chrome reads, profile fonts); keep package path + shared `collectSources`/`PageSource`/`copyHashedAsset`/sitemap/contact-pair/BODY_H1 machinery the package path uses.
3. `render-page.ts`: delete pooled modules and their `PageContext` fields; keep `markdownBodyToHtml`, `bodyWithPhotos`, `parseBodyBlocks`, `breadcrumbs` (or package-local equivalents — whichever the package renderer imports), `assertNoRawHtml`, `canonicalUrl`, `jsonLdBlock`, `RenderPageHalt`, `PageSource`, esc helpers usage. If nothing pooled remains, the file shrinks to shared helpers.
4. `templates/context.ts`/`styles.ts`: drop pooled-only `PageContext` fields and `ProfileStyleAxes`-only branches the package surface doesn't use; keep `fontStack`, `fontFaceRules`, `tokensToStylesheet` package path and whatever legacy consumers still import.
5. Delete `write-fonts.ts`, `measure-header-offsets.ts`, `check-colour-allowlist.ts`, root `modules.json`/`profiles.json`/`fonts.json`/`header-measurements.json`/`fonts/`, `chrome-plan.ts` + network-plan call/write + its test/schema.
6. Delete the dead tests listed in §2 with `Test-Change:` trailers; trim `run-render-sites.test.ts`/`render-fixture-run.ts` to the pinned-pooled path (build-record pin).
7. `variant-assignment.ts`/`profiles.ts`/`photo-gate.ts`/`apply-review-repair.ts`: keep only what legacy callers import; gate `ensureNetworkAssignments` internally if unit 1 left a version filter to the caller.
8. `package.json` typecheck/test script edits.
9. Run §7 commands; fix failures in scope or return mismatch.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>`:

- `bun test ./.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`
- `bun test ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts`
- `bun test ./.claude/skills/dev-render-satellite/test/variant-assignment.test.ts ./.claude/skills/dev-render-satellite/test/profile-assignment.test.ts` (whichever exist — they must stay green or be deleted with cited reason if their module is dead)
- `bun test ./.claude/skills/design-satellite-homepage/test/` (consumer tests must compile/pass)
- `./node_modules/.bin/tsc --noEmit -p tsconfig.hooks.json` and `bun run skills:typecheck` (run `bun install` first if needed)

## 8. Done-when, evidence and report

§7 green; every deleted file's last reachable caller verified gone before deletion (name the grep evidence in the report); all surviving-legacy imports compile. Commit on branch `renderer-package-cutover`. Commits deleting or changing existing test files carry `Test-Change:` trailers per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
