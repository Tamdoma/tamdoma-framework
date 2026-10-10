# Plan: site-media-publisher

Debate: off (`debate: "no"`); synthesized directly from brief and design. All upstream
leaves are merged and their code is live in this worktree: `photo-intake-optimizer.ts`,
`video-intake-optimizer.ts`, `mockup-bundle.ts` (`stageMockupBundle`,
`resolveReviewedBundle`), `image-slot-assignment.ts` (`assignImageSlots`,
`checkImageSlots`), and the `media-intake-spine.test.ts` spine with stages 1–5 real and
`stage-6-site-publisher.standin.json` labelled hand-written awaiting this leaf.

Readiness input `LENS_MOCKUP_TYPES_REVISION` shows no `Missing:` line in
`akrogon status`; no credential blocks this pass.

## Decisions

D1. One script `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts` owns the
publisher as three commands sharing one naming and identity module:

```ts
export interface MediaMapEntry { source_hash: string; revision: string; url: string; kind: string }
export interface SiteMediaMap {
  revision: string;            // derived from pool map + bundle provenance, opaque string
  entries: Record<string, MediaMapEntry>;  // keyed by source_identity (D2)
  favicon_url: string | null;  // one declared favicon URL
}
export declare function computeMediaMap(input: MapInput): SiteMediaMap;
export declare function publishMedia(input: PublishInput): { copied: string[]; removed: string[]; map_path: string };
export declare function checkEmittedUrls(input: CheckInput): CheckFinding[];
```

CLI: `bun site-media-publisher.ts map|publish|check --project-path <root> --spec-root <spec> [--bundle-root <dir>] [--compositions <dir>] [--offer-slug <s>] [--map-path <file>]`. `map` computes and writes `<project>/public/site-media-map.json` without copying bytes; `publish` recomputes the map, halts if a committed map differs (planned destinations are fixed), verifies every referenced byte set, copies, sweeps, and rewrites the map; `check` validates that local asset URLs emitted into `src/**/*.astro`, `src/**/*.css`, `src/**/*.js` are `url` values present in the committed map or unchanged mockup-relative refs — nothing else.

