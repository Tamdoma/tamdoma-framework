# Plan: us-jurisdiction-default

Debate off (`debate: "no"`); synthesized directly from brief and locked design.
Operator fork `regions-empty-meaning.md` taken 2026-09-18: `us` joins the
regions enum as the documented default, `[]` stays fail-closed, the single
jurisdiction check lands at `analyze-requirements` Step 2, and "deny when in
doubt" is conditioned on opt-in regions, Clarity, and ad tags.

## Decisions

- **D1** — `privacy.consent.regions` enum becomes `[eu, us_ca, uk, br, us]`
  with `default: [us]` at `config-schema.yaml:117-123`; the description keeps
  `[]` as consent-required. `us` means a US-only audience with no opt-in
  jurisdiction; `us_ca` stays a valid explicit value. The schema example at
  :231 switches `regions: [us_ca]` to `[us]` so the example teaches the
  default shape.
- **D2** — `analyze-requirements.md` Step 2 (:209-216) is rewritten. Absent
  `regions` (key missing, not `[]`) triggers the jurisdiction check: read the
  Step 0c business signals (`info.md`, `goals/audience.md`,
  `customers/segments.md`, service-area files via
  `_shared/business-data-discovery.md`); US-only evidence sets
  `regions: [us]`, `required: false`; non-US or absent evidence asks the
  blocking jurisdiction question verbatim from Step 0c and halts
  `MISSING_INPUT` unattended per `blocking-input.md`. Explicit `regions: []`
  never reaches the check and stays consent-required. The check runs on both
  entry paths (supplied and derived).
- **D3** — Step 2's `consent_required` gains the two risk conditions:
  `consent_required = required OR regions == [] OR opt-in region OR
  providers.clarity == true OR ad_tags_configured`. A GA4-only `[us]` config
  resolves `mode: none`, `default: granted`; `[us]` with Clarity resolves
  `default: denied` (banner mode). `ad_tags_configured` is best-effort: truthy
  `analytics_requirements.ad_tags` or a truthy `providers` key outside
  `{ga4, gtm, clarity}` — no dedicated ad-tag field exists in the contract.
- **D4** — Step 0c's question text and response map stay verbatim (including
  "California only" -> `[us_ca]`); only the surrounding prose at :155, :158
  is updated to state `[]` fail-closed and `[us]` as the documented default.
  Step 2 reuses the question text verbatim rather than duplicating a variant.
- **D5** — Doc alignment per criterion 1: `contracts.md:383-386` distinguishes
  absent `regions` (Step 2 jurisdiction check) from explicit `[]`
  (consent-required) and names `[us]` the default no-opt-in value; :456 keeps
  deny-for-opt-in-or-unknown. `quickref.md:187` same distinction.
  `consent-patterns.md:12-16` conditions the rule of thumb on opt-in region,
  Clarity, or ad tags and states a confirmed US-only GA4-only config
  (`regions: [us]`) defaults `granted`; :235-238 US-only example uses `[us]`.
  `SKILL.md:224` notes the Step 2 jurisdiction check on both entry paths;
  :381 keeps granted-for-opt-in-or-unknown as Bad.
  `consent-lifecycle.md:112` adds `us` to the regions enumeration; :121-129
  names `[us]` the default no-opt-in value; :190 keeps `[]` consent-required.
  `apply-config.md` consent table (:189-191) names `[us]` the default
  no-opt-in value; example :283 uses `[us]`.
- **D6** — Fixture suite at `.claude/skills/arch-create-analytics-config/test/`:
  `run-fixtures.ts` mirrors the Step 2 rules (and the 0c/0d derivation for
  derived-path cases) over `test/fixtures/consent-jurisdiction/<case>/`
  directories holding `requirements.json`, `signals/*.md`, `attended`,
  `prompt_answer`, `expected.json`. Registered as
  `"test:consent-jurisdiction": "bun .claude/skills/arch-create-analytics-config/test/run-fixtures.ts"`.
  Cases: `supplied-absent-regions-eu-signals` (4a, halt `MISSING_INPUT`),
  `supplied-absent-regions-us-only` (4b, `[us]`/required false/none/granted),
  `supplied-absent-regions-attended-optin` (blocking question answered ->
  `[eu]`/denied), `supplied-empty-regions` (4c, consent-required/denied),
  `supplied-us-clarity` (4d, denied), `derived-california-only`
  (0c answer -> `[us_ca]`/granted), `derived-no-answer` (0c fallback ->
  `[]`/denied). The runner also asserts `analyze-requirements.md` still
  contains the jurisdiction-check markers (`MISSING_INPUT`, `[us]`,
  `info.md`, `audience.md`, `segments.md`) as a doc-drift guard.
- **D7** — Version bumps: `analyze-requirements.md` 1.0.0 -> 1.1.0,
  `arch-create-analytics-config/SKILL.md` 3.1.0 -> 3.2.0. The dev-build-astro
  subroutine files carry no version field; none added.

## Read-first

- `issues/open/consent-jurisdiction-path/us-jurisdiction-default/brief.md` and `design.md`
- `issues/chart/consent-jurisdiction-path/forks/regions-empty-meaning.md` — taken fork
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — Step 0c :128-160, Step 2 :209-238, validation :378-387
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — :100-125, example :225-240
- `.claude/skills/arch-create-analytics-config/kit/contracts.md` — :145-175, :375-390, :450-460
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` — :180-195
- `.claude/skills/arch-create-analytics-config/libraries/consent-patterns.md` — :1-20, :215-250
- `.claude/skills/arch-create-analytics-config/SKILL.md` — :215-230, :375-385
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — :105-135, :185-195
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` — :185-200, :275-295
- `.claude/skills/_shared/subroutines/validation/blocking-input.md` — halt contract
- `.claude/skills/_shared/business-data-discovery.md` — signal file locations
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` — region-pure gate semantics (not edited)
- `learnings/history/2026-09-13-input-removal-stale-kit-docs.md` — kit docs must stay in sync with the subroutine
- `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — artifacts live in the registered checkout's issues/ tree

