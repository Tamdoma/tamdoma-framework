# Sub-brief U1: _shared test audit and migration

## 1. Goal

Judge every tracked test file, runner and fixture under `.claude/skills/_shared/**` plus `.claude/scripts/test-preview-server.ts`, per plan decisions D1, D4, D7, D8. Record verdicts with evidence; repair cheap wiring; identify fail-fast runners for Wave-2 repair.

## 2. Numbered acceptance criteria

1. One verdict row per tracked test file under your owned paths AND one row per named `framework:verify:core` step you own (list below), written to `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-shared/implementation/verdicts-shared.md`. Each row: verdict (keep | merge-replace | advisory | delete | open), the guard guarantee it protects or doesn't, evidence (command + observed result), and for merge-replace/advisory/delete the old-to-new proof mapping.
2. For every check you remove, replace or make advisory: the named kept/added test fails on the seeded break of the guarded behavior and passes restored. Paste both runs in the verdict fragment.
3. Every fail-fast runner in your paths is named in the fragment under `## Fail-fast runners` with the loop location and case count, but NOT repaired (Wave 2 owns repairs). Runners already collect-all are listed under `## Already collect-all`.
4. No edit to a file outside your owned paths. `package.json` edits limited to your named script entries.
5. One commit on the detached HEAD; return the commit ID.

## 3. Read-first list

- `docs/reference-index.md`, `.claude/skills/AREA.md`
- `learnings/LESSONS.md` lines mentioning `bun test` path prefix and `as unknown` fixtures
- Pattern to copy for collect-all: `.claude/workflow/scripts/test-satellite-network-blueprint.ts` (`assertResult`, lines ~600-669)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and owned paths

Owned paths: `.claude/skills/_shared/**`, `.claude/scripts/test-preview-server.ts`, `package.json` script entries named below.

Test files to judge (from `git ls-files`): `libraries/build-record.test.ts`, `chrome-copy.test.ts`, `page-measure.test.ts`, `satellite-review-records.test.ts`, `satellite-site-capture.test.ts`, `static-http.test.ts`, `tree-hash.test.ts`, `cf-transport/cf-transport.test.ts`, `ahrefs-client/test/ahrefs-client.test.ts`, `libraries/mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`, `scripts/pool-smell.test.ts`, plus all `*/fixtures/**` and `kit/fixtures/**` trees they drive (fixture folders are judged with their runner, one row per fixture family).

Runner/verify scripts to judge AND check for fail-fast: `humanizer-validator/scripts/verify-validator-fixtures.ts`, `verify-rule-consistency.ts`, `render-paragraph-coverage/scripts/verify-fixtures.ts`, `image-slot-coverage/scripts/verify-fixtures.ts`, `mockup-paragraph-coverage/scripts/verify-fixtures.test.ts`, `repo-paths/scripts/verify-fixtures.ts`, `motion-vocabulary/scripts/verify-fixtures.ts`, `secret-env/scripts/verify-secret-env.ts`, `verify-secret-env-index.ts`, `verify-secret-env-index-self-test.ts`, `verify-secret-env-index-shared.ts`, `sanctions-register/scripts/verify-fixtures.js`, `scripts/check-font-delivery.ts` (self-test), `scripts/check-import-boundaries*` if present.

`framework:verify:core` steps owned: `validators:rule-consistency`, `validators:verify-fixtures`, `validators:verify-mockup-coverage-fixtures`, `validators:verify-render-coverage-fixtures`, `validators:verify-image-slot-coverage-fixtures`, `validators:verify-repo-paths-fixtures`, `validators:verify-motion-vocabulary-fixtures`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `test:font-inputs`, `test:ahrefs-client` (partial: `_shared/libraries/ahrefs-client/test/ahrefs-client.test.ts` only; the `test-audit-journey-strategy` half is foreign — verdict only, no edit), `test:sanctions-register` (not in the chain; standalone script).

Shared test resource: none (all fixture-driven).

## 5. Do-not, reasons and exceptions

- Do NOT edit anything outside `.claude/skills/_shared/**`, `.claude/scripts/`, and your named `package.json` entries; foreign files are other leaves' property — return a mismatch instead.
- Do NOT repair fail-fast runners; Wave-2 unit U4 owns the conversion. Record them only.
- Do NOT judge `skills:scan`/`sections:scan`/`hooks:verify-*` (script lives in `.claude/hooks/`); those are U2/foreign.
- Do NOT remove a check without the replacement proof landing and passing first (brief rule, criterion 2). Exception: a `delete` verdict for a check protecting no guarantee needs no replacement, only the evidence.
- Do NOT write verdict artifacts inside the worktree `issues/` tree; write to the absolute leaf path in section 2 (lesson: worktree issues artifacts get force-committed).
- `.env` is never opened, printed or written.
- Mismatch rule: if a finding conflicts with these bounds, return `mismatch` with the conflicting requirement, evidence, and smallest correction — do not widen scope. The exception is a revised brief from A.

## 6. Ordered steps

1. `bun install` in your worktree (needed for tsc/tests to be truthful).
2. Inventory: `git ls-files .claude/skills/_shared/ .claude/scripts/` filtered to test/fixture/verify paths; build the row list.
3. Run each named script standalone, record exit + output tail in the fragment.
4. Judge per file/scenario by the locked question: would a broken real guarantee (required behavior, security, money, data) be caught? Exact-output checks block only for a named contract or consumer, else check meaning or advisory. Slow/old/red/snapshot are never reasons.
5. Repair cheapest-level wiring for keep verdicts; land replacement proofs for merge-replace verdicts with seeded-break evidence.
6. Enumerate fail-fast vs collect-all runners (section 4 list).
7. Commit chunk; write fragment; return.

Advisory size: ~30 files audited, maybe 5-15 edited, under 120 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Every tracked test file in owned paths has a verdict row with evidence; every removed/replaced/advisory check has a fail-first proof transcript; fail-fast runners enumerated; one commit returned. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
