# Sub-brief 2 — providers-maps-read unit U2: sitemap reader

Worktree: `/home/ivan/.akrogon/worktrees/framework/providers-maps-read-u2`

## 1. Goal

Implement plan decision D3 (reader side) in `plan.md` (read it): `generate-sitemap.ts`'s `loadProviderOrder` must draw only providers whose Maps read marks them drawable, and its providers schema copy must accept the new record.

## 2. Acceptance criteria

AC1. `arch-differentiate-satellite-anatomy/data/providers.schema.json` accepts optional-or-null `maps_read` `{url: string minLength 1, observed_at: date, outcome: enum ['profile','no_listing']}` with `additionalProperties:false` on each provider — mirror the sibling def the U1 worker adds to `arch-discover-providers/schemas/providers.schema.json` (it is not in your worktree yet; write it from this spec, not by copying a file that does not exist).
AC2. `loadProviderOrder`'s drawable order = `order` minus providers with `maps_read.outcome === 'no_listing'`. `provider_review` pages and `topn_list.providers` use that filtered order (they already consume `providerOrder`; keep `order`/`providers`/`evidence` unmodified).
AC3. The criterion null check accepts `google_rating === null` (criterion `google_rating`) or `google_review_count === null` (criterion `google_review_count`) only when `maps_read.outcome === 'no_listing'` OR the other count field is present with `value === 0` (a profile read recording zero reviews). A provider with absent/null `maps_read` keeps today's strict refusal (`PROVIDERS_SCHEMA_INVALID` with the existing reason strings) — the fixture's no-record dossier test asserts this stays.
AC4. Extend the `ProvidersFile`/`Provider` types in `generate-sitemap.ts` minimally (`maps_read` optional) to type the new check. No other behavior change: permutation, evidence-sort, pool-size, slug-collision checks untouched. The exclusion filter applies to `order` names via the `providers` array's records.
AC5. Evidence-versus-provider checks: the existing "exactly one finite-number entry per provider name" invariant stays over ALL providers EXCEPT `no_listing` ones (they carry no evidence entry). A non-`no_listing` provider missing evidence still throws `PROVIDERS_SCHEMA_INVALID`. Adjust the check minimally; a `no_listing` provider WITH an evidence entry should also throw (contradicting record).

## 3. Read-first

- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` `loadProviderOrder` (~L430) and `buildPages` (~L531) and the `ProvidersFile` type (~L133).
- `.claude/skills/arch-differentiate-satellite-anatomy/data/providers.schema.json`.
- `.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts` — the committed tests you must turn green; `test/fixtures/providers.json` for the no-record fixture.
- `.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` `validateProviderPipeline` — existing behavior to keep.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- `data/providers.schema.json`: optional-or-null `maps_read` on `provider` (identical shape to AC1 above; the dossier writer in `arch-discover-providers` emits `{url, observed_at, outcome}`).
- `generate-sitemap.ts`: `maps_read` on the provider type; drawable-order filter in `loadProviderOrder` (AC2); null-criterion exemption per AC3; evidence invariant per AC5.
- Owned paths: those two files only.
- Shared resource: none. Depends: nothing unlanded (tests committed on the branch).

## 5. Do-not

- Do not touch `build-providers.ts`, `build-pools.ts`, SKILL.md, `.md` docs, tests, or fixtures; the sibling unit owns `arch-discover-providers/schemas/providers.schema.json`.
- Do not remove the absent-record strict refusal — it is the security check that keeps pre-record dossiers (unread nulls) out of draws (AC3).
- Do not write or edit tests; a red planned test with correct code is a mismatch — return it.
- Do not change `provider_review` count ranges or draw math; only the name set changes.
- Restated: exclusions keep the diff to the read outcome; exceptions need a revised brief from A, else return a mismatch with evidence.

## 6. Ordered steps

1. Read `loadProviderOrder`, `buildPages`, `maps-read.test.ts`, `acceptance.test.ts`.
2. Schema: add `maps_read` to the provider def.
3. `loadProviderOrder`: build `drawable = order.filter(name => record(name)?.maps_read?.outcome !== 'no_listing')` (absent/null `maps_read` stays drawable so the strict checks below still apply); apply AC3/AC5 checks; return the drawable slice. Check `requiredCount` against the drawable order.
4. Type `maps_read` in the `ProvidersFile` interfaces.
5. Run §7; fix product-side causes only.

Advisory size: 2 files, ≤ 12 turns.

## 7. Commands

- `akrogon run-check --name u2-tests -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/maps-read.test.ts` (must end green; cite `check u2-tests:` line)
- `akrogon run-check --name u2-acceptance -- bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (must stay green)
- Optional loop: `bun test --isolate ./.claude/skills/arch-differentiate-satellite-anatomy/test/`

## 8. Done-when, evidence and report

ACs green per §7 with cited `check` lines; commit on the worktree HEAD. Message `feat(providers-maps-read): provider draws respect maps read outcomes` (no Test-Change trailer: no test files changed).

Report ends with:
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
