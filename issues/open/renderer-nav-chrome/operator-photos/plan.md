# Plan: operator-photos (slot B synthesis, debate off)

Direct synthesis from brief + locked design + live surfaces. No positions or rebuttals exist (`debate: "no"`).

## Read-first

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` (bootstrap staleness, asset copy, dist emission)
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (renderer resolution, `RENDERER_VERSION`)
- `.claude/skills/dev-render-satellite/scripts/render-page.ts`, `templates/context.ts` (hero/content/footer modules)
- `.claude/skills/dev-render-satellite/scripts/variant-assignment.ts`, `freeze-renderer.ts`, `modules.json`
- `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs`, `load-model.mjs`, `libraries/build-image-model.mjs`
- `.claude/skills/arch-plan-satellite-network/scripts/slot-planner.ts:142-175` (taxonomy halt to remove for v2)
- `.claude/skills/_shared/libraries/satellite-review-records.ts`, `site-review.schema.json`, `build-record.ts`, `page-measure.mjs:62-77`
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:863-870,1168-1174` (slots+EXIF), `verify-rendered-review.ts` (merge)
- `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` (P1/P2 rules)
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/workspaces/seo/satellite-network/runbook.md`
- `.claude/skills/dev-render-satellite/test/run-render-sites.test.ts`, `fixture-ctx.ts`, `render-fixture-run.ts` (e2e pattern)

## Decisions

- D1 Photo gate is a new v2 blueprint phase `network-photo-gate` between `content-verify` and `network-build`, skill `dev-render-satellite` route `photo-gate`. No new skill. New contracts `satellite-v2-verify-photo-handoff` and `satellite-v2-photo-build-handoff` replace `satellite-v2-verify-build-handoff` in the manifest table.
- D2 The gate creates `06-images/pages/<slug>/` per affected site for every sitemap slug except `thank_you`, `not_found`, and `/404`. No marker files inside drop dirs; the supplied-file scan ignores dotfiles. Read-only peers (sites not in `affectedSites`) get no folders. One operator message lists all folders plus the layouts-look-better-and-more-varied warning. Reply `done` or `skip`; skip or empty folders is valid and the build proceeds with no placeholder.
- D3 Before asking, the gate resolves each affected site's renderer with the same rule as `render-sites.ts` (recorded build version when present, else current `RENDERER_VERSION`). A version without photo support halts `PHOTO_RENDERER_UNSUPPORTED` naming site and required upgrade version. The gate never writes a renderer pin.
- D4 Gate prep reuses the frozen bundle, not source copies: `render-bundle-entry.ts` gains a `prepare` request mode that runs token generation + stamp + variant assignment and renders a no-photo preview under `06-images/preview/`. `renderSiteDist` reuses fresh `tokens.yaml` / `variant-assignment.json` instead of overwriting, so the final build uses the same design inputs as the preview.
- D5 `photos.json` schema lives at `.claude/skills/dev-render-satellite/schemas/photos.schema.json`, validated with ajv at gate and build. Entry: `{file, page, placement, target, decorative, alt}`. Placement is one of `hero-background`, `hero-image`, `section-background`, `inline`. `photo-targets.ts` derives the catalog from current content with the same markdown parse as `render-page.ts`: page hero target, `data-section` ids, content block indexes with before/after. Section backgrounds name a section id; inline names block index + before/after. Unresolved target halts `PHOTO_TARGET_UNRESOLVED` naming site, page, file, entry. The gate records per-page content hashes in photos.json; a build whose content hash differs halts `PHOTO_PLACEMENT_STALE`. Alt comes from the image purpose in the page, is empty when decorative, never from filename.
- D6 Photos ship in renderer `1.1.0`: bump `RENDERER_VERSION`, freeze a new dir, leave `1.0.0` and recorded versions untouched. Photo code is bundle-safe (no ledger/record imports) and additive: a page with no entry renders byte-identical to `1.0.0`.
- D7 Emission: build validates each entry (missing file, bad format, empty non-decorative alt halt `PHOTO_ENTRY_INVALID` naming site, page, file). Formats WebP/JPEG only; longest side at most 1600px via a small local JPEG/WebP header parser (no new dependency). Photos copy to `dist/assets` content-hashed with correct extension plus intrinsic width/height attributes. Hero placements load eagerly, others lazily. Text over `hero-background` / `section-background` sits in an opaque `bg-surface-card` wrapper using that surface's stamped `surface_foreground` pair.
- D8 Variance: the placement prompt receives used placements from read-only peers' `photos.json` plus earlier sites in config order. Per-site payloads add `photo_hashes[]`; network comparison fails `PHOTO_HASH_SHARED` naming both sites and the hash. A site-level placement mix repeated across sites is a P2 fail in `rendered-satellite-review.md`. New finding kind `photo` (`{kind, photos_path, entry_index, failure}`) in `satellite-review-records.ts` (schema `findings` is an open array, no schema change); `verify-rendered-review.ts` halts `PHOTO_REPAIR_REQUIRED` naming site and entry, mirroring `PAGE_CONTENT_REPAIR_REQUIRED` (placement re-run, no repair file).
- D9 Bootstrap v2 path is SVG-only: logo, background, OG template; no `image-manifest.json` raster prompts, no helper prompt, no page-folder seeding for v2. `site-dist.ts` staleness uses a stamp file `06-images/.bootstrap-stamp.json` (tokens, persona, library versions, photos hash) instead of the manifest-vs-slot-plan mtime check. `planImageSlots` / `buildImageModel` return empty slots for `thank_you` / `not_found` instead of `IMAGE_BOOTSTRAP_TAXONOMY_DRIFT`.
- D10 `checkImageSlotsAndExif` reads `06-images/photos.json` when present (missing file passes), halts `IMAGE_SLOT_MISSING` for a declared file that is absent, and runs the existing exiftool recorded/live path over every photo. Format and dimension checks stay build-owned only.
- D11 E2E extends the existing child-runner pattern (`render-fixture-run.ts` + flags) instead of a second runner: `operator-photos-e2e.test.ts` covers canned skip, canned supplied set, canned placement lane, render and audit on three sites plus a read-only peer. Run output goes under the OS temp dir; the implementation report records command, exit result, and path.
- D12 Contrast over photos is verified by reviewer judgment (opaque surface covers the text in the PNG) plus the stamped token pair, not by pixel measurement, because `page-measure.mjs` ignores image pixels.

## Needed interfaces

- `photos.schema.json`: entry + `_content_hashes` map + `_schema_version 1.0.0`.
- `photo-targets.ts`: `listPhotoTargets(siteRoot, slug) -> {hero, sections[{id, hasText}], blocks[{index, excerptHash}]}`.
- Bundle `prepare` request: `{mode: "prepare", site_root, site_id}` writes tokens, assignment, `06-images/preview/<slug>.html`.
- Review finding: `{kind: "photo", photos_path, entry_index, failure}`.
- Payload addition: `photo_hashes: string[]` per site.

## Acceptance criteria (brief order, condensed)

1. Gate creates drop folders for affected sites only, one message with warning, done/skip both valid, skip renders unchanged.
2. Prep runs through the frozen bundle; preview exists; placement writes valid `photos.json`; unresolved target halts; stale content halts; alt rules hold; unusable photos left out with reason.
3. Four placements render at their targets; text over photos is on an opaque stamped surface; no-entry pages render as today.
4. Used placements feed the agent; repeated mix is a P2 finding; shared hash fails naming both sites.
5. Format/size/EXIF rules enforced; hashed assets with dimensions; eager hero, lazy rest; bad entries halt naming site/page/file.
6. Rebuild and update cycles keep photos and `photos.json`; `images` input hash and snapshot revision cover them.
7. No raster prompt is written on the v2 path; SVGs remain; stamp check covers SVG inputs + photos; thank_you/not_found pass; audit reads photos.json.
8. New frozen version only; old versions byte-identical; unsupported pin halts naming site + upgrade; gate never repins.
9. E2E asserts folders, unchanged skip build, all placements at targets, opaque AA surface, unresolved-target halt, alt presence, rebuild survival, no raster prompt, shared-hash failure; output under OS temp dir, report records command + exit + path.
10. `bun run hooks:parity && bun run contracts:verify` passes.

## Ordered checklist

1. C8/C6 renderer: bump `RENDERER_VERSION` to `1.1.0`, add photo libs + `photos.schema.json` + `photo-targets.ts` + dimension parser, wire `render-page.ts` / `context.ts` / `site-dist.ts`, freeze `renderers/1.1.0/`, record expectations. Evidence: `renderers/1.0.0/**` byte-identical, new closure exists.
2. C1/C2/C8 gate: `dev-render-satellite` route `photo-gate` (resolve renderer, create folders, message, canned reply input, bundle prepare, preview, placement prompt + validation, `photos.json` write). Evidence: folders only for affected sites, halt codes fire.
3. C2/C3 bundle: `render-bundle-entry.ts prepare` mode, `renderSiteDist` reuse of fresh tokens/assignment. Evidence: preview bytes equal final inputs.
4. C7 bootstrap: SVG-only v2 path, stamp file, empty slots for thank_you/not_found. Evidence: no `descriptive_prompt` output on v2, SVGs present.
5. C7/C5 audit: `checkImageSlotsAndExif` photos.json read, per-site `photo_hashes` payload, network `PHOTO_HASH_SHARED` check. Evidence: missing photos.json passes, absent file halts, shared hash fails.
6. C4/C3 review: `satellite-review-records.ts photo` finding + `verify-rendered-review.ts` handling + `rendered-satellite-review.md` mix and contrast rules. Evidence: finding parses, gate halts naming entry.
7. C1 blueprint/runbook: `satellite-network-v2.md` phase + contracts, runbook v2 section. Evidence: blueprint fixture passes.
8. C9 e2e: `operator-photos-e2e.test.ts` + runner flags + fixtures. Evidence: green run under OS temp dir, report cites path.
9. C6 rebuild/update proof inside e2e: second build keeps photos, record hash covers them. Evidence: dist + record diffs.
10. C10 checks: `bun run hooks:parity && bun run contracts:verify`.

Execution order matters only as listed: freeze (1) after source edits, e2e (8) after 1-7.

## Docs affected

- Agent: `.claude/skills/dev-render-satellite/SKILL.md` — add `photo-gate` route row and photo validation checklist line.
- Agent: `.claude/skills/dev-render-satellite/subroutines/phases/run.md` — note photo inputs and reuse of fresh tokens/assignment.
- Agent: new `.claude/skills/dev-render-satellite/subroutines/phases/photo-gate.md` — gate + placement agent instructions.
- Agent: `.claude/skills/design-bootstrap-image-slots/SKILL.md` — document SVG-only v2 path.
- Agent: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-image-slots-and-exif.md` — photos.json source.
- Agent: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` — placement-mix P2 rule + opaque-surface contrast check.
- Agent: `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md` — `PHOTO_REPAIR_REQUIRED` handling.
- Agent: `.claude/skills/dev-render-satellite/kit/quickref.md` — photo gate quick reference entries.
- Human: `.claude/workspaces/seo/blueprints/satellite-network-v2.md` — new phase row and contract table entries.
- Human: `.claude/workspaces/seo/satellite-network/runbook.md` — v2 photo gate operator section.

## Verification

- `bun ./ .claude/skills/dev-render-satellite/test/operator-photos-e2e.test.ts` (with `./` prefix per 2026-09-13 lesson).
- `bun run hooks:parity && bun run contracts:verify`.
- `git --no-pager diff --stat` confirms `renderers/1.0.0/**` untouched; grep confirms no `descriptive_prompt` in v2 outputs and every doc claim about changed surfaces updated (2026-09-26 doc-gate lesson).

## Open limitation

EXIF stripping stays an operator responsibility enforced by audit; the build copies photo bytes verbatim and never strips or recompresses.

## Credentials

None. Brief and design name no variables, so no env presence check applies. All proof runs offline on fixtures.

## Implementation notes (2026-09-28)

- E2E photo fixtures are minimal valid JPEG/WebP bytes built by byte builders in-test; no binary fixtures are committed. Refines D11.
- Tests never invoke live exiftool, lighthouse, or a browser; they use the existing recorded-output inputs and preflight env overrides. Refines D11.
- No `.claude/hooks` changes are planned, so no checksum regeneration applies. A worker that must touch the hook tree surgically updates only its own checksum entries. Refines verification.
