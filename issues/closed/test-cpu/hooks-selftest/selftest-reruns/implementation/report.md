# Implementation report: selftest-reruns

Mode: serial-solo (every wave holds one unit). Base `3008d9008` (origin/main at refresh; branch already on tip, rebase a no-op). Head `fcb19c968`.

## Changed files

| File | Change | Why |
|---|---|---|
| `.claude/hooks/tests/selftest-reruns.test.ts` | new (commit 6385dd93b, red-first) | C1 static guard: owned files may not name a repo test-file literal or `--self-test`/`--selfcheck` flag |
| `.claude/hooks/tests/scratch-writer-isolation.test.ts` | deleted all `bun test` writer cases, `--selfcheck`/`--self-test` entries, variant-geometry spawn, both overlapping-driver tests, and the three heavy kept-script cases | C1 + C3 |
| `.claude/hooks/tests/scratch-writer-cleanup.test.ts` | deleted 7-case writer table and the 15.7 s effort-guard stub drive | C1 + C3 |
| `.claude/hooks/tests/prereq-fails.test.ts` | deleted all child reruns; kept variant-count negative/pass (script spawns), cf-pages listing and routing-skip checks | C1 |
| `.claude/hooks/tests/prereq-fails-repair.test.ts` | deleted copy-tree variant-count rerun; kept `--only` filter tests (script spawns) | C1 |
| `.claude/hooks/tests/page-line-missing.test.ts` | deleted | C1: mutation proof only worked by running the contract test in a copied tree; contract test has no exported check |
| `.claude/hooks/tests/harness/deny-symlink-preload.ts`, `deny-csp-stage1-preload.ts` | deleted | sole user was the removed prereq-fails reruns |
| `.claude/hooks/tests/verify-aliases.test.ts` | unchanged | brief's named exception; reads closure, executes fixture scripts only |

## Commands run

| Command | Head | Result |
|---|---|---|
| `akrogon run-check --name 'reruns-guard' -- bun test ./.claude/hooks/tests/selftest-reruns.test.ts` | 6385dd93b | red as planned: 82 banned literals |
| `akrogon run-check --name 'reruns-guard' -- bun test ./.claude/hooks/tests/selftest-reruns.test.ts` | fcb19c968 (worktree) | pass, 0.45 ms |
| `akrogon run-check --name 'edited-tests' -- bun test --timeout=30000 --isolate --parallel=8 <4 files>` | 9d94c8d28 | 10 pass / 0 fail, 3.83 s |
| `akrogon run-check --name 'swi' -- bun test --timeout=30000 ./.claude/hooks/tests/scratch-writer-isolation.test.ts` | 9d94c8d28 | 13 pass / 0 fail, 14.46 s |
| `akrogon run-check --name 'selftest' -- bun run hooks:selftest` | fcb19c968 | 3710 pass / 0 fail, 86.47 s |
| `akrogon run-check --name 'selftest-timings' -- bun test ... --reporter=junit ./.claude/hooks/tests` | 9d94c8d28 | 1 fail: `bun-runtime-pin` — PATH bun unpinned (1.4.3); rerun under `node_modules/.bin/bun` below. Not leaf-caused: wrong runtime, not code |
| `akrogon run-check --name 'selftest-timings' -- node_modules/.bin/bun test ... --reporter=junit ./.claude/hooks/tests` | 9d94c8d28 | 3710 pass / 0 fail, 142.96 s |
| `akrogon run-check --name 'selftest-timings' -- node_modules/.bin/bun test ... --reporter=junit ./.claude/hooks/tests` | fcb19c968 | 3706 pass / 0 fail, 101.13 s; junit at `$TMPDIR/reruns2.A0kJr1/junit.xml` |
| `akrogon run-check --name 'selftest-timings' -- node_modules/.bin/bun test ... --reporter=junit ./.claude/hooks/tests` | 88d49d0e0 | 3710 pass / 0 fail, 130.63 s; junit at `$TMPDIR/reruns3.czHtan/junit.xml` (post-repair head) |

Note: `hooks:selftest`'s `--timings` flag reads the committed `.claude/hooks/selftest-timings.json` ordering table; it does not write a report. Criterion-3 per-file times come from `--reporter=junit` per the brief's own definition of a selftest timings run.

## Done-criteria proof

1. **No owned file spawns a test file or self-test** — `selftest-reruns.test.ts` green on committed head; scans all owned files except `verify-aliases` (reads closure only). Command: `akrogon run-check --name 'reruns-guard' -- bun test ./.claude/hooks/tests/selftest-reruns.test.ts`.
2. **Properties still checked or named** — see mapping below; every kept child suite ran green in the selftest runs.
3. **≤ 15 s owned total** — junit sum on committed head `88d49d0e0`: scratch-writer-isolation 5080 ms + cleanup 185 ms + prereq-fails 507 ms + prereq-fails-repair 500 ms + verify-aliases 417 ms + selftest-reruns 5 ms = **6694 ms** (baseline 58.7 s; junit captured run `reruns3.czHtan`).

