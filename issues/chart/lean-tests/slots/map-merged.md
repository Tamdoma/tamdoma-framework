# Map merged: lean-tests (A, B, C)

Sources: slots/map-A.md, map-B.md, map-C.md. Tags name the slots that wrote a line. "checked" marks a fact A re-ran.

## Agreed facts

- Renderers: 52 frozen versions (1.0.0..1.19.0), 51 MB, not 26 (A,B,C, checked). Two loops touch every version: `record-expectations.ts` in rest-d and `site-address-binding.test.ts:441-449` in core-lane-a (B).
- Merge verify 2026-11-23..12-03, n=235: first-run red 114, rescued by rerun 52, final red 62 (A,B,C, checked). Of the 62, 21 later passed on the same `patch_id` with no code change (C, checked). Repairs after a final red: 23 of 55 changed only tests or fixtures, 30 both, 2 only source (B). Real leaf breaks are about 32 to 37 of 235 (B,C). Median 447 s, p90 723 s (B,C).
- Flakes sit in tests that start servers, browsers or process trees: emdash local server and conversion, Cloudflare deploy service-worker tests (`deploy-core.test.ts`, 15k lines), satellite chain recorded-audit and fixture-weave; plus `unit-verdict-blocks.test.ts` and `redeploy-reconcile.test.ts` (B 42 of 52 rescues in those families; C table; A keyword 84 of 114). The same families fill the slowest-test list (A,B,C).
- `dev-build-emdash`: 100 test files, 12 of the 20 slowest tests, 18 of 52 rescues, 11 of 62 final reds (C). Reached only by two extensions; its fate is an N1 mark (shared map E5).
- `akrogon flaky` entries in INTAKE are stale (last 2026-11-08..11-13); today's reds come from the families above (C).
- Spine replays already are headless end-to-end tests: no network, no model spawn, seconds each (A,B,C). No test walks one whole blueprint through the real hooks; `technical-seo-fix` (second most used) has no spine (B, C).
- Fixtures 245 to 257 MB under hooks fixtures, about 307 MB with skill and integration fixtures (C); 3,760 identical copies, 44.8 MB (B,C); DataForSEO answers 59 MB (C); `unit-outcome` PNGs 45 to 47 MB (B,C); 9.9 MB `og-image.jpg` (C).
- Size and growth: 935 to 985 test files, about 400k lines (A,B,C). 49 test files on 2026-08-01 (B). 82% of test files never failed in 1,942 runs since 2026-11-12 (B).
- Pure text pins are a small share: 35 to 62 files (A,C); up to 110 files read framework markdown and assert on it (B).
- akrogon needs only `checks`, `merge_checks`, `merge_covers`, `rerun` and Bun's `(pass)`/`(fail)` lines; nothing depends on the 188 names or lanes (B,C). Non-`bun test` checks show up as nameless `(script)` reds and cannot be rerun singly (C).
- Regrowth cause sits in akrogon: plan-issue writes a test per done-criterion (`AK/skills/plan-issue/SKILL.md:55`, checked); a new test needs no cited source while a change or deletion does (B,C); `verify-aliases.test.ts:708` forces every new file into verify (B). Five earlier charts kept every check and only sped up (A,B,C).
- Tests and fixtures ship to every consumer (`release-build.ts:15`) (B).
- `TAMDOMA_VERIFY_JOBS` exists in `run-verify-stages.ts:144` and is unset (C, checked).
- `issues/config.yaml` passes three Google OAuth secrets to every check and no test uses them (B).

## Forks

### F1 · The kept end-to-end set
- Existing spines, trimmed to the important outcomes; new test only where an outcome has none (A).
- Existing spines plus E9, a scripted whole-blueprint walk through real hooks and `advance-phase` with recorded outputs (target under 60 s), and E4, a technical-SEO spine (B).
- Eight compact spines in two tiers: tier 1 in verify (walk control, one website build plus gates, SEO planning, client voice, backlink, satellite current renderer, Formspark with a twin, factory update), tier 2 the paid bench per chart (C).
- Agreed: no live model in verify; paid runs stay 3a records (A,B,C). Spines prove our scripts between model calls, not the model (B,C).
- Differ: which new tests (B: E9, E4; C: website build spine, Formspark spine; A: none until a gap is named). B's E9 covers the host walk; C's spine 2 covers a built site.
- Spike (B): real `claude -p` against a scripted fake model server, zero tokens. Unchecked (fog).

