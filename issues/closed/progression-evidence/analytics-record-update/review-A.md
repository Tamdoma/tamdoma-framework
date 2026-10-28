# Review A: analytics-record-update

Base `ab3d72c20`, reviewed head `a19a2a639` (commits `c0282b883` tests, `a19a2a639` product).

## Evidence

- `akrogon verify` green on `a19a2a639`, receipt `4203a0b2-a854-41d9-b01c-edc3908ff45c` (recorded in report.md).
- `check criterion-tests: 0` — all three criterion tests green; red-at-base record in `check-criterion-tests-red-...-2301912.log` matches the #445 refusal token `handoff-business-path-undeclared`.
- `check lane-regression: 0`, `check lane-reachability: 0`, `check contracts-verify: 0`, `check hooks-typecheck: 0`.
- Diff inspected whole: `SKILL.md` produces entry is literal-equal to the criterion's `business_paths` value; `apply-change.md` adds exactly the four planned optional inputs and the four record field names, keep rule, `analytics-id-rules.js` and no-live-API; `skill-dependencies.yaml` regenerated (only `last_updated` + the new `integrations_record_path` block).
- D7 confirmed in diff: `business-write-gate.ts`, `hook-state-tracking.ts`, `validate-handoff-schema.ts`, `admin-add-business-records` untouched.
- Trace rechecked live: `classifyDeclaredBusinessPath` matches `produces.output_path_pattern` literally (no schema/catalog needed — design's open question correctly resolved); `decideBusinessWrite` allows via `matchDeclaredBusinessOutput` outside info-gathering; `matchCreateOnlyBusinessOutput` is keyed on the lane skill only, so lane create-only precedence stands.
- Consumer trace for D6's new top-level `decision` field: `prepare-offer-import.js` and `check-credentials.md` read only `gtm.container_public_id`, `ga4.measurement_id`, `ga4.property_id`; YAML load tolerates extra keys. No consumer reads `decision`; it is operator-provenance per criterion 3's "and decision".

## Docs

Changed behavior is the record-update capability. `handoff-schema.md` already documents `business_paths` + `produces` correctly; blueprints' info-gathering write step stays accurate (they create the record; update is a skill behavior). `check-credentials.md` `## Integrations Config Format` does not show `decision` — consumers read named keys only, no validation of record shape, no consequence today.

## Findings

### Nits

- N1. `check-credentials.md`'s documented record format omits the new top-level `decision` field. Deferred: every reader (`apply-config.md`, `check-credentials`, `prepare-offer-import.js`) reads named keys, `yaml.load` ignores extras, and no full-shape validator exists. Promotion evidence: a consumer that strict-validates the record, or an operator confused by an undocumented field in their file.
- N2. Criterion-3's `keep every other value` / `no live api` assertions are lowercase prose substring checks. Deferred: they pass today and criterion 3 is an instruction-content criterion — a token is the only mechanical proxy. Promotion evidence: a reworded equivalent instruction that the test then wrongly rejects.

## Verdict

`nits` — no Fixes. Report runs the planned commands, evidence complete, diff minimal and faithful to the plan and locked design.