**Named errors:** `SITE_MEDIA_DERIVATIVE_MISSING:<identity>` (manifest entry's recorded revision bytes are gone or hash mismatch — criterion 11), `SITE_MEDIA_NAME_COLLISION:<basename>` (should never fire for pool outputs since optimizer names are pre-suffixed; guards bundle `assets/` kind entries), `SITE_MEDIA_MAP_STALE` (publish-time recompute disagrees with the committed map), `SITE_MEDIA_URL_UNPROVEN:<file>:<url>` (check mode: a local asset URL is not in the map and not an unchanged mockup ref — criterion 8).

D2. Canonical `source_identity` rule: pool photos and pool-resolved assignments use the
`photo-map.json` `source_path`; bundle-staged assets use the provenance `delivered_path`;
video groups key by `use_id` for the group record with member entries keyed by their
`delivered_path`. The manifest's `assigned.source_identity` already carries
`delivered_path` for reviewed fills (pool_revision `reviewed`) and pool `source_path` for
pool picks — the publisher branches on `assigned.pool_revision === 'reviewed'`:
`reviewed` resolves through `resolveReviewedBundle` files by `delivered_path`; anything
else resolves `photo-map.json` by `source_path` + `derivative_hash` + `pool_revision`.

D3. Destination layout (criterion shapes, design 2a):

```
<public>/media/photos/<relative path under assets/photos/ or media/web/photos/>
<public>/media/videos/<use_id>-<video.output_hash[:8]>/<member basename>
<public>/media/brand/<basename>            (logos, og-image, favicon, variants)
<public>/offers/<slug>/media/…             (offer slug bound: same layout under the offer root)
```

- Photos keep their optimizer/delivery tree shape and their already-unique hash-suffixed
  basenames (`home/bathroom-renovation-8f9a74e1.webp` → `media/photos/home/bathroom-renovation-8f9a74e1.webp`). Same bytes under two identities dedupe to one destination by `derivative_hash`+extension: first planned destination wins; later entries get the same `url`. Basename collisions across distinct bytes append `-<hash8>` (defensive; criterion 5's different-folder case is already disjoint by directory). Logo variants keep `media/brand/<basename>` — `logo.svg` and `logo-dark.svg` stay distinct.
- Video members share one folder per use: `media/videos/<use_id>-<hash8>/video.mp4`, `poster.webp`, `captions-en.vtt`, plus the linked text alternative rendered as a page-level element (composition/build concern, already covered by `video-playback.md` markup rules).
- Favicon: `brand/favicon.*` (or the design-system-recorded favicon path) maps to `media/brand/<basename>`; the map's `favicon_url` is that URL. Kit `pattern-layout-template.astro` hardcodes `/favicon.svg`+`/favicon.png`; it gains one documented `favicon` prop defaulting to the map value so pages emit one declared URL.
- Byte-verified reuse: `publish` replaces only destinations under `media/` and `offers/<slug>/media/` it owns, after all source bytes hash-verify; an existing destination kept when `sha256(file) === derivative_hash` (reuse checks hash+revision, never existence alone).

D4. Inputs at runtime: `--bundle-root` is the mockup delivery root containing
`assets/provenance.json` (consumed via `resolveReviewedBundle` — the A/B adapter; pages
`*.html` inside it are read only to enumerate local `assets/…` references for the CSS/JS
coverage pass, never to re-derive identities). `--compositions` locates
`assignment-manifest.json` (image-slot-assignment D2 canonical path). `--design-system`
(revised 2026-10-10, check.fix round 2 — B-F7) binds the design-system deliverable
directory (the existing `design_system_path` handoff): its `design-system.md` frontmatter
`logo:` records the declared logo file path — a spec-rooted path or the `"text logo"`
flag — which the brand lane includes verbatim regardless of basename, at map time and at
publish time (the deliverable exists before `site-media-map` runs on the
`data-extraction-prep` route, so map and publish plan the identical set). `--spec-root`
provides `.spec/shared/business/media/web/{photo-map.json, videos/, photos/}` and
`.spec/shared/business/brand/assets/`; `SOURCE_PHOTOS_REL`/`SOURCE_VIDEOS_REL` trees are
never opened (criterion 7 — no scan, no copy, no halt). `--offer-slug` scopes all
destinations under `public/offers/<slug>/media/` and brand under
`offers/<slug>/media/brand/` (one declared offer favicon URL under the offer root).

The publisher's reference set is the **reference closure** (revised 2026-10-10,
check.fix round 1 — see B-F3 in `review-B.md`): the design's binding text copies only
"the resolved reference set: all composed and template-instantiated pages, video groups,
CSS/script references, chrome and SEO assets", so verbatim provenance inclusion is wrong.
The closure is: bundle `assets/…` files referenced by any text file in the bundle
(`pages/*.html`, `assets/**/*.css|js|json|html`, root-level `*.html`), every
`video_groups[]` member, every assignment-manifest slot resolved through the bundle or
the pool, and brand-assets-lane files. A bundle `assets/` file unreferenced by bundle
text and not a video member is excluded; a `kind: 'asset'` bundle file or brand-lane
file whose basename matches the declared chrome/SEO names (`logo*`, `favicon*`, `og*`),
or whose spec-relative path equals the design-system-recorded `logo:` path, is always in
closure (the map's favicon/detection lane depends on it; the declared-logo path is the
stable declaration contract handed to both map and publish through `--design-system`).
No files are read outside the bundle, the managed pools, the brand-assets dir, the
manifest, and the design-system deliverable's `logo:` declaration.

D5. Route placement. `data-extraction-prep` gains `phases/site-media-map` as a new first
subroutine after `phases/content-collections` and before `prep/shared-data-prepass` — the
map exists before `shared-data-prepass` writes `logo.src` into `site-chrome.json`
(design: "planned destinations before component conversion"; the current
`data-extraction-finalize` order is too late for chrome/props consumption). `map` mode
only plans URLs; no bytes are copied at prep time.

`data-extraction-finalize` order becomes:
```
completion-check → media-asset-integration → site-media-publish → image-prop-wiring → team-data-integration → coverage
```
`site-media-publish` runs the `publish` command: verifies and copies bytes, rewrites the
map, then rewrites `site-chrome.json` `logo.src`, `src/data/**` `heroImage`/
`backgroundImage`/`galleryImages` media-manifest values, and any `media_path`-shaped
composition fields on extracted data entries to mapped URLs (URL-only changes the map
proves). `image-prop-wiring` then translates `images[].media_path`/manifest values to the
same map URLs — its `IMAGE_PROP_ASSET_MISSING` existence check now finds real files
because publish already ran.

D6. `phases/image-prop-wiring.md` loses its "Website And Landing-Page Adapter" delegation
to `resolve-assets`/`media-asset-preparation` (design `image-prop-wiring.md:84-89`):
composition `media_path` values become `source_identity` lookups in the committed map;
`IMAGE_PROP_ASSET_MISSING` stays as the file-presence gate against `public/` post-publish;
the satellite `image-manifest-v1` lane is untouched (it stages `public/images/`, out of
scope). The pre-assembly `check` recheck added by image-slot-assignment stays.

D7. `phases/media-asset-integration.md` is gutted of provisioning: Step 1A
(`resolve-assets` auto-resolve + `media-asset-preparation` delegate), Step 1B
(`media-asset-preparation` provision on supplied manifest), Step 1C (brand copy), the
Step 2.1 `public/images/` diagnostic, and the file-existence half of Step 6 are removed
(design `media-asset-integration.md:108-113` auto resolution + supplied-manifest prep,
`:226-241` manifest-wins/`needs_photography` writes stay — semantic: a supplied manifest's
`needs_photography: true` still clears gallery/hero fields, but supplied `src`/`hero`
values are now treated as `source_identity` strings resolved through the map at publish
time, never literal `/images/` paths). `media_manifest_mode` keeps `require`/`skip`
semantics; `auto` is removed from the enum and from `SKILL.md` input docs (the resolver it
called is gone) — absent manifest + `auto` now behaves as `skip` with an INFO line.
Step 3's URL safety scan stays but the allowed value class becomes "map key or declared
identity", not literal `/images/`.

D8. `_shared/subroutines/media/resolve-assets.md` is rewritten as a resolver-only
subroutine: Phase A (the `media-asset-preparation` delegation) is deleted, Tier 1's
`public/images/` construction becomes pool-relative identities, Phase C emits
identity-valued manifest fields with `public_base` removed, and the `/images/`
assumptions at :52-57 and :222-225 migrate to `/media/` wording (design: "`/images/`
assumptions migrate together"). `_shared/subroutines/prep/media-asset-preparation.md` is
deleted — its mirror role is replaced by the publisher and nothing else calls it
(input-resolution.md Step 2.6 only reads the pool dir; parse-team-csv owns team photos).
Its file-extension allowlist/security role for intake already lives in
photo-intake-optimizer's `classifySourceExt`.

D9. Gate 1 (`phases/fidelity-gate.md` + `verify-mockup-fidelity.js`) gains a URL check:
when `--media-map <path>` is supplied (the finalize subroutine passes it), every local
asset-URL change between mockup markup and component/data output must be a `check`-proven
mapping (criterion 8). `check` scans `src/**/*.{astro,css,js}` for local URL literals
(src, href, poster, `url(…)`, `assetUrl('…')` arguments); a literal not present as a map
`url` value (after the documented mockup-relative→mapped equivalences) is
`SITE_MEDIA_URL_UNPROVEN`. A map-proven change passes. `component-build.md` keeps
`assetUrl()` for JS-emitted local URLs with the added rule that the site-root-relative
path argument comes from the map (known carried dependencies get planned destinations
before conversion), never a hand-derived `/images/` or `assets/` path.

D10. `SKILL.md` edits: add `phases/site-media-map` to the `data-extraction-prep` route and
`phases/site-media-publish` to the `data-extraction-finalize` route list (after
`phases/media-asset-integration`, before `phases/image-prop-wiring`); add the matching
`subroutineLibraries` rows; add inputs `bundle_path` (optional path to the reviewed
mockup delivery root, producer `design-create-mockup` via `page_mockups_path` chain —
`skill-dependencies.yaml` regenerated by `bun run generate:deps` with a manual
description row) and `site_media_map_path` optional (defaults to
`<output_path>/public/site-media-map.json`). The catalogue table rows for
`phases/media-asset-integration` lose `media_path` mention and gain map consumption;
`phases/image-prop-wiring` gains `site_media_map_path`.

D11. Blueprint docs: the four `development-data-extraction-finalize` step tables in
`advertising-landing-page.md`, `ecommerce-website.md`, `local-business-website.md`,
`national-brand-website.md` (and `_template.md`) keep `route: data-extraction-finalize`;
their per-step media prose (e.g. `advertising-landing-page.md:802-804` chain note) is
updated to name the publish stage so blueprint docs match the route. No blueprint YAML
shape changes.

D12. Spine stage 6 (criterion 12): `media-intake-spine.test.ts` gains a `stage 6` block
that builds a temp spec root + reviewed bundle + assignment manifest + committed
`fixtures/media-intake/stage-6-site/` minimal Astro site (astro.config, `src/pages` with
two pages sharing one photo, one CSS `background-image`, one content video use, one offer
page, one unreferenced pool original, one raw `media/videos/` upload that must be ignored,
one newer-pool-revision overwrite case) — runs `site-media-publisher.ts publish` real,
runs `astro build --root` real (same `node_modules/astro/bin/astro.mjs` idiom as
client-voice-spine), and asserts `dist/` URLs resolve to published bytes. The stand-in
file and its `STANDINS` entry are deleted. Restart boundary: the Astro build is the only
slow segment; `bun test --isolate` re-runs the file alone.

## Read-first

- `.claude/skills/_shared/scripts/mockup-bundle.ts` (`resolveReviewedBundle`, `BundleFileEntry`, `VideoGroup`, `stageMockupBundle` naming rules)
- `.claude/skills/_shared/scripts/image-slot-assignment.ts` (`AssignmentManifest`, `ASSIGNMENT_MANIFEST_NAME`, `loadManifest` shape, `check` predicate consumers)
- `.claude/skills/_shared/scripts/photo-intake-optimizer.ts` + `video-intake-optimizer.ts` (`PHOTO_MAP_REL`, `VIDEO_MAP_REL`, `MANAGED_*_REL`, `SOURCE_*_REL`, `resolveMappedOutput`, `PhotoMap`/`VideoMap` shapes)
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` (Steps 1A/1B/1C/2.1/3/3B/4-6 to delete vs keep)
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` (adapter section, Step 6 recheck, HALT codes)
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` (`assetUrl()` rule, offer scoping)
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` + `scripts/verify-mockup-fidelity.js` + `scripts/lib/composition/image-prop-wiring.js` (`validateImagePropWiring`, `runImageSlotRecheck`)
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` (`logo.src` emission, brand lane precedence)
- `.claude/skills/dev-build-astro/SKILL.md` (route map :259-286, subroutineLibraries :190-218, inputs, catalogue :348-371)
- `.claude/skills/_shared/subroutines/media/resolve-assets.md` + `prep/media-asset-preparation.md` (what dies, what migrates)
- `.claude/skills/dev-build-astro/kit/contracts.md` (SectionImage contract :297-336)
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` + `kit/emdash/pattern-emdash-layout.astro` (favicon/logo markup; emdash kit is a separate copy target — its `/images/brand/` refs move to `/media/brand/` with the same documented rule)
- `.claude/hooks/tests/media-intake-spine.test.ts` + `fixtures/media-intake/` (spine harness, `STANDINS`)
- `.claude/hooks/tests/client-voice-spine.test.ts` `link 4` (real `astro build` idiom: fixture site + `node_modules` symlink)
- `.claude/hooks/tests/image-slot-assignment.test.ts` (sibling leaf's test-file shape)
- `.claude/workflow/orchestrator/input-resolution.md` Step 2.6 + `skill-dependencies.yaml` `media_path`/`media_manifest_*` rows (resolver ownership, regeneration)
- `.claude/skills/_shared/schemas/media-manifest.md` (manifest field docs now naming identities)
- `learnings/LESSONS.md` — leaf-artifacts go to the authoritative checkout's `issues/`, `bun test` needs `./` prefix, `bun install` before tsc/merge checks, `--isolate` zombie stall check, surgical checksum updates on drifted base

## Interfaces needed (existing, verified)

- `resolveReviewedBundle(bundleDir): { files: (BundleFileEntry & {bytes})[], video_groups: VideoGroup[] }` — in worktree, hash-verifying, throws `MOCKUP_BUNDLE_DERIVATIVE_MISSING`.
- `AssignmentManifest`/`SlotAssignment`/`AssignedImage` types and `assignment-manifest.json` at `<compositions>/` — in worktree.
- `PhotoMap`/`VideoMap` (`revision`, `entries[].source_path/output_path/output_hash`, `uses[].use_id/output_path/output_hash/poster/captions[]`) — in worktree.
- `checkImageSlots`/`assignImageSlots` — consumed unchanged.
- `validateImagePropWiring` + `runImageSlotRecheck` in `scripts/lib/composition/image-prop-wiring.js` — wired into `verify-composition-coverage.js`; the publisher map plug-in is additive.
- `bun run generate:deps` regenerates `skill-dependencies.yaml` preserving manual fields.
- `node_modules/astro/bin/astro.mjs` + `node_modules` symlink — proven pattern from client-voice-spine.

## Waves

| Wave | Unit | Owned paths | Depends on |
|---|---|---|---|
| 1 | U1 publisher module + unit tests | `.claude/skills/dev-build-astro/scripts/site-media-publisher.ts`, `.claude/hooks/tests/site-media-publisher.test.ts`, `.claude/hooks/tests/fixtures/site-media-publisher/` | none |
| 2 | U2 subroutine/route/skill docs | `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` (new), `subroutines/phases/site-media-publish.md` (new), `phases/media-asset-integration.md`, `phases/image-prop-wiring.md`, `phases/component-build.md`, `phases/fidelity-gate.md`, `subroutines/prep/shared-data-prepass.md`, `.claude/skills/dev-build-astro/SKILL.md`, `kit/contracts.md`, `kit/pattern-layout-template.astro`, `kit/emdash/pattern-emdash-layout.astro`, `.claude/skills/_shared/subroutines/media/resolve-assets.md`, `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` (delete), `.claude/skills/_shared/schemas/media-manifest.md`, `.claude/workflow/orchestrator/input-resolution.md` (Step 2.6 media prose only), `.claude/workflow/skill-dependencies.yaml` (regen + manual rows), four blueprint media prose lines + `_template.md` | U1 (docs name its CLI and map contract) |
| 3 | U3 spine stage 6 | `.claude/hooks/tests/media-intake-spine.test.ts`, `fixtures/media-intake/stage-6-site/` (new fixture), `fixtures/media-intake/stage-6-site-publisher.standin.json` (delete) | U1, U2 (real publish must consume the landed map contract and blueprint order) |

U1 and U2 are not disjoint: U2 docs describe U1's CLI flags and error names. They share a
wave in name only if authored consistently; sequencing U1→U2→U3 is the safe order, U2/U3
have disjoint owned paths but U3 asserts the behavior U2 documents. Keep 3 waves as
drawn.

## Done-criteria → proof

| # | Proof command | Failure caught | Size | Rerun when |
|---|---|---|---|---|
| 1 | `bun test ./.claude/hooks/tests/site-media-publisher.test.ts` — two-page share case asserts one file under `public/media/photos/` and both refs equal | duplicate destinations per byte set | seconds | naming/dedupe logic changes |
| 2 | same file — CSS `background-image` case: bundle `assets/css/site.css` `url(../photos/…)` ref maps and published file exists; spine stage 6 built dist resolves it | CSS-only reference skipped or unmapped | seconds | reference enumeration changes |
| 3 | same file + spine — unreferenced original absent from `public/` and `dist/` | the old mirror returns (copy-all) | seconds | reference set changes |
| 4 | same file — after re-running `runPhotoIntake` on the same pool, published bytes still equal `photo-map` `output_hash` values in the map | optimizer rerun substitutes unreviewed bytes | seconds | pool resolution changes |
| 5 | same file — `a/logo.png`+`b/logo.png` two sources get distinct URLs; `logo.svg`/`logo-dark.svg` keep distinct brand URLs | basename flattening or variant collision | seconds | naming rules change |
| 6 | same file + spine — content use publishes `video.mp4`/`poster.webp`/`captions-en.vtt` under `media/videos/<use>-<rev>/`; offer page under `offers/<slug>/media/`; dist resolves all | video group or offer layout wrong | seconds | layout or offer scoping changes |
| 7 | same file — fixture with a raw `.mp4` under `.spec/shared/business/media/videos/` publishes successfully and the file never appears under `public/` | raw-upload scan/halt returns | seconds | input surface changes |
| 8 | same file — `check` on a component carrying an unmapped URL exits non-zero with `SITE_MEDIA_URL_UNPROVEN`; mapped URL passes | unproven URL drift ships | seconds | check rules change |
| 9 | spine stage 6 dist assertion + grep `dist/` contains no `/images/` refs; `git grep -n "resolve-assets\|media-asset-preparation" .claude/skills/dev-build-astro/` returns only history/stale-doc findings fixed in U2 | old mirror or wiring copy still in build path | minutes (astro build) | subroutine/route changes |
| 10 | same file — template sibling + custom page with no mockup publish bytes their `assignment-manifest` entries name (reviewed + pool_revision pick) | non-mockup pages silently unmapped | seconds | manifest resolution changes |
| 11 | same file — after pool rerun replaces a derivative, publish either copies the recorded `derivative_hash` bytes or fails `SITE_MEDIA_DERIVATIVE_MISSING` naming the entry; never substitutes | newer pool file silently swapped in | seconds | revision pinning changes |
| 12 | `bun run hooks:selftest` — `media-intake-spine` stage 6 runs real: publish + real `astro build` + URL consumption; stand-in file deleted and `STANDINS` empty | stage stays hand-written | hours | any stage-6 surface changes |

The leaf's own proof is `bun run hooks:selftest` (covers the new test file through the
blocking `selftest` check) plus the targeted `bun test` lines above. `merge_checks.verify`
is not a leaf criterion; no whole-suite requirement is added beyond what the brief names.

## Restart boundaries

Slow run = `bun run hooks:selftest` (hours). Per-file `--isolate` restart means a mid-run
failure costs only the current file; the stage-6 test's Astro build (~minutes) is the only
slow piece inside it and reruns cleanly in tmpdirs. `bun install` before any tsc or merge
check (lesson 2026-10-05). If the `--isolate` run stalls on a zombie `bun` child, SIGTERM
the test pid per lesson 2026-10-08.

## Open limitation

`media_manifest_mode: auto` is removed rather than replaced: the shared resolver's role
(producing literal `/images/` manifest values from a folder scan) is gone by design. A
consumer still feeding `auto` sees `skip` behavior — a deliberate contract change the
operator accepted via the manifest-wins foreclosures. If a real caller needs auto-mode
resolution, it re-enters through `assignImageSlots`, not the deleted resolver.

Gate 1 URL checking covers only local URL literals in `src/` emitted files; dynamic URL
construction through runtime string concat remains governed by the existing
`assetUrl()`/mockup-prefix contract, not the map.

## Doc impact

- `.claude/skills/dev-build-astro/SKILL.md` — routes, subroutineLibraries, inputs, catalogue rows (U2).
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-map.md` — new.
- `.claude/skills/dev-build-astro/subroutines/phases/site-media-publish.md` — new.
- `.claude/skills/dev-build-astro/subroutines/phases/media-asset-integration.md` — provisioning/mirror removed; semantic checks retained.
- `.claude/skills/dev-build-astro/subroutines/phases/image-prop-wiring.md` — map lookup replaces shared-chain delegation; satellite lane untouched.
- `.claude/skills/dev-build-astro/subroutines/phases/component-build.md` — `assetUrl()` arg must come from the map.
- `.claude/skills/dev-build-astro/subroutines/phases/fidelity-gate.md` — Gate 1 URL rule + `--media-map` flag.
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — `logo.src`/`favicon` resolve through the map to `/media/brand/`.
- `.claude/skills/dev-build-astro/kit/contracts.md` — SectionImage `src` = publisher URL; `source` enum gains `site-media-map`.
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` + `kit/emdash/pattern-emdash-layout.astro` — favicon/logo literals → `media/brand/` map URL.
- `.claude/skills/_shared/subroutines/media/resolve-assets.md` — Phase A deleted, identity-valued manifest, `/media/` wording.
- `.claude/skills/_shared/subroutines/prep/media-asset-preparation.md` — deleted.
- `.claude/skills/_shared/schemas/media-manifest.md` — fields documented as identities, not literal paths.
- `.claude/workflow/orchestrator/input-resolution.md` — Step 2.6 prose updated (managed pool only; no copy step).
- `.claude/workflow/skill-dependencies.yaml` — regenerated + manual `bundle_path`/`site_media_map_path` rows.
- `.claude/skills/dev-build-astro/libraries/{content-collections-guide,content-separation-patterns,prohibitions,seo-structured-data}.md`, `subroutines/phases/{team-data-integration,whole-skill-default}.md`, `subroutines/targeted/apply-site-annotations.md`, `subroutines/finalize/coverage.md` — `/images/` literals migrate to `/media/` equivalents.
- `.claude/workspaces/{landing-pages/blueprints/advertising-landing-page.md,website/blueprints/{ecommerce,local-business,national-brand}-website.md,global/blueprints/_template.md}` — `development-data-extraction-finalize` media prose names the publish stage.
- `learnings/LESSONS.md` — no new lesson from planning.

Satellite (`dev-render-satellite`, `image-manifest-v1`, `06-images/`) and emdash
`src/emdash/` runtime lanes keep their own contracts; only shared kit literals migrate.
