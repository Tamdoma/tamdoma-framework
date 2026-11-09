# Sub-brief 1 — providers-maps-read unit U1: build-providers contract

Worktree: `/home/ivan/.akrogon/worktrees/framework/providers-maps-read-u1`

## 1. Goal

Implement plan decisions D1, D2, D3(build side), D5, D8 of `plan.md` in the leaf folder (read it). `build-providers.ts` gains a `maps_read` record contract with two named halts, propagates the record into the dossier, and gains a read-only `--check` mode driving the step-2 preflight.

## 2. Acceptance criteria

AC1. `provider-observations.schema.json` describes `maps_read`: `{url: string minLength 1, observed_at: date, outcome: enum ['profile','no_listing']}`, `additionalProperties:false`, on each observation as an optional-or-null field (`anyOf: [$ref, {type:'null'}]`).
AC2. `buildProviders` halts `PROVIDER_MAPS_READ_MISSING` when a review-city observation (`target_city` in the config's `review_or_comparison` cities) has `maps_read` absent or null; runs after `assertGbpValid`, before any ranking.
AC3. `buildProviders` halts `PROVIDER_MAPS_READ_INVALID` when the record contradicts its outcome. `profile` requires: `maps_read.url` not `gbpUrlInvalid`, `google_business_profile.value === url`, `gbp.source_url === url`, every non-null of `google_rating`/`google_review_count`/`google_business_profile` `source_url === url`, `google_review_count` non-null, `google_rating` non-null unless count is 0. `no_listing` requires all three `google_*` fields null. Detail names provider, city, and the offending field (`<provider>: <field> <reason>` shape acceptable).
AC4. `maps_read` is copied verbatim onto dossier providers; `providers.schema.json` accepts it as optional-or-null (same def shape). `validateProviders` enforces the same outcome-consistency per dossier provider when `maps_read` is present (absent = legacy dossier, unchanged behavior).
AC5. `--check` CLI mode: flags `--check --network-config --output-dir [--observations <path>, default <output-dir>/provider-observations.json] [--min-providers N] [--operator-ranking <path>, default <output-dir>/operator-ranking.json when present]`. Never writes `providers.json`. Exits: `0` stdout `OK providers.json` when file bytes equal `stableJsonForHash(buildProviders(...))`; `3` stdout `MISSING provider-observations.json` (file absent) or `MISSING maps_read <n>` (n review-city observations lack the record — computed WITHOUT building, so a recordless file exits 3 even when providers.json is stale); `4` stdout `MISSING providers.json` or `STALE providers.json` (absent, unparseable, or byte-mismatch); `1` verbatim `HALT: <CODE>: <detail>` for any `buildProviders` halt (schema-invalid obs, contradiction, insufficient, unrankable); `2` usage.
AC6. Usage line names `--check`; existing non-check behavior unchanged.
AC7. `providers.schema.json` copy in `arch-differentiate-satellite-anatomy/data/` is NOT yours — sibling unit owns it. You own `arch-discover-providers/schemas/providers.schema.json` only.

## 3. Read-first

- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — whole file; copy `assertGbpValid`, `HaltError`, `parseArgs`, `main` patterns.
- `.claude/skills/arch-discover-providers/schemas/provider-observations.schema.json` and `schemas/providers.schema.json`.
- `.claude/skills/arch-discover-providers/test/build-providers.test.ts` — the committed test expectations (`maps_read contract`, `--check`, GBP describes) you must turn green.
- `.claude/skills/arch-discover-providers/test/fixtures/*.json` — the read records your contract must accept.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

- `provider-observations.schema.json`: new `$defs/mapsRead`, optional on `observation`.
- `build-providers.ts`: `MapsRead` type; `Provider.maps_read?: MapsRead | null`; `Observation` inherits; `assertMapsReads(observations, reviewCities)` after `assertGbpValid` in `buildProviders`; dossier `providers` carry `maps_read` (change the `{target_city: _t, ...provider}` destructure to keep it); `validateProviders` outcome-consistency for present records; `--check` mode in `parseArgs`/`main` (parse keeps `--observations` optional only under `--check`); usage text updated.
- Owned paths: `build-providers.ts`, the two schemas above. No other file.
- Shared resource: none. Depends: nothing unlanded (test commit is on the branch).

## 5. Do-not

- Do not touch `build-pools.ts`, `generate-sitemap.ts`, SKILL.md, any `.md`, any test or fixture, `arch-differentiate-satellite-anatomy/data/providers.schema.json` (sibling unit owns it — it carries the identical provider def, so keep your schema diff mechanically parallel).
- Do not add the check to `build-pools.ts`; D4 decided a separate `--check` on `build-providers.ts`.
- Do not write tests; the planned tests are committed. A test that is wrong or stays red after your code is correct is a mismatch — return it, never fix the test.
- Do not invent extra halt clauses beyond AC2/AC3 (e.g., no read-vs-rating value checks).
- A wrong assumption about scale or an interface is a mismatch, not a redesign.
- Restated: these exclusions exist to keep the diff to the contract; exceptions require a revised brief from A, otherwise return a mismatch with evidence.

## 6. Ordered steps

1. Read the script + schemas + the committed tests.
2. Schema: add `mapsRead` def + optional field on `observation` (AC1) and on dossier `provider` (AC4).
3. Script: types, `assertMapsReads`, call after `assertGbpValid`, dossier propagation, `validateProviders` consistency (AC2-4).
4. `--check` mode (AC5-6): parse flag, skip `--observations` requirement under `--check`, read obs file (absent → exit 3 `MISSING provider-observations.json`), schema-validate it (halt 1 via HaltError), count recordless review-city observations (exit 3 `MISSING maps_read <n>`), else build to `file` inside try (HaltError → existing 1 path), compare `stableJsonForHash(file)` to `providers.json` bytes (absent/unparseable/mismatch → exit 4 `MISSING`/`STALE providers.json`; equal → 0 `OK providers.json`).
5. Run the targeted tests (§7); fix only product-side causes.

Advisory size: 3 files, ≤ 20 turns.

## 7. Commands

- `akrogon run-check --name u1-tests -- bun test --isolate ./.claude/skills/arch-discover-providers/test/build-providers.test.ts` (must end green; cite its `check u1-tests:` line)
- Optional narrower loop: `bun test --isolate ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t 'maps_read contract|build-providers --check|provider-observations.schema'`
- Typecheck your file: `bun x tsc --noEmit --strict --skipLibCheck --moduleResolution bundler --types bun .claude/skills/arch-discover-providers/scripts/build-providers.ts` — run via `akrogon run-check --name u1-tsc` if you keep output.

## 8. Done-when, evidence and report

All ACs green per §7 with cited `check` lines; commit on the worktree HEAD. Commit message `feat(providers-maps-read): maps read contract and preflight check on build-providers` (no Test-Change trailer: you change no test files).

Report ends with:
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
