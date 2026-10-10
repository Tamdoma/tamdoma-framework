# Brief 1: site-media-publisher module + unit tests (leaf site-media-publisher, unit U1)

## 1. Goal

Implement plan D1–D4: the publisher script `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` and its unit test file `.claude/hooks/tests/site-media-publisher.test.ts` plus committed fixtures under `.claude/hooks/tests/fixtures/site-media-publisher/`.

## 2. Acceptance criteria

1. `bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts map --project-path <p> --spec-root <s> [--bundle-root <b>] [--compositions <c>] [--offer-slug <o>]` writes `<p>/public/site-media-map.json` (shape in §4) and exits 0.
2. `publish` recomputes the map, halts `SITE_MEDIA_MAP_STALE` when a committed map file differs from the recompute, hash-verifies every staged source byte, copies each destination once, rewrites the map file, and sweeps only the destinations it owns under `public/media/` and `public/offers/<slug>/media/`. An existing destination whose bytes already match `derivative_hash` is reused, never recopied.
3. `check` scans `src/**/*.{astro,css,js,ts}` for local URL literals and fails `SITE_MEDIA_URL_UNPROVEN:<file>:<url>` for a local asset URL absent from the committed map's `url` values (with the documented mockup-relative equivalence in §4).
4. Dedup: two source identities with equal `derivative_hash` and extension share one `url` and one copied file (first planned destination wins).
5. Basename collision: two distinct `delivered_path`s/`source_path`s with the same basename and different bytes get distinct urls (`media/photos/<rel>` keeps subdirectory shape so `a/logo.png` vs `b/logo.png` differ; bundle `assets/` kind entries with clashing basenames get `-<hash8>` appended).
6. Videos: each `video_groups[]` use publishes `video`, `poster`, every `captions[]` member under `public/media/videos/<use_id>-<video.hash[:8]>/` keeping member basenames; `use_id` sanitized to `[a-z0-9-]`.
7. Pool assignment resolution: `assignment-manifest.json` `slots[].assigned` with `pool_revision === 'reviewed'` resolves through `resolveReviewedBundle` by `delivered_path`; otherwise resolves `photo-map.json` by `source_path`+`output_hash`, and bytes are verified at `output_path`. A missing/mismatched derivative fails `SITE_MEDIA_DERIVATIVE_MISSING:<identity>`; a `pool_revision` older than the current map revision but still hash-verifying publishes the recorded bytes with a `WARN` line (never the newer file).
8. Raw uploads: no file under `.spec/shared/business/media/photos/` or `.spec/shared/business/media/videos/` (SOURCE_*_REL) is ever opened; a stray `.mp4` there is ignored, not scanned, not copied, no halt.
9. Offer scoping: `--offer-slug <s>` puts every destination under `public/offers/<s>/media/` (`media/brand/` included) and all map `url` values carry the `/offers/<s>/` prefix.
10. `check`/`publish` without a committed map at `--map-path` (default `<project>/public/site-media-map.json`) fails `SITE_MEDIA_MAP_MISSING`.
11. Determinism: identical inputs produce byte-identical map JSON (entries sorted by identity, files sorted by destination).
12. No external deps beyond `node:` builtins, `../_shared/scripts/mockup-bundle.ts`, `photo-intake-optimizer.ts`, `video-intake-optimizer.ts` (relative imports). `.js` legacy is never written.

## 3. Read-first list

- `.claude/skills/_shared/scripts/mockup-bundle.ts` — `resolveReviewedBundle`, `BundleFileEntry`, `VideoGroup`, `PROVENANCE_REL_POSIX`; reuse its `sha256` idiom.
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` — `PHOTO_MAP_REL`, `MANAGED_PHOTOS_REL`, `SOURCE_PHOTOS_REL`, `PhotoMap`/`PhotoEntry` types.
- `.claude/skills/_shared/scripts/video-intake-optimizer.ts` — `VIDEO_MAP_REL`, `MANAGED_VIDEOS_REL`, `SOURCE_VIDEOS_REL`, `VideoUseEntry`, `MapCaption`.
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` — `AssignmentManifest`, `ASSIGNMENT_MANIFEST_NAME`, `AssignedImage` shape.
- `.claude/hooks/tests/image-slot-assignment.test.ts` — sibling test file shape/idiom (tmp spec roots, `Bun.spawnSync` CLI tests).
- `.claude/hooks/tests/media-intake-spine.test.ts` — how `resolveReviewedBundle`/`stageMockupBundle` are exercised.
- This skill folder's `ponytail.md`.

## 4. Interfaces and data shapes

