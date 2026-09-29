# Review B: operator-photos

Base: `dfaefb46b201595bb2f136ed9a938b83f65d3175` — Reviewed head: `41653c516` (10 commits, worktree clean).

Blind initial review; no peer review read. No debate artifacts exist (`debate: no`), as expected. No AREA.md in diff, so no area-file path check applies. Design exclusion holds: no header, nav, or chrome-copy surface changed (`headerModule`, `navList`, `footerModule` untouched; no site-nav/chrome-copy files in diff).

## Verification evidence

- Read plan (with implementation notes), report, and ponytail; inspected the full diff file by file.
- JPEG/WebP header parser checked against real files: 5 JPEG and 1 WebP dims match ImageMagick exactly; one rejected "webp" is the literal text `fixture`, which ImageMagick also rejects. Parser correct.
- Block-reassembly byte claim checked directly: `parseBodyBlocks` concatenation equals `markdownBodyToHtml` on 94 real fixture bodies plus a synthetic tricky body, 0 mismatches.
- No mocks of units under test in new tests (grep clean). No new dependencies. No `issues/` files on branch. No `.claude/hooks` changes, so no checksum work.
- Report's suite evidence accepted without rerun (no code change by this seat): e2e 4/332, render dir 74/836, audit fixtures exit 0, blueprint 28 PASS with legacy diff-bytes 0, parity 17, contracts ok, selftest 1895/0.
- Behavior conforms on every brief criterion: gate folders/message/replies, frozen-bundle prepare with matching seed rule, validated `photos.json` with content hashes, four placements with opaque stamped wrappers, additive no-photo output, shared-hash gate, SVG-only bootstrap with stamp staleness, 1.1.0 freeze with 1.0.0 byte-identical, unsupported-pin halt, offline e2e under OS temp dir.

## Findings

### F1 (Fix): run.md claims the build reuses tokens.yaml rather than regenerating it

`dev-render-satellite/subroutines/phases/run.md` says the build "reuses the fresh `05-design-system/tokens.yaml` ... rather than regenerating them". `site-dist.ts:545-549` regenerates and overwrites `tokens.yaml` unconditionally; only `variant-assignment.json` is honored verbatim when present. Same overstatement in `photo-gate.md` Output ("reused by the build"). A wrong doc claim is a Fix; it also misleads about whether hand edits between gate and build survive (they do not, for tokens). Repair: state that the build honors the gate's assignment and regenerates byte-identical tokens from the same persona. Cites brief criterion 2 / plan D4.

### F2 (Fix): audit check doc still lists image-manifest.json as an input

`check-image-slots-and-exif.md` Inputs lists `06-images/image-manifest.json (v1 slot declarations)`, but `checkImageSlotsAndExif` reads `photos.json` for both contracts and nothing reads the manifest (required-input entry also removed). The line was kept while U6 was unlanded and is now stale. Repair: drop the manifest line so the doc matches the landed behavior. Cites brief criterion 7 / plan D10.

### N1 (Nit): duplicate placements groups for one site are silently ignored

`photo-gate.ts` takes the first group per `site_id` via `find`; a second group for the same site is dropped without signal. Suggest halting `PHOTO_PLACEMENT_INVALID` on a duplicate `site_id`. No criterion violated; canned input should not contain dupes.

### N2 (Nit): second section-background for one section silently dropped

`render-page.ts bodyWithPhotos` keeps the first photo per section id; a second entry for the same section is copied to assets but never emitted. Suggest a build halt on conflicting duplicates. No criterion violated.

### N3 (Nit): audit photo path resolution lacks the build's traversal guard

`audit-core.ts photoPaths` joins `entry.page`/`entry.file` without the `..` check `site-dist.ts` and `photo-gate.ts` apply. Unreachable in normal flow (the build halts first), and site roots are trusted operator data, but the new code should match the build's guard for defense in depth.

## Verdict

`fix` — two one-line doc corrections (F1, F2); no behavior change needed. Nits are optional.
