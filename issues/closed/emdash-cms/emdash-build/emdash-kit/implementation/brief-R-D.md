# Brief R-D: routable fixture, sitemap canonical, entry hero, e2e proofs

## 1. Goal

Restore the intended routing model with recorded IDs, exclude canonical-divergent entries from the sitemap, render entry heroes, and prove all of it in the e2e run. Findings B-F2, B-F3, B-F4 (plus visible-content assertions for R-B's repeater blocks). Prerequisite: R-B landed (read its repeater inventory from the checkout).

## 2. Numbered acceptance criteria

- R-D.1: `kit/emdash/pattern-emdash-sitemap-route.ts` (+ identical fixture copy) extends the `_emdash_seo` lookup with `seo_canonical` and drops walked entries whose explicit canonical differs from the rendered URL, compared trailing-slash-insensitively on origin+pathname; self-canonical entries stay. The comparison is a pure `isCanonicalLocal(canonical, origin, path)` in `kit/emdash/sitemap-builder.ts` (+ identical site copy) with unit tests (differs/dropped, self/stays, trailing-slash variants, no canonical/stays).
- R-D.2: All three seed files make `pages` and `spring_sale` routable with `urlPattern: "/{slug}"`; home gains slug `"home"`, the offer entry slug `"spring-sale"`; `static-routes.json` is exactly `{ "routes": ["/spring-sale/v/alt"] }`. Committed `entry-ids.json` holds clearly-marked placeholders for `home` and `offers.spring_sale` (e.g. `"ULID_RECORDED_AFTER_SETUP"`); `site` keeps `site:main`.
- R-D.3: `e2e.spec.ts` `beforeAll` records IDs after fill: read persisted home/offer IDs via the REST API, rewrite `entry-ids.json`, restart the server with the SAME `localId` (stable D1), poll `/` to 200; `afterAll` restores the committed bytes and asserts `git status` shows no modification to the file. Both checkers still exit 0 on `site/`.
- R-D.4: Entry pattern + fixture `about`, `locations/[slug]`, `blog/[slug]` routes compute `heroFromEntry` and pass `hero` to `Sections` (mirroring home); fixture `Hero.astro` renders `<h1>` only when `heading` is present (empty-field entries stay clean).
- R-D.5: E2e proves: noindex on `about` drops `/about` from the sitemap; noindex on home drops `/`; a fresh blog post published with an elsewhere canonical is absent from the sitemap while the plain post stays; `/about` H1 shows the entry heading; home renders both FAQ questions and both gallery images (R-B repeater proof); `/home` returns 404 and never appears in the sitemap. Full suite green (unit + e2e) with traces.

- R-D.6: `site/package.json` declares `marked` at the exact version the committed lockfile hoists (the R-B `site/src/utils/markdown.ts` imports it; transitive reliance is fragile), `site/bun.lock` is regenerated deterministically from that declaration, `fixture.test.ts` expects the new dependency, and the stale `ponytail:` note in `markdown.ts` is removed. Unit suite stays green.

## 3. Read-first list

- `plan.md` notes R6 (R4-reversal + R5a paragraphs), findings B-F2/B-F3/B-F4 (leaf folder, read-only reference)
- Landed: sitemap pattern + copy, `kit/emdash/sitemap-builder.ts`, seeds, `entry-ids.json`, `static-routes.json`, entry pattern + fixture entry routes, fixture `Hero.astro`, `e2e.spec.ts`, R-B's repeater inventory in its report
- Verified facts: seed slugged entries get fresh persisted ULIDs (`apply.ts:1018`); the loader matches slug-or-ID and exposes the persisted ID at `data.id`; `_emdash_seo` carries `seo_canonical`; builder maps `data.id === homeId` to `/` before resolving; no route serves `/home`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

This unit owns: sitemap pattern + copy, `kit/emdash/sitemap-builder.ts` + site copy, `test/emdash-kit/sitemap-builder.test.ts`, the three seed files (collections flags, slugs, content entries only — not R-B's block shapes), `site/src/emdash/entry-ids.json`, `site/src/emdash/static-routes.json`, entry pattern, fixture `about`/`locations/[slug]`/`blog/[slug]` routes, fixture `Hero.astro`, `site/package.json`, `site/bun.lock`, `test/emdash-kit/fixture.test.ts`, `site/src/utils/markdown.ts` (header note only), `test/emdash-kit/e2e.spec.ts` (all under `.claude/skills/dev-build-astro/`). Prerequisite landed: R-B.

`isCanonicalLocal(canonical: string, origin: string, path: string): boolean` — true when the canonical names the rendered URL (trailing-slash-insensitive). Sitemap route drops when an explicit canonical exists and `isCanonicalLocal` is false.

## 5. Do-not, reasons and exceptions

- Do not leave `entry-ids.json` rewritten after a green run: the committed file holds placeholders. Exception: none; restore + assert.
- Do not put CMS URLs back into `static-routes.json`: code routes only. Exception: none.
- Do not weaken any existing e2e assertion to fit the new flow. Exception: a mismatch with the failing output and trace.
- Do not touch other units' files (worker, map/adapters beyond the builder helper, checkers, guide). Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: placeholders committed, IDs recorded per run; statics stay code-only; no weakened assertions; own files only; mismatches come back to A.

## 6. Ordered steps

1. Implement `isCanonicalLocal` + unit tests, wire the canonical drop into both sitemap files (R-D.1). (~14 files, under 52 turns.)
2. Edit seeds, entry-ids placeholders, static-routes (R-D.2); prove both checkers exit 0 and seeds validate.
3. Add hero to entry routes + Hero guard (R-D.4). Declare `marked` + regenerate the lock + update the fixture test (R-D.6).
4. Implement record/restart/restore + all new e2e proofs (R-D.3, R-D.5); full green unit + e2e with traces, then section 7.

## 7. Commands

Run `bun install` at the worktree root first. Resolved changed-test command:

```sh
export AKROGON_BASE=384c2599f50283875587ec62d9128e34dddadc17
bun run hooks:parity && bun run contracts:verify
```

Targeted proof: `bun run test:e2e:emdash-kit` and `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/`. Do not run the full suite.

## 8. Done-when, evidence and report

Done when R-D.1–R-D.5 hold with pasted results (unit totals, e2e totals, sitemap excerpts, checker exits, entry-ids restore proof). Record the trace path and e2e wall time.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
