# Plan: skills-typecheck-switch

Base: 5ea2048d4a2170ef7393c92f84f90259ecc8f613 (skill-type-fixes merged on main; this leaf is a fresh worktree at base).

## Decisions

- **D1** `skills:typecheck` script becomes exactly `tsc --noEmit -p tsconfig.skills.json`. `tsc --noEmit -p tsconfig.skills.json` on the base exits 0 (verified this pass, no stragglers), so the design's straggler clauses and its `failed` path do not engage.
- **D2** Delete scripts `test:migrate-deploy-workers:typecheck`, `test:redirect-continuity:tsc`, `ahrefs:typecheck`; delete file `tsconfig.ahrefs.json`; remove the `test:migrate-deploy-workers:typecheck` member from `framework:verify:rest-d`.
- **D3** `test:redirect-continuity` becomes `bun run --sequential --no-exit-on-error test:redirect-continuity:fixtures`. Answers the design's `Open for the plan:`: the aggregator wrapper keeps the repo's `test:*` aggregator form and the member stays named for failure output. `framework:verify:rest-b` membership is untouched.
- **D4** Lesson retirement per the lesson rule's Retire clause: remove the 2026-11-13 LESSONS.md line naming `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`; append `Applied <YYYY-MM-DD> by package.json (skills:typecheck): skills:typecheck runs tsc -p tsconfig.skills.json, whose include covers every .claude/skills/**/*.ts script` to that history file, in the same diff.
- **D5** Criterion 2 is a recorded manual probe, not a committed test (standing-design interpretation): a temporary `.claude/skills/write-content/scripts/<probe>.ts` holding a type error is created, `bun run skills:typecheck` is run (must exit non-zero naming the file), the file is deleted, `bun run skills:typecheck` is run again (exit 0). Both runs recorded in `implementation/report.md`; the probe file is never committed.
- **D6** New static test `.claude/hooks/tests/skills-typecheck-switch.test.ts` proves criteria 1, 3 and 4's observable results: exact script strings, absence of the three deleted names in both script names and all script bodies, absence of `tsconfig.ahrefs.json`, LESSONS.md no longer naming the history file, and the history file ending with the Applied line matched by regex (date dynamic). The file lands in the test commit and is red at planning.

## Read-first

- `package.json` — all edited lines (lines 41–43, 169, 181, 184, 186, 193, 198, 226 at base).
- `tsconfig.skills.json` — leaf skill-type-fixes' include/exclude contract; read only, never edited.
- `learnings/LESSONS.md` line ~291 and `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`.
- `.claude/hooks/tests/hooks-verify-chain.test.ts`, `.claude/hooks/tests/run-with-root-state-guard.test.ts` — house patterns for manifest assertions (`sourceRoot`, `hasMember`, exact-string expects).
- `issues/config.yaml` `checks.cheap` → `bun run framework:verify:cheap` — the chain that blocks.

## Interfaces

- `bun run --sequential --no-exit-on-error <members>` — the repo's sequential aggregator form (used by `test:redirect-continuity`, `framework:verify:rest-*`).
- `bun test --isolate <file>` — hooks-test runner form; the new test runs under `hooks:selftest` (covers `.claude/hooks/tests/`).

## Checklist

### Wave 1 (one unit — serial-solo run, A implements)

**U1: script switch, removals, lesson retirement**
- Owns: `package.json`, `tsconfig.ahrefs.json` (delete), `learnings/LESSONS.md`, `learnings/history/2026-11-13-skills-typecheck-fixed-list.md`, `.claude/hooks/tests/skills-typecheck-switch.test.ts` (test commit, before product code).
- Prerequisite: none.
- Steps: commit the test file (red); apply D1–D4 in one product commit; run the criterion commands below; run the D5 probe and record both runs.

### Docs

- `.claude/skills/AREA.md` line 7 ("`bun run skills:typecheck` typechecks skill scripts") stays true — no edit.
- `docs/reference-index.md`, `.claude/guides/*`, `.claude/agents/*` — grep shows no reference to the deleted script names or `tsconfig.ahrefs.json` — no edits.
- No agent doc affected.

