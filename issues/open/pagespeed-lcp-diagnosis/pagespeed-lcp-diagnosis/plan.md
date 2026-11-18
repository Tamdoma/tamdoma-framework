# Plan: pagespeed-lcp-diagnosis

Scope: `parsePsiMeasured` in `integrations/pagespeed/commands/collect.ts` gains an `lcp_diagnosis` key on every measured lab slot; `LabSlotMeasured` in `integrations/pagespeed/shared.ts` gains the type. No rank-pagespeed or doc change. No new committed fixtures; derived copies are in-test transforms of `recorded-psi-200.json`.

## Read-first

- `integrations/pagespeed/commands/collect.ts` — `parsePsiMeasured` (~line 145), `isRecord`, `LAB_METRIC_IDS`.
- `integrations/pagespeed/shared.ts` — `LabSlotMeasured`, `validateLabSlot` (tolerates extra keys).
- `integrations/tests/fixtures/pagespeed/recorded-psi-200.json` — `lighthouseResult.audits['lcp-breakdown-insight']`, `details.items` = `[{type:'table'},{type:'node'}]`.
- `integrations/tests/pagespeed.test.ts` — fixture replay harness (`installRuntime`, `seedRun`, `collectMobileSlot` helper goes here).
- `.claude/skills/test-audit-technical-seo/scripts/rank-pagespeed.ts` — spreads `file` into `pagespeed-ranked.json`.
- `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` — `labMeasured`/`minimalFile`/`seedRun`/`RECORDED_RUN` helpers.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — pagespeed row (~line 195) reads named fields only; unchanged.

## Decisions

