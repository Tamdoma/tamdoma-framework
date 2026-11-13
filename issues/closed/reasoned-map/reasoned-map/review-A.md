# Review A: reasoned-map

Base: `b0af6392815c5a48566cdb238d8aacf0ceddc851`. Reviewed head: `d610227a89` (4 commits: red tests, code+fixtures, docs, trailer-only). Pass: initial `check.review`, slot A, blind of B.

## Diff judged

14 files: 3 schemas, 3 scripts, 2 emdash fixture maps, 5 docs, 1 test file (planning-pass commit). All paths match `plan.md`'s owned-surface list; nothing outside.

## Evidence

- `akrogon verify` green on `c0a4577c39` (tree-identical to reviewed head; trailer commit changes no content).
- `check reasoned-map-fixtures: 0` — `test:redirect-continuity` 51/51 on the lane after the code pick, including the 4 criterion tests (`reasonless rule-emitting decisions are refused with every source listed`, `an excluded row without reason or confirmation still fails at materialization`, `proposal and freeze result lines carry the fan-in view and live-route sources`, `the fan-in view lists targets largest count first and carries external targets`).
- `check reasoned-map-emdash-fixture: 0` — `fixture-structure.test.ts` 9/9 against the reasoned fixture map.
- `check reasoned-map-criterion4: 0` — zero hits for `operator-authored`/`infer decisions`/`invent mappings` under `dev-build-redirects/` and `redirect-continuity/`.
- `check review-observable: 1` — concrete scenario, 3 reasonless rows to `/`: proposal refused with `Rule-emitting decisions require a reason: {"filePath": ..., "sources": ["/a","/b","/c"]}` before any schema text; no canonical JSON written. Re-run with reasons on the same file: freeze exits 0 and the result line shows `fan_in: [{target: "/", count: 3, share_of_all: 1, share_of_redirected: 1, sources: [3 rows with dispositions and reasons]}]`, `live_routes: []` — the brief's observable outcome, both halves, reproduced at the CLI boundary.

## Criterion checks

- C1 (refusal + lifecycle): enforced by the D1 schema clause plus the pre-validation listing in `materializeMappingDecisions`. All callers materialize before building, so the listing lands at proposal and review identically. `excluded` still demands `confirmed`+`reason` (unchanged `allOf` block, existing test green); `live-route`/`unresolved` need no `reason` (covered by the new test's `/live` row and the unchanged freeze test).
- C2 (fan-in numbers): `buildFanIn` divides by `entries.length` (includes `unresolved` and `live-route` rows — correct "all old URLs" denominator) and by rule-emitting rows only for `share_of_redirected`. Order is count-desc, target-asc on ties; `unresolved` entries appear in neither list. The halt payload carries the same view.
- C3 (ordering, external): verified positionally by the new test and by the live run above.
- C4 (docs): all five named files updated; criterion-4 grep clean; `review-and-freeze.md` carries the fan-in pointer and the one-by-one/consolidate-only-merged/keep-a-year guidance; `propose-map.md` instructs drafting a reasoned decision per `unresolved` row and keeping/extending an existing decisions file.
- Consumers: `emit-map.ts`, `verify-redirect-continuity.ts`, `build-redirect-inventory.ts` prior-map ingestion and `fixture-structure.test.ts` all schema-validate approved maps and now reject reasonless rows; the only committed maps failing that contract were the two emdash fixtures, both fixed. `redirect-split.ts`, `build-seed.ts`, hook fixtures read maps without validation and are unaffected — verified by reading those call sites.
- Persisted artifacts unchanged apart from the schema clause, so `additionalProperties: false` consumers stay green — the full suite passed.

## Findings

N1 — `quickref.md` line 2 bundles the reason requirement with "`phases/review-and-freeze` reads the `fan_in`/`live_routes` view for exclusion judgment", which conflates the redirect-concentration view with `excluded`-row judgment. Deferred: quickref is a 4-line summary, the detail lives in `review-and-freeze.md` which is accurate; promotion evidence would be an agent misreading it into judging exclusions via fan_in.
N2 — `propose-map.md` ends with "The checkpoint approves the drafted decisions", naming a checkpoint that lives on the review phase, and `extension.md` reads "the proposal … has the agent draft a reasoned decision", compressing the propose→draft→re-propose loop. Deferred: substance is correct (approval boundary, drafting owner) and the sequencing is recoverable from `extension.yaml`'s checkpoint flag; a misread into skipping the review phase would promote it.

## Test-Change trailers

`5c78d233f` names the fixture test file additions; `d610227a89` carries `Test-Change:` for both emdash fixture JSONs (B's formal judgment).

## Verdict

`ready` — every done-criterion has a catching test run green on this head, no Fix defects found, two Nits recorded.

No operator actions. No lessons recorded (none reusable found).
