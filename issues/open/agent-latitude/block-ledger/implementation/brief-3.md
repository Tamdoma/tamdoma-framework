# Brief 3: U3 contracts-verify ledger lines

## 1. Goal
A contracts-verify CLI run appends one ledger line per finding (plan D8). Wave 2, runs beside U2 (hook block sites). Needs U1 (`block-ledger.ts`), already in your starting HEAD.

## 2. Acceptance criteria
Planned tests in `.claude/hooks/tests/block-ledger.test.ts`, `describe('contracts-verify findings append to the common-dir ledger')`:
1. C3 findings: `bun .claude/workflow/scripts/contracts-verify.ts --root <temp repo>` verifies that repo, exits 1, and appends exactly one line per finding, where the count is `coverageFindings + skillFrontmatter + handoffInputDeclarations + singularReferenceHits + (skillDependencies.stale ? 1 : 0) + (logFactsContract.stale ? 1 : 0)`. Every line has `source: 'contracts-verify'`, a string `kind`, a `file` key, `sha` = `git -C <root> rev-parse HEAD`, and `test_run` from the writer. One line has `file: '.claude/skills/test-bad/SKILL.md'`.
2. C3 clean run: `--root <this worktree>` with zero findings appends nothing.
3. Existing `.claude/hooks/tests/contracts-verify.test.ts` stays green, and `bun run hooks:typecheck` passes.

The `hook blocks` tests in the same file belong to U2 and stay red in your worktree. That is expected.

## 3. Read first
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/agent-latitude/block-ledger/plan.md` decision D8.
- `.claude/hooks/infrastructure/block-ledger.ts` (U1 writer)
- `.claude/workflow/scripts/contracts-verify.ts` (`verifyContracts`, `toExitCode`, `runCli`, `collectSkillFrontmatterFindings`, `collectVerificationGateFindings`, `collectEffortOracleFindings`), `.claude/workflow/scripts/shared-utils.ts` `defaultRoot`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` `CoverageFinding`
- `.claude/hooks/tests/contracts-verify.test.ts` (read only, to see how the report is asserted)

## 4. Change list and interfaces
From U1:
```ts
export type LedgerEntry = ({ source: 'hook' } & HookBlockRecord) | { source: 'contracts-verify'; kind: string; file: string | null; sha: string };
export type LedgerWrite = { ok: true; path: string } | { ok: false; path: string | null; error: string };
export function appendLedgerLine(root: string, entry: LedgerEntry): LedgerWrite;
```
Import it as `../../hooks/infrastructure/block-ledger`, the route already used for `phase-contracts-coverage`.

Changes in `.claude/workflow/scripts/contracts-verify.ts` only:
- `runCli` reads `--root <dir>` from `process.argv` (default `defaultRoot()`) and passes it to `verifyContracts`.
- After `verifyContracts` and before any `process.exit`, including the `skipped` early exit, `runCli` appends one line per finding with `sha` = `git -C <root> rev-parse HEAD`. Kinds and files:
  - Coverage findings: `kind` = `CoverageFinding.kind`, `file` = `path`.
  - The three lists merged into `skillFrontmatter`: `skill-frontmatter`, `verification-gate`, `effort-oracle`. `file` = text before the first `': '`, or null when there is none.
  - `handoffInputDeclarations` → `handoff-input-declaration`. `singularReferenceHits` → `singular-subroutine-reference`. Same file rule.
  - `skillDependencies.stale` → `skill-dependencies-stale`, file `.claude/workflow/skill-dependencies.yaml`. `logFactsContract.stale` → `log-facts-contract-stale`, file `.claude/skills/_shared/log-facts-contract.md`.
  - `subroutineWarnings` are not findings and get no line.
- To know which merged `skillFrontmatter` string came from which collector, either build the three lists separately in `verifyContracts` or tag them at collection time. The existing report fields and their values must stay exactly the same for current consumers. Choose a form that keeps `contracts-verify.test.ts` green. If it compares the whole report with `toEqual`, do not add a field to the report. Keep the kind lookup out of the report then, for example a separate exported function that returns the three lists.
- A ledger write failure prints `contracts: ledger write failed path=<path or unresolved> error=<error>` to stderr and leaves the exit code as computed.
- `verifyContracts` itself never writes the ledger, so in-process tests stay ledger-free.

Owned path: `.claude/workflow/scripts/contracts-verify.ts`. U2 owns every hook file. No shared test resource.

## 5. Do-not, reasons and exceptions
- Do not edit any test file. Reason: tests are locked after planning. Exception: none for workers. A wrong or still-red planned test is a mismatch returned to A with the output.
- Do not change existing report fields, their values or the printed output. Reason: current consumers and tests read them. Exception: none.
- Do not change the exit code on a ledger failure. Reason: D8. Exception: none.
- Do not touch hook files or `block-ledger.ts`. Reason: U1 and U2 own them. Exception: a revised brief from A.
- Never use `git stash`. Reason: the stash stack is shared across sessions. Exception: none.

Reasons restated: locked tests, stable report shape, an unchanged exit code, unit ownership, shared stash. Exceptions only through a revised brief from A.

## 6. Ordered steps
1. Add the kind-per-collector source, keeping the report unchanged (criteria 1, 3).
2. `runCli`: `--root`, sha, one append per finding before every exit, write-failure print (criteria 1, 2).
3. Run the commands in section 7. Commit with `feat(block-ledger): contracts-verify appends one ledger line per finding`.

Advisory size: 1 file, under 12 turns.

## 7. Commands
Run `bun install --frozen-lockfile --backend=copyfile` once in your worktree first.
- `akrogon run-check --name u3-typecheck -- bun run hooks:typecheck`
- `akrogon run-check --name u3-ledger -- bun test --timeout=120000 ./.claude/hooks/tests/block-ledger.test.ts -t "contracts-verify"`
- `akrogon run-check --name u3-regress -- bun test --timeout=120000 ./.claude/hooks/tests/contracts-verify.test.ts`
Note `./` is required in `bun test` paths.

## 8. Done-when and report
Criteria 1 to 3 met, one commit, each command cited by its `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
