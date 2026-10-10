# U1 report: site-media-publisher module + unit tests

Commit: d25f76cb3 feat(site-media): publisher module + tests (U1)

## Changed files and reasons

- .claude/skills/dev-build-astro/scripts/site-media-publisher.ts — new. map/publish/check commands, computeMediaMap/publishMedia/checkEmittedUrls exports, SITE_MEDIA_* error codes.
- .claude/hooks/tests/site-media-publisher.test.ts — new. 17 tests over tmpdir spec roots/bundles/manifests.
- .claude/hooks/tests/fixtures/site-media-publisher/ — new. site-src/ consumer fixture (astro/css/js + src/data JSON) copied into tmp projects by check and rewrite tests; site-src-extra/Unproven.astro for the fail case; README documenting the fixture-to-test coupling. No .spec/ fixture tree: .spec/ is gitignored repo-wide, so spec roots are generated per test (same idiom as image-slot-assignment.test.ts).

## Map JSON shape committed (implemented)

{"$schema":"site-media-map-v1","revision":"<sha256 of canonical entries+video_groups+files+favicon_url>","favicon_url":"/media/brand/favicon.svg"|null,"entries":{"<identity>":{"source_hash","revision","url","kind":"photo|video|brand|asset"}},"video_groups":{"<use_id>":{"role","video","poster","captions":[{"url","srclang","label"}],"text_alternative"?}},"files":[{"url_path","identity","hash","source":"bundle|pool|brand"}]}. Entries sorted by identity, files sorted by url_path. Entry.revision is "reviewed" for bundle/brand lanes and the recorded pool_revision for pool picks.

## Tests run

- bun test ./.claude/hooks/tests/site-media-publisher.test.ts — 17 pass / 0 fail / 91 expects.
  - map: CLI writes map + exit 0; determinism (byte-identical JSON, sorted keys); dedupe (two identities, same bytes -> one url, one file); basename collision (brand -<hash8>, photo subdirs disjoint); video group layout + sanitized use_id folder; offer scoping.
  - publish: copies once, data-file rewrite (identity + unique /images/ basename), owner-only sweep (public/media only; public/images untouched), stale-file removal; rerun byte-identical no-op with zero copies and unchanged mtime (reuse, never recopy); SITE_MEDIA_MAP_STALE on tampered committed map; SITE_MEDIA_MAP_MISSING without one; reviewed assignment resolves bundle delivered_path (missing + mismatched hash both fail SITE_MEDIA_DERIVATIVE_MISSING); pool pick with unverifying recorded bytes fails SITE_MEDIA_DERIVATIVE_MISSING naming the identity; older pool_revision + verifying bytes publishes recorded bytes with WARN; raw .mp4 upload never opened/published; unreferenced pool original stays out.
  - check: all-proven exits 0; unmapped literal exits 1 with SITE_MEDIA_URL_UNPROVEN:src/pages/Unproven.astro:/media/photos/ghost.webp.
- Deliberate break (brief §6.3): flipped ../photos/home/hero.webp to wrong.webp in the css fixture -> 2 tests red; restored -> green.
- bun run hooks:parity — 23 pass. bun run contracts:verify — ok (pre-existing warnings only). tsc --strict on both new files — clean. biome lint — no errors (useTemplate infos match existing repo style, e.g. mockup-bundle.ts).

## Known limitations

- check provenance is a documented-equivalence heuristic, not a parser: file-like literals (basename stem.ext, path-bearing) only; import specifiers stripped; .ts/.tsx/.jsx/.astro extensions skipped outside the leading-/ and assets/ branches; protocol-less host literals (cdn.example.com/...) skipped.
- publish requires a committed map (SITE_MEDIA_MAP_MISSING) per criterion 10; map-then-publish is the only entry path.
- --map-path is implemented but not covered by a test.
- Bundle provenance carries no revision field; bundle/brand entries record revision "reviewed".
- Pool entries enter the map only through the assignment manifest; unreferenced pool files are excluded by design.

## Unverified criteria

- Criterion 12 (.js legacy never written): trivially satisfied — script is .ts only; not separately asserted.
- Spine stage 6 end-to-end (real astro build consuming the map) is U3's scope, not verified here.
- Contract note: brief's "read-first" lists a ponytail.md in this skill folder; none exists anywhere in the repo.
