# Intake: mockup-delivery

## Scope
A mockup, built from the variant batch or directly, reaches the client in Lens with every photo, font and allowed media file loading from the same reviewed bytes, and its motion checks judge real reveal mechanisms.

Owner of #123 (direct route, video, extension list). #123 count part decided in phase-outcomes/forks/selection.md. #145 final.html pairing. Territory code M2 in the 2026-10-06 opening map (Stopsol build, release dbfc9b7db, framework HEAD 09f8b8047).

## Provenance
- GitHub: Tamdoma/tamdoma-framework#123
- GitHub: Tamdoma/tamdoma-framework#126
- GitHub: Tamdoma/tamdoma-framework#127
- GitHub: Tamdoma/tamdoma-framework#129
- GitHub: Tamdoma/tamdoma-framework#145
- Operator: 2026-10-06 chart-issues note "I just pulled a new series of issues that were found during the project build in a consumer repo. We need to consolidate and chart them all out." Split approved 2026-10-06.

## Source: Tamdoma/tamdoma-framework#123
# design-create-mockup has no Direct Mode route to build a single mockup, and .mp4 assets are not allowed

Source: Tamdoma/tamdoma-framework#123
URL: https://github.com/Tamdoma/tamdoma-framework/issues/123

Unverified intake.

## Observation
`design-create-mockup` cannot build a single homepage mockup in Direct Mode. Running `/admin-design-mini-blueprint` for a one-page direct build halted with `PLAN_PARSE_FAILED` because no declared route owns the build:

- `default` needs `chosen_variant_path` + `composition_maps_path` + a component library (page mode).
- `mockup-refine` needs a Lens annotation snapshot.
- `variant-planner` / `variant-finalize` only plan or check.
- `targeted` (`targeted/apply-change`) only edits an existing file (`MISSING_ARTIFACT` when the file is absent), and the handoff validator requires `reference_site_path` or `reference_url`.

`build/variant-builder`, the only subroutine that builds one page, is reachable only through `design-variant-batch`. The handoff validator rejects undeclared routes, so a direct build of one mockup is impossible without the batch lane.

Related: the blueprint flow requires exactly 3 variants (`verify-variant-plan.ts` lines 87 and 91, and `variant-assembler` checks `meta.total_variants`). An operator who wants one design must keep 2 throwaway variants to pass validation.

Second gap: the mockup asset contract allows only `.css .js .mjs .json .svg .png .jpg .jpeg .webp .gif .ico .woff .woff2 .ttf`. A hero background video (`.mp4`) is therefore flagged by the audit, even though it is a normal homepage asset. The list appears in:

- `kit/contracts.md:44`
- `prep/variant-planner.md:207`
- `build/variant-builder.md:84`

## Location
Stopsol consumer repo, workspace `website`, blueprint `local-business-website`, phase `mockups`. Skills: `design-create-mockup`, `design-variant-batch`, `admin-design-mini-blueprint`.

## Reproduction
1. Write an `admin-design-mini-blueprint` handoff asking for one homepage mockup built directly with `design-create-mockup`, with no batching.
2. The planner returns `HALT: PLAN_PARSE_FAILED`, because no route can own the build.

## Expected behavior
Direct Mode (and mini-blueprints) can build one mockup from a brief through a declared route. The single-variant case is not forced to 3 variants. Video assets are allowed in `assets/`.

## Urgency
High. This blocks a client's chosen design from being built through the skills.

Workaround is a local edit in the consumer repo, which `framework:update` will overwrite:

- Added route `variant-build: [build/variant-builder]` to the `design-create-mockup` SKILL.md.
- Added a line to `variant-builder.md` telling the direct route to read `spec_path` once, since no brief is injected.
- Added `.mp4` to the three allowed-extension lists.

## Source: Tamdoma/tamdoma-framework#126
# Motion coverage CLI fails on compliant mockups: parses JSON scripts as JS and misses click-driven state

Source: Tamdoma/tamdoma-framework#126
URL: https://github.com/Tamdoma/tamdoma-framework/issues/126

Unverified intake.

## Observation
The mockup motion coverage CLI (`node .claude/skills/_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js`) fails on compliant mockups. `finalize/variant-assembler` requires the CLI to exit 0 for every variant, so finalize is blocked.

**1. Parser bug.** `extractMarkupSourceRecords` in `.claude/skills/_shared/libraries/motion-vocabulary/index.js:76` matches every `<script>` with `/<(style|script)(?:\s[^>]*)?>/` and parses each one as JS. That includes the `<script type="application/json" id="font-delivery">` note the font-delivery contract requires. Babel fails, and the CLI exits 1 before any motion rule runs:

```
MOTION_JS_PARSE_ERROR ... final.html:8:66: babel: Missing semicolon. (1:14)
```