- D1: Parse inside `parsePsiMeasured` via a `parseLcpDiagnosis(audits)` helper in `collect.ts`. The audit is `audits['lcp-breakdown-insight']`, found by id, never by position in an opportunities list.
- D2: Inside `audit.details.items`, the node is the item with `type === 'node'` (fields `selector`, `snippet`, `nodeLabel`) and the table is the item with `type === 'table'`; row fields are read by key `subpart` and `duration` (the headings' `key` values), never by array offset.
- D3: Output `lcp_diagnosis = { element, subparts } | null`. `element = { selector, snippet, node_label } | null` (JSON `nodeLabel` → `node_label`); `subparts = [{ subpart, duration_ms }] | null` (`duration` → `duration_ms`, row order preserved = item order). `lcp_diagnosis: null` is written beside `lighthouse_version` when the audit is absent, `scoreDisplayMode === 'notApplicable'`, or `details` is missing/null. Recorded choice: `details` that is not a record also yields `lcp_diagnosis: null` — there is nothing to locate items in; flagged for review.
- D4: Missing scalar node fields write `null`, never an invented string (a selector-only node keeps `selector` and writes `snippet: null`, `node_label: null`). A table present with zero usable rows writes `subparts: []` — present-but-empty is not absent; flagged for review.
- D5: `LabSlotMeasured` gains `lcp_diagnosis?: LcpDiagnosis | null` (optional: committed `recorded-run/pagespeed.json` and all older files lack the key and must still validate). `validateLabSlot` gains nothing — it already tolerates extra keys.
- D6: `rank-pagespeed.ts` needs no edit: `ranked = { ...file, rules }` carries slot keys through, and `parsePagespeedFile` already validates files with or without the key. `recorded-run/pagespeed.json` stays as committed. `spider-findings-ingest.md`/`spider-findings-triage.md` unchanged (standing design).
- D7: Tests derive PSI responses in-memory from `recorded-psi-200.json`; no new fixture files under `integrations/tests/fixtures/`.
- D8: Serial-solo run — the file/criterion checklist lands as one unit (see below), so A implements the plan directly per implement-issue's serial-solo rule.

## Interfaces

```ts
// integrations/pagespeed/shared.ts
export interface LcpDiagnosis {
  element: null | { selector: string | null; snippet: string | null; node_label: string | null };
  subparts: null | { subpart: string; duration_ms: number }[];
}
// LabSlotMeasured gains: lcp_diagnosis?: LcpDiagnosis | null;
```

Consumers: `parsePagespeedFile`/`validateLabSlot` pass the key through untouched; `rank-pagespeed.ts` spreads it into `pagespeed-ranked.json`; `spider-findings-ingest.md` ignores it (named fields only).

## File/criterion checklist — waves

One unit; every wave holds exactly one unit → serial-solo (D8).

- U1 (wave 1): `integrations/pagespeed/commands/collect.ts` + `integrations/pagespeed/shared.ts`. Proves criteria 1–2 via `integrations/tests/pagespeed.test.ts` and criterion 3 via `.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts`. No shared test resource; no prerequisite.

## Verification

| Criterion | Real boundary | State before → after | Failure it catches | Proof command | Size | Rerun trigger |
|---|---|---|---|---|---|---|
| 1 | `collect` → `parsePsiMeasured`, recorded PSI 200 replayed through stubbed `fetch` | measured slot lacks `lcp_diagnosis` → carries H1 element + both subparts | collector drops the LCP element/breakdown → manual PSI call per audit (the seed's four rounds) | `bun test --isolate ./integrations/tests/pagespeed.test.ts` | seconds | `collect.ts`, `shared.ts`, or `recorded-psi-200.json` change |
| 2 | same boundary, in-test derived copies | partial/absent audit shapes → each half nulls independently or whole key nulls | coupled nulling (dropping subparts when the node is absent), offset lookup, invented strings, missing `notApplicable` guard | `bun test --isolate ./integrations/tests/pagespeed.test.ts` | seconds | same |
| 3 | `rank-pagespeed.ts` end-to-end on a seeded run dir + committed `recorded-run` | ranked file lacks the key → carries it verbatim; file without the key already ranks | a writer or validator that strips/rejects unknown slot keys | `bun test --isolate ./.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts` and `bun test --isolate ./integrations/tests/pagespeed.test.ts` | seconds | `rank-pagespeed.ts`, `shared.ts` validator change |

## Conditions check (criterion conditions vs. decisions)

Each condition gets a case that fails on the violation plus a temporary wrong implementation shown red at planning (discarded before the test commit); red output recorded beside the condition.

- CD1 (crit 1, "by item type and key, never by array offset" → D2): swapped `items` order case keeps element + both subparts. Violation probed: node read as `items[items.length-1]`.
- CD2 (crit 2, "each half null on its own" → D3): (a) no-node case writes `element: null` with subparts intact; (b) selector-only-node/no-table case writes `subparts: null`. Violation probed: coupled nulling `{ element: null, subparts: null }` when either item is missing.
- CD3 (crit 2, whole-key null only when audit absent / `notApplicable` / `details: null` → D3): delete-audit case and `scoreDisplayMode:'notApplicable'` + `details:null` case each write `lcp_diagnosis: null` beside `lighthouse_version`; key presence, not absence, asserted via `toBeNull` on a slot that still measures. Violation probed: no `scoreDisplayMode`/`details` guard (halves emitted under `notApplicable`).
- CD4 (crit 2, "available node fields survive without invented strings" → D4): selector-only case asserts `snippet: null`, `node_label: null`. Violation probed: `?? ''` for missing node strings.
- CD5 (crit 1, row fields by key → D2): row keys `subpart`/`duration` produce `subpart`/`duration_ms` values. Violation probed: `row.label` read as the subpart name.

## Tests written this pass

`integrations/tests/pagespeed.test.ts`, new `describe('lcp_diagnosis')` with helper `collectMobileSlot(response)` replaying a PSI response through the existing stubbed-fetch harness:

- T1 `recorded PSI replay carries the H1 element and both subparts by type and key` → crit 1 (CD5).
- T2 `lookup is by item type: a swapped items order keeps element and subparts` → crit 1 (CD1).
- T3 `a copy without the node item keeps subparts and writes element null` → crit 2 (CD2a).
- T4 `a selector-only node and no table writes subparts null and no invented strings` → crit 2 (CD2b, CD4).
- T5 `no audit writes lcp_diagnosis null beside lighthouse_version` → crit 2 (CD3).
- T6 `notApplicable with details null writes lcp_diagnosis null beside lighthouse_version` → crit 2 (CD3).

`.claude/skills/test-audit-technical-seo/test/rank-pagespeed.test.ts`, one case in `describe("rank-pagespeed file mechanics")`:

- T7 `a measured lab slot's lcp_diagnosis reaches pagespeed-ranked.json untouched, and files without the key still rank` → crit 3: seeds `lcp_diagnosis` (object on mobile, `null` on desktop) into `minimalFile`, asserts verbatim pass-through, then runs the script on committed `recorded-run/` and asserts rank success with the key still absent.

T7 is green at plan time: pass-through is a `...file` spread and `validateLabSlot` tolerates extra keys, so the behavior is already structurally present — the test is a regression guard, not a missing-behavior red.

## Red evidence at planning

- `plan-collect-lcp` (exit 1, log `implementation/check-plan-collect-lcp-1795025530752-2493328.log`): all six `lcp_diagnosis` tests red with `lcp_diagnosis: undefined` — product code absent by design; the other 24 tests green.
- `plan-rank-lcp` (exit 0, log `implementation/check-plan-rank-lcp-1795025528665-2492931.log`): 20 pass including T7 — structural pass-through already present, green at plan as recorded above.
- `plan-lcp-violations` (exit 1, log `implementation/check-plan-lcp-violations-1795025569446-2494659.log`): one temporary wrong `collect.ts` implementation (offset lookup, invented `''` strings, `row.label` as subpart, coupled nulls, no `notApplicable`/`details` guard), discarded before the test commit. Mapped reds:
  - CD1 (offset): T2 red — `element.node_label` `''` (offset read hit the table item after `items.reverse()`).
  - CD2 (coupled nulls): T3 red — `subparts: null` with the node item absent; T4 red — `element.selector` undefined with the table absent.
  - CD3 (whole-key guard): T6 red — run with the test's mutate temporarily keeping `details` under `scoreDisplayMode:'notApplicable'`, the stub emitted a full `{element, subparts}` where the decision requires `null`; the committed test restores `details = null` per the brief's exact case.
  - CD4 (invented strings): T2's `node_label` came out `''`, and T6's printed slot shows `snippet`/`node_label` `''` for missing fields.
  - CD5 (key vs label): T1 red — `subpart: "Time to first byte"` from `row.label` instead of `timeToFirstByte` from `row.subpart`.

Test commit: `edeb3641b` `test: lcp_diagnosis criterion tests for collect and rank-pagespeed` on `pagespeed-lcp-diagnosis`, `Test-Change:` trailers per touched test file.

## Docs affected

None — one line, per D6: ingest reads named fields, triage is an unproven benefit, and no human doc names slot keys.

## Blockers

None. `akrogon status` shows `env_names: []` and no `Missing:` lines; the PSI stage replays the committed recording (no key, no fresh call).
