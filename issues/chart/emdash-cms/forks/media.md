# Media

## Question
Q1. Which images go to R2 through `site import`, and how do image transforms stay inside the free tier (5,000 per month) with media served `max-age=0` (#3159)?

### Carries
- Locks: runtime-shape Taken (`runtime-shape.md`): 1a EmDash cache, 2a deterministic conversion, 3a after client review and before go-live (revised), 4a OAuth first admin, src/data truth until import then EmDash.
- Operator 2026-09-29 corrections, verbatim in `../INTAKE.md`.

## Findings
- `site import` carries media bytes, 50 MiB upload cap (B,C).
- Gohan-mada (#3232) lost 57 images in a conversion.
- Field reports (A,B): originals live under `meta.storageKey` (field-types.mdx:337). Re-encoding WebP originals inflated a hero from about 270 KB to 1 MB, so originals pass through. Seeded site-reference images showed "Image not found" in the admin. `media:afterUpload` does fire for API uploads on 1.0.1 (`emdash-runtime.ts:4646-4661`, B F20).
- Merged round: `../slots/media-merged.md`, peer rounds `../slots/media-{B,C}.md`, rebuttals `../slots/media-rebuttal-{B,C}.md`.

## Partial answer
Operator 2026-09-29, verbatim: "1a | 2a | 3a - But this is only for the images that are added through M dash, am I correct? We are already optimizing images inside of the framework as a part of the build. | 3a"
- 1a: images in exported `src/data` fields (hero, block, gallery, OG) go to EmDash media through `$media`, with bytes unchanged. Icons, SVG backgrounds, patterns and component-only images stay site files. Every block image gets a sibling alt field prefilled from `src/data`, and media rows carry alt as the picker default. Logo and favicon stay site files rendered by the kit, and the Logo and Favicon settings stay empty, because EmDash serves SVG only as a download (media/image-endpoint.ts:59-70). This revises content-model 2a. Foreclosed: 1b everything in EmDash, 1c logo in settings.
- 2a: EmDash `Image` with the `IMAGES` binding, dimensions, `sizes`, hero priority and lazy loading. A kit middleware rule sets `public, max-age=3600` on image responses, with no `stale-while-revalidate`. The comparison proves original digests, alt, rendered dimensions, crop and a per-image size budget. Foreclosed: 2b purge on replace, 2c pre-made sizes or originals.
- 3a: no special large-site path. The limit is per file, and conversion fails any image over 20 MB before seeding. Foreclosed: 3b raised `maxUploadSize`, 3c direct R2 copy.
- Q1 (Images Paid or free) held: the operator asked whether resizing covers only images added through EmDash.

## Taken
Operator 2026-09-29, verbatim: "q1 - pay.", after A clarified that resizing covers every content image in EmDash, including imported ones, from launch.
- 1a, 2a, 3a as recorded under Partial answer.
- Q1 pay: Cloudflare Images Paid is turned on for every account that hosts EmDash sites. This is a human-only prerequisite owned by the operator, once per account, and the bringup preflight checks it before the EmDash deploy. Foreclosed: free plan with monitoring.

## Probes
- S1 local. Identity: local dev admin from dev-bypass (token kept in scratchpad, never printed). Version: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro ^7.3.2, wrangler 4.143.1, fixture = EmDash starter-cloudflare with a probe seed (`scratchpad/fixture`). Date 2026-09-29. Cleanup: local dev server and `.wrangler` state deleted at probe end.
  - `$media` can't read local images (SSRF guard, see verification). Conversion uploads through `POST /_emdash/api/media`. The upload ignores an `alt` form field, so alt is set with `PUT /_emdash/api/media/{id}` `{alt}` (200, alt stored). `contentHash` is sha1, so the original-digest comparison computes sha1 of the source file.
- S3 Media and images. Local (2026-09-30). Identity: dev admin session and API tokens on copies of the probe fixture served by `astro dev` on 127.0.0.1, and `wrangler dev --local` for the built Worker. Versions: emdash 1.0.1, @emdash-cms/cloudflare 1.0.1, astro 7.3.5, wrangler 4.143.1, bun 1.4.2, Playwright 1.63.0. All tokens were revoked afterwards (list read-back empty) and the servers stopped.
  - Seed `$media` from a 127.0.0.1 URL is blocked by the SSRF check and skipped with no error, leaving the image null. Upload goes through `POST /_emdash/api/media` (201, `contentHash` sha1 equal to `sha1sum`). Deployed upload is proven in verification S6.
  - Import changes each media `storageKey`. The old file URL returns 404 on the target, and the new one 200. Media IDs are kept.
  - The media file default is `public, max-age=0, must-revalidate`. Project middleware replaced it with `public, max-age=3600` locally, and `cloudflare-cdn-cache-control: no-store` stayed. Deployed, the default showed with `cf-cache-status: BYPASS` (verification S6).
  - `Image` from `emdash/ui` with `priority` renders `loading="eager"`, `fetchpriority="high"`, the source width and height, and a srcset from 640w up to 3200w for a 1600px source. With only `width={640}` it keeps the source height and crops (`fit=cover`). A plain string `image` is treated as a URL.
  - Rule for L6: pass `Image` the stored `ImageValue` object, set both width and height or neither, and never pass a media ID string. Media cache headers come from project middleware.
  - Limits: the `/_image` resize response was not fetched, because locally its URL points at the deployed domain.
- S4 Deployed `/_image` resize (2026-09-30). Identity: verification S5 `admin`-scoped launch token for upload and delete, anonymous for the fetch. Target `emdash-probe-drill` on the workers.dev host, emdash 1.0.1, no kit middleware.
  - `POST /_emdash/api/media` (64x48 PNG) 201. Anonymous `GET /_image?href=/_emdash/api/media/file/<storageKey>&w=320&h=240&f=webp` and the same without `h` both returned 200 `image/webp` with `cache-control: public, max-age=0, must-revalidate` and `cf-cache-status: MISS`.
  - Cleanup: `DELETE /_emdash/api/media/{id}` 200, then `GET` 404.
  - Limits: the kit middleware sets max-age only on `/_emdash/api/media` paths, so `/_image` keeps `max-age=0` unless L6 also covers it. The resized bytes were not compared with the source.
