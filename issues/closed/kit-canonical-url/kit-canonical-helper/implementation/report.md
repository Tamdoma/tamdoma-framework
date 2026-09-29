# Implementation report: kit-canonical-helper

## Signature (design requires it named verbatim)

```ts
pageUrl(pathname: string, site: string | URL, base: string, isBuild: boolean): string
```

Callers pass `Astro.url.pathname`, `Astro.site`, `import.meta.env.BASE_URL`, `import.meta.env.PROD`. Import specifier is extensionless `../scripts/page-url` per plan note N1.

## Base and head

- Base: `67f9c6f64ecdaa0ff577e7197f82fee6f063df53`
- Head: `49512dfae3830fa64af492f4f2bf0d68931a8739`
- Commits: U1 helper plus tests plus fixture copy (`5be9007dc`), U2 emitters onto helper (`289ea1d4c`), U3 copy instructions in docs (`0bdd5c354`), B README wording fix (`1ca2a9ef1`), U4 runner head-tag check (`e3ca43705`).

## Changed files and reasons

- `.claude/skills/dev-build-astro/kit/pattern-page-url.ts` (new): `pageUrl` per D1-D7. Throws `PAGE_URL_SITE_MISSING` on empty site.
- `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` (new): 15 frozen hand-written rows plus the throw case; all expectations are literals.
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/scripts/page-url.ts` (new): byte copy of the kit file (`cmp` clean).
- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`: extensionless import, `canonicalUrl` default from `pageUrl`, added `name="twitter:url"` under `!noIndex`.
- `.claude/skills/dev-build-astro/test/mpa-navigation/src/layouts/BaseLayout.astro`: same contract against the fixture copy.
- `.claude/skills/dev-build-astro/libraries/seo-structured-data.md`: example gains `noIndex` prop, `pageUrl` import and default, robots line, `!noIndex` guards on all three tags, `twitter:url` switched to `name=`; Indexability Coupling prose now names all three suppressed tags.
- `.claude/skills/dev-build-astro/kit/README.md`: new `page-url.ts` copy section (B fixed one false clause: no architecture check enforces page-url parity).
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`: Phase 2 copy sentence plus Phase 8 import sentence.
- `.claude/skills/dev-build-astro/kit/quickref.md`: one copy bullet under JavaScript Asset URLs.
- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js`: dependency-free head-tag check after `astro check`, failing with `HEAD_TAGS_MISMATCH:<file>:<detail>`.
- `.claude/skills/dev-build-astro/test/mpa-navigation/font-delivery.json` (new): B-authorized revised-brief exception. Check 21 fails hard on a missing note and the fixture never had one, so `test:mpa-navigation` was red at clean base; fixture uses a system-ui stack only, so the canonical `source: "system"` note is truthful.

## Commands run with results

- `bun test ./.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts`: 16 pass, 0 fail (U1 also showed red before the helper existed).
- `cmp kit/pattern-page-url.ts test/mpa-navigation/src/scripts/page-url.ts`: byte-equal, exit 0.
- `grep -rn "Astro.url.href"` over the three emitters: empty (exit 1).
- `grep -rn 'twitter:url'` over the three emitters: one `name="twitter:url"` each (kit :94, fixture :84, SEO :64) plus the SEO prose sentence.
- `SITE=http://localhost bunx astro check` in the fixture (U2): 0 errors, 0 warnings, 0 hints.
- U4 red: one literal set to `http://localhost/about/`, full run printed 3 `HEAD_TAGS_MISMATCH:about.html` lines and exited 1.
- `bun run test:mpa-navigation` at lane head: exit 0. Head-tag check clean; all 15 gates pass (`composition-coverage` through `mockup-prefix`, including `astro-architecture` and `script-execution`); Playwright chromium green.
- `bun run test:site-url`: `[PASS] site URL architecture fixtures verified`, exit 0.
- `bun run test:sitemap-finalizer`: both `[PASS]` lines, exit 0.
- `bun run hooks:parity`: 17 pass, 0 fail. `bun run contracts:verify`: `contracts: ok` (pre-existing `outputs_written` warnings in unrelated `test-audit-backlink-portfolio` files only).
- `bun run lint`: exit 1, pre-existing. Every finding is in untouched `.claude/hooks/infrastructure/*` files (present at base; lane diff contains none of them). The three touched TS files lint exit 0 with 8 info-level `useTemplate` suggestions only.

## Built-output evidence (concrete scenario)

Fixture built with `SITE=http://localhost`:
- `dist/about.html`: canonical, og:url, twitter:url all `http://localhost/about`.
- `dist/index.html`: all three `http://localhost/`.
- `dist/404.html`: robots noindex present, zero of the three tags.

## Artifact paths

- Playwright trace: `.claude/skills/dev-build-astro/test/mpa-navigation/test-results/mpa-MPA-navigation-native--47a30-us-forms-single-measurement-chromium/trace.zip` (plus 4 form-archetype traces under `test-results/`).
- Worker logs preserved under this folder: `u1-*.log`, `u2-*.log`, `u3-*.log`, `u4-red-run.log`, `u4-green-run.log`, `u4-section7.log`.

## Environment incidents (machine runtime, not repo state)

- Two `test:mpa-navigation` runs failed only on gate `script-execution` with `browser_launch_failed`. Cause: a live orphaned headed chrome (PID 1184903, `about:blank`, 8+ min idle, no gate process attached) holding the shared gate profile's Singleton lock. Killed the orphan, cleared the stale lock files, reran: full green. Same code passed in the U4 worktree before the orphan appeared.

## Known limitations

- The helper trusts its inputs: a wrong `base` or `isBuild` reintroduces the `/docs/index.html` and dev-`.html` ambiguities by construction (plan open limitation, kept).
- Nested `/x/index.html` stays `/x/index` rather than collapsing to `/x` (locked D4).
- The runner tag match is literal-shape and case-sensitive; shapes outside the emitted D8 form would not count (worker-reported, accepted: parser-free by design).
- Already-built client sites keep stale layouts until their next workflow build (existing-sites decision).

## Unverified criteria

- AC6 `bun run lint` exit 0 cannot hold repo-wide: red at base in untouched files (see above). Read per the red-baseline lesson as no new findings in touched files, which holds (exit 0 on all three).
- No other unverified criteria. AC1-AC5 hold with the evidence above.

## Repair round 1 (check.fix)

- Before: `49512dfae3830fa64af492f4f2bf0d68931a8739` (reviewed head). After: `23f6fc56c` (`kit-canonical-helper: F1 stale suppression claims name all three tags`).
- Fixed review-B F1: `page-assembly-finalize.md` lines 122, 185, 300 now name all three suppressed tags. Repair grep returns only the 3 fixed lines plus the already-fixed SEO line. Parity 17/17 and contracts ok rerun at lane after pick. Doc-only repair; no test or code change, full suite not rerun.
- Nits (both reviews) dispositioned in plan repair note R1 with no code change.