### F2 · How tests are cut
- Classes approved once by the operator (5a style), one ledger per class: failure it could catch, what still catches it, accepted gap (A,B,C).
- Classes named: wording pins, source-shape pins, byte-freeze pins, wiring tests, criterion-named proofs, self-tests repeating a `bun test`, one-off proof runners, tests of deleted parts, frozen renderer sweep (B C1-C9; C C1-C7; A).
- Stay: `tsc`, lint, scans, schemas, `contracts:verify`, secret-env validators, N3 protection negatives, crash and kill recovery, races, old-data migration (B,C).
- Guards: sample 10 files per class and narrow the class if more than 2 have no kept test that fails for their bug (B, from S11: a third of deleted tests came back); planted-defect record on the kept set (A,B,C).
- Differ on mixed files: a model reads each area with history (edits versus real-fix catches) (A,B PQ1); clean only when a spine replaces them or their chart touches them (C).

### F3 · Heavy and flaky tests (merge reds)
- Server, browser and process-tree tests: cut to the kept set and run them serially (B); replace `deploy-core` service-worker timing tests with state tests, fix `unit-verdict-blocks`, `redeploy-reconcile`, `factory-update`, set `TAMDOMA_VERIFY_JOBS=4` (C); each kept or removed by outcome, flaky ones get one cause fix or removal (A).
- emdash: out of default verify now pending N1, or one fast smoke if kept (C); a freeze mark generally means tests run only when the folder changes (B).
- Keep the rerun during the cuts; judge the chart by the rescued share falling (B).

### F4 · Fixtures and recordings
- Keep walk-control replays untouched until lean-walk-control lands (A,B,C).
- One recorded case per spine; store what the next stage reads; drop transcripts no test reads; trim service answers to rows read; assert facts, not bytes; stamp model, date, commit (A,B,C). Target under 15 MB (C) or under 30 MB (B).
- Verify never re-records; re-record in the leaf that changes the stage; bench output can serve (B). A stale replay must fail, never skip (B).
- Bench capture scripts stay where they are (A,B,C).
- After lean-walk-control, old hook transcripts become compact goldens (C).

### F5 · Wiring
- A few folder roots with `bun test --isolate` (static, tests, end-to-end), lanes and 188 names gone, `issues/config.yaml` keys unchanged (A,B,C). Each root fails on zero tests (B, LESSONS:48).
- Differ on order: last, after cuts (B); first, because `verify-aliases.test.ts` blocks unwiring (C). A: no position.
- `verify-aliases.test.ts`: deleted (B); replaced by a 40-line wiring test (C).
- Leaf runs the full merge command once it is fast (B only).

### F6 · Frozen renderers (split 3a detail)
- Out of verify via an on-demand command run when `renderers/` or the Bun version changes (B,C); both loops move (B). Newest version stays in the satellite spine (B,C).

### F7 · Digital twins
- No new twin; existing fakes cover every service tests reach (A,B). Make `offline-cloudflare` the one Cloudflare fake (B).
- Formspark twin now (about 120 lines, `Bun.serve`) replacing a 156 KB proof runner and orphan tests; portal twin after N8 (C, practitioners-C-2).
- Agreed: no twin for DataForSEO, Google, Ahrefs or the model; real browser only where the rendered page is the outcome (A,B,C).

### F8 · Stopping regrowth
- akrogon seeds (8a): a done-criterion is proven by a record by default and a permanent test only for an objective gap (B K1, C A); an added test needs a reason, a ledger deletion needs none (B K2, C B); per-script times (B K3); a rescue files a seed (B K4); `Test-Change` accepts a class glob (C D); flaky `--since` and a hard time budget (C C) (B,C).
- Framework side: a short named list of kept end-to-end tests, a new one is a chart decision (B); a budget test in `cheap` (fixtures ≤ 25 MB, no file over 500 KB, no `run-*-proof.ts`) and a 120 s warning (C); a time budget recorded as target, no gate (A).
- Differ: C's caps against the operator's 2026-10-13 words "don't put any caps, it must not be the solution" (`test-cost/forks/browser-cost.md`, B) and the 4a rule. C argues the caps are objective yes/no facts.

