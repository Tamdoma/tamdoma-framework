# Implementation report: js-error-count

Serial-solo run (plan U1, one unit — no workers, no sub-briefs).

## Base and head

- Base: `3c82a850ed` (fetch + rebase at pass start: branch already on current `origin/main` tip; `AKROGON_BASE` unchanged).
- Committed head: `3b749eecd0`.
- Commits:
  - `1b22706fc` `test(js-error-count): literal js_error_present cases; mirror emits only on a positive count` — test commit before product code, `Test-Change:` trailer.
  - `3b749eecd` `fix(js-error-count): emit js_error_present only on a positive JS Error count` — the D1 emitter fix.

## Changed files

- `.claude/skills/test-audit-technical-seo/test/ingest-spider-findings.test.ts` — corrected the `SPECS.javascript` mirror line (false expectation that copied the old non-empty-cell test; brief + #785 cited in the trailer) and added the literal `js_error_present` test. Committed `1b22706fc` at plan.synthesis.
- `.claude/skills/test-audit-technical-seo/scripts/ingest-spider-findings.ts` — D1: `js_error_present` emits only when `num(c["JS Error"])` is a positive count. Committed `3b749eecd`.

Docs: none affected (no doc names `js_error` or the predicate; recorded in plan.md, unchanged).

## Commands and proof

| Criterion | Command | Head | Result |
|---|---|---|---|
| C1 + C2 | `akrogon run-check --name "technical-page-inventory" -- bun run test:technical-page-inventory` | `3b749eecd` | 109 pass / 0 fail, 9 files, 6.64s — `check technical-page-inventory: 0 check-technical-page-inventory-1795274121578-2956810.log` |
| checks | `akrogon verify` | `3b749eecd` | green — `verify leaf 3b749eecd0…: green` |

- C1: `js_error_present follows the JS Error cell…` passes — `0` → none, `2` → present, empty → none, literals. Shown failing before the fix in planning reds (`js-error-red-as-written`: the `0` row emitted the fact, 55 extra addresses).
- C2: the same test's unmutated g2b run asserts 57 `javascript` findings with zero `js_error_present`; the criterion-1 full-pack mirror diff over all three committed bundles is green — 0 of 57 carry the fact.
- Red evidence kept in `implementation/check-js-error-red-*.log` beside this report; no red required a known-red judgment — the only reds were the planned pre-fix demonstrations.

## Grants / paid launches

None. No grant-covered operation ran; no count lines.

## Known limitations

- The committed g2b recording under `kit/fixtures/recordings/` still shows `js_error_present` on its pages — evidence tied to its captured inputs (signpost 5a), not re-derived; `ingest-recording.test.ts` asserts structure only and stays green.
- No unverified criteria; both done-criteria are proven above.
