# Plan: analytics-record-update

Slot A synthesis from `brief.md` and `design.md` (locked progression Q5).

## Decisions

- **D1 — Declare exactly one business produce.** `.claude/skills/arch-create-analytics-config/SKILL.md` `produces:` gains one entry: `key: integrations_record_path`, `output_path_pattern: "/.spec/shared/business/integrations/google-analytics.yaml"`, `format: yaml`, description naming it the operator-confirmed analytics record. Nothing else changes in the manifest. This makes `classifyDeclaredBusinessPath` return `declared` for the handoff admission (`validateBusinessPaths`) and lets `matchDeclaredBusinessOutput` authorize the window's write outside info-gathering through the unchanged `decideBusinessWrite` declared-output branch.
- **D2 — No schema or catalog entry is needed.** Resolved design "Open for the plan": admission needs only the literal `produces.output_path_pattern` equality (`business-write-gate.ts` `classifyDeclaredBusinessPath`); write-lane reachability (`evaluateLiveWriteLaneProbe` kind `declared-output`) takes the business branch and passes on the same `declared` class; `decideSpecPath` is never consulted for business-root paths. The literal needs no `[workspace]`/`[project]` placeholder.
- **D3 — Regenerate `skill-dependencies.yaml`.** `contracts:verify` flags the deps file stale when `produces` changes; run `bun run generate:deps` so `integrations_record_path` lands under `input_producers`.
- **D4 — Targeted route carries four optional inputs.** `subroutines/targeted/apply-change.md` frontmatter `inputs.optional` adds: `ga4_measurement_id` (string), `ga4_property_id` (string), `gtm_container_public_id` (string), `analytics_decision` (string). Required `project_slug` stays. `resolveReceivingManifest` resolves the route manifest from the first entry (`targeted/apply-change`), so optional manifest keys admit them; requiredness stays `project_slug`-only because any subset of IDs may be the confirmed set.
- **D5 — Domain Notes define the record-update arm.** In `apply-change.md` Domain Notes: the existing integrations record at `/.spec/shared/business/integrations/google-analytics.yaml` joins the editable artifacts only for the operator-confirmed inputs in D4; read the existing YAML, change only the named fields (`ga4.measurement_id`, `ga4.property_id`, `gtm.container_public_id`, top-level `decision`), keep every other value (`gsc`, comments tolerated as YAML round-trip allows), write the `analytics_decision` text to the top-level `decision` field when supplied, validate supplied IDs with the rules `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` defines (`GTM_ID_PATTERN` for `gtm_container_public_id`, `GA4_ID_PATTERN` for `ga4_measurement_id`, denylist refusal; `ga4_property_id` non-empty string), and call no provider API (the existing "no live API changes" Domain Note stays).
- **D6 — Where the decision is recorded.** `analytics_decision` is written verbatim as a new top-level `decision:` string field of the record; absent input leaves an absent or stale field untouched (a field the input does not name is never modified). Chosen over omitting persistence because criterion 3 requires the route to record the operator's decision, and over embedding it in `ga4:`/`gtm:` because it is record-level provenance, not an ID.
- **D7 — Gate and lane stay byte-identical.** `business-write-gate.ts`, `hook-state-tracking.ts`, `admin-add-business-records`, and `validate-handoff-schema.ts` are untouched; the refusals in criterion 2 are already-enforced behavior the new test observes in the same window.
- **D8 — SKILL.md catalog row updated.** The `targeted/apply-change` row in the subroutine table names the new key inputs (`project_slug`, `ga4_measurement_id`, `ga4_property_id`, `gtm_container_public_id`, `analytics_decision`) so the catalog stays consistent with the route manifest (lesson: catalog row goes stale when manifests change).

## Read-first paths

