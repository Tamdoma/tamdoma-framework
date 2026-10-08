# Brief U5: image-slot-coverage — video media kind + filename heuristics non-blocking

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verifier-function-repairs-u5`
Plan: `issues/open/verifier-boundaries/verifier-function-repairs/plan.md` decisions D7, D8. Plan wave 2, unit U5. Issue #174.2.

## 1. Goal

`<video>` markup is covered as its own media kind (poster, src, source bindings — never as an image), and `STAND_IN_SRC` filename heuristics stop failing the report.

## 2. Acceptance criteria

1. `rendered-images.ts` collects video elements alongside `img` (including `video` inside `noscript`, mirroring the img rule): each `<video>` contributes one rendered entry per binding — `poster` (its `poster` attribute), `src` (its `src` attribute when present), and one per `<source src>` child. Entries carry `media_kind: 'video'` and a `binding` field (`'poster' | 'src' | 'source'`). Image entries carry `media_kind: 'image'` (default). A `<video>` sitting inside a `[data-slot="image"]` markup slot is treated as video, not as that slot's image.
2. `classifier.ts`: a `<video>` with playback sources (`src` and/or `<source src>`) but no `poster` yields a blocking finding on the video entry — classification `EMPTY` with `binding:'poster'`, hint naming poster binding ("missing poster binding is reported"). A `<video>` with neither `src` nor any `<source src>` yields `EMPTY` on `binding:'src'`. `matchingImage` never matches a video entry to an image `ImageSlot` (filter `media_kind === 'image'` in every matching path, including `markup_slots` and the `unused.length === 1` fallback). `images_checked`/`slots_checked` accounting may add a `media_checked` or keep counting video entries under existing fields — name it in the report; keep `PageCoverage` shape sane.
3. `resolveSrc` gets an optional media-kind parameter (default `'image'`) used only for remediation-hint wording (video/poster phrasing, no "Render an img" text for video bindings). No classification change per kind.
4. `types.ts`: `STAND_IN_SRC` leaves `FAIL_CLASSIFICATIONS` (`EMPTY`, `BROKEN_SRC`, `UNAPPROVED_SRC` remain). Non-fail classifications still land in `classifications` and `PASS:` citations, so the rendered review keeps seeing them.
5. Fixture updates in `kit/fixtures/`: `placeholder-stand-in-fail`, `stock-token-fail`, `markup-fallback-placeholder-fail` expected.json → `verdict: "PASS"`, `citation_includes` updated to the `PASS: STAND_IN_SRC: ...` form. Confirm each fixture's only failing classification was `STAND_IN_SRC` before flipping (inspect `markup-fallback-placeholder-fail` carefully — if another finding also fails, keep it FAIL and report why).
6. New fixtures (keep the existing two-file `fixture.json`/`expected.json` shape, `dist_files` + `assets` entries):
   - `video-covered-pass`: page renders `<video poster="/images/hero-poster.jpg" src="/video/hero.mp4"><source src="/video/hero.webm"></video>`; assets exist; verdict PASS with citations naming `media video`/`poster`/`src`/`source` (assert via `citation_includes` on the classification strings you emit).
   - `video-missing-poster-fail`: same minus `poster` attribute; verdict FAIL with `FAIL: EMPTY` citing `poster`.
   - `video-not-image-pass` (or fold into covered-pass): a `<video>` next to an image-slot page where the video must NOT satisfy the image slot — if image slots exist on that page and video is wrongly counted, the slot would appear covered; keep the image slot's own `EMPTY` finding failing. Choose the smallest fixture that proves "video never satisfies `images[]`/image slots".
7. All other fixtures' expected verdicts unchanged.

## 3. Read-first

- Plan `plan.md` D7, D8.
- `scripts/lib/rendered-images.ts`, `classifier.ts`, `src-resolution.ts`, `types.ts`, `report-emitter.ts`, `slot-discovery.ts`, `html-files.ts` (its routeFromFile may be delegated to a shared module by U1 — keep calling `routeFromFile(distPath, filePath)`, signature unchanged).
- `kit/fixtures/{all-resolved-pass,placeholder-stand-in-fail,markup-fallback-placeholder-fail,stock-token-fail}` fixture.json + expected.json for shape.
- `ponytail.md` in the skill folder.

## 4. Change list and interfaces

Owns:
- `scripts/lib/rendered-images.ts`, `classifier.ts`, `src-resolution.ts`, `types.ts`
- `kit/fixtures/**` (three expected.json flips, two–three new fixture dirs)
- NOT `html-files.ts` (U1 owns it — call `routeFromFile` as-is)
- NOT `slot-discovery.ts` (no `videos[]` data discovery in this leaf — rendered markup only)

Type additions (suggest; adapt to file style):
```ts
export type MediaKind = 'image' | 'video';
export type VideoBinding = 'poster' | 'src' | 'source';
// RenderedImage gains media_kind: MediaKind; binding?: VideoBinding (video only)
// RenderedMarkupSlot gains media_kind: MediaKind
// ImageCoverageFinding gains media_kind: MediaKind; binding?: VideoBinding
// citation text may name the binding, e.g. "FAIL: EMPTY: /: comp-hero: video: poster: (empty): ..."
```

## 5. Do-not, reasons, exceptions

- Do NOT touch `FAIL_CLASSIFICATIONS` members other than removing `STAND_IN_SRC`; EMPTY/BROKEN_SRC/UNAPPROVED_SRC keep failing.
- Do NOT weaken `matchesAllowlist`, `BROKEN_SRC`, provenance exceptions, or approved-source tracing — function stays.
- Do NOT add video to `images[]` slot discovery or component-map `requiresImage` — the leaf covers built `<video>` markup only.
- Do NOT rename `ImageCoverageFinding`/`image-coverage` report surface fields beyond the additions above — report consumers exist.
- Conflicting requirement → mismatch with evidence; exception is a revised brief from A.

Reasons restated: video kind and bindings come from rendered markup per the design's scoped application of the video Taken; filename heuristics move because the brief moves media filename checks to review.

## 6. Ordered steps (≈4 files + ~6 fixture dirs; ~25 turns)

1. Read the five lib files and the four named fixtures; trace `findings` vs `classifications` flow into `buildReport`.
2. Write fixtures first (expected.json verdicts/citations), run `bun run validators:verify-image-slot-coverage-fixtures` — new video fixtures red, stand-in flips red.
3. `types.ts`: MediaKind/VideoBinding, `media_kind`/`binding` fields, remove `STAND_IN_SRC` from `FAIL_CLASSIFICATIONS`.
4. `rendered-images.ts`: collect `<video>` (+ noscript'd), emit per-binding entries with `media_kind:'video'`, `binding`, `data-component`/`data-slot` attrs like images.
5. `classifier.ts`: video paths — poster-missing EMPTY finding, binding classification via `resolveSrc`, matching excludes video, markup-slot video handling, sort/citation include binding.
6. `src-resolution.ts`: media-kind hint parameter.
7. Run `bun run validators:verify-image-slot-coverage-fixtures` green; `bunx tsc --noEmit` on the library dir if cheap, else `bun run skills:typecheck`.
8. Commit. Existing fixture `expected.json`/`fixture.json` files changed need `Test-Change:` trailers (one per fixture dir, citing plan D8 for stand-in flips and D7 for video additions; new dirs need none). Report commit id.

## 7. Commands

```
AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity && bun run contracts:verify
bun run validators:verify-image-slot-coverage-fixtures
```

## 8. Done-when, evidence and report

Fixture run green with stand-ins as PASS findings and video coverage/missing-poster proven; commit id reported. Report:

Commit: 23b9d5f32 fix(image-slot-coverage): cover video media kind, stand-in filenames non-blocking (U5, #174.2)

Changed files and reasons:
- scripts/lib/types.ts — MediaKind and VideoBinding types; media_kind/binding on RenderedImage, RenderedMarkupSlot, ImageCoverageFinding; media_checked on PageCoverage; STAND_IN_SRC removed from FAIL_CLASSIFICATIONS (D8). EMPTY, BROKEN_SRC, UNAPPROVED_SRC still fail.
- scripts/lib/rendered-images.ts — collects video elements plus video inside noscript (mirrors img); each video yields one entry per binding (poster always, src when the attribute is non-empty, one per source src; a bare src entry when no playback source exists). All entries carry media_kind; indexes assigned once over the merged media list. A video inside a data-slot=image element is collected as video; the markup slot keeps an empty img src and reports image-kind EMPTY.
- scripts/lib/classifier.ts — matchingImage filters to media_kind image so videos never satisfy images[] slots (including the unused.length===1 fallback); classifyRenderedMedia classifies unmatched video bindings via resolveSrc; citations insert media kind and binding segments for bound entries (comp: slot: video: poster: src); sort key gains binding; PageCoverage adds media_checked (video entry count) while images_checked stays image-only.
- scripts/lib/src-resolution.ts — resolveSrc gains optional mediaKind (default image) and binding for hint wording only; video EMPTY hints name the poster attribute or playback source; no classification change.
- scripts/lib/report-emitter.ts — report.citations now lists every classification citation (PASS lines included so the rendered review sees STAND_IN_SRC); verdict derives from findings. Required because expected.json asserts PASS: citations via citation_includes.
- kit/fixtures/{placeholder-stand-in-fail,stock-token-fail,markup-fallback-placeholder-fail}/expected.json — verdict PASS, PASS: STAND_IN_SRC citations; classification_counts unchanged prove the detector still fires. markup-fallback-placeholder-fail had two STAND_IN_SRC classifications (markup slot plus unmatched rendered img), both non-fail now.
- kit/fixtures/video-covered-pass, video-missing-poster-fail, video-not-image-fail — new fixtures. covered-pass includes a video inside noscript; missing-poster adds a poster-only video to prove EMPTY on binding src; not-image-fail proves a video inside data-slot=image and next to a requiresImage images[] slot (expected_src matching the poster value) never satisfies either image slot.

Tests run:
- bun run validators:verify-image-slot-coverage-fixtures — 32/32 PASS including canonical /.spec handoff.
- AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity — 23 pass, 0 fail.
- bun run contracts:verify — ok (pre-existing test-audit-backlink-portfolio warnings).
- bun test ./.claude/skills/dev-build-emdash/test/gates/image-dist-report.test.ts — 1 pass.
- bunx tsc --noEmit -p tsconfig.skills.json — no new errors in image-slot-coverage; the handoff.ts TS7016 on untyped dist-dir.js exists on baseline (verified via git stash).

Known limitations:
- Fixture dir names keep the -fail suffix though verdicts flip to PASS (renaming would churn git paths and index references).
- severity-rules.md, INDEX.md, resolve-src.md and test-verify/subroutines/verify/image-coverage.md still describe STAND_IN_SRC as FAIL — docs are outside the owned surface; the subroutine repairs table may now see PASS: citations in report.citations.
- RenderedMarkupSlot.media_kind records the slot kind (always image today); it does not describe the contained media.
- Approved-source trace applies to slot-bound images only; unmatched rendered media (including video) skips it, same as before for images.

Unverified criteria: none.
