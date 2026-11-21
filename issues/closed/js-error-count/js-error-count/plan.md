# Plan: js-error-count

Slot A plan.synthesis. Branch `js-error-count` on base `3c82a850ed`; worktree `/home/ivan/.akrogon/worktrees/framework/js-error-count`.

## Decisions

- D1: `EMITTERS.javascript` in `scripts/ingest-spider-findings.ts` emits `js_error_present` only when the `JS Error` cell parses to a positive number, using the file's existing `num` helper: `if ((num(c["JS Error"]) ?? 0) > 0) facts.push("js_error_present");` (Screaming Frog writes `0`, never text, for a clean page; a non-numeric or empty cell yields no fact, matching `word_count_change`'s shape).
- D2: The `SPECS.javascript` mirror line in `test/ingest-spider-findings.test.ts` is corrected to the same positive-count predicate — the old non-empty-cell line was a false expectation deleted with its reason (brief + Tamdoma/tamdoma-framework#785).
- D3: One new test, `js_error_present follows the JS Error cell: 0 and empty emit none, a positive count emits it`, in the existing `ingest-spider-findings CLI` describe. It copies the `modernmedicalfl-g2b-full` bundle, rewrites `javascript_all.csv` through `parseCsv`+quoted-write (the file's existing rewrite pattern) so three real rows carry `JS Error` `0`, `2` and `` (empty), and asserts literals: 57 `javascript` findings, only the `2` row's address carries `js_error_present`, the `0` and empty rows do not. A second fresh copy of the bundle asserts the unmutated pack: 57 `javascript` findings, zero with `js_error_present`.

## Read-first paths

- `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` — `EMITTERS.javascript` (the cell test) and `num`.
- `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — `SPECS.javascript`, `copyBundle`, `runIngest`, `readPack`, `parseCsv` rewrite pattern.
- `.claude/skills/test-audit-technical-seo/kit/fixtures/modernmedicalfl-g2b-full/raw/javascript_all.csv` — 57 rows, every `JS Error` `0`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — `javascript` registry row (required columns unchanged; no predicate text to update).
- `learnings/LESSONS.md` — read; no active lesson matches this cell-test failure cause.

## Interfaces needed

Existing only: `num` (emitter helper), `parseCsv`, `copyBundle`, `runIngest`, `readPack`, `Finding` type in the test file. Nothing new.

## Checklist — one unit, serial-solo run

### U1 (owns `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` and `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`)

- [x] D2 mirror correction + D3 literal test — committed `1b22706fc` before product code (`Test-Change` trailer).
- [ ] D1 emitter fix: the one `js_error_present` line.
- [ ] Green proof per criteria below.

No shared test resource, no ordering dependency. One unit total → serial-solo per implement-issue's rule: A implements, no workers.

Docs: `spider-findings-ingest.md` and `spider-findings-triage.md` grep `js_error` — zero hits; no human or agent doc names the predicate. **No doc affected.**

## Criteria observations

### C1 — `JS Error` `0` → none, `2` → present, empty → none, shown failing before

- Boundary: the real ingest CLI (`bun ingest-spider-findings.ts --manifest-path --findings-path`) on a mutated copy of the real g2b fixture. Expected values are literals, not mirror-computed.
- State before: `JS Error` `0` on a row emits `js_error_present` (55 extra `javascript` findings carrying the fact in the mutated run; 57 on unmutated g2b). After: only a positive count emits it.
- Product failure caught: every row mislabeled as having a JS error; triage reads 57/57 pages as JS-error pages (#785).
- Test + command: `js_error_present follows the JS Error cell…` inside `bun run test:technical-page-inventory` (file-level run: `bun test --isolate --timeout=45000 ./.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts`).
- Size: seconds. Rerun trigger: any edit to the javascript emitter, its registry row, or the g2b `javascript_all.csv` fixture.
- Red evidence (each shown red, logs kept by `akrogon run-check`):
  - `0` case + corrected mirror vs current emitter: `check js-error-red-as-written: 1 check-js-error-red-as-written-1795274044372-2925559.log` — new test fails with 55 unexpected `js_error_present` addresses; criterion 1 bundle test fails (57 extra facts on g2b).
  - empty case (temp edit `num(c["JS Error"]) !== 0`): `check js-error-red-empty-break: 1 check-js-error-red-empty-break-1795274056667-2929369.log` — fails only on the empty row (`terms-and-conditions` carries the fact).
  - `2` case (temp edit `(num(c["JS Error"]) ?? 0) > 5`): `check js-error-red-two-break: 1 check-js-error-red-two-break-1795274065938-2932015.log` — fails only on the `2` row (`prf-ez-gel` missing the fact).
  - Temp edits reverted; branch head = test commit only.

### C2 — 0 of 57 g2b javascript findings carry `js_error_present`; full-pack comparison passes

- Boundary: the second fresh-bundle ingest in the new test (literal `toEqual([])` on the fact filter, `toHaveLength(57)` on `javascript` findings) plus the existing criterion-1 test's full-pack mirror diff over all three committed bundles.
- State before: 57 of 57 carry the fact. After: 0 of 57.
- Product failure caught: same mislabeling at the real-fixture scale; the mirror diff proves no other javascript finding drifted.
- Test + command: same test file inside `bun run test:technical-page-inventory`.
- Size: seconds. Rerun trigger: same as C1; the recorded g2b pack under `kit/fixtures/recordings/` is replay evidence, not re-derived (per its test's own scope), so no re-record.
- Red evidence: the same `js-error-red-as-written` run — criterion 1 fails on 57 extra `js_error_present` facts in the g2b pack.

## Condition trace

The only done-criterion condition D1's predicate can reachably break is "present iff positive count" over the three cell states; each has a literal case shown red above (`0` under current code, `2` under `> 5`, empty under `!== 0`). `js_error`/`js_warning`/`js_info`/`js_debug`/`js_issue` evidence keys are literal cell copies — the predicate change cannot reach them. No freshness, retry, refusal or between-invariant conditions exist in the criteria.

## Notes

- No `Open for the plan:` questions in the design; the design locked the fix site (producer, signpost 4a) and the mirrored-oracle correction.
- No credentials, grants or paid operations: `env: []`, readiness `grants: []`, `akrogon status` shows no `Missing:` lines.
- No open limitation to preserve.
- Proof commands all use `AKROGON_BASE` runners: `bun test` (the configured runner behind `bun run test:technical-page-inventory`); no new proof machinery.
- Paid-launch count lines: none — no grant-covered operation ran or is planned.