Map file `<project>/public/site-media-map.json`:
```json
{
  "$schema": "site-media-map-v1",
  "revision": "<sha256 of canonical inputs>",
  "favicon_url": "/media/brand/favicon.svg" | null,
  "entries": {
    "<source_identity>": { "source_hash": "<sha>", "revision": "<rev>", "url": "/media/photos/…", "kind": "photo|video|brand|asset" }
  },
  "video_groups": {
    "<use_id>": { "role": "…", "video": "/media/videos/<u>-<h>/video.mp4", "poster": "…", "captions": [{"url":"…","srclang":"en","label":"…"}], "text_alternative": "…" }
  },
  "files": [{ "url_path": "media/photos/…", "identity": "…", "hash": "<sha256>", "source": "bundle|pool|brand" }]
}
```
`source_identity` keys: pool `source_path`, bundle `delivered_path`, video `use_id` for the group record with member `delivered_path`s also present as entries.

Identity→destination naming (exactly):
- pool `source_path` → `media/photos/` + relative path of its `output_path` under `MANAGED_PHOTOS_REL`
- bundle `assets/photos/…` → `media/photos/` + path under `assets/photos/`
- bundle `assets/videos/…` → the owning `video_groups[]` member destination under `media/videos/<use_id>-<video.hash8>/`
- other bundle `assets/…` (kind `asset`): basename under `media/brand/` when it matches `logo*`, `favicon*`, `og-image*`; else `media/brand/` too (all non-photo/video bundle assets are brand/SEO assets by contract)
- hash-suffix disambiguation `-<hash8>` only when two distinct-byte files collide on the same destination path.

`publish` data-file rewrite pass: after bytes land, scan `src/data/**/*.json` for string values that equal a known identity (a pool `source_path`, a bundle `delivered_path`, a composition `media_path` naming `.spec/shared/business/media/photos/…`, or a literal `/images/…` path whose tail basename resolves uniquely in the map) and replace with the mapped `url`. Record each rewrite in the returned `{rewritten: {file, from, to}[]}`. Known keys `heroImage`, `backgroundImage`, `galleryImages[]`, `images[].src`/`images[].media_path`, `site-chrome.json` `logo.src`, `ogImage`/`og_image`. Rewrite only exact string matches — never substring edits.

`check` equivalence rule: a component's literal `assets/photos/x.webp` (bundle-relative) is proven when the map holds an entry whose identity is `assets/photos/x.webp`; a literal `/media/…` or `media/…` is proven when it equals a map `url` or `url_path`; every other local non-route literal is `SITE_MEDIA_URL_UNPROVEN`. `/images/…` literals are unproven unless the map explicitly lists them (satellite lanes keep their own lane — do not flag `src/offers/` or `06-images/` paths the satellite owns).

`--spec-root` resolves pool paths `PHOTO_MAP_REL`, `VIDEO_MAP_REL`, `MANAGED_*_REL`; never open `SOURCE_*_REL` dirs. `--compositions` locates `assignment-manifest.json` (absent = no assignments, not an error at `map`; `publish` tolerates absent too). `--bundle-root` absent = no bundle lane.

## 5. Do-not

- Do not edit any other file (no SKILL.md, no subroutine docs, no other scripts) — those are U2/U3. Return a mismatch if the contract needs changing; the exception is a revised brief from A authorizing it.
- Do not use `resolveReviewedBundle`'s `bytes` return values only to discard them — publish uses them for the copy source of bundle entries (hash already verified by the adapter).
- Do not scan or enumerate `SOURCE_PHOTOS_REL`/`SOURCE_VIDEOS_REL` — criterion 7 depends on this.
- Do not add dependencies, classes, or abstraction beyond the contract; plain functions + JSON.
- Reasons restated: scope split keeps U2 docs parallel; byte-verified copies make criterion 4/11 provable; source-tree invisibility is the #161 fix.

## 6. Ordered steps

1. Write `site-media-publisher.ts` (`map`/`publish`/`check` + shared `computeMediaMap`/`destFor` helpers).
2. Write `site-media-publisher.test.ts` with tmpdir spec-roots covering: dedupe, collision, video group, offer scoping, assignment resolution (reviewed + pool), stale-map, missing map, raw-upload ignore, stale-revision `SITE_MEDIA_DERIVATIVE_MISSING`, determinism, `check` pass/fail.
3. One deliberate break: flip a mapped url in a fixture and confirm the test goes red, then restore.
4. Run the test file until green.

Advisory size: ~3 files, under 40 turns.

## 7. Commands

`AKROGON_BASE=93951b58933ee704b2cac3b52a10f48e8ba7d1c4` then the resolved test_changed command:
`flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'`

Targeted test: `bun test ./.claude/hooks/tests/site-media-publisher.test.ts`

## 8. Done-when, evidence and report

- `bun test ./.claude/hooks/tests/site-media-publisher.test.ts` green end-to-end.
- `publish` rerun on an already-published tree is a byte-identical no-op.
- Report the map JSON shape committed, test names and results, and any contract deviation.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
