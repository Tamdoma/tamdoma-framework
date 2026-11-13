# Plan: reasoned-map

Seat A, plan.synthesis, 2026-11-12. Bug report #599: a reasonless map sending every old URL to `/` passed proposal, freeze, emit and verify. The leaf makes `reason` required on rule-emitting rows and prints a per-target fan-in view at proposal and freeze so a reviewing agent can judge concentration. No paid or live operations; all proofs run locally on synthetic fixtures.

## Brief/design reconciliation

Brief bullet 3 says "the script supplies facts only" while the same bullet requires the phase text to state Google's site-move guidance. Read together: the script supplies facts only; the guidance lives in phase/extension text for the agent and reviewer, not in script logic. Implemented that way; noted for review.

## Decisions

- D1 — Required `reason` on `redirect`, `merged`, `external` rows in all three schemas (`mapping-decisions`, `proposed-redirect-map`, `approved-redirect-map`), added to the existing first `allOf` block that already requires `target` on the same dispositions. `excluded` keeps `confirmed`+`reason`; `live-route`, `unresolved` unchanged. Rationale: one schema clause per file covers decisions, proposal and approved maps identically.
- D2 — `materializeMappingDecisions` in `propose-map.ts` scans raw parsed decisions for reasonless rule-emitting rows before `readSchemaValidated`, throwing one error listing every offending `source`. `buildProposedMap` keeps relying on schema validation for the canonical JSON (already reasoned by construction after D1). Rationale: criterion 1 names the refusal "before schema validation" with "one message naming every such source"; ajv's aggregated error text reports schema failures per-field, not one named list of sources.
- D3 — One `buildFanIn(entries)` helper in `redirect-contract.ts` (shared contract, importable by both CLIs, no cycle) returning `{ fan_in: FanInRow[], live_routes: string[] }`. Group key: the `target` string as stored on the normalized proposal entry (`external` targets are `URL.toString()` output from `normalizeTarget`; internal targets are normalized path+query). `share_of_all` = count / `entries.length`; `share_of_redirected` = count / number of `redirect`+`merged`+`external` entries. Ordering: count descending, tie-break on target string for determinism. `live_routes` = sources of `live-route` entries in entry order. `unresolved` has no target and appears in neither list. Rationale: the interface the design locks verbatim.
- D4 — `propose-map.ts` CLI spreads `buildFanIn(proposal.entries)` into its JSON result line; `review-and-freeze.ts` spreads it into its success result line and into the unresolved-halt error payload. Existing fields unchanged. Rationale: criterion 2 requires the fan-in view on both result lines; the halt payload benefits the same reviewer.
- D5 — Fan-in view is not persisted into `proposed-redirect-map.json` or `approved-redirect-map.json`; the map artifact shape is unchanged apart from the schema's new reason requirement. Rationale: the brief scopes the view to "their JSON result line"; consumers (`emit`, `verify`) validate the map files against unchanged top-level schema where an unknown `fan_in` key would fail `additionalProperties: false`.
- D6 — `dev-build-emdash/test/fixture/inputs/approved-redirect-map.json` gains a `reason` on its 4 reasonless rule-emitting rows (validated by `fixture-structure.test.ts`). `dev-build-emdash/test/fixture-simple-banner/inputs/approved-redirect-map.json` gains a `reason` on its 1 redirect row. Negative build-seed fixtures (`test/negative/build-seed/*/redirect-map.json`) get no reasons: they are read by `build-seed.ts`/`redirect-split.ts` without schema validation and a `reason` field is inert there. Rationale: design's open item resolved — every committed map that a test schema-validates gets reasons, plus the one other committed file literally named `approved-redirect-map.json` so no committed approved map violates the contract it claims.
- D7 — Doc rewrite: `mapping_decisions_authoring_path` descriptions become agent-drafted YAML in `SKILL.md`, `propose-map.md`, `review-and-freeze.md`; `propose-map.md` body instructs drafting a reasoned decision per `unresolved` row and keeping/extending an existing decisions file, drops "Do not infer decisions"; `review-and-freeze.md` points the reviewer at the fan-in view and states the Google guidance (map one-by-one to the most relevant page, consolidate only truly merged content, keep redirects at least a year); `SKILL.md` invariants gain the reason requirement; `quickref.md` notes the reason requirement; `extension.md` replaces "operator-authored"/"refuses to invent mappings" with the drafting contract and adds the exclusion-judgment guidance. `extension.yaml` is wiring only, unchanged. Rationale: criterion 4.
- D8 — Rerun of a consumer's stale `mapping-decisions.yaml` stops at proposal with the D2 listing; no migration path is added. Rationale: design state note — the way forward is the agent adding reasons, and the refusal names every such row.

