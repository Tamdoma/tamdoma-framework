# Plan: selftest-reruns

Debate off (`debate: "no"`); synthesis is direct from brief/design. Live timings from `.claude/hooks/selftest-timings.json` on this worktree: owned files sum 136.8 s (scratch-writer-isolation 97.9, prereq-fails 27.3, scratch-writer-cleanup 9.6, prereq-fails-repair 1.2, verify-aliases 0.7, page-line-missing 0.07); brief baseline 58.7 s; target <= 15 s.

## Decisions

- **D1 — Ban is on spawn targets, not file deletions.** Criterion 1 permits any child that is not a `*.test.*`/`*.spec.*` file and is not invoked with `--self-test`/`--selfcheck`. A spawn whose argv contains a repo test-file path or a self-test flag is a banned rerun; plain script executions (`bun <script>.ts`, `check-*.ts --recording`, `run-fixtures.ts --only`) are product invocations and stay.
- **D2 — `page-line-missing.test.ts` is deleted, not rewritten.** Its mutation proof (strip inject lines from `write-batch/SKILL.md`, assert the gate reddens) works only by executing `page-line-contract.test.ts`; the contract test has no exported check to reuse. The deleted coverage was a test-of-the-test-runner (cut list A4): the contract test's own green run in every suite is the live behavior, and a weakened contract would surface in review or by the test's own assertion list. Report names this drop.
- **D3 — `prereq-fails.test.ts` keeps only the no-spawn cases.** Keep: variant-count replay negative and pass (`check-variant-count-proofs.ts --recording` is a product script), `test:cf-pages-deploy` listing check, routing-skip text checks. Delete: the `bunTest(` child runs of `csp-spine`, `manifest-enforcement`, `lens-closure-proof`, `variant-count-proofs` and the two `run-fixtures --only` reruns (a lane). The `deny-csp-stage1-preload.ts` and `deny-symlink-preload.ts` harness files become unused and are deleted with it.
- **D4 — `prereq-fails-repair.test.ts` deletes the copy-tree rerun, keeps the `--only` filter tests.** The `bun test ./variant-count-proofs.test.ts` spawn in a private root is banned and duplicates prereq-fails' kept variant-count negative. The two `--only` cases spawn `run-fixtures.ts` with ordinary flags: product invocations, kept.
- **D5 — `scratch-writer-isolation.test.ts` keeps only non-test, non-self-test writer cases.** Delete all `['test', '<file>.test.ts', '-t', ...]` writer-table entries (children assert their own `os.tmpdir()` mkdtemp roots since L1, e.g. `batch-size-fit.test.ts:222-228`), the `test-audit-satellite-network --selfcheck` entry, the `verify-motion-coverage.js --self-test` entry, and the two overlapping-driver tests that spawn driver `.test.ts` files. Keep script-child cases: `run-fixtures.ts` plain runs, `run-slot-scratch.ts`, `check-apply-change-proof.ts`, `check-slot-scratch-run.ts`, `check-effort-guard-live.ts`, `run-gate-receipts-live.ts`, `test-satellite-network-blueprint.ts`, `run-fixture-network.ts`, `verify-connector-fixtures.ts`, `record-expectations.ts`, `run-validator.ts`, `humanizer-wrapper.ts`, and the `variant-geometry` spawn is deleted (it is `bun test` on a `.test.ts` file).
- **D6 — `scratch-writer-cleanup.test.ts` deletes its writer table, keeps the three in-file cases.** The seven `WriterCase` entries are all `bun test` reruns of children whose own `afterAll`/cleanup already runs; the kept cases (`run-batch-lane-trace` dirty-refusal + prune, `run-effort-guard-live` stub run) spawn product scripts, not test files.
- **D7 — `verify-aliases.test.ts` is unchanged.** Its spawns execute fixture `package.json` scripts in mkdtemp roots; it reads the repo's own test closure as text (brief's named exception). The guard test allowlists its read-only `.test.` literals as unnecessary — verify-aliases is simply not scanned (D8).
- **D8 — New guard test `selftest-reruns.test.ts` proves criterion 1 statically.** It reads each owned file (excluding `verify-aliases.test.ts`, per the brief's exception), strips comments, and asserts (a) no string literal matching a repo `*.test.*`/`*_test.*`/`*.spec.*` path, with one allowlisted literal per file where a live read is required (`prereq-fails.test.ts` may name `smoke/real-cloudflare.test.ts` — read only, and `manifest-enforcement.test.ts`/`csp-spine.test.ts`/`lens-closure-proof.test.ts`/`variant-count-proofs.test.ts` literals are all deleted by D3/D4), and (b) no `--self-test` or `--selfcheck` literal. Cheapest sufficient proof: a source scan, no execution.
- **D9 — Criterion 2 is proven by the mapping below plus child green, not by new tests.** The deleted reruns asserted a property already asserted inside each child's own run (L1) or named in the report as dropped coverage; the design's report-mapping path is the proof, and `bun run hooks:selftest` green shows the children still pass.
- **D10 — Criterion 3 is a measurement, not a committed test.** `hooks:selftest` writes `.claude/hooks/selftest-timings.json`; the proof sums the owned keys and asserts <= 15000 ms via `bun -e` (one direct invocation, existing artifact, no new machinery).

## Coverage mapping (criterion 2)

| Deleted rerun | Still checked by |
|---|---|
| Writer scratch-route cases (D5 table) | Each child's own `os.tmpdir()` mkdtemp + assertions (e.g. `batch-size-fit.test.ts:222`); live-boundary writers were already report-mapped |
| Overlapping driver pairs | Fixture helpers' own mkdtemp routing; disjointness was a rerun-only property — report names the drop |
| `scratch-writer-cleanup` writer table | Each child's own cleanup (`rmSync`/`afterAll`); parent post-exit absence check dropped, report names it |
| `run-fixtures` headless-chrome MISSING_PREREQ + pass | `run-fixtures.ts:3493` throws in its own lane `test:audit-satellite-network` when Chrome is absent; the negative-path execution is dropped, report names it |
| `csp-spine` / `manifest-enforcement` / `lens-closure` MISSING_PREREQ reruns | Throws live at `csp-spine.test.ts:379`, `manifest-enforcement.test.ts:441`, `lens-closure-proof.test.ts:731`; negative execution dropped, report names it |
| `variant-count` recordings negative | Kept in `prereq-fails` (D3) |
| `page-line-missing` mutation | `page-line-contract.test.ts` runs every skill every suite; weakened contract caught by review (D2), report names it |
| `prereq-fails-repair` copy-tree rerun | Duplicate of kept variant-count negative (D4) |

## Interfaces needed

- `.claude/hooks/selftest-timings.json` shape `{files: {<path>: ms}}` — already produced by `hooks:selftest`.
- No new helpers, exports or machinery.

## Waves

All units are independent file edits plus one shared new test; serial-solo run (each unit shares the guard test's green state, so waves hold one unit each).

- **W1 — U1 (guard test, red-first commit):** writes `.claude/hooks/tests/selftest-reruns.test.ts` implementing D8; commit alone, intended red.
- **W2 — U2 (rerun deletions):** owns `scratch-writer-isolation.test.ts`, `scratch-writer-cleanup.test.ts`, `prereq-fails.test.ts`, `prereq-fails-repair.test.ts`; deletes `page-line-missing.test.ts`, `harness/deny-symlink-preload.ts`, `harness/deny-csp-stage1-preload.ts`; applies D3–D6. `verify-aliases.test.ts` untouched.
- **W3 — U3 (verification):** runs the proof commands, fills the coverage-mapping report lines, records before/after timings.

## File/criterion checklist

| File | Change | Criterion |
|---|---|---|
| `selftest-reruns.test.ts` (new) | static ban guard | 1 |
| `scratch-writer-isolation.test.ts` | delete test-file/self-test cases, keep script cases | 1, 3 |
| `scratch-writer-cleanup.test.ts` | delete writer table | 1, 3 |
| `prereq-fails.test.ts` | delete child reruns, keep no-spawn cases | 1, 3 |
| `prereq-fails-repair.test.ts` | delete copy-tree rerun | 1, 3 |
| `page-line-missing.test.ts` | delete file | 1, 3 |
| `harness/deny-symlink-preload.ts`, `harness/deny-csp-stage1-preload.ts` | delete (unused) | 1 |
| `verify-aliases.test.ts` | none | — |

Docs: no agent or human doc is affected (AREA.md files do not enumerate individual tests; `context-loading-coverage.md` describes loading, not these proofs).

## Verification

| Criterion | Proof command | Failure caught | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `akrogon run-check --name 'reruns-guard' -- bun test ./.claude/hooks/tests/selftest-reruns.test.ts` | a banned spawn literal or self-test flag reintroduced | seconds | any owned-file edit |
| 2 | mapping table above + `akrogon run-check --name 'selftest' -- bun run hooks:selftest` (children green) | a moved assertion missing from a child that still runs | minutes | child assertion changes |
| 3 | `akrogon run-check --name 'selftest' -- bun run hooks:selftest` then `bun -e 'const t=JSON.parse(require("fs").readFileSync(".claude/hooks/selftest-timings.json","utf8")).files;const o=["scratch-writer-isolation","scratch-writer-cleanup","prereq-fails","prereq-fails-repair","verify-aliases"].map(n=>".claude/hooks/tests/"+n+".test.ts");const s=o.reduce((a,f)=>a+(t[f]??0),0);console.log(s+"ms");if(s>15000)process.exit(1)'` | owned files over 15 s | minutes | any owned-file edit |

Every proof command uses existing runners (`bun test`, `bun run hooks:selftest`, `bun -e` on an existing artifact). `akrogon run-check` wraps each.

## Implementation notes

- 2026-10-14 (check.fix, review B findings F1/F2): D3/D6's "report names the drop" under-provided criterion 2 for the three prerequisite negatives and the cleanup-absence property. Correction within scope: each child keeps its own direct assertion. The csp-recording and denied-symlink negatives are asserted in `prereq-fails.test.ts` in-process through the child's extracted prereq helper (no test-file spawn — a module import, not a rerun). The missing-browser negative keeps the `run-fixtures.ts --only 'headless chrome'` script invocation (a product-script spawn, D1-legal). Cleanup-absence assertions move into each fixture helper's own cleanup hook and the inline cleanup blocks. The guard test remains the criterion-1 proof.

## Planned test (committed red-first)

`selftest-reruns.test.ts` (commit `6385dd93b`) — intended red recorded via `akrogon run-check --name 'reruns-guard' -- bun test ./.claude/hooks/tests/selftest-reruns.test.ts` (run `7d84a07b` and follow-up): fails with 82 banned literals — `scratch-writer-isolation.test.ts` (`hold-driver.test.ts`, `--self-test`, `--selfcheck`), `scratch-writer-cleanup.test.ts` (seven `*.test.ts` writer paths), `prereq-fails.test.ts` (`csp-spine`, `manifest-enforcement`, `lens-closure-proof`, `variant-count-proofs`, plus allowlisted `real-cloudflare.test.ts` read literals now passing), `prereq-fails-repair.test.ts` (`variant-count-proofs.test.ts`), `page-line-missing.test.ts` (`page-line-contract.test.ts`).

## Env check

`akrogon status selftest-reruns` printed no `Missing:` lines; `env_names` is empty and the design names no credentials.