- `.claude/skills/arch-create-analytics-config/SKILL.md` (`produces`, `routes.targeted`, subroutine table row)
- `.claude/skills/arch-create-analytics-config/subroutines/targeted/apply-change.md` (route manifest, Domain Notes)
- `.claude/skills/_shared/subroutines/targeted/apply-change.md` (shared skeleton: objective-driven bounded edit, log contract)
- `.claude/hooks/validation/business-write-gate.ts` (`classifyDeclaredBusinessPath`, `decideBusinessWrite`, `decideRecordLaneWrite`)
- `.claude/hooks/validation/validate-handoff-schema.ts` (`validateBusinessPaths`, `resolveReceivingManifest` caller, `getRequiredOutputKeys`)
- `.claude/hooks/validation/validate-write-lane-reachability.ts` (`evaluateLiveWriteLaneProbe` business branch)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`buildDeclaredOutputAuthority`, `matchDeclaredBusinessOutput`, `matchCreateOnlyBusinessOutput`)
- `.claude/hooks/tests/business-record-lane.test.ts` (sandbox harness: temp consumer + `pretool-skill` dispatch + `index.ts` Write/Edit)
- `.claude/hooks/tests/harness/state-fixtures.ts`, `.claude/hooks/tests/harness/run-hook.ts`, `.claude/hooks/tests/harness/temp-project-root.ts`
- `.claude/skills/dev-build-astro/subroutines/analytics/apply-config.md` step 2 + `.claude/skills/dev-build-astro/scripts/analytics-id-rules.js` (consumer rules the writer instruction must name)
- `.claude/skills/arch-create-analytics-config/subroutines/api/check-credentials.md` `## Integrations Config Format` (record shape)
- `.claude/workflow/scripts/generate-skill-deps.ts` (deps regen)
- `issues/chart/progression-evidence/INTAKE.md` #445 (refusal transcript: direct Write block, `handoff-business-path-undeclared`, lane create-only)

## Interfaces needed

- Handoff: `mode: "direct"`, `route: "targeted"`, `outputs.business_paths: ["/.spec/shared/business/integrations/google-analytics.yaml"]`, `outputs.deliverable_dir` (artifact output-type still requires it), `outputs.log_path`, inputs `{project_slug, ga4_measurement_id?, ga4_property_id?, gtm_container_public_id?, analytics_decision?}`.
- `decideBusinessWrite({filePath, operation, agentId})` — unchanged; declared-output branch allows.
- `pretool/pretool-skill.ts` dispatch — opens the declared-output window.
- `index.ts` Write/Edit lane — the real gate boundary.

## File / criterion checklist (serial-solo)

Every unit below shares the same two files plus the test file, so the run is serial-solo: one implementation pass, no workers.

### Unit U1 (the whole leaf)

Owns:

- `.claude/skills/arch-create-analytics-config/SKILL.md` — produces entry (D1), targeted catalog row (D8)
- `.claude/skills/arch-create-analytics-config/subroutines/targeted/apply-change.md` — optional inputs (D4), Domain Notes record-update arm (D5, D6)
- `.claude/workflow/skill-dependencies.yaml` — regenerated (D3)
- `.claude/hooks/tests/analytics-record-update.test.ts` — criterion tests (committed first, red)

| Criterion | Observation that proves it | Command | Size / rerun |
|---|---|---|---|
| 1. Targeted handoff with `outputs.business_paths: [/.spec/shared/business/integrations/google-analytics.yaml]` admitted outside info-gathering; the window's write to the existing record allowed | Temp consumer seeded at `development-data-extraction-prep` (non-info-gathering, mirrors #445). Before: dispatch refused `handoff-business-path-undeclared` / write blocked `user-phase-write`. After: `pretool-skill` exits 0 and `index.ts` Write+Edit to the existing record exit 0 with `agent_id`. Catches: the #445 admission refusal and the business-write phase refusal returning | `akrogon run-check --name criterion-1 -- bun test --isolate ./.claude/hooks/tests/analytics-record-update.test.ts` | seconds; rerun when SKILL.md produces, gate, or handoff admission change |
| 2. In-window write to other business paths and `from-client` still refused; `admin-add-business-records` still refuses an existing record | Same window: Write `.spec/shared/business/voc/x.md` and `.spec/shared/business/from-client/x.md` exit 2 naming `user-phase-write`; lane window then refuses Write to the pre-existing record (`already exists` / create-only). Catches: declared path widening, from-client regression, lane overwrite regression | same command as criterion 1 (one file, three tests) | seconds; rerun when gate or lane changes |
| 3. Targeted instructions name the handoff inputs, the only-fields-change rule, the `apply-config.md` ID rules, and keep the no-live-API rule | Content assertions over `subroutines/targeted/apply-change.md`: the four literal input keys, the four record field names, `analytics-id-rules.js`, `no live API`, the preserved-values rule, and the record path itself. Writer-checker rule: instructions state the same rule the gate enforces (one literal path) and the build validates. Catches: drift between writer instructions and the enforced contract | same command (instruction test in same file) | seconds; rerun when apply-change.md or the ID rules change |