## Read-first list

- `.claude/skills/dev-build-redirects/scripts/redirect-contract.ts` — shared types, `normalizeTarget`, validation helpers; home of `buildFanIn`.
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` — `materializeMappingDecisions` pre-check site and proposal result line.
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` — freeze result line and halt payload.
- `.claude/skills/dev-build-redirects/schemas/{mapping-decisions,proposed-redirect-map,approved-redirect-map}.schema.json` — the three `allOf` blocks to extend.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` — committed test file (red tests at the end).
- `.claude/skills/dev-build-redirects/subroutines/phases/{propose-map,review-and-freeze}.md`, `SKILL.md`, `kit/quickref.md`, `.claude/extensions/redirect-continuity/extension.md` — criterion-4 text.
- `.claude/skills/dev-build-emdash/test/fixture{,-simple-banner}/inputs/approved-redirect-map.json` — fixtures needing reasons.

## Needed interfaces

```text
buildFanIn(entries: RedirectEntry[]): {
  fan_in: Array<{
    target: string;
    count: number;
    share_of_all: number;        // count / entries.length, 0..1
    share_of_redirected: number; // count / rule-emitting entries, 0..1
    sources: Array<{ source: string; disposition: Disposition; reason: string }>;
  }>;                            // count desc, target asc on tie
  live_routes: string[];         // sources of live-route entries
}
```

Result lines: propose gains `fan_in`, `live_routes`; review-and-freeze gains the same on success and inside the unresolved-halt error JSON.

## Waves

- Wave 1, Unit 1 (code + fixtures, criteria 1–3): `.claude/skills/dev-build-redirects/scripts/{redirect-contract.ts,propose-map.ts,review-and-freeze.ts}`, `.claude/skills/dev-build-redirects/schemas/*.schema.json`, `.claude/skills/dev-build-emdash/test/fixture/inputs/approved-redirect-map.json`, `.claude/skills/dev-build-emdash/test/fixture-simple-banner/inputs/approved-redirect-map.json`. Shared test resource: `test:redirect-continuity:fixtures` suite; `test:emdash-conversion` for the fixture change.
- Wave 1, Unit 2 (docs, criterion 4): `.claude/skills/dev-build-redirects/subroutines/phases/propose-map.md`, `subroutines/phases/review-and-freeze.md`, `SKILL.md`, `kit/quickref.md`, `.claude/extensions/redirect-continuity/extension.md`. No shared owned paths with Unit 1; no shared test resource; no dependency on Unit 1 landing (text describes the agreed contract, not generated output).

Two units in one wave — parallel-eligible, not serial-solo.

Agent/human docs affected: `SKILL.md`, `subroutines/phases/propose-map.md`, `subroutines/phases/review-and-freeze.md`, `kit/quickref.md`, `.claude/extensions/redirect-continuity/extension.md` (one line each above). No `agents/` file references these surfaces; `extension.yaml` unchanged.

## Done-criteria proofs

Criterion 1 — refused at proposal naming every reasonless source; reasoned file proposes, freezes, emits; `excluded` still needs reason+confirmation; `live-route` needs none.
- Boundary: `propose-map.ts` CLI with a synthetic reasonless `mapping-decisions.yaml`; state before = file accepted and canonical JSON written, after = non-zero exit naming `/a`, `/b`, `/c` and no canonical JSON.
- Catches: the #599 bug — a reasonless all-to-`/` map passing proposal.
- Command: `akrogon run-check --name redirect-fixtures -- bun run test:redirect-continuity:fixtures` (test `reasonless rule-emitting decisions are refused with every source listed`, plus `an excluded row without reason or confirmation still fails at materialization` and the reasoned-decisions half of the same test covering propose→freeze; emit covered by the existing chain test which now runs reasoned decisions through emit+verify). Size: minutes. Rerun trigger: any change to the three schemas, `materializeMappingDecisions`, `buildProposedMap`, or the fixture suite.
- Checked conditions: refusal must list *every* reasonless source (single scan over the full decisions array before throwing — no early-return path exists in the planned pre-check); refusal must precede schema validation (test asserts the error lacks `Schema validation failed`); `excluded`-only requirement unchanged (existing test plus new materialize assertions); `live-route` and `unresolved` must stay admissible without `reason` (test includes a bare `live-route` decision in the refused and accepted runs, and unresolved is covered by the existing `unresolved or unconfirmed exclusions never freeze` test).

Criterion 2 — 10 old URLs, 8→`/`, 2 `live-route`: proposal and freeze results list `/` with count 8, share_of_all 0.8, share_of_redirected 1, 8 sources with reasons, plus the 2 live-route sources; freeze succeeds.
- Boundary: `propose-map.ts` and `review-and-freeze.ts` CLI JSON result lines over a synthetic inventory, decisions file and `src/pages` fixture.
- Catches: the invisible many-to-one swallow the reviewer never saw.
- Command: `akrogon run-check --name redirect-fixtures -- bun run test:redirect-continuity:fixtures` (test `proposal and freeze result lines carry the fan-in view and live-route sources`). Size: minutes. Rerun trigger: changes to `buildFanIn` or either result line.
- Checked conditions: share denominators (`share_of_all` over all 10 inventory entries, `share_of_redirected` over the 8 rule-emitting rows — live routes counted in the former, not the latter); every source carries its own reason and disposition (per-row assertion); `live_routes` lists exactly the 2 live sources; freeze prints the same view before writing the approved map (frozen result asserted identical counts).

Criterion 3 — largest-count-first ordering and `external` targets appear.
- Boundary: `propose-map.ts` CLI result line with targets of counts 3, 2, 1 including `https://archive.example.com/x`.
- Catches: ordering or omission regressions in the view.
- Command: `akrogon run-check --name redirect-fixtures -- bun run test:redirect-continuity:fixtures` (test `the fan-in view lists targets largest count first and carries external targets`). Size: minutes. Rerun trigger: `buildFanIn` ordering or grouping changes.
- Checked conditions: ordering is by descending count (`/a,/b,https://...` asserted positionally, not set-membership); the external target groups under its normalized `URL.toString()` string and carries its row with reason; `excluded` and `live-route` rows never appear in `fan_in` (explicit absence assertion).

Criterion 4 — proposal text instructs drafting a reasoned decision per `unresolved` row, keep-and-extend existing decisions, drops "operator-authored"/"Do not infer"; review text points at the fan-in view and states the Google guidance.
- Boundary: file contents of the five docs. No test pins wording (standing design: text change checked by reading the named phase files).
- Command: `grep -n "reason\|fan-in\|fan_in\|infer\|operator-authored\|draft" .claude/skills/dev-build-redirects/subroutines/phases/propose-map.md .claude/skills/dev-build-redirects/subroutines/phases/review-and-freeze.md .claude/skills/dev-build-redirects/SKILL.md .claude/skills/dev-build-redirects/kit/quickref.md .claude/extensions/redirect-continuity/extension.md` — observed during implement and check review. Size: seconds. Rerun trigger: edits to those files.

Leaf-level kept checks: `akrogon run-check --name redirect-tsc -- bun run test:redirect-continuity:tsc`, `akrogon run-check --name redirect-fixtures -- bun run test:redirect-continuity:fixtures`, `akrogon run-check --name emdash-fixture -- bun test --isolate .claude/skills/dev-build-emdash/test/fixture-structure.test.ts` (schema-validates the edited fixture map).

## Red evidence recorded at planning

Commit `5c78d233f` (leaf branch `reasoned-map`) adds the three criterion tests and reason fields to schema-validated fixture data. Run: `check reasoned-map-fixtures-red: 1` — `FAIL reasonless rule-emitting decisions are refused with every source listed` (proposal accepted the reasonless file, exit 0 = the #599 bug live at base); `FAIL proposal and freeze result lines carry the fan-in view and live-route sources` (no `fan_in` in the result line); `FAIL the fan-in view lists targets largest count first and carries external targets` (empty `fan_in`). 48 other tests passed, confirming the red is the missing leaf behavior, not collateral. The `excluded`-row guard passed at base: the schema already required it. Typecheck green at base: `check reasoned-map-tsc: 0`; install kept: `check reasoned-map-install: 0`.

Logs: `implementation/check-reasoned-map-fixtures-red-1794524032482-2542801.log`, `implementation/check-reasoned-map-tsc-1794524029296-2542221.log`, `implementation/check-reasoned-map-install-1794524026530-2541930.log`.

## Blockers

None. No credentials, paid launches or live changes are touched; `akrogon status` shows no `Missing:` env names.