## Verification per done-criterion

| # | Locked result | Proof command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | `skills:typecheck` is the tsc-project string; exits 0 on leaf head | `bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts` (string assertion) + `bun run skills:typecheck` | seconds | any `package.json` or `tsconfig.skills.json` edit |
| 2 | New unlisted `.ts` under `.claude/skills/<skill>/scripts/` is diagnosed; deleting restores green | Manual probe (D5): create → `bun run skills:typecheck` (non-zero, names file) → delete → `bun run skills:typecheck` (0). Report records both runs | seconds | any `tsconfig.skills.json` include/exclude change |
| 3 | Three script names gone everywhere; `tsconfig.ahrefs.json` gone; `test:redirect-continuity` exits 0 | `bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts` + `bun run test:redirect-continuity` | seconds | any `package.json` edit |
| 4 | LESSONS line removed; history ends with `Applied ...` in same diff | Same test file: LESSONS no longer names the history filename; history tail matches `/Applied \d{4}-\d{2}-\d{2} by package\.json \(skills:typecheck\): skills:typecheck runs tsc -p tsconfig\.skills\.json, whose include covers every \.claude\/skills\/\*\*\/\*\.ts script\n?$/`; same-diff verified by `git diff` inspection at review | seconds | any learnings or package.json edit |

## Condition checks (decision-breaking conditions traced)

- **Criterion 1 "exits 0 on leaf head"**: D1 is the only decision reaching it; the new test asserts the exact string and the leaf's own `bun run skills:typecheck` run on the head proves exit 0. Trace: value is the script string → consumed by `bun run` at cheap. No reachable break beyond a wrong string, which the assertion catches.
- **Criterion 2 "no edit needed, glob reaches the file"**: rests on `tsconfig.skills.json`'s include (not ours). A regression that narrows the glob would break this; D5's probe is the case that fails on that violation, run in the same worktree where the kept state (the tsconfig) lives. Shown at planning by proof P7 (planted probe file diagnosed under a scratch copy of this config; deleted file unnamed).
- **Criterion 3 "no script names them"**: D2/D3 could break it by leaving a name inside a surviving script body (e.g. `framework:verify:rest-d` or `test:redirect-continuity`). The test iterates every script value for the three substrings — fails on a left-behind reference, the same-file violation the decision makes.
- **Criterion 3 "test:redirect-continuity exits 0"**: D3 could break it by mistyping the member name. The exact-string assertion plus the leaf's own `bun run test:redirect-continuity` run cover it; proof: fixtures runner already exits 0 at base (62 passed, recorded proof in readiness).
- **Criterion 4 "removed and Applied appended in same diff"**: D4 could break it by editing one file and not the other. The test asserts both halves; the same-diff requirement is observed by `git diff AKROGON_BASE...HEAD` containing both files at review.
- **No criterion requires new proof machinery**: all proofs are the repo's bun test runner or direct `bun run` invocations.

## Red at planning

Run: `akrogon run-check --name plan-test-skills-typecheck-switch-red -- bun test --isolate ./.claude/hooks/tests/skills-typecheck-switch.test.ts` → `check plan-test-skills-typecheck-switch-red: 1 implementation/check-plan-test-skills-typecheck-switch-red-1794652726440-3684509.log`. 0 pass / 4 fail, all expected: `skills:typecheck` still the fixed list (received the 131-file string), the three deleted names still present as scripts, `tsconfig.ahrefs.json` exists, `test:redirect-continuity` still names `:tsc` first, LESSONS.md still names the history file and the history lacks the Applied line.

## Notes for review

- Brief vs design: none conflict.
- `test:migrate-deploy-workers:typecheck`'s 4 `test/live` roots and the excluded categories leave type checking under the same approved rule (design N4 correction); no replacement check is added for them — out of scope.
