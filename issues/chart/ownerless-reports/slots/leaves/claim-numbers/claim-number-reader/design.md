# Design: claim-number-reader

## Binding decisions, verbatim

From issues/chart/ownerless-reports/forks/leaf-scope.md, Q1:

1. #953: one number reader used at all six scan sites, matching `\d{1,3}(?:,\d{3})+(?:\.\d+)?` before `\d+(?:\.\d+)?`, commas removed before the value is read. "$1,800" in a claim and on the page bind as 1800; "1, 2" stays two numbers. Rejected: `[\d,]+` (merges list punctuation, C). Decided by the report's Expected.

Correction 2026-12-01 (A, after final-shape check B G7, G8), Q1 part:
- Q1: the grouped pattern ends with `(?!\d)`, so "1,8000" falls back to the plain pattern (1 and 8000, as today) instead of reading 1800 and 0.

Exclusions: the report's "three to four" side effect is digit matching, not comma splitting, and stays out of scope (C). Waits, #955 and the other leaves of this chart are not this leaf's.

/home/ivan/.akrogon/releases/04ea7eda86151339397addffab536d10aa89e63f/skills/chart-issues/assets/standing-design.md

Interpretation: no new machinery; proof is the leaf's own cases in the existing test file at the real boundary (the contract functions), each criterion's case failing before the change (bug fix rule). No script decides model output here: the reader is mechanical with one right answer per string.

## Leaf architecture

- Owned surfaces: `content-weaver-contract.ts` and its test file `.claude/skills/write-satellite-content/test/content-weaver-contract.test.ts`. The contract file gets one exported or module-level number reader replacing the six inline regex uses (`fact.claim.matchAll` sites, the `of\s+(?:the\s+)?` scan, `reviewText.matchAll`, `printedNumbers`).
- The `of <n>` scan keeps its `of (the)` prefix and reads its number group with the same grouped pattern.
- Consumers relying on the changed numbers: claim binding during page assembly, content-review and content-verify, all through this file's functions. A search of `write-satellite-content/scripts` and `_shared/libraries` for the number pattern finds only these six sites; `finding-records.ts` holds the `claim_binding_missing` text and no scan (B leaf review C2).
- `printedNumbers` returns comma-stripped strings: its callers pass them straight to `Number(...)`, and `Number("1,800")` is `NaN` (C leaf review 4).
