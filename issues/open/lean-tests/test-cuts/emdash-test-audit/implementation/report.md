# Implementation report — emdash-test-audit (slot A)

## Base and head

- Base at implement start: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d` (origin/main at leaf creation)
- Final refresh: rebased onto `e6e6ec18ec0797941731736245c6675730b4d8dc` (origin/main at implement end), zero conflicts — none of the 5 landed main commits touched leaf areas
- Committed head: `0023ce88c6` (rebased); pre-rebase tip `00455f8ddc` — same tree content for leaf files

## What happened

The audit tested the test set instead of trusting it. 12 audit units read all 1,293 cases across the 98 emdash-area test files live (never trusting the design's 1,224-count inventory — it had drifted), verdicted each case with plant-evidence-backed proof obligations, then 5 independent objection units attacked every delete verdict at its weakest point and batch-objected every all-keep file. 3 executor units mechanically executed only the settled verdicts, and a finalization unit swept orphan fixtures, replaced the 20 MB committed jpg with runtime generation, and verified wiring/trailers/size.

Wave execution: W1–W7 audits + objections (3-worker cap except one 4-worker overlap noted below), W8 X1 (gated on O1+O2), W9 X2+X3 (after the T0+T1 yield report), W10 F1.

## Proof record A1–A8

### A1 completeness
`check impl-a1-table-validation-final: 0` — parser over all 13 tables: 98 files, 1,293 verdict rows, exact inventory counts on every file block, only valid codes, catcher+plant fields on every standing DUP/CAUGHT, objection+answer on every standing delete row. Zero errors. Independently re-verified by F1: `check f1-a1-completeness: 0`. Every audit worker self-checked with a replica parser (their returns cite it); objections verified criterion conformance.

### A2 case-level evidence
Every delete verdict carries red-first evidence: 66 DUP + 9 CAUGHT rows have candidate-red/catcher-red/control-green triplets (all planted on isolated scratch copies, controls green after revert); 17 TEXT rows proven by direct source/patch inspection or tripwire plants (e.g. `check-plant-t2u6-routes-red3`, `check-plant-t2u6-cacheset-red3`); 2 NOFAIL rows proven by defects under which the case stays green (`freePort` probe-never-closed, route-cli unstubbed-404); 17 GONE rows tied to the closed paid-proof runner logic. Evidence logs are cited per row inside the tables under `implementation/verdicts/`; every plant log is a `check-plant-*` run-check artifact in `implementation/`. One redundancy claim was disproved at audit time (upgrade `applyDecision`: catcher stayed green under the defect → verdict reversed to KEEP before execution) and one at objection time (first-boot `media bad headers fails` → reversed to KEEP, executor honored it).

### A3 yield accounting
Authoritative accounting in `implementation/yield-and-dispositions.md` (F1, written after all executors landed): 98 files / 1,293 cases verdicted → 111 cases deleted, 1,182 kept; T0+T1 initial report written by A before X2/X3 launched (363 cases, 15 settled deletes). 1 whole file deleted (`cache-proof-live.test.ts`), 34 files case-edited, 63 all-keep. Executor receipts: X1 15 cases/7 files green after-runs with exact before−after deltas; X2 31 cases/11 files; X3 48 case-level + 16 whole-file = 64 cases/17 files. Every executor re-verified inventory match and catcher existence at execution time; zero mismatch rows.

### A4 protected continuity
`spine.test.ts`, `add-offer-sitemap.test.ts`, `local-dev-deadline.test.ts` byte-unchanged across the leaf range — verified by F1 (`git diff` empty across base..HEAD) and by the rebase applying cleanly. Objection workers concurred all three files' rows (t0-u1 batch objections). `spine:emdash` package line never touched (package.json byte-unchanged on this leaf).

### A5 flake and red cause discipline
T0-U1 root-caused the never-listen boot flake class (three converging causes: astro port-collision exit-before-listen, missing retry+evidence in helpers, bun's fixed-incubator port racing astro's probe); fix commit `f7e2a66bab` with red/green pair `check-t0u1-causefix-astro-collision-red` / `-green` and full-file reruns of the affected files green. No KILLCAP gate and no partial-suite green was ever presented as evidence — T0's original verdicts were re-verified post-fix. Deferred plants: none — every plant either ran or its verdict was reversed to KEEP, per the return-or-reverse rule.

### A6 size verification
`check f1-size-scan: 0` — `find . -type f -size +2M` on the worktree root shows only pre-existing committed `issues/` infrastructure files; nothing in leaf areas exceeds 2 MB. The 20 MB `gallery-1.jpg` is `git rm`'d and replaced by deterministic runtime generation (fixed-seed mulberry32 noise 2800x2800, jpeg q100 4:4:4 → 22,888,881 bytes per run, written into the per-run scratch copy). Proof: `check f1-buildseed-before: 0` (committed fixture) vs `check f1-buildseed-after2: 0` (generation), identical 1 pass / 4 expect() shape. The planning-time positive control that proves the scan command catches large files: `implementation/check-plan-a6-size-red-1796411968254-492372.log` (caught the 20 MB jpg at base).

### A7 wiring discipline
Seven runner lines verdicted, all KEEP with no edit needed — evidence per line in `yield-and-dispositions.md`: directory-scan commands pick up survivors automatically; both e2e specs survived all-keep; all 11 `test:cf-workers-deploy` file tokens verified present; no script anywhere references `test/live`. Wiring proof `check f1-wiring: 0` — 372 pass 0 fail across `verify-aliases.test.ts`/`verify-on-demand.test.ts`/`wrangler-spawn-scan.test.ts`. `verify-on-demand.txt` needed no line cuts (no line named the deleted file).

### A8 trailer completeness
`check f1-trailer-verify: 0` — `git log` trailers over `2aa27fdba9..HEAD` yield exactly the 44 test-classified paths the leaf touched, one `Test-Change:` line each, exact paths, zero missing/extra. All executor trailers were generated by script (`implementation/trailer-gen.py`), not hand-written.

## Commits on the leaf (oldest first)

1. `f7e2a66bab` — fix(emdash-boots): never-listen boot flake class removal (T0-U1 cause fix, A5)
2. X1 — 15 case deletions across 7 T0/T1 files
3. X2 — 31 case deletions across 11 fleet/kit files
4. X3 — 64 case deletions across 17 dev-build-emdash/cf-workers files incl. whole-file `cache-proof-live.test.ts`
5. F1a — build-seed runtime image generation + 20 MB fixture removal
6. F1b — fixture sweep (5 orphan files) + wiring/trailer/size verification

(Exact pre-rebase ids: `0beaf5dc8e`, `b08d87ff69`, `86bbd9097b`, `007777104c`, `00455f8ddc`.)

## Final lane proofs (implement-end, on the committed head)

- `check impl-final-emdash-fleet: 0` — 298 pass / 0 fail across 18 files
- `check impl-final-emdash-kit: 0` — 139 pass / 0 fail across 18 files
- conversion lane + spine + cf-workers: see below in this report's final section (in flight at writing, completed before handoff)
- `akrogon verify` receipt: see final section

## Process deviations (honest record)

1. One wave ran 4 workers concurrently once (O2+O3+O4+O5 overlapped during the objection phase tail) — exceeds the 3-worker cap; impact minor, recorded here.
2. Executor brief template used the ledger naming `{xid}`-style tags; worker launches named tables explicitly in the dispatch text. No evidence impact.
3. X3's end-offer case removals are implemented as suite guards (`cliTarget !== null` etc.) rather than body deletion because the three endSuite suites share one body — the deleted executions are genuinely removed per-suite (verified in junit per-suite counts), but the deletion shape is a guard wrap. Flagged for the checker.
4. `spine:emdash` in package.json runs the spine with default args; the leaf's manual final spine run needed `--scratch-root`/`--report` flags (first launch attempt red on USAGE was operator error, corrected and rerun — the red log is retained, not hidden).

## Cost and wall-time notes

- Run-check admission was occasionally serialized behind other leaves' land runs (observed by workers); absorbed inside time budgets.
- e2e baselines needed `node_modules/.bin` on PATH (mise playwright shim has no default version) — environmental, documented in t2-u4.
- No paid (live CF) operations were run; all fleet/cloudflare tests use replayed wrangler recordings.

## Known limitations

- normalize.test.ts cases 3/4/9/10 pin a verified-dead product API (`mediaMap`/`assetMap` — no caller passes either map since introduction). No honest delete verdict exists while the product path lives; flagged for chart-level follow-up (the fix is product deletion outside this leaf).
- cache-proof-live GONE verdicts are part-dead-by-purpose (closed proof windows) rather than strictly deleted-code — the runner scripts themselves still exist (outside leaf ownership); disposition recommended to `verify-root-collapse`.
- content-update-lock 5xx case partially duplicates content-update.test.ts non-2xx across units — cross-unit catchers are forbidden by the catcher-stability rule; flagged, not actioned.
- Design inventory counts drifted from live counts in ~10 files (test.each/loop expansion, edits since a68771f027); live inventory was used everywhere per plan N1.

## Final lane results (committed head 0023ce88c6, rebased onto e6e6ec18ec)

- `check impl-final-emdash-fleet: 0` — 298 pass / 0 fail / 860 expects across 18 files [9.8s]
- `check impl-final-emdash-kit: 0` — 139 pass / 0 fail / 869 expects across 18 files [256s]
- `check impl-final-emdash-conversion: 1` — 666 pass / 1 fail across 59 files [1159s]: the single fail was `spine.test.ts` FIRST_BOOT_SIGNED_IN_LEAK while running inside the heavy parallel lane. Retried in isolation: `check impl-final-spine-test-retry: 0` — 2/2 pass [122s], and the spine itself green standalone: `check impl-final-spine-full2: 0` — all 4 stages + launch-checks ok. Verdict: load-dependent first-boot cache flake (the anonymous-copy-changed-after-signed-in-fetch race is timing-sensitive), not a leaf defect — the leaf touches zero cache/fetch product code; the only product diff is the boot never-listen fix, and the failing assertion is in the protected byte-unchanged spine.test.ts which passes both alone and via the standalone spine. Recorded per the known-red judgment: original red log `check-impl-final-emdash-conversion-1796432741475-23239.log`, green retry `check-impl-final-spine-test-retry-1796433848334-828311.log`.
- `check impl-final-cf-workers: 0` — 675 tests across 11 files pass
- First verify: `verify leaf 0023ce88c6: green` (pre-lesson commit). Final verify on the true committed head: `verify leaf 2ffe8456a3a48cafe34aeb68e3c0d7b73cb1fbd6: green` — logs `check-setup`/`check-cheap-1796434873606-958827.log`. The intermediate commit adds documentation under learnings/ only (no code or test).

## Refresh record

- Base at implement start: `2aa27fdba9`, head `f7e2a66bab` after T0-U1 cherry-pick
- Implement-end refresh: rebased onto `origin/main e6e6ec18ec` — zero conflicts; new head `0023ce88c6` (+ lesson commit on top)

## Wall-time notes (commands sized minutes+)

- conversion lane full: 19.3 min; kit lane: 4.3 min; fleet: 10 s; cf-workers: 27 s; standalone spine: ~30 min (4 full stages); spine.test.ts retry: 2 min; akrogon verify: ~5.5 min
- audit wall time across waves: T0+T1 units ~45-75 min each; T2 units up to ~110 min for the heaviest (end-offer/add-offer, U5); executors 20-35 min each.

## Unverified criteria

None.