Patched locally in Stopsol to skip `<script>` elements whose `type` is not `module`, `text/javascript` or `application/javascript`.

**2. False positives on interactive UI, after the parser patch.** On Stopsol `final.html` the CLI reports:

```
MOTION_HIDE_WITHOUT_DRIVER      final.html:140 .drawer
MOTION_TERMINAL_STATE_MISSING   final.html:142 .drawer-backdrop
MOTION_TERMINAL_STATE_MISSING   final.html:143 .drawer-panel
MOTION_HIDE_WITHOUT_DRIVER      final.html:169 .js .acc-panel
```

The drawer and accordions work in the browser.

- Drivers are recognized only inside `forEach` or `for...of` over a resolved collection (`collectRecordDrivers`, `index.js:614-669`). Single-element click toggles (a `classList` change on one element) are not seen.
- Terminal classes are recognized only on the target compound selector, after the last combinator (`terminalClassesFor`, `index.js:695-721`). A parent-state rule like `.drawer.is-open .drawer-panel` does not count.

The analyzer fits scroll-reveal patterns, not click-driven parts such as drawers and accordions.

## Location
Stopsol, blueprint `local-business-website`, phase `mockups-finalize` (`design-create-mockup` route `variant-finalize`, `finalize/variant-assembler` Step 6). File: `.spec/workspaces/website/deliverables/design/mockups/stopsol/final.html`.

## Reproduction
1. Build a mockup that includes the required `<script type="application/json" id="font-delivery">` note.
2. Run `node .claude/skills/_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js <mockup>.html`. It exits 1 with `MOTION_JS_PARSE_ERROR`.
3. With non-JS scripts skipped, run it on a mockup with a click-toggled drawer (`.drawer.is-open .drawer-panel`) and accordion panels (`.acc-panel.is-open` toggled on one element). It reports the four findings above.

Frequency: Not provided.

## Expected behavior
Non-JS script types are skipped. Click-driven state, meaning single-element class toggles and parent-state classes, counts as both a driver and an end state, so working interactive parts pass.

Related: #125.

## Urgency
It blocks `mockups-finalize` for any compliant mockup. Workaround used: the operator accepted the 4 findings as reviewed false positives in the finalize log, plus the local parser patch.

## Source: Tamdoma/tamdoma-framework#127
# Mockup photo-path rule conflicts with rendered variant review: every compliant mockup fails P1

Source: Tamdoma/tamdoma-framework#127
URL: https://github.com/Tamdoma/tamdoma-framework/issues/127

Unverified intake.

## Observation
The mockup photo-path rule conflicts with the rendered variant review, so every compliant mockup fails the `mockups-impeccable-audit` gate.

- **Mockup rule.** `design-create-mockup` requires photo `src` paths that resolve under `media_path` (`.spec/shared/business/media/photos/`). See `subroutines/build/page-builder.md:165`, `subroutines/finalize/variant-assembler.md:146` ("Photo path correctness"), and the variant briefs. Stopsol mockups use `../../../../../../shared/business/media/photos/<file>`.
- **Review behavior.** `test-audit-design-impeccable` route `rendered-variants` runs `kit/scripts/review-variants.mjs`, which serves only `variants_dir` (`serveStatic(variantsDir, ...)`, line 203). Inside that served root, the photo paths resolve to `/shared/business/media/photos/<file>` and return 404.

Results: `failed_requests` of 18, 19 and 18 for variant-01, variant-02 and variant-03. All three fail P1, and `repairs.json` lists 3 repair units.

The photos are also missing from `files[]`, the bundle that publish hash-checks, so a published mockup would show alt text instead of photos. Repairing only the HTML fails the same check again. The review log says the fix needs a framework decision: copy the photos into `assets/`, or change the served root.

