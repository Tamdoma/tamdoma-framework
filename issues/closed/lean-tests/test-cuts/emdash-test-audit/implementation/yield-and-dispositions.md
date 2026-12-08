# Yield report and dispositions — emdash-test-audit (F1, final)

Written by F1 after all executor units (X1, X2, X3) and F1's own finalization commits landed on the lane. Totals parsed from the verdict tables in `implementation/verdicts/`.

## Files and cases deleted/kept/fixed — final totals

Verdict tables cover 98 files, 1,293 verdict rows (live inventory at audit time; the design's 1,224 entry inventory drifted with files edited since a68771f027, handled per plan N1).

| Tier | files | cases verdicted | cases deleted | cases kept | cases cause-fixed (A5) |
|------|-------|-----------------|---------------|------------|------------------------|
| T0 (8 R files) | 8 | 37 | 1 | 36 | 8 R-file cause groups fixed in T0-U1 (f7e2a66bab): the never-listen boot flake class removed in kit/emdash/local-dev.ts + offer-hub.ts |
| T1 | 13 | 326 | 14 | 312 | — |
| T2 | 77 | 930 | 96 | 834 | — |
| **Total** | 98 | 1,293 | 111 | 1,182 | 8 |

File-level outcome: 1 whole file deleted (`dev-build-emdash/test/live/cache-proof-live.test.ts`, all 16 cases GONE — paid-proof logic pinned values of closed leaf windows), 34 files case-edited, 63 files all-keep. F1 additionally deleted 5 orphan fixture files (D11 sweep) and the 20 MB `IMAGE_TOO_LARGE` negative fixture (D14, replaced by runtime generation). Protected files (`spine.test.ts`, `add-offer-sitemap.test.ts`, `local-dev-deadline.test.ts`) are byte-unchanged across the leaf range — `git diff --stat <base>...HEAD -- <three paths>` empty.

## Runner-line verdicts (seven lines, D12/D13)

| script line | verdict | evidence |
|-------------|---------|----------|
| `test:emdash-conversion` | KEEP, no edit | directory scan of `dev-build-emdash/test/` picks up survivors automatically; directory retains dozens of surviving files |
| `test:emdash-kit` | KEEP, no edit | directory scan of `dev-build-astro/test/emdash-kit/`, survivors remain |
| `test:emdash-fleet` | KEEP, no edit | directory scan of `admin-emdash-fleet/test`, survivors remain |
| `test:e2e:emdash-kit` | KEEP, no edit | spec survived all-keep |
| `test:e2e:emdash-conversion` | KEEP, no edit | spec survived all-keep |
| `spine:emdash` | PROTECTED, never touched | D9 |
| `test:cf-workers-deploy` | KEEP, no edit | all 11 file tokens verified present in the tree at F1 execution (edited but not deleted) |

No script references `test/live` anywhere (grep of package.json and repo-wide); the only whole-file deletion, `cache-proof-live.test.ts`, was inside the `test:emdash-conversion` directory scan, so no script-line token existed to cut. `verify-aliases.test.ts` reads the `test:emdash-kit`/`test:e2e:emdash-kit` lane tokens, which independently anchors those lines. Package.json is byte-unchanged on this leaf; wiring check green: `check f1-wiring` — 372 pass, 0 fail, 2,069 expect().

## Live-runner disposition (recommendation only — nothing deleted here)

`test/live/` one-off paid-proof scripts (`cache-proof-live.ts`, `fresh-bringup-live.ts`, `launch-recovery-live.ts`, `cache-proof-report.ts`):

Recommended disposition: **delete under `verify-root-collapse` or the script-cleanup leaf, not this leaf.** They are committed paid-proof runners whose leaf windows closed (their README restricts them to leaf grant windows; `cache-proof-live.test.ts`, the only case-bearing logic file over their measured rows, is deleted on this lane as GONE). Nothing invocable by any verify lane reads them, and deleting product-adjacent proof scripts no test reads is outside this leaf's ownership per D13. ~180 KB of dead script weight in four files.

## Fixture sweep outcome (D11)

Deleted as proven orphans (whole-repo git grep, before/after reader runs green with identical expect counts):

- `.claude/skills/admin-emdash-fleet/test/fixtures/health/content-scheduled-future.json`
- `.claude/skills/admin-emdash-fleet/test/fixtures/health/graphql-worker-errors.json`
- `.claude/skills/dev-build-emdash/test/fixtures/upgrade/gate-record-open.json`
- `.claude/skills/dev-build-emdash/test/negative/write-profile/ALIAS_DATA_IMPORT/` (2 files; only reader case cut in X1 as a planted DUP)

Never deleted: `admin-emdash-fleet/test/fixtures/export-raw.sql` — read by `admin-factory-update/test/release-strays.fixtures.ts` outside this leaf (per brief and D11). `unnamed-my-offer`/image fixtures under build-seed are input to conversion, not orphans. `negative/write-profile/wpid-collection-mismatch` and `wpid-ambiguity-loss` do not exist in the tree — the T0 deferred entries never materialized as fixture dirs, nothing to sweep.

## build-seed runtime generation (D14)

`IMAGE_TOO_LARGE for an oversized image`: before (committed fixture) 1 pass, 4 expect() calls (`check f1-buildseed-before`); after (fixture deleted, generation live) 1 pass, 4 expect() calls (`check f1-buildseed-after2`), with identical output assertions. Full-file build-seed run after the sweep: 19 pass, 178 expect() (`check f1-fixture-buildseed-after`). Generation is deterministic: fixed-seed mulberry32 noise at 2800x2800x3, jpeg quality 100 with 4:4:4 chroma subsampling lands at 22,888,881 bytes, over the 20 MB budget.

## Size scan (A6)

- A's positive control `find . -type f -size +2M -not -path './.git/*' -not -path './node_modules/*'` on the worktree root: `check f1-size-scan` exit 0 — the only hits are pre-existing committed `issues/` files (`issues/closed/suite-regrowth/evidence.tar.zst`, `issues/log.jsonl`, `issues/timings.jsonl`, `issues/verify-runs.jsonl`); nothing over 10 MB anywhere; no file over 2 MB exists in leaf test areas.
- Leaf-root scan (`git ls-files` over the four leaf test dirs, 512 KB threshold): `check f1-size-scan-leafroots` exit 0 — the sole hit is `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (763 KB), which is a test-logic file, not test data; the criterion covers test-data files. Largest test-data file remaining: `export-raw.sql` at 151 KB (protected), then `emdash-kit/site/bun.lock` at 184 KB.

## Trailer verification (A8/D15)

`check f1-trailer-verify` exit 0: `git log --format=%(trailers:key=Test-Change,valueonly,unfold)` over `2aa27fdba9..HEAD` yields exactly the 44 test-classified paths the leaf deleted or modified, one line each, exact path match, zero missing, zero extra. No repair commit needed.

## Completeness (A1)

`check f1-a1-completeness` exit 0: all 98 files verdicted, every inventory case covered, codes valid, catcher/plant fields present where required.
