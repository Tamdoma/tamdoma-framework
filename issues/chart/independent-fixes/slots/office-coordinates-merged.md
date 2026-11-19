# Merged notes: office-coordinates (#716)

Blind notes = the opening maps. Merged by A 2026-11-19. Lock: "Coordinates are filled automatically, with no operator step."

## Facts

- `parseListing` drops latitude/longitude; `office_type` is `sab` when the listing address is null (`build-gbp-profiles.ts`) (all).
- Saved Buffalo responses and committed `integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-*.json`: both PLB listings and the SAB listing carry coordinates; the SAB's are Google's hidden-area placeholder (all).
- `parseOffice` in `business-facts.ts` is the shared shape parser (B, D).
- Planner templates carry `geo` with `[LAT]`/`[LONG]`, the compact set lists `geo` for all pages including SAB (B, D). Build token-source table maps `[LAT]`/`[LONG]` to business-data discovery (`dev-build-astro/libraries/schema-graph-rendering.md`), and the injector resolves tokens from `facts.json` (`_shared/scripts/inject-schema-facts.ts`) (A).
- Recordings: `.claude/hooks/tests/fixtures/schema-spine/recordings/producer-local/` is one real planner run; its README re-record trigger includes "a planning subroutine" and "the family plan inputs" (A). Any planner text change or family `business/` input change needs a paid re-record under a leaf grant (C, A). Grant approval is operator-only.
- Google: `geo` is recommended, not required, for LocalBusiness (C, `schema-value-rules.yaml:198-201`).

## Q1 Field

- O1 Required nullable `coordinates: {latitude, longitude} | null` (B, D) / `geo: ... | null` (C) on every office; `parseOffice` requires the key so an old file fails loud naming the build rerun from saved responses (B, C, D). Pair as one value, a half pair cannot exist (C, D). Range-checked at parse (C, D).
- O2 `geo` only on PLB, optional (A's first pick): cannot tell an old file from a valid SAB (C). A withdraws.
- O3 `locations/<office>/info.md` or the page plan (B rejects): prose or a second home.

## Q2 SAB and missing PLB coordinates

- SAB always null in the same expression that derives the type; `parseOffice` refuses non-null on a SAB (all).
- PLB listing without coordinates: null, schema omits `geo` (A, B, C); halt naming office and file (D). The lock says filled automatically with no operator step; a halt would leave a step only the operator can take (A, C).

## Q3 How schema planning reads it

- The planner reads `coordinates` from `facts/gbp-profiles.yaml`, writes values, omits `geo` when null; SAB template examples and the compact table change (B, C, D). Changes planner text, so producer-local is re-recorded (and the worker stage if its inputs change) under a leaf grant.

## Pitfalls

- Publishing the SAB placeholder: producer null plus parser refusal (all).
- Old-shape file silently producing tokens: required key fails loud (B, C, D).
- YAML float noise (D): not material, the noisy value is the SAB one, which becomes null.
- Buffalo `locations/sanborn-ny/info.md` street address the listing hides (B R12): outside #716, recorded only.

## Proof

Script: builder on the three committed responses (PLB values carried, SAB null), parser refuses missing key and non-null SAB, range check. Planner and build reading: one paid re-record of schema-spine producer-local (and worker if needed) under a leaf grant, never hand-patched.

## Differences

Field name (`coordinates` B, D vs `geo` C). PLB missing: null (A, B, C) vs halt (D).