Condition-by-condition check against decisions (skill's "each condition a decision can reachably break" rule):

- **"admitted outside info-gathering" (D1):** breakable only by removing the produces entry or narrowing `classifyDeclaredBusinessPath`. Case: criterion-1 test fails on undeclared. Shown red at planning by a temporary edit removing the produces line — `Missing required input: project_slug` cannot mask it since the handoff carries every required manifest key; red output recorded below.
- **"window's write allowed on an existing record" (D1):** breakable by the produces entry classifying the path `create-only` (it does not — create-only is keyed on the lane skill name only) or by `matchDeclaredBusinessOutput` missing normalization (it compares `normalizeRepoRelative`, covered by writing via both `/.spec/...` and relative spellings in the test).
- **"any other business path / from-client still refused" (D7):** breakable by a produces wildcard — no wildcard support exists, equality only; case asserts undeclared-path and from-client Write exit 2 inside the live window. Traced: `decideBusinessWrite` reaches the phase branch for any path absent from the window's `business_paths`, and `inside-from-client` refuses before any window check.
- **"admin-add-business-records still refuses an existing record" (D7):** existing `business-record-lane.test.ts` already proves the lane branch; the new test adds the leaf-scoped reproduction (lane Write to the existing integrations record refuses) so the criterion is proven in one leaf test.
- **"only those fields change / others kept" (D5):** instruction-level criterion; case asserts the record-path literal, all four field names and the keep rule coexist in the instruction. A model-behavior proof is deliberately out of scope per design (held disagreement F3).
- **"ID validation rules named" (D5):** case asserts `analytics-id-rules.js` is named in the instruction — the same file `apply-config.md` step 2 names.
- **"no-live-API kept" (D5):** case asserts the existing "no live API" sentence survives in Domain Notes.

## Red evidence recorded at planning

`akrogon run-check --name criterion-tests-red -- bun test --timeout=30000 --isolate ./.claude/hooks/tests/analytics-record-update.test.ts` → `check criterion-tests-red: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/progression-evidence/analytics-record-update/implementation/check-criterion-tests-red-1793136851618-2301912.log`

- Criterion 1 red (the #445 refusal): `handoff-business-path-undeclared: outputs.business_paths[0] /.spec/shared/business/integrations/google-analytics.yaml is not in arch-create-analytics-config produces` — dispatch exit 2 vs expected 0. The missing produces entry is the leaf decision's violation itself, so the base state is the temporary-edit red for the admission condition.
- Criterion 3 red: `apply-change.md` lacks the record path, the four input keys, the keep rule, `analytics-id-rules.js`, and the no-live-API sentence — every content assertion fails.
- Criterion 2 green at base (expected): the refusal behavior is already enforced gate/lane code the leaf never edits; the test's same-window refusal cases are consequential negatives observed inside the new window once it exists. Their red cannot be produced by a leaf-scoped edit (gate code is out of the leaf's file set), so the condition is proven by the gate's unchanged branches the test exercises in the window plus the lane reproduction.

## Docs affected

- `.claude/workflow/skill-dependencies.yaml` — regenerated by `bun run generate:deps`.
- No human doc changes: `handoff-schema.md` already states `business_paths` must sit in the skill's `produces`; blueprints' info-gathering steps stay accurate (they create the record; the update path is a skill behavior, not a blueprint contract).

## Verification

- `bun test --isolate ./.claude/hooks/tests/analytics-record-update.test.ts` (criteria 1–3)
- `bun test --isolate ./.claude/hooks/tests/business-record-lane.test.ts` (adjacent regression)
- `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts` (produces-reachability regression)
- `bun run contracts:verify` (skill-dependencies freshness)
- `bun run hooks:typecheck` (unchanged-code sanity)