## Interfaces

- `privacy.consent.regions`: enum `[eu, us_ca, uk, br, us]`, default `[us]`;
  explicit `[]` = consent-required.
- Step 2 jurisdiction check: absent `regions` -> business signals ->
  `regions: [us]`, `required: false` | blocking question (Step 0c text) ->
  `HALT: MISSING_INPUT` unattended.
- `consent_required = consent.required OR regions == [] OR regions contains
  {eu, uk, br} OR providers.clarity == true OR ad_tags_configured`.
- Fixture command: `bun run test:consent-jurisdiction`.

## Ordered checklist

| # | File | Criterion |
|---|------|-----------|
| 1 | `kit/config-schema.yaml` — D1 enum/default/description + example :231 | 1 |
| 2 | `subroutines/prep/analyze-requirements.md` — D2 Step 2 rewrite, D3 risk conditions, D4 prose :155/:158, validation :380-381, version 1.1.0 | 1, 2, 3 |
| 3 | `kit/contracts.md` — D5 :383-386, :456 | 1 |
| 4 | `kit/quickref.md` — D5 :187 | 1 |
| 5 | `libraries/consent-patterns.md` — D5 :12-16, :235-238 | 1, 3 |
| 6 | `SKILL.md` — D5 :224, :381, version 3.2.0 | 1 |
| 7 | `dev-build-astro/subroutines/analytics/consent-lifecycle.md` — D5 :112, :121-129, :190 | 1 |
| 8 | `dev-build-astro/subroutines/analytics/apply-config.md` — D5 :189-191, :283 | 1 |
| 9 | `test/run-fixtures.ts` + `test/fixtures/consent-jurisdiction/*` + `package.json` script — D6 | 4 |
| 10 | Run `bun run test:consent-jurisdiction`, `bun run hooks:parity`, `bun run contracts:verify` | 4, 5 |

## Verification

1. `bun run test:consent-jurisdiction` — all seven fixture cases green,
   including the doc-marker drift guard.
2. `bun run hooks:parity && bun run contracts:verify` — green.
3. `grep -n "enum: \[eu, us_ca, uk, br, us\]" .claude/skills/arch-create-analytics-config/kit/config-schema.yaml` — one hit; `default: [us]` on the regions block.
4. `grep -rn "regions: \[\]" .claude/skills/arch-create-analytics-config/ .claude/skills/dev-build-astro/subroutines/analytics/` — every remaining hit describes `[]` as consent-required, never granted.
5. Walkthrough for the report: supplied `analytics_requirements` with no
   `regions` key skips Step 0c (:76-80) and reaches the new Step 2 check —
   the path that steered the reporter's US site into deny-all.

## Risks

- **R1** — Sibling leaf `astro-mpa-generation` (check.fix) edits
  `analyze-requirements.md`, `config-schema.yaml`, `quickref.md` on the
  `spa_mode` lines — same files, different hunks. Match hunks by content,
  not line number; whichever merges second rebases.
- **R2** — Cited line numbers drift as siblings merge; all edits anchor on
  the quoted text blocks, not the numbers.
- **R3** — The fixture runner mirrors Step 2 rather than executing the
  markdown; doc and runner can drift. Mitigated by the D6 marker assertions
  and by review of the mirror against the pseudocode.

## Open limitations

- **L1** — `providers.clarity` undefined at Step 2 keeps `default: granted`
  on a `[us]` config; if the user later elects Clarity in
  `decisions/clarity-decision`, the emitted config pairs `clarity.enabled:
  true` with `default: granted`, and the region-pure
  `verify-consent-lifecycle.js` gate does not catch it. The design's owned
  surfaces exclude `clarity-decision.md` and the gate script, so the hole is
  recorded here for review rather than patched.
- **L2** — Ad-tag detection is best-effort (D3): no dedicated ad-tag field
  exists in `analytics_requirements`, so the condition fires only on a
  truthy `ad_tags` value or an unknown truthy `providers` key.
- **L3** — The absent-regions check is unreachable on the derived path in
  practice: Step 0c always writes a `regions` value. It runs on both paths
  as designed but only fires when a handoff supplies requirements without
  the key.

## Implementation notes

- 2026-09-18: fixture file semantics under `test/fixtures/consent-jurisdiction/<case>/` — `requirements.json` holds the `analytics_requirements` object for supplied-path cases (absent file = derived path); `signals/*.md` are the business-signal texts (absent dir = no evidence); `attended` is an empty flag file meaning the blocking question gets answered from `prompt_answer` (one of the Step 0c option labels); `expected.json` is `{ "halt": "MISSING_INPUT" }` or `{ "consent": { "mode", "default", "regions", "required" } }`. Refines D6.
- 2026-09-18: US-only classification in the runner is an indicator heuristic — US indicators (`US`, `USA`, `United States`, `America`, US state names) present AND non-US indicators (`EU`, `Europe`, `UK`, `United Kingdom`, `Brazil`, `GDPR`, `LGPD`, `Canada`, `international`, `global`, `worldwide`) absent; no signals at all is not US-only. Refines D2's "US-only evidence" for the executable mirror only; the markdown rule stays evidence-based, not keyword-based.
- 2026-09-18: the runner is a single bun TypeScript file using only `node:fs`/`node:path` and `JSON.parse` — no new dependencies. Refines D6.
