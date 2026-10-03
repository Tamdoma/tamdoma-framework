# Brief U7R: fixture and adapter repair

## 1. Goal

Fix four U7 defects plus the U2 adapter contract gap they exposed, and prove the fixture boots with content. Plan notes R1, R2; acceptance AC4/AC5/AC7 prerequisites. Prerequisite: U7 landed (read it from the checkout).

## 2. Numbered acceptance criteria

- U7R.1: `kit/emdash/adapters.ts` translates snake_case keys to camelCase on output in `blockToSectionProps` and `heroFromEntry` (`cta_text` to `ctaText`, `cta_href` to `ctaHref`, `media_path` to `mediaPath`; `_alt` folding happens before translation; `heroFromEntry` reads `entry.data` by both spellings). `adapters.test.ts` goldens pin translated output. Fixture `Hero.astro`/`Cta.astro` take camelCase-only props; `ClientGallery.astro` reads `mediaPath` with the folded `alt`.
- U7R.2: Fixture `Hero.astro` renders `<EmDashImage image={...} alt={...} sizes={...} priority />` (the current `src={media}` prop does not exist on the pattern component, so the hero image is silently empty).
- U7R.3: The offer route is parametric `src/pages/[offer_slug].astro` using `Astro.params.offer_slug` through `toSchemaSlug` into `entryIds.offers` (404 when unmapped); the static `src/pages/spring-sale.astro` is deleted. A static `src/pages/about.astro` (entry-pattern copy) serves `page:about` at `/about`. Both set every cache hint in frontmatter. Fixture config `routeRules` covers every fixture route.
- U7R.4: `pages` and `spring_sale` are routable with `urlPattern: "/{slug}"` in all three seed files; the offer entry gains `slug: "spring-sale"`; `static-routes.json` is exactly `{ "routes": ["/spring-sale/v/alt"] }`. Fallback: if seed-apply or the boot smoke rejects routable, revert these flags plus static `["/", "/spring-sale", "/spring-sale/v/alt"]` and report the exact error instead.
- U7R.5: `fixture.test.ts` asserts `seed/seed.json` deep-equals `seed-fill.json`.
- U7R.6: Boot smoke passes: install site deps from the lockfile, start via the kit `startLocalEmDash` (or equivalent `astro dev` with the local wrangler config when the kit import needs the e2e harness), fill through `GET /_emdash/api/setup/dev-bypass?token=1`, and record HTTP statuses for `/`, `/about`, `/spring-sale`, `/spring-sale/v/alt`, `/sitemap.xml` (all 200) plus the sitemap containing `/`, `/about`, `/spring-sale`, `/locations/north-town` and no `/home`. If an `entry-ids.json` value does not resolve, read the actual IDs from the API and update the JSON (data fix, allowed). Paste statuses and the curl/fetch transcript excerpt.
- U7R.7: Both checkers exit 0 on `site/` and the full unit suite (`bun test ./test/emdash-kit/`) is green.

## 3. Read-first list

- `plan.md` notes R1, R2 (leaf folder, read-only reference)
- Landed: `kit/emdash/adapters.ts`, `test/emdash-kit/adapters.test.ts`, `test/emdash-kit/site/src/components/blocks/{Hero,Cta,ClientGallery}.astro`, `site/src/pages/spring-sale.astro`, `site/src/emdash/static-routes.json`, `site/seed-{setup,fill}.json`, `site/seed/seed.json`
- Verified facts: `buildSitemapUrls` maps `data.id === homeId` to `/` before the resolver and does not dedupe; the resolver drops slugless entries (null); `getSiteSetting` keys `title`/`seo` are valid; `SiteSettings` has `title: string`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: `kit/emdash/adapters.ts`, `test/emdash-kit/adapters.test.ts`, fixture `src/components/blocks/{Hero,Cta,ClientGallery}.astro`, fixture `src/pages/[offer_slug].astro` (new) with `src/pages/spring-sale.astro` deleted, fixture `src/pages/about.astro` (new), fixture `astro.config.mjs` routeRules only, fixture `src/emdash/static-routes.json`, the three seed files (flags/slug only unless the fallback triggers), `src/emdash/entry-ids.json` (only if U7R.6 proves a value unresolvable), `test/emdash-kit/fixture.test.ts` (one assertion). Prerequisite landed: U7.

Translation rule: `key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())` applied to output keys only, after `_alt` folding; `_type`/`_key` still dropped. Record the final URL list and entry IDs in the report (U8 consumes).

## 5. Do-not, reasons and exceptions

- Do not change any other adapter function: menu/chrome/sitemap shapes are proven. Exception: none.
- Do not weaken a checker or test to green: each pins a probe-recorded failure. Exception: a mismatch with the failing output.
- Do not invent new fixture routes beyond about plus the parametric offer: scope is fixed. Exception: none.
- Do not commit `node_modules/`, `.emdash/`, or evidence files. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: adapters except translation untouched; no weakened checks; no extra routes; no runtime artifacts committed; mismatches come back to A.

## 6. Ordered steps

1. Implement the translation plus golden updates (U7R.1), run the adapters suite green. (~12 files, under 44 turns.)
2. Simplify the three block components and fix the Hero image call (U7R.1-U7R.2).
3. Rewrite the offer route parametric, add about.astro, extend routeRules (U7R.3).
4. Edit seeds plus static-routes (U7R.4), add the dup assertion (U7R.5), run both checkers plus the unit suite (U7R.7).
5. Run the boot smoke (U7R.6); on routable rejection apply the R2 fallback and re-smoke; then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/` plus the three checker invocations. Do not run the full suite.

## 8. Done-when, evidence and report

Done when U7R.1-U7R.7 hold with pasted results (statuses, sitemap excerpt, checker exits, suite totals). Record the final URL list, entry IDs, and any boot-smoke value U8 must know.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