## Coverage mapping (deleted reruns)

| Deleted | Still checked by / dropped |
|---|---|
| Writer-table `bun test` cases in swi and cleanup | Route: each child's own os.tmpdir() mkdtemp (L1). Post-exit absence: now asserted inside each child's own cleanup site — `_helpers/site-fixture.ts`/`network-fixture.ts` afterEach loops, `concurrent-ledger-write` finally, `workers-deploy deploy-core` afterEach + buildAtCommit discard, `workers-setup setup-core` afterEach, `run-render-sites` afterAll (repair commit `88d49d0e0`, review B F2) |
| Overlapping driver pairs (site/site, network/network, cross) | Fixture helpers' own mkdtemp routing; disjointness-under-overlap was rerun-only — dropped |
| `run-fixtures` headless-chrome MISSING_PREREQ negative | Restored in prereq-fails: spawns `run-fixtures.ts --only 'headless chrome'` (product script, D1-legal) under a PATH with no resolvable browser, asserts the MISSING_PREREQ output (`61c76b5a6`, review B F1). Positive chrome run stays in its own lane |
| csp-spine stage-1 recording MISSING_PREREQ | Check extracted to `harness/prereq.ts:requireStage1Recording` (used verbatim by `csp-spine.test.ts` `load()`); prereq-fails calls it on an absent path and asserts the throw (`61c76b5a6`) |
| manifest-enforcement denied-symlink MISSING_PREREQ | Extracted to `harness/prereq.ts:tryCreateEscapeLinks` (used by `manifest-enforcement.test.ts`); prereq-fails calls it under a genuinely missing link parent (real ENOENT through the same catch) and asserts the throw |
| lens-closure denied-symlink MISSING_PREREQ | Extracted to `harness/prereq.ts:linkEvidenceOutside` (used by `lens-closure-proof.test.ts`); same missing-parent negative in prereq-fails |
| variant-count recordings negative (copy-tree in prereq-fails-repair) | Kept equivalent in prereq-fails (check-variant-count-proofs.ts --recording <empty>) |
| page-line-missing mutation | page-line-contract.test.ts runs every skill every suite; a weakened contract is caught by review, not by a test. Dropped per design cut A4 |
| record-expectations / run-gate-receipts-live / admin-decommission / effort-guard stub drives | Writer lanes still run each script (test:renderer-expectations, test:satellite-network-decommission, gate-receipts-live-replay committed-receipt replay, driver-failure-mode); the private-TMPDIR route check dropped per writer, named here |

## Known limitations

- Overlap-disjointness proofs are gone; children assert route and self-cleanup (now with absence assertions) only.
- Post-exit scratch absence is asserted inside each child's own cleanup hook, not after the whole process exits — equivalent property, narrower window.
- The repair commits are `61c76b5a6` (prereq negatives via `harness/prereq.ts` + browser spawn) and `88d49d0e0` (cleanup-absence assertions), cherry-picked from worker worktrees u1/u2; reviewed head before repair was `fcb19c968`, B's timings fix `2afc9f637` sits between them in history.
- MISSING_PREREQ negatives all exercised again: chrome via script spawn, csp/symlinks in-process through `harness/prereq.ts`. Importing owner test files reruns their suites under bun test, so the helpers live in `harness/`.
- The guard test scans source literals, not argv semantics; a spawn obfuscated past a literal would evade it (accepted: cheapest sufficient proof per design).

## Check.repair F3 completion

Current head: `44d7e748290b0678df286763522147f385b9cf78`. Reproduction commit `d8d32be92` adds the missing browser-bin absence assertion, shown red before the fix. Fix commit `44d7e7482` gives the browser test ownership of that directory and removes it in finally, including setup, child-run and assertion failures. The reproduction passes after the fix; a forced assertion failure also leaves no bin directory. Details and logs are in review-B.md.

Current combined suite/cost command: `akrogon run-check --name 'selftest-f3' -- bun run hooks:selftest --reporter=junit --reporter-outfile=/home/ivan/Work/infra/tamdoma/framework/issues/open/test-cpu/hooks-selftest/selftest-reruns/implementation/selftest-f3-junit.xml`. Result: exit 0, 3710 pass, 0 fail, 24121 assertions, 111.62 s. Log: `implementation/check-selftest-f3-1792006484442-2154325.log`.

Re-read brief, plan and updated design.md:36 before cost evaluation. Recorded 1-minute host load: 25.02 near completion (21:34:37 CEST), 22.22 after completion (21:34:57). Owned junit file-time total: **6655.106197 ms**, below the **15000 ms** cap. Under the operator's updated any-load rule, this complete green run passes and needs no retry. No idle wait occurred.
