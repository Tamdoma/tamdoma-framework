Paths under the EmDash clone (`packages/core/src/`, `packages/cloudflare/src/`, `docs/`) or `.claude/skills/`, read 2026-09-29.

### 1 · Which images move into EmDash media, which stay static assets?

Research: better-than-training · content-model 2a and editor-access Q1 (logo, favicon, social and default SEO are native settings, agency-managed), guides/site-settings.mdx:14,75-79 (logo and favicon are media values rendered from `settings.logo.url`), media-asset-integration.md:125-129 (brand assets copied to `public/images/brand/`), themes/seed-files.mdx:450-469 (`$media` downloads a URL, no local `file` property), media-library.mdx:104-107 (gallery rows carry per-image alt), GH #2943 (block image fields have no alt input).

- **1a (recommended)** Editable pixels go to R2, everything else stays a static asset. R2 through the seed: hero images, block and gallery images, the OG image, and the logo and favicon because the settings lock puts them there. Static assets: icons, SVG backgrounds, pattern and decorative images referenced only by components or CSS, and any image with no data field behind it. Rule: an image reaches R2 only if it sits in a `src/data` field the mapping table exports.
- **1b** Everything into R2. Decorative images then load through the media route and become editable for no reason.
- **1c** Only block images into R2, logo and favicon stay static. Simpler serving, but it breaks the settings lock.

Pitfalls: `$media` needs an HTTP URL, so the conversion script serves `public/images/` locally and points each `$media.url` at it. Alt text for block images is carried by the media row's alt (seed-files.mdx:465), which the picker uses when the field has none, so the conversion writes alt on every media row. `$media` uploads the downloaded bytes unchanged, which the field report requires for WebP heroes.

### 2 · How are CMS images served fast?

Research: better-than-training · deployment/cloudflare.mdx:205-230 (transforms in the Worker through the `IMAGES` binding, 5,000 unique transformations per month on the free plan, then `9422` and the image request fails), components/Image.astro:62-72,147-155 with media/responsive.ts:13 (srcset from 8 breakpoints up to twice the render width, plus the base source), media/image-endpoint.ts:57 and cloudflare/src/image-endpoint.ts:107 and routes/api/media/file/[...key].ts:82-84 (every image and transform is sent `public, max-age=0, must-revalidate`, #3159), kit pattern-optimized-image-template.astro:24-68 and pattern-page-template.astro:9-24 (today: Sharp at build, WebP srcset, hashed immutable files served by static assets).

- **2a (recommended)** EmDash's `Image` with the `IMAGES` binding, the default `cloudflare-binding` service, plus one kit `src/middleware.ts` rule that rewrites `Cache-Control` on `/_emdash/api/media/file/*` and the image endpoint to `public, max-age=3600, stale-while-revalidate=86400`. Host middleware may finalize headers after `next()` (reference/configuration.mdx:168). Breakpoints are fixed, so a 150-image site costs about 1,350 unique transformations a month, inside the free tier.
- **2b** Pre-generated sizes at conversion, uploaded as separate media rows. No binding cost, but replace and crop in the admin stop working and the seed triples.
- **2c** Originals only, `imageService: "passthrough"`. No srcset, full-size files on phones, a clear step down from the static build.

Pitfalls: the 5,000 cap is per Cloudflare account, not per site, so the fifth site on one free account can push the total over and images start failing. Paid Images or one account per client group is a deploy-intake question. Max-age above zero means a replaced original may show for up to an hour, which EmDash already documents as possible (media-library.mdx:147-153). The verification comparison checks `src` basename only, since media URLs gain the `/_emdash/api/media/file/` prefix.

### 3 · Sites over the 50 MiB cap

Research: guides/site-transfer.mdx:82 ("Every media file must fit the target's `maxUploadSize`, which defaults to 50 MiB"), :114,164,227-251 (the package is uploaded file by file, resumable, not as one archive), reference/configuration.mdx:592-604 (`maxUploadSize` is a config value).

- **3a (recommended)** Nothing changes. The cap is per file, not per package. The conversion script fails any single image over 50 MiB before seeding. Package size is unbounded and the import resumes.
- **3b** Raise `maxUploadSize` to 100 MiB in the EmDash config. Only needed for video, which the first iteration does not carry.
- **3c** Move media with `wrangler r2 object put` and insert media rows. Bypasses the import receipt and breaks the digest check.

External operations: `$media` downloads from the local static server (none), `IMAGES` binding declared in `wrangler.jsonc` (deploy profile), `site import` file uploads (admin token), transformation count read from the Cloudflare Images dashboard at first boot (operator).

Recommend 1a, 2a, 3a.
