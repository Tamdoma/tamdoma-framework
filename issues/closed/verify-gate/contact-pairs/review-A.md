# Review A: contact-pairs

Base: 23fe386316be7f45e4d79e3eb171c936653a109c
Reviewed head: c9aee2f54 (branch `contact-pairs`, 6 commits)

## Diff summary

- `satellite-vocabulary.ts`: +5 `CONTACT_FIELD_PROFILES` (callback, compact, service, review, commercial) → `contactPairs()` = 16; field-id sets pairwise distinct (verified by test + inspection).
- `package-pool-size.test.ts` (new): max schema `package.size` ≤ pair pool (16) and ≤ identity pool (20); negatives exercise the same predicate on shrunken inputs.
- `contact-page-e2e.test.ts` + `.fixtures.ts`: `peerCities`→12, `buildConfig` stamps `package.size` (schema-valid for 15/17 sites), `buildPreHaltInputs` (real providers + recorded citations), 9-site exhaustion test → 17>16, new 15-site distinct-pairs test.
- `render-page.test.ts`: `contact field profiles` describe — all 5 new profiles × 2 layouts render every declared `id="contact-*"`/`for="contact-*"` and `required` flags; pairwise field-set distinctness.
- `site-nav-e2e-run.ts` + `.test.ts` + `extra-sites.json`: fixture network 6→10 sites (9 affected + peer site-7), `package.size=10`, `site_type_distribution` actual counts, N=10 `EXPECTED_MIX` (verified against `planChrome` seat math: static 2, pinned/pinned-bar 4/4, menus 4/3/3), `plan.contact_pairs_distinct` check, `layout_variance_seed_offset=175`, `neg.chrome_mix` 7 sheet peers > quota 3, all counts and comments updated.
- `render-sites.ts`, `modules.json`, `renderers/1.6.3/`, `renderer-expectations/1.6.3.json`: renderer bump + re-freeze. Necessary and correct — the frozen bundle embeds its own vocabulary snapshot (independently confirmed: the old 1.6.2 bundle would halt `CONTACT_PAIR_INVALID` on new-profile draws). Same pattern as the 1.5.0 contact-page bump (86d495086); old bundles retained.

## Verification evidence

- `bun test ./.claude/skills/dev-render-satellite/test/` — 143 pass / 0 fail / 1905 expects, 398s. Includes site-nav e2e on the 10-site network (409 checks, all_pass) and all new tests.
- `bun run test:satellite-vocabulary-enums` — `ENUM_CHECK PASS files=20 enums=76` (profile/layout fields are free-form strings; no enum registration needed, matching plan D9).
- `bun run contracts:verify` — `contracts: ok`.
- `bun run hooks:parity` — 17 pass / 0 fail.
- `bun record-expectations.ts` — all 4 frozen versions reproduce, "current source reproduces frozen 1.6.3".
- `EXPECTED_MIX` re-derived by running real `planChrome` at N=10 with peer site-7 static+sheet: matches the committed table exactly.
- `EXPECTED_MIX`/quota comments consistent with chrome-plan.ts lines 85-96 (static = min(max(1,round(10/5)), floor(9/2)) = 2; menus floor(10/3)=3 +1/+1 remainder → 4/3/3).
- No AREA.md in the diff; no doc claims stale — SKILL.md/runbook/docs contain no contact-pair or fixture-size claims (grepped). Test-Change trailers present on c9aee2f54 for every changed test file.

## Criteria mapping

1. 15-site plan → 15 distinct pairs; pool-one-smaller (17 > 16) halts `CONTACT_PAIRS_EXHAUSTED` — test added and green.
2. Size-fits test fails on shrunken inputs, passes on shipped data — added and green.
3. Each new profile renders its fields — added and green.
4. `test:render-satellite` green at 10 sites; `test:satellite-vocabulary-enums` green — verified.
5. `contracts:verify` + `hooks:parity` — verified.

## Judged concerns

- The `site_type_distribution` rewrite and the explicit `HEADER_VARIANT_MAP` are honest fixture mechanics: local_qa sites draw ≥5 nav roots that cannot fit shared-row variants; all three variants still covered (`nav.variants` check intact). Not a weakening.
- `buildPreHaltInputs` for the 17-site case skips build-pools because `local_qa` tops at 12 persona cells — a 17-site all-QA config is unprovisionable anyway; the test proves the halt precedes persona/pool consumption, which is the criterion's point.
- `package-pool-size` negative tests exercise the same predicate as the positive (shallow), but the positive is the shipped-data check the criterion requires. Nit-grade, not a gap.

## Verdict

**ready** — all 5 done-criteria verified on the reviewed head; no Fixes, no Nits worth recording beyond the predicate shallowness noted.
