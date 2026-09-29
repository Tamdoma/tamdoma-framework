# Plan: kit-canonical-helper

Direct synthesis. Debate off. Brief plus locked design plus live surfaces only.

## Decisions

- D1: New file `.claude/skills/dev-build-astro/kit/pattern-page-url.ts` exports `pageUrl`. Consumer path `src/scripts/page-url.ts`. Pure function, no dependencies.
- D2: Exact signature, positional, all four required: `pageUrl(pathname: string, site: string | URL, base: string, isBuild: boolean): string`. Callers pass `Astro.url.pathname`, `Astro.site`, `import.meta.env.BASE_URL`, `import.meta.env.PROD`. Implementation report names this signature verbatim.
- D3: Strip exactly one terminal `.html` (lowercase, case-sensitive) only when `isBuild` is true. When false, return path unchanged even if it ends in `.html` (dev `.html` route keeps it). When true but no `.html` suffix, return unchanged (dev-clean path).
- D4: Root mapping: `/index.html` with base `/` becomes `/`. `<base>/index.html` with matching non-root base becomes `<base>/` (trailing slash kept for base root). Every other `*/index.html` strips to `*/index` with no collapse to parent. This resolves both collision pairs: `/docs/index.html` plus base `/docs` is base root, plus base `/` is `/docs/index`.
- D5: Base normalize: ensure leading `/`, strip trailing `/` except root, empty becomes `/`. Pathname is assumed to already carry base (Astro guarantee). Join with `new URL(clean, site)` so the absolute clean path discards any site path and base appears once. Never string-concat site plus base plus path.
- D6: Drop query and hash by splitting pathname at `?` and `#` before any other step. Preserve encoding and case: no decode, no lowercase. `URL.href` output keeps them.
- D7: Site required. Empty or undefined throws `PAGE_URL_SITE_MISSING`. Accepts string or URL, stringified then used as URL base. No fallback.
- D8: Emitter contract, identical in all three emitters: `canonicalUrl` prop defaults to `pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)`; a supplied `canonicalUrl` is used as given with no emitter-side validation. Indexable page emits exactly one `<link rel="canonical">`, one `<meta property="og:url">`, one `<meta name="twitter:url">`, all equal. `noIndex` true emits `<meta name="robots" content="noindex">` and none of the three. No emitter reads `Astro.url.href` for these tags.
- D9: `twitter:url` uses `name=` in all three emitters, matching the kit layout's existing `twitter:*` convention. The SEO example's new `twitter:url` line uses `name=`; other `twitter:*` lines in that example stay untouched.
- D10: Copy contract: the build copies `kit/pattern-page-url.ts` byte-unchanged to `<output>/src/scripts/page-url.ts`. The fixture copy at `test/mpa-navigation/src/scripts/page-url.ts` is the reference byte-equal copy, verified with `cmp`.
- D11: Helper unit tests live at `kit/pattern-page-url.test.ts`, run by direct `bun test` on that path. No new `package.json` script. The runner head-check lives in `test/mpa-navigation/run.js` after `astro build`, reads `dist/` files directly, and runs before Playwright so a tag defect fails fast.
- D12: Doc scope is four files only: `kit/README.md`, `kit/quickref.md`, `subroutines/phases/whole-skill-default.md`, `libraries/seo-structured-data.md` (example plus Indexability Coupling prose). Do not touch `scripts/verify-sitemap.js`, `scripts/verify-404.js`, `verification-gates.json`, `subroutines/phases/verification-gates.md`, `migrate-to-baseline.js`, or already-built client sites. No `build.format` change.

## Read-first

- `docs/reference-index.md`
- `.claude/skills/AREA.md`
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`
- `.claude/skills/dev-build-astro/test/mpa-navigation/astro.config.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`
- `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs`
- `.claude/skills/dev-build-astro/kit/README.md`
- `.claude/skills/dev-build-astro/kit/quickref.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `learnings/LESSONS.md`

