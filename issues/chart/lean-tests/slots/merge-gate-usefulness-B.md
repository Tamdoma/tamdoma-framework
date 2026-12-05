# merge-gate usefulness, slot B (2026-12-05)

Correction to merge-gate-B.md: with bases resolved properly the split is 101 unchanged and 132 changed, not 127 and 106. The 60 outside-folder episodes become 63 (21 product, 42 test-only).

## 255 red merge episodes since 2026-11-01 (554 green runs, 433 red)

| Bucket | Episodes | Reading |
|---|---|---|
| Green with leaf patch unchanged | 101 | Flake or main moved. No catch. |
| Never green | 22 | 21 landed anyway, 1 open. |
| Fix touched only tests, fixtures or expected values | 89 | Stale pin, wiring or re-record. |
| Fix changed product code | 43 | The catches. |
| of 43: no failure names stored (before 11-12) | 8 | Unknown test. |
| of 43: failed in a cheap script (lint, typecheck) | 3 | Cheap catches these. |
| of 43: test in a folder the leaf touched | 11 | Area tests catch these. |
| of 43: test in a folder the leaf did not touch | 21 | My read: 17 real, 3 flake coincidence, 1 unclear. |

## Notes

1. Test-only examples: `verify-aliases` (`package.json` wiring, 6 leaves), `scratch-root-inventory` (3), `client-voice-spine` re-records (2).
2. Timeouts, kills, setup: 2 setup failures and 3 killed runs (exit 137) of 433. No red run fails only on timeouts. Timeout names are stored since 11-25 only: 4 of 32 red runs carry one beside assertion failures. No catch rests on these.
3. Cross-folder product catches: 17 real in five weeks, one per 33 landed leaves. Zero or one already sits in cheap.
   - 18 of the 21 failing test files are in `.claude/hooks/tests`. Those 31 files sum to 89 s of recorded file time.
   - In 17 of 21 the failing test file names a product file the leaf changed, so a leaf-side run of "tests that mention a changed file" would have selected them. Real misses: `checkout`, `accept-covered-edits`.
   - Real: `extraction-manifest-path` (`batch-lane.ts`), `unit-complete-by-own-content` (`unit-outcomes.ts`), `verify-reviews-repairs` (`advance-phase.ts`), `page-data-build-entry`.
   - Flake coincidence: `repair-round-bound`, `effort-from-transcript`, `phase-contract-tables`.
4. Where else the 17 would surface, best reading, not traced:
   - 8 are contract scans over skill, blueprint or manifest text: a consumer run, or nowhere for doc bindings. They are static, so cheap could run them.
   - 9 are behaviour tests of shared or workflow scripts: a consumer run, or the leaf's review if it runs the referencing tests.
5. Never green: 21 landed in the same attempt as their last red. 8 on 11-01 have no names. 13 on 11-15 to 11-17 all failed `skills-typecheck-switch`, so I infer akrogon's main-red cover let them land. 1 is open: `satellite-content-test-audit`.

## Method limits

- Titles are matched to files by text. Folder means directory. Test-side files are recognised by path.
- Patches are compared per file by changed lines. The base is exact for 51 of 132 changed episodes and taken from the attempt's time window for 81, where a restack can give a false "changed".
- A product edit after a red does not prove a defect. "Real" is my reading, not a rerun.
- The "mention" selector is hindsight, unconfirmed by a trial.
