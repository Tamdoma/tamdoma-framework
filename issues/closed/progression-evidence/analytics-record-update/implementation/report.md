# Implementation report: analytics-record-update

Serial-solo run (plan has one wave of one unit). Base `ab3d72c2` (unchanged after refresh), head `a19a2a639`.

## Changed files and reasons

- `.claude/skills/arch-create-analytics-config/SKILL.md` — produces entry `integrations_record_path` for `/.spec/shared/business/integrations/google-analytics.yaml` (D1); targeted catalog row names the new inputs (D8).
- `.claude/skills/arch-create-analytics-config/subroutines/targeted/apply-change.md` — four optional inputs `ga4_measurement_id`, `ga4_property_id`, `gtm_container_public_id`, `analytics_decision` (D4); Domain Notes admit the record for the named fields only, keep every other value, name `analytics-id-rules.js` as the ID validation the build uses, keep no-live-API (D5, D6).
- `.claude/workflow/skill-dependencies.yaml` — regenerated via `bun run generate:deps` (D3).
- `.claude/hooks/tests/analytics-record-update.test.ts` — criterion tests, committed first at `c0282b883` (red at base, see plan.md).

Gate, lane, and handoff-validation code untouched (D7).

## Commands run

- `check criterion-tests-red: 1 .../check-criterion-tests-red-1793136851618-2301912.log` — pre-change: dispatch refused `handoff-business-path-undeclared`, instruction assertions absent.
- `check criterion-tests: 0 .../check-criterion-tests-1793136909047-2306659.log` — all three tests pass on `a19a2a639`.
- `check lane-regression: 0 .../check-lane-regression-1793136912966-2307096.log` — business-record-lane suite unchanged.
- `check lane-reachability: 0 .../check-lane-reachability-1793136916131-2307448.log` — the business produces literal is reachable; no allowlist entry needed (D2 confirmed live).
- `check contracts-verify: 0 .../check-contracts-verify-1793136918836-2307907.log` — deps file fresh after regen.
- `check hooks-typecheck: 0 .../check-hooks-typecheck-1793136924665-2308064.log`
- `akrogon verify` on `a19a2a639` — `verify leaf a19a2a6399d1834cd5c5fcdbf2e0589cddc4a01d: green`, receipt `4203a0b2-a854-41d9-b01c-edc3908ff45c`.

## Done-criteria

1. Targeted handoff with `outputs.business_paths: [/.spec/shared/business/integrations/google-analytics.yaml]` admitted outside info-gathering, window write to the existing record allowed — proven by test `targeted handoff declaring the integrations record is admitted and its write window authorizes the existing record outside info-gathering` (temp consumer seeded at `development-data-extraction-prep`, mirroring #445; dispatch exit 0, in-window Write and Edit exit 0).
2. In-window write to other business paths and `from-client` still refused; `admin-add-business-records` still refuses an existing record — same test file: undeclared sibling and from-client Writes exit 2 with `user-phase-write` inside the live window; lane Write to the existing record refused `already exists`.
3. Targeted instructions name the handoff inputs, the only-named-fields rule, the `apply-config.md` ID rules, and the no-live-API rule — instruction-content test asserts the record path, all four input keys, all four record fields (`ga4.measurement_id`, `ga4.property_id`, `gtm.container_public_id`, `decision`), `keep every other value`, `analytics-id-rules.js`, `no live api`.

## Limitations / unverified

- No model run of the changed instructions (design's held disagreement F3): the criterion is the writer-checker instruction rule, proven by content assertions; no paid launch was granted or needed.
- `analytics_decision` is written to a new top-level `decision` field per D6; no existing consumer reads it (the build reads only the three ID fields).
