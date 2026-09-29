# Brief-1: renderer photo emission core (U1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/operator-photos-u1`

## 1. Goal

Implement plan D5 (photos schema, target catalog, entry validation shapes), D6 (additive-only emission), D7 (photo emission rules) at the render-page level. Downstream units wire these into site-dist (U2), the gate (U5), and audit (U6).

## 2. Numbered acceptance criteria

1. `schemas/photos.schema.json` validates a `photos.json` with `_schema_version 1.0.0`, `entries[{file, page, placement, target, decorative, alt}]`, `_content_hashes{slug: sha256}`; rejects unknown placement, missing alt on non-decorative, and extra entry keys. Verified by a schema test with one valid and three invalid fixtures.
2. `listPhotoTargets(siteRoot, slug)` returns `{hero: true, sections: [{id, hasText}], blocks: [{index, excerptHash}]}` where section ids are the page's `data-section` values and blocks come from the same markdown parse as `render-page.ts`. Verified by a test on a two-section fixture page.
3. `readImageDimensions(bytes, ext)` returns width/height for JPEG (SOF) and WebP (VP8/VP8L/VP8X) headers; `validatePhotoEntries(entries, catalog)` halts `PHOTO_TARGET_UNRESOLVED` on unknown section/block targets and `PHOTO_ENTRY_INVALID` on bad format, longest side over 1600px, or empty non-decorative alt. Verified by unit tests with hand-built header bytes.
4. `renderPage` emits all four placements at their targets: `hero-background` (background-image on hero plus opaque `bg-surface-card` text wrapper using that surface's stamped `surface_foreground` roles), `hero-image` (eager `img` in hero), `section-background` (background on the named section plus opaque wrapper), `inline` (lazy `figure/img` before or after the named block). Decorative entries render `alt=""`. Verified by an emission test asserting markup per placement.
5. A page rendered with no photos in context produces output identical to the pre-change renderer. Verified by a test rendering the same fixture with photos absent and diffing against the committed expectation path.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (hero/content/footer emission, markdown parse to reuse)
- `.claude/skills/dev-render-satellite/templates/context.ts` (PageContext/SiteAssets to extend)
- `.claude/skills/dev-render-satellite/test/render-page.test.ts` (pattern to copy for emission tests)
- `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts` (surface_foreground pair contract)
- This skill folder's `ponytail.md` (in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`)
- Open the index only for a gap in this list.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these except U2 consuming them read-only):

- `.claude/skills/dev-render-satellite/schemas/photos.schema.json` (new)
- `.claude/skills/dev-render-satellite/scripts/photo-targets.ts` (new): `listPhotoTargets(siteRoot: string, slug: string): PhotoCatalog`
- `.claude/skills/dev-render-satellite/scripts/photo-image.ts` (new): `readImageDimensions(bytes: Uint8Array, ext: string): {width, height}`, `validatePhotoEntries(entries: PhotoEntry[], catalog: PhotoCatalog, opts: {siteId, page, file}: ...): void`, `class PhotoHalt extends Error {code}`, plus `PhotoEntry`/`PhotoCatalog` types
- `.claude/skills/dev-render-satellite/templates/context.ts` (edit): extend `PageContext` with `photos: PlacedPhoto[]` (resolved href, width, height, loading, alt, decorative, target) defaulting to `[]`
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` (edit): photo emission only; reuse `extractAuthoredFooter`/`markdownBodyToHtml` flow, never a second markdown parser
- `.claude/skills/dev-render-satellite/test/photo-emission.test.ts` (new): criteria 1-5 tests

Prerequisites landed: none. Shared resource: none (new test file only). U2 consumes `PhotoEntry`, `PhotoCatalog`, `validatePhotoEntries`, `readImageDimensions`, and the extended `PageContext`.

## 5. Do-not, reasons and exceptions

- Do not edit `site-dist.ts`, `render-bundle-entry.ts`, `render-sites.ts`, `modules.json`, or anything under `renderers/`. U2 owns version bump and freeze; parallel edits there guarantee a conflicting pick. Exception: none.
- Do not invent a second markdown/block parser. Two parsers drift and the catalog would disagree with the renderer. Exception: none, reuse render-page parsing.
- Do not add dependencies. Header parsing is a few dozen lines; a library is a heavier review and freeze burden. Exception: none.
- Do not change emission when `photos` is empty. Byte-identical no-photo output is a locked criterion. Exception: none.
- Do not write files under `issues/`. Leaf artifacts live only in the registered checkout or the pick fails. Exception: none.
- Do not widen scope on a conflict; return a mismatch with evidence naming the conflicting requirement and smallest brief correction. Exception: a revised brief from B authorizing the change.
- Reasons restated: U2 owns the wiring files, one parser prevents catalog drift, no new deps keeps the frozen bundle lean, empty-photos output is locked, `issues/` files break the pick, and scope changes need a revised brief.

## 6. Ordered steps

1. Write the failing schema test (criterion 1) in `photo-emission.test.ts`, then `photos.schema.json`, ajv-validated the way `load-model.mjs` validates its schemas. Red then green.
2. Write failing catalog tests (criterion 2), then `photo-targets.ts` reusing render-page parsing. Red then green.
3. Write failing dimension/validation tests (criterion 3) with hand-built JPEG/WebP header bytes, then `photo-image.ts`. Red then green.
4. Extend `context.ts`, then write failing emission tests (criterion 4) and implement emission in `render-page.ts`. Red then green.
5. Add the byte-identical no-photo test (criterion 5) and confirm it passes unmodified behavior.
6. Run section 7 commands.

Advisory size: about 6 files, under 30 turns (at least four turns per file). Work clearly beyond that returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Setup once: `bun install` in the worktree. Then only:

```bash
export AKROGON_BASE=dfaefb46b201595bb2f136ed9a938b83f65d3175; bun run hooks:parity && bun run contracts:verify
```

Targeted check for red/green turns:

```bash
bun test ./.claude/skills/dev-render-satellite/test/photo-emission.test.ts
```

## 8. Done-when, evidence and report

Done when criteria 1-5 pass, the section 7 suite is green, and no file outside section 4 changed. Paste command results. Name limitations and unverified criteria explicitly.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