## Pitfalls (merged)

- Over-cutting by class: S11 restored 1,395 of 2,769 deleted tests. Removed by the 10-file sample and the planted-defect record (B,C,A).
- Walk-control replays cut early: listed untouchable until lean-walk-control (A,B,C).
- Bench breaks: capture scripts and `session-trace.ts` stay; fixture leaves check the bench capture commands (A,B,C).
- Stale replays pass: fail on mismatch, no skip (B).
- Agents weaken the few kept tests: akrogon's test lock and `Test-Change` stay (B,C).
- Zero-test green from a wrong glob; process leaks without `--isolate` (B,C).
- Cold lanes lose cover without N1 marks: keep one replay per unmarked blueprint (B).
- Deletions ship to consumers: ride one release (B, N5).
- Open walk-exits leaves extend test files a cut may delete: check their plans first (B).
- Bulk deletes need one `Test-Change` line per file until a class glob lands (C).

## Fog

- Fake model server spike (B G1).
- Exact class sizes: regex counts differ (A,B,C); the cut script makes the real lists.
- Cause of the `unit-verdict-blocks` flake (B).
- Token cost of one re-record (B).
- Which `test:*` scripts consumers call (B).
- Per-script times (B; akrogon keeps only the 20 slowest tests).

## Proposed fork order

1. F1 kept set (reshapes F2, F4, F7).
2. F2 cut rule and classes.
3. F3 heavy and flaky tests, with emdash.
4. F4 fixtures.
5. F5 wiring and order, with F6.
6. F7 twins.
7. F8 regrowth.

## After rebuttals (A, 2026-12-03)

- R1 (B X1, not re-run by A): repairs recomputed on each run's `patch_base`. Of 114 first-run reds: 52 rescued by rerun, 21 final red with the leaf patch unchanged, 28 fixed in tests or fixtures alone, 13 with a source change. 73 of 114 (64%) are flaky or not caused by the leaf; a source fix followed at most 13 of 235 runs. Replaces "23 of 55" and "32 to 37". The planted-defect sample draws from the 13.
- R2 (B X2): "a model reads each area with history" is A only. B lists by script.
- R3 (B X3): 220 of 235 merge verifies overlapped no other verify and 28% were still rescued: the flake cause is inside one run.
- R4 (B X4, C 3): `verify-aliases.test.ts` does not block deleting a test file; it blocks taking a file or script out of verify while the file stays, and pins the seven `framework:verify*` names. That blocks renderers out (F6) and emdash out (F3). Both B and C now split F5: a small unlock leaf first, the collapse to roots last.
- R5 (C 1): F4 targets of 15 or 30 MB are impossible if `unit-outcome/` (67.8 MB) stays byte-untouched; C keeps the walk-control replay tests passing while deleting the 47.4 MB PNGs no test reads.
- R6 (B, C): the 2026-10-13 "no caps" words were about host browser throttling, not file-size checks. C drops `TAMDOMA_VERIFY_JOBS=4` and full-MB fails; B and C accept a single-file size check and a no-`run-*-proof.ts` check as objective, B rejects a time gate, C keeps a recorded 120 s target. Operator question.
- R7 (B X5, C 4): Formspark integration tests are run (`test:integrations`); only the five `check-formspark-*.test.ts` files and the 156 KB proof runner are unwired. `offline-cloudflare` is used by Pages tests only; C keeps it scoped to Pages. Both now: no new twin in this chart (C drops the Formspark twin).
- R8 (F1): C rejects E9 here (walk control is rebuilt next) and the fake-model spike; B holds E9 as the acceptance test lean-walk-control rebuilds against. Both accept E4 (technical-SEO spine). B: C's website build spine is `thin-build.test.ts`, which exists.
- R9 (F2): B and C converge: pure-class files cut now by script lists with the 10-file sample; mixed files wait for a spine to replace them or their chart (C: audit mixed files only in areas this chart collapses).
- R10 (F3): B and C converge: serial group for surviving browser and server tests plus named cause fixes; emdash out of default verify pending N1.
- R11 order: B: F1 with F7, F8, F3 with F6, F2, F4, F5. C: unlock before F3 and F6 leaves; seeds filed early.
