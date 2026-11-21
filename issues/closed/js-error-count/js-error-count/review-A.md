# Review A: js-error-count

check.review, slot A. Blind initial review (peer B's review not read).

- Base: `3c82a850ed`
- Reviewed head: `3b749eecd0` (commits `1b22706fc` test + `3b749eecd` fix)

## Diff vs plan and criteria

Diff is exactly the planned U1 surface: one predicate line in `EMITTERS.javascript` plus the mirror line and the new literal test in `ingest-spider-findings.test.ts` — 42 insertions, 2 deletions across the two owned paths. Nothing outside the leaf architecture; design exclusions (rest of the mirror, Word Count Change, redirect chains) untouched; no consumer repo touched (signpost 6a); recordings not hand-patched.

- C1 (`0` → none, `2` → present, empty → none, literals, fail-before shown): met. The test asserts literal addresses on the real ingest CLI over the real g2b bundle with `JS Error` mutated to `0`, `2` and empty — the smallest real boundary, values not mirror-computed. Shown red before the fix at planning: `js-error-red-as-written` (the `0` row emitted the fact, 55 extra addresses) plus deliberate-break reds for the empty (`!== 0`) and `2` (`> 5`) directions.
- C2 (0 of 57 g2b findings carry the fact; full-pack comparison green): met. The fresh-bundle run asserts literal 57 findings and `toEqual([])` on the fact; the criterion-1 mirror diff over all three committed bundles is green on the head.
- Predicate semantics: `(num(c["JS Error"]) ?? 0) > 0` — `0`, empty, non-numeric and negative all yield no fact, matching the brief's "parses to a number above 0". `js_error` evidence still copies the raw cell, per design.
- `Test-Change:` trailer present on `1b22706fc`, naming the added cases and the corrected expectation with its source (brief + #785); the test file matches `src/test-files.ts`. The false-expectation correction carries its cited reason.
- Docs: `grep -rn "js_error\|JS Error" --include="*.md"` under the skill finds only the registry column list in `spider-findings-ingest.md` (a column name, not the predicate). No documented behavior changed; no doc or index pointer needed updating. No `AREA.md` in the diff.
- Evidence on head: `akrogon run-check` technical-page-inventory 109 pass / 0 fail; `akrogon verify` green on `3b749eecd` (receipt + `check-cheap-*.log` kept).
- Count lines: no grants, no paid launches; the kept `check-*.log` set matches the four recorded runs exactly.

## Findings

None. No Fix, no Nit.

## Verdict

`ready` — both done-criteria proven on the reviewed head, minimal diff, docs unaffected.
