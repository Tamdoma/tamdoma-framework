# Final yield — satellite-render-test-audit (F1, both batches)

Written by F1 after its own commit `eb68892b27` (branch `audit-f1` at parent head `1d574bcd69`).
Extends X1's first-batch report `yield.md`. Zero rescued files existed in this leaf (plan D3/D10),
so nothing was ever fixed — deleting tests fixes no causes. Computed from the verdict tables in
`implementation/verdicts/` and the final diff `e6e6ec18ec...eb68892b27`.

## Totals

| Batch | files | inventory cases | cases deleted | cases kept | files edited (partial) | files whole-deleted | files untouched |
|-------|-------|-----------------|---------------|------------|------------------------|---------------------|-----------------|
| T1 (often-changed, X1) | 18 | 522 | 45 | 477 | 11 | 0 | 7 |
| T2 (the rest, X2+X3) | 62 | 467 | 55 | 412 | 23 | 0 | 39 |
| **Total** | **80** | **989** | **100** | **889** | **34** | **0** | **46** |

Cases fixed: 0 (vacuous — no R files, plan D10).

### Delete-verdict codes across all 100 deletions

| code | T1 | T2 | total |
|------|----|----|-------|
| TEXT | 22 | 7 | 29 |
| CAUGHT | 18 | 25 | 43 |
| DUP | 5 | 20 | 25 |
| NOFAIL | 0 | 3 | 3 |

(T1 sums 45; T2 sums 55. NOFAIL cluster: variant-assignment 2, homepage-directions 1.)

### Fixture deletions (F1, plan D11 sweep)

8 orphan fixture files deleted in commit `eb68892b27` — `site-nav/` 5, `chrome-copy-e2e/` 2,
`no-photos-page.html` 1. All orphaned before this leaf began (their reader tests were deleted in
earlier leaves); proven by fresh whole-repo grep plus green-before/green-after reader runs.
These are fixture files, not cases; they are outside the case totals above.

## Per-batch notes

- T1 batch: matches `yield.md` (X1) — X1's report counted 19 files/532 inventory because the
  one T2-U8 file `check-site-design-state-contrast.test.ts` (10 inv, 1 deleted) was executed in
  X1's commit. Re-partitioned by tier here: that file's numbers sit in T2 in this table. X1
  executor totals unchanged: 46 cases deleted in its commit (45 T1 + 1 T2-U8).
- T2 batch: X2 deleted 20 cases (10 files), X3 deleted 34 cases (12 files); the remaining T2-U8
  case deletion rode in X1 as noted. Executor totals: 20 + 34 + 1 = 55.
- Whole-file deletions: zero — every file carries KEEP rows, so every case removal was a partial
  edit. No package.json line or token was removable (every script line's file set intact).
- Protected files: byte-unchanged across the whole leaf diff (A4 proof: `git diff` empty over all
  10 protected files and `renderers/`).
- Runner files: all three verdicted KEEP, byte-identical on the leaf diff.