Also seen: the gate requires exactly 3 variants (`check-review-summary.ts:76`) and is accepted only when every variant passes. So variants the operator abandoned get repair units too (related #124, #125).

## Location
Stopsol, blueprint `local-business-website`, phase `mockups-impeccable-audit`, 2026-10-05. Run dir: `.spec/workspaces/website/deliverables/design/mockups/stopsol/mockups-impeccable-audit-2026-10-05-1`. Review artifacts: `.spec/workspaces/website/deliverables/design/mockups/stopsol/_variant-review/`.

## Reproduction
1. Build homepage variants whose photo `src` paths resolve under `media_path`, as the mockup contract requires.
2. Run the `mockups-impeccable-audit` gate (route `rendered-variants`).
3. `review-variants.mjs` serves only `variants_dir`, so every photo request returns 404, P1 fails, and repairs are emitted for every variant.

Frequency: every variant in this run (3 of 3).

## Expected behavior
One consistent photo rule that works for the mockup contract, the rendered review and the publish bundle.

## Urgency
It blocks `mockups-impeccable-audit` for every compliant mockup and sends repair rounds to abandoned variants. Workaround: the operator left the blueprint parked at `mockups-impeccable-audit` and continued `design-components` in direct mode on `final.html`.

## Source: Tamdoma/tamdoma-framework#129
# Lens mockup upload rejects .mp4, but the mockup contract allows hero video in assets/

Source: Tamdoma/tamdoma-framework#129
URL: https://github.com/Tamdoma/tamdoma-framework/issues/129

Unverified intake.

## Observation
The Lens client-review publish of an approved mockup fails in upload pre-validation: `Upload pre-validation failed with 1 violation(s): - assets/hero.mp4: unsupported extension ".mp4"`. The design-create-mockup contract allows `.mp4` in `assets/` (video hero), and the chosen variant's brief requires a video hero, but `LENS_MOCKUP_EXTENSIONS` in `integrations/lens/shared.ts:576` does not list `.mp4` (README "Mockup mirror upload" lists the same set). Every mockup with a video hero therefore cannot be published for client review. Nothing is uploaded.

## Location
Stopsol, blueprint `local-business-website`, phase `lens-client-review`, skill `dev-lens-connector` route `default`, `connectors/publish` Step 3:
`bun run integration lens upload --dir ".temp/lens-publish/stopsol/round-001/" --agent-acknowledged-write true --connector-handoff <handoff>`
Log: `.spec/workspaces/website/logs/development/dev-lens-connector/2026-10-05-stopsol-lens-client-review-r3.md`

## Reproduction
1. Build a mockup variant with a video hero (`assets/hero.mp4`, 1.7 MB, poster `assets/hero-poster.jpg`).
2. Pass the variant review gate.
3. Run dev-lens-connector publish. Doctor, provision, gallery, staging, evidence and font gate pass, and the upload then fails pre-validation.

Always reproduces.

## Expected behavior
One consistent rule: media the mockup contract allows in `assets/` uploads to Lens and is served by the Mockups Worker with `video/mp4`.

## Urgency
Blocks the client-review phase for any video-hero mockup. Local workaround applied in Stopsol: added `.mp4` to `LENS_MOCKUP_EXTENSIONS` (and the README list). `Bun.file` sets `video/mp4` on the multipart part. Mockups Worker support for `.mp4` is unconfirmed.

## Source: Tamdoma/tamdoma-framework#145
# Mockup coverage CLI rejects final.html with PAIRING_UNMATCHED_FILE

Source: Tamdoma/tamdoma-framework#145
URL: https://github.com/Tamdoma/tamdoma-framework/issues/145

Unverified intake.

## Observation
The mockup paragraph coverage CLI (`run-coverage.ts`) halts with `PAIRING_UNMATCHED_FILE: final.html has no writer counterpart for variant fan-out mode` (exit 2) when the approved mockup is `final.html`. Variant fan-out pairing accepts only `variant-NN-*.html` names (`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:19-23`), and the producer handoff resolves to that mode. The CLI stops before `writeJsonReport`, so `_coverage-report.json` is never updated. Agents worked around it by calling the library functions from throwaway scripts.

## Location
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/pairing.ts:19-23`
- `run-coverage.ts` in the same library
- design-components phases after a variant is chosen and saved as `final.html`

## Reproduction
Stopsol, 2026-10-05. Mockups dir holds `final.html` (byte-identical to the chosen `variant-01-radionica.html`). Run the coverage CLI. Every time.

## Expected behavior
The chosen final mockup pairs with its writer content, or the CLI accepts a single-file mode, and the report is written.

## Urgency
Coverage evidence for the approved mockup cannot be produced by the CLI. Workaround: call the library functions directly.

## Agent findings
- Regression: e9e8fa5df set mockup lens-client-review to `route: site-review` (local-business-website.md:94), which never runs connectors/publish (A).
- 11 extension lists: kit/contracts.md:44, variant-planner.md:207, variant-builder.md:84, lens shared.ts:576, lens README:141, review-variants.mjs:46 (rejects .ttf), static-http.mjs, media-asset-preparation.md:144, verify-variant-parity.ts:41, check-font-delivery.ts:35; Lens repo MOCKUP_CONTENT_TYPES already serves mp4/webm (A).
- #129 claim "contract already permits MP4" is false at HEAD (B X11).
- #126: JSON script data reaches the JS parser; click-driven reveals unrecognized (A,B).
- Stopsol bundle-photos.ts: raw replaceAll, %20 names, 10 MB originals vs Lens 10 MiB limit (A).
- Hosted Lens upload/serve behavior needs a real proof before handoff (B).
- Cross-cutting: Stopsol's local framework patches target release dbfc9b7db and several conflict with HEAD; leaves are designed from HEAD, never ported from the Stopsol diff (A,B).
