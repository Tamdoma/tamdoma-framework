# Report 3: boundary rule text + inject-context `docs:` propagation

All criteria verified; red-then-green output pasted below.

Changed files and reasons:
- `.claude/skills/_shared/subroutines/connectors/_principles.md` — extended Documentation lookup section with three decision boundaries, name-the-boundary rule, preload-once/reuse rule, and log-metadata-only rule per criterion 1.
- `.claude/skills/_shared/subroutines/README.md` — added Documentation lookup boundaries note after the shared-subroutines table per criterion 2; table unchanged.
- `.claude/skills/_shared/scripts/inject-context.ts` — added `docs` to `Frontmatter` type; batch branch emits one `## Docs declarations` YAML list after libraries and before subroutines, verbatim with `source_url` only when present; direct mode untouched per criterion 3.
- `.claude/hooks/tests/inject-context.test.ts` — added live-skill batch test: `dev-assemble-batch` emits `## Docs declarations` with all 4 parent `dev-build-astro` entries in correct position, `write-batch` emits none per criterion 4.

Tests run:
- `bun test ./.claude/hooks/tests/inject-context.test.ts` (red) — 13 pass, 1 fail on missing Docs declarations.
- `bun test ./.claude/hooks/tests/inject-context.test.ts` (green) — 14 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run hooks:parity` — 17 pass, 0 fail.
- `AKROGON_BASE=a948138732f0c8d081eed63481e58aac7e474b2c bun run contracts:verify` — `contracts: ok` (only pre-existing test-audit-backlink-portfolio warns).
- Direct-mode check: `dev-build-astro` direct output has 0 `## Docs declarations` sections (unchanged).

Known limitations: none known.

Unverified criteria: none.

## Red output

```
bun test v1.4.2 (744846f84)

.claude/hooks/tests/inject-context.test.ts:
(pass) direct-mode handoff resolves default route with ordered sections
(pass) default route prints always + route-mapped libraries, not targets.full
(pass) dev-build-astro default route prints exactly always + route-mapped libraries
(pass) blueprint handoff resolves phase to its declared list via default
(pass) explicit route arg overrides blueprint resolution
(pass) unknown route exits non-zero naming the route
(pass) unknown blueprint phase exits non-zero naming the phase
(pass) missing handoff file exits non-zero with the path
(pass) malformed handoff file exits non-zero naming the path
(pass) batch mode emits parent kit, libraries, and only present unit types
(pass) batch mode emits repair subroutine for repair.kind present
(pass) batch mode unknown unit_type emits nothing and does not error
error: missing Docs declarations: ## Handoff, ## Principles, ## Quick reference, ## Library: libraries/astro-syntax-quickref.md, ## Library: libraries/content-collections-guide.md, ## Library: libraries/content-separation-patterns.md, ## Library: libraries/islands-patterns.md, ## Library: libraries/mockup-to-components-guide.md, ## Library: libraries/seo-structured-data.md, ## Library: libraries/schema-graph-rendering.md, ## Library: ../_shared/libraries/html-artifact-fidelity.md, ## Subroutine: phases/page-assembly
(fail) batch mode injects parent docs declarations only when parent declares docs
(pass) batch mode missing mapped file exits non-zero

 13 pass
 1 fail
```

## Green output

```
bun test v1.4.2 (744846f84)

.claude/hooks/tests/inject-context.test.ts:
(pass) direct-mode handoff resolves default route with ordered sections
(pass) default route prints always + route-mapped libraries, not targets.full
(pass) dev-build-astro default route prints exactly always + route-mapped libraries
(pass) blueprint handoff resolves phase to its declared list via default
(pass) explicit route arg overrides blueprint resolution
(pass) unknown route exits non-zero naming the route
(pass) unknown blueprint phase exits non-zero naming the phase
(pass) missing handoff file exits non-zero with the path
(pass) malformed handoff file exits non-zero naming the path
(pass) batch mode emits parent kit, libraries, and only present unit types
(pass) batch mode emits repair subroutine for repair.kind present
(pass) batch mode unknown unit_type emits nothing and does not error
(pass) batch mode injects parent docs declarations only when parent declares docs
(pass) batch mode missing mapped file exits non-zero

 14 pass
 0 fail
 48 expect() calls
Ran 14 tests across 1 file.
```

## Batch Docs section sample

```
## Docs declarations

- library: astro
  query: upgrade and configuration
  version_source: installed:astro
  source_url: https://docs.astro.build/en/upgrade-astro/
- library: svelte
  query: component API and hydration
  version_source: installed:svelte
- library: tailwindcss
  query: plugin registration
  version_source: installed:tailwindcss
- library: @astrojs/sitemap
  query: sitemap integration configuration
  version_source: installed:@astrojs/sitemap
```
