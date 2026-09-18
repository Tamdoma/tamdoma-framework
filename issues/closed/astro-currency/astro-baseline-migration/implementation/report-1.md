# Report 1: kit baseline + version statements

Changed files and reasons:
- kit/astro-baseline.mjs (new): ASTRO_BASELINE named export with exact D1 versions; single version source for later units.
- kit/pattern-package.json (new): type module, dev/build/preview/check scripts, exact-pinned deps/devDeps, engines.node >=22.12.0.
- kit/README.md: entries for both new files.
- kit/pattern-astro-config-template.mjs: header to 7.3.3 baseline; experimental.csp block replaced by commented stable security.csp example (verified shape).
- kit/pattern-content.config.template.ts: z from astro/zod, defineCollection stays on astro:content; header + stale 5.x comments updated.
- libraries/csp-security-guide.md: both examples rewritten to security.csp (directives as string array, styleDirective resources); adapter example staticHeaders: true per @astrojs/node 11.1.6 (peers astro ^7.2.1); heading now stable-since-6/baseline-7.3.3.
- libraries/testing-setup.md: node-version 20 to 22 (both jobs).
- libraries/content-collections-guide.md: src/content.config.ts path; z from astro/zod.
- libraries/islands-patterns.md: Server Islands heading to 7.3.3 baseline wording.
- subroutines/phases/whole-skill-default.md: Phase 2 writes package.json from pattern-package.json; docs lookup version pins to ASTRO_BASELINE.astro; tailwind install references manifest template versions.

Verified against astro@7.3.3 published package (npm pack, /tmp scratch, since removed):
- Stable CSP key is security.csp (boolean | {algorithm, directives: string[], styleDirective, scriptDirective}), stable since 6.0.0 per config.d.ts; experimental object in 7.3.3 has no csp key (clientPrerender, contentIntellisense, chromeDevtoolsWorkspace, incrementalBuild, svgOptimizer, collectionStorage only).
- astro/zod is exported (package.json exports ./zod -> ./dist/zod.js) and exports z (zod/v4 namespace): dist/zod.d.ts shows export * from 'zod/v4'; export { mod as z }.

Tests run:
- node import of kit/astro-baseline.mjs prints all 10 exact values; node require of kit/pattern-package.json confirms valid JSON, scripts, deps, devDeps, engines.
- grep checks: no experimental/csp, node-version 20, src/content/config.ts, or combined defineCollection+z leftovers in touched files.
- AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity: 17 pass, 0 fail.
- AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run contracts:verify: contracts: ok (only pre-existing warnings in unrelated test-audit-backlink-portfolio skill).

Known limitations: none known.

Unverified criteria: none.
