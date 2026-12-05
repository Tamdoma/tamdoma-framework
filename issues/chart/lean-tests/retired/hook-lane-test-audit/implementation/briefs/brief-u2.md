# Unit brief U2: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-lane-test-audit/implementation/verdicts/u2.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11, D12.

## 2. Acceptance criteria

1. The file exists and passes the audit-common self-check, apart from the objection fields the objection pass adds.
2. Every row has a valid code and one non-blank line of reason. Every delete row has `| regression:`. `DUP`/`CAUGHT` rows carry `catcher` and `plant`. Risk-area deletes carry `risk` and `plant`.
3. Each file was run once as a baseline through `akrogon run-check`. A file that fails at baseline has the failure recorded and diagnosed in its rows.
4. No test edited, nothing committed. Only your verdict file and your scratch are written.

## 3. Read-first list

- audit-common.md and plan.md above.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- The product source each file imports (follow its imports), and `.claude/hooks/tests/harness/`.
- `.claude/hooks/AREA.md`, `.claude/guides/testing.md`.

## 4. Files, ownership, ordering

Owned files, all under `.claude/hooks/tests/` with suffix `.test.ts`:

1. `batch-scripts` (1657 lines, protected C: `KEEP` rows only)
2. `batch-size-fit` (629)
3. `scratch-root-inventory` (594, two protected hygiene cases)
4. `batch-lane-rewrite` (413)
5. `scratch-writer-isolation` (339, protected writer-loop case)
6. `orchestrator-wrapper` (285)
7. `batch-library-map` (261)
8. `fixture-install` (128)
9. `batch-scratch-context` (55)
10. `context-page-cli` (51)

Plus six runner rows (plan D12), each a `## runner: <script name>` section with one `whole runner` row.

You own no other path. Do not cite other units' unprotected files as catchers. Wave 1. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-lane-test-audit-u3`, created at commit 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4. Scratch root: `/home/ivan/.akrogon/scratch-hlta-u2`.

## 5. Do-not, reasons and exceptions

Exactly the audit-common do-not list: audit only, no edits, no commits, no stash, unattended commands, no kills by pattern, no agents, no `akrogon verify`. Exception: a revised brief from A only. Reasons: evidence integrity before objection review, shared stash, no human answers, other leaves' processes.

## 6. Ordered steps

1. Read audit-common.md, plan.md, each file whole and the product source it exercises.
2. Check `node_modules` in your worktree.
3. Baseline run per file: `akrogon run-check --name u2-base-<file short name> -- env -u NODE_ENV bun test --isolate ./.claude/hooks/tests/<file>.test.ts`.
4. Print inventories, write the skeleton.
5. History per file and per delete candidate (regression check).
6. Verdicts, then plants per the procedure.
7. Self-check, delete the scratch, report.

Advisory size: see the unit notes. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

Baselines and plants as in step 3 and the audit-common plant procedure, all from your worktree through `akrogon run-check`. Never `akrogon verify` or the full suite.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- Runner double runs (brief B2, plan D12). Each script below also runs inside a protected hygiene case that asserts its exit 0. Judge each script line: `DUP` with the hygiene case as catcher and a D6 plant (a real defect in the runner's subject that makes `bun run <script>` red in the scratch AND the hygiene case red, plus a green control), or `KEEP` with reason.
  - `test:script-execution-gate` (`node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test`). Catcher: `.claude/hooks/tests/scratch-root-inventory.test.ts script-execution gate self-test writes no report files under the committed fixture tree`.
  - `validators:verify-render-coverage-fixtures` (`bun .claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts`). Catcher: `scratch-root-inventory.test.ts coverage fixture drivers leave no .tmp or generated files inside the committed fixture trees`.
  - `test:cast-draft-changelog` (`bun .claude/skills/cast-draft-changelog/test/run-fixtures.ts`). Catcher: the writer loop in `scratch-writer-isolation.test.ts`. Verdict `KEEP` whatever the plant shows: `.claude/skills/test-audit-backlink-portfolio/scripts/test/merge-wiring.test.ts` (verify-root-collapse's list) reads its name, so the line stays for verify-root-collapse. Record the plant result in the reason if you run one.
  - `test:cf-domain-purchase:fixtures` (`bun .claude/skills/dev-cf-domain-purchase/test/run-fixtures.ts`, called from `test:cf-domain-purchase`). Writer loop. `risk: money and spend` (domain purchase).
  - `test:satellite-network-blueprint` (`bun .claude/workflow/scripts/test-satellite-network-blueprint.ts`). Writer loop (480 s timeout there).
  - `test:lens-connector`, its first command only (`bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`). Writer loop. The `bun test ./.claude/skills/dev-lens-connector/test/` half is not yours. For the plant candidate run just that first command.
  - Read `scratch-writer-isolation.test.ts:84-105, 297-339` and `scratch-root-inventory.test.ts:528-594` to confirm each hygiene run asserts exit 0 under the same arguments the script line uses. Any difference (arguments, env, a fixture subset) makes the hygiene run not a full duplicate: `KEEP`.
- The three hygiene cases themselves are `KEEP` (protected).
- `scratch-*` and `fixture-install` guard data loss in the checkout: judge `risk:` per case.
- Advisory size: 10 files, 4,412 lines (1,657 KEEP-only), plus six runners, under 60 turns.