## Interfaces

- `pageUrl(pathname, site, base, isBuild): string` per D2. Throws `PAGE_URL_SITE_MISSING` on empty site. Returns absolute URL string with `URL.href` semantics.
- Kit layout frontmatter: `import { pageUrl } from '../scripts/page-url.js'` (path adjusted to consumer layout depth), default `canonicalUrl = pageUrl(Astro.url.pathname, Astro.site, import.meta.env.BASE_URL, import.meta.env.PROD)`, existing `canonicalUrl?`, `noIndex?` props kept.
- Fixture layout: same import against `../scripts/page-url.js`, same defaults.
- SEO example: `SEO.astro` gains `noIndex?: boolean` prop, imports `pageUrl` from the consumer path, same default and suppression.
- Copy: `kit/pattern-page-url.ts` to `src/scripts/page-url.ts` byte-unchanged.
- Tags: `<link rel="canonical" href={resolved}>`, `<meta property="og:url" content={resolved}>`, `<meta name="twitter:url" content={resolved}>`, each guarded by `!noIndex`.

## Acceptance criteria

- AC1 (brief C1): helper tests use hand-written expected strings, never helper output, and cover root `/index.html` to base root, `/about.html` to `/about`, nested `/services/x.html`, nested `/x/index.html` to `/x/index`, configured base kept once, encoded and mixed-case segments unchanged, query and hash dropped, already-clean path unchanged, plus paired cases `/docs/index.html` with base `/docs` versus base `/` and dev `.html` route (`isBuild` false, kept) versus same path as build output (`isBuild` true, stripped).
- AC2 (brief C2): kit layout, SEO example, and fixture layout each import `pageUrl`; none reads `Astro.url.href` for these tags.
- AC3 (brief C3): on an indexable page each emitter outputs exactly one canonical, og:url, twitter:url with the same value; with `noIndex` true it outputs robots noindex and none of the three; SEO example gains `noIndex` prop; supplied `canonicalUrl` used as given.
- AC4 (brief C4): `kit/README.md` and `subroutines/phases/whole-skill-default.md` tell the build to copy the helper byte-unchanged to its consumer path.
- AC5 (brief C5): `bun run test:mpa-navigation` builds the fixture; the runner reads built `dist/index.html` and `dist/about.html` and asserts the three tags equal hand-written expected URLs, reads `dist/404.html` and asserts none of the three tags; implementation report records the Playwright trace path.
- AC6 (brief C6): `bun run test:site-url`, `bun run test:sitemap-finalizer`, and `bun run lint` exit 0.

## File checklist, ordered

1. `.claude/skills/dev-build-astro/kit/pattern-page-url.ts` (new): implement D1-D7. Covers AC1 logic.
2. `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` (new): frozen hand-written cases per AC1, paired collision cases included. Covers AC1.
3. `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/page-url.ts` (new): byte copy of file 1, verified with `cmp`. Covers AC2 copy reference.
4. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`: import helper, default `canonicalUrl` from `pageUrl`, add `name="twitter:url"`, keep `!noIndex` guard on all three. Covers AC2, AC3.
5. `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`: same contract as file 4 against fixture copy. Covers AC2, AC3.
6. `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`: example gains `noIndex` prop, imports helper, defaults `canonicalURL` from `pageUrl`, guards all three tags, `twitter:url` uses `name=`; Indexability Coupling prose updated from "canonical link and `og:url` meta" to all three tags. Covers AC2, AC3.
7. `.claude/skills/dev-build-astro/kit/README.md`: new `page-url.ts` section mirroring the `site-url.cjs` copy wording, byte-unchanged to `./src/scripts/page-url.ts`. Covers AC4.
8. `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: Phase 2 Setup copies the helper byte-unchanged and Phase 8 Layouts loads it from the layout template. Covers AC4.
9. `.claude/skills/dev-build-astro/kit/quickref.md`: one copy bullet for `page-url.ts` alongside the existing asset-URL rule. Covers D12.
10. `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`: after build, assert hand-written triple-tag URLs on `dist/index.html` and `dist/about.html` and zero of the three on `dist/404.html`. Covers AC5.

