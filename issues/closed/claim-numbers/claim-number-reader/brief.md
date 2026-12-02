# Brief: claim-number-reader

## What

`.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` reads every number through one reader that accepts strict 3-digit comma groups (`\d{1,3}(?:,\d{3})+(?!\d)(?:\.\d+)?`, tried before `\d+(?:\.\d+)?`) and removes the commas before reading the value. All six scan sites use it: the dossier-claim scans, the `of <n>` scan, the review-text scan and `printedNumbers`. Observable: a sourced "$1,800" binds to page text "$1,800" as 1800, so pages no longer have to print "$1800".

## Why

Every scan uses `/\d+(?:\.\d+)?/g`, which stops at a comma, so "1,800" reads as 1 and 800 on both sides and a correctly formatted sourced figure fails `claim_binding_missing` (#953).

## Done-criteria

1. A dossier fact whose claim holds "$1,800" and a page printing "$1,800" with a claim binding to it pass claim binding, with the printed value read as 1800. Proof: own-test form, a bug fix, so each case is shown failing on the base first.
2. "1,800" on one side and "1800" on the other read as the same value 1800.
3. "1, 2" and "in 2026, patients" still read as separate numbers (1 and 2; 2026), "12,500.5" reads as 12500.5, and "1,8000" reads as 1 and 8000 as it does today.
4. A page printing the dossier's "$1,800" with no claim binding fails `claim_binding_missing` on the normalized value 1800. A page printing only "$1,900" against a "$1,800" fact is outside this coverage check: this leaf does not validate price mismatches (operator scope decision 2026-12-01, consult claim-number-reader-1).
