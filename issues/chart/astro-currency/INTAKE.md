# Intake: astro-currency

## Scope
The dev-build-astro kit, libraries and checks build clean on the current Astro release (7.3.3 today) under a recorded, tested baseline. Depends on astro-mpa-default for the layout.

## Provenance
- Operator: 2026-09-18, mid-turn note in the chart-issues pass 2 session

## Source: operator 2026-09-18
also, add one more thing: the framework needs to be using the latest version of Astro as well. So we need to update it and make sure there are no breaking changes. The skill also needs to use the context7 connector that's already inside the framework, But only in strategic places like subroutines and whenever it needs it. Look up how we can solve it more elegantly than what it is right now. So we have this set up for the entire framework. Basically my intent is to be using that connector that already exists everywhere where it needs to be used when the model doesn't have internal knowledge on how to use some part of the system. For example the Astro developer skill for Astro etc. This could be another chart in of itself or just another fork that needs to be fixed here.

## Agent findings
Inspected 2026-09-18 at HEAD 16184d20a. The note splits into two destinations; the connector half is charted at ../docs-grounding.
- npm `astro` latest 7.3.3, engines Node >=22.12.0 (registry, both). Consumers: tamdoma website and flexadur ^6.4.7, all others ^5.0 to ^5.17.3 (A, ~/Work sweep).
- Kit written to 5.x: `kit/pattern-astro-config-template.mjs:2,71-81,115`, `libraries/*` "Astro 5.x" headings, `csp-security-guide.md:7,16,45` experimental CSP.
- v6 (docs.astro.build/en/guides/upgrade-to/v6/): `<ViewTransitions />` removed (kit `pattern-layout-template.astro:19,45,108`), Node 22.12, Vite 7, Zod 4 (`z` from `astro:content` deprecated; `kit/pattern-content.config.template.ts:15,23-26`), Shiki 4 (`markdown.shikiConfig` :131-136), CSP and fonts stable, script/style order, image crop/no-upscale defaults (`kit/pattern-optimized-image-template.astro:59-72`), `.cjs` config files removed (kit config is `.mjs` importing `.cjs` helpers at :25-26, unaffected), `astro:build:done` lost `routes` (kit uses `{dir}` at :56-57, unaffected).
- v7 (docs.astro.build/en/guides/upgrade-to/v7/): Rust compiler with unclosed-tag errors, Vite 8, markdown pipeline replaced (remark/rehype need `@astrojs/markdown-remark`), `compressHTML` default `'jsx'` (kit sets `true` at :104, unaffected), `src/fetch.ts` reserved, `astro:transitions` internal constants removed (kit uses event names only).
- `libraries/testing-setup.md:309,319` still says Node 20. `environment-check.md:84-111` migrates only sitemap and site-URL patterns and then skips setup; no version migration decision exists. No package manifest template establishes one supported dependency set (B).