## Docs affected

- `.claude/skills/dev-build-astro/kit/README.md`: add page-url copy section. Agent doc.
- `.claude/skills/dev-build-astro/kit/quickref.md`: add page-url copy bullet. Agent doc.
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: add Setup copy step and Layouts load line. Agent doc.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`: update SEO example contract and Indexability Coupling suppression sentence. Agent doc.
- No separate human-facing doc is affected; the four agent docs above are the full list.

## Verification

- `bun test ./.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts`: all frozen cases pass, paired collisions included.
- `cmp .claude/skills/dev-build-astro/kit/pattern-page-url.ts .claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/page-url.ts`: byte-equal.
- `grep -rn "Astro.url.href" .claude/skills/dev-build-astro/kit/pattern-layout-template.astro .claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro .claude/skills/dev-build-astro/libraries/seo-structured-data.md`: empty for the three tag defaults.
- `grep -rn 'twitter:url' .claude/skills/dev-build-astro/kit/pattern-layout-template.astro .claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro .claude/skills/dev-build-astro/libraries/seo-structured-data.md`: one `name="twitter:url"` each.
- `bun run test:mpa-navigation`: build passes, head-check asserts index plus about triples and 404 zero-tag, Playwright chromium passes with trace on; record trace path from `test-results/**/trace.zip` in the implementation report.
- `bun run test:site-url && bun run test:sitemap-finalizer && bun run lint`: all exit 0.
- Concrete scenario: fixture `SITE=http://localhost` build emits `dist/about.html` head with canonical, og:url, twitter:url all `http://localhost/about` and `dist/404.html` with robots noindex and none of the three.

## Open limitation

The helper trusts its inputs: a wrong `base` or `isBuild` reintroduces the `/docs/index.html` and dev-`.html` ambiguities by construction, and nested `/x/index.html` stays `/x/index` rather than collapsing to `/x`. Already-built client sites keep stale layouts until their next workflow build moves them onto the helper per the existing-sites decision.

## Dependencies

None. No execution ordering. Sibling `canonical-gates` owns the verifiers and is not touched here.

## Credentials

None. Brief names no credentials and design names no variables. No `.env` check applies.

## Implementation notes (2026-09-29)

- N1 refines D8/Interfaces: the helper import specifier in `.astro` frontmatter is extensionless (`../scripts/page-url`), not the `.js`-suffixed example in Interfaces. Reason: the one live consumer-TS-import precedent (`subroutines/phases/page-assembly.md:273`) is extensionless (`../../utils/section-content`), and no `.astro` file in the repo imports `.ts` with an extension. The kit template and fixture layout both sit at `src/layouts/` with the helper at `src/scripts/`, so `../scripts/page-url` holds for both; the SEO example (`src/components/SEO.astro`) shares the same depth. U2 verifies with fixture `astro check`; a resolution failure returns as mismatch with evidence, not a unilateral switch.

## Repair notes (check.fix round 1, 2026-09-29)

- R1 (Fix F1 from review-B): `subroutines/finalize/page-assembly-finalize.md` lines 122, 185, 300 repeat the pre-leaf suppression claim (canonical plus `og:url` only). The diff made them stale; update all three to name all three suppressed tags, mirroring the `seo-structured-data.md:256` wording. Extends the D12 doc list with this fifth agent doc. Verified by repo-wide grep for the suppression claim.
- Nits disposition, no repair: review-B N1 (font-delivery merge awareness, merge-time note only), review-B N2 (info-level `useTemplate`, exit 0, optional), review-A N1 (input trims, harmless tolerance, kept), review-A N2 (trace path; the report path is the lane-relative path from B's own green lane run and exists in the lane worktree, not the removed `-u4` worktree).
