# U4 worker return (landed as lane commit 926a5d2 + follow-ups)

Commit: 926a5d2ccac5e055197bbc32311602d1bcabf86a

## For U6 (fill-local/crawl-compare unit)

- `scripts/write-profile.ts --project <path> --deploy-config <path> --analytics-config <path> [--offer-slug <slug>]`: converts a scratch fixture copy; runs `bun install` in the project.
- `scripts/build-seed.ts --project <path> --composition-maps <path> [--redirect-map <path>] [--offer-slug <slug>]`: writes `seed/seed.json` + `.emdash/seed.json`, validated by kit `checkSeed` + project-local `emdash seed --validate`.
- Chain in tests: `copyFixture` to scratch, run write-profile, run build-seed, then fill-local.
- Extra code beyond brief: `IMAGE_FILE_MISSING` (missing image fails coded instead of ENOENT crash).
- Note: generated block components render raw markdown text (matches static fixture).

## For U7 (export/import unit)

Committed files per script (D8 `written_paths` feed):
- write-profile: `astro.config.mjs`, `package.json`, `bun.lock`, `.gitignore`, `src/worker.ts`, `src/middleware.ts`, `src/live.config.ts`, `src/layouts/BaseLayout.astro`, `src/components/Sections.astro`, `src/components/{Header,MobileNav,Footer}.astro` (only when a shared-JSON import was removed), `src/emdash/{adapters,local-dev,schema-slug,sitemap-builder,site-settings,worker-redirects}.ts`, `src/emdash/security-headers.json`, `src/pages/index.astro`, `src/pages/404.astro`, `src/pages/sitemap.xml.ts`, `src/pages/sitemap-[collection].xml.ts`, `src/pages/[slug].astro`, `src/pages/<family>/[slug].astro` per non-static family, offer routes with `--offer-slug`; removes superseded data-backed `src/pages/about.astro`; renames `dist/` to `dist-static/`.
- build-seed: `seed/seed.json`, `.emdash/seed.json`, `.emdash/media-plan.json`, `src/emdash/block-registry.ts` (only when absent), `src/components/blocks/*.astro` (only with fresh registry), `src/emdash/static-routes.json`, `src/emdash/worker-redirects.json`.

## For all

- Root `package.json` has exact devDependency `emdash: 1.0.1` with drift test vs `EMDASH_BASELINE.emdash`.
- `scripts/lib/markdown-roundtrip.ts` wraps `emdash/client` converters.

## Evidence

- `bun test` on skill test dir: 96 pass, 0 fail, 525 expects, 12 files. Section 7 green.
