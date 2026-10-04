# Sub-brief 1: unit `fleet-core` — verdict pass on admin-emdash-fleet core tests

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/admin-emdash-fleet/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion inside them in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; that proof lands and passes in the same commit before the old check is removed (old-to-new mapping table).
4. Exact-output checks (verbatim stdout/stderr string or snapshot comparison) stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows have no replacement and are removed; `advisory` rows name who consumes the signal and are converted to non-blocking (still run, report, never fail the suite).
6. Every changed file still passes `bun test ./<file>`.
7. `bun test ./.claude/skills/admin-emdash-fleet/test` exits 0.
8. Mixed files (some keep, some drop) are split at the smallest natural grouping; fixture moves are recorded in the mapping table.
9. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation of the guarded behavior and passes without it. Paste the seeded break description and red/green output in your report.
10. No expected answer is derived from the code under test; fixture inputs may derive from sources of truth.

## 3. Read-first

- `.claude/skills/admin-emdash-fleet/test/fleet.test.ts`, `fleet-lock.test.ts`, `health-checks.test.ts`, `health-rules.test.ts` — your files.
- `.claude/skills/admin-emdash-fleet/test/fixtures/health/` — your fixtures (README explains the shape).
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` — shared spawn fake (read-only for you).
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{fleet,fleet-lock,health-checks,health-rules,health-graphql}.ts` — code under test.
- One existing pattern to copy: `health-rules.test.ts` (pure-function, negative cases).
- `ponytail.md` in this skill folder (`/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`).

## 4. Change list and needed interfaces

Owns: the four test files + `fixtures/health/` above. No production-code edits unless a verdict's seeded break reveals a real bug (then fix root cause and record it). `fake-runner.ts` is read-only; a second unit may edit it in a later wave.

Report shape to produce inside your report (not committed files): verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — other workers own them in parallel waves.
- Do not touch `package.json`, `helpers/fake-runner.ts`, or `helpers/` — wave-3 `fleet-install` owns helper edits; sharing it now forks the wave.
- Do not delete a check without its replacement proven green first — locked design 3a.
- Do not weaken an assertion to make a seeded break pass — expected answers never come from the code under test.
- Do not write verdicts into code comments — the table lives in your report.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

Restated: stay inside owned paths, keep helper and package.json untouched, replace-before-remove, no test-derived expectations, report-only tables, mismatch over scope drift.

## 6. Ordered steps

1. Read all four test files and the libraries they cover (criteria 1).
2. For each test, answer the verdict question with concrete evidence (name the guarantee: e.g. "health rule must flag stale build", "fleet lock must serialize writers").
3. Audit your runner surface (`health-graphql`/`health-checks` aggregation): does any changed runner stop at first failure? Note it (criterion: runners report every failure).
4. Apply verdicts in-file: keep rows untouched, advisory → wrap result as warning print instead of `expect` throw or mark `it.fails`/`it.todo` only if that's the suite's advisory idiom (prefer a plain log-and-pass with a named user), replace → land new test first.
5. Run seeded breaks for every non-keep row: mutate the library source (e.g. drop a health rule branch), run `bun test ./<file>`, paste red output; revert mutation, paste green output.
6. Split mixed files per criterion 8.
7. Run `bun test` per file, then the whole `admin-emdash-fleet/test` dir.
8. Commit only your chunk; return the report.

Advisory size: ~4 test files + 4 libraries, under 40 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end in your worktree. Per-file: `bun test ./.claude/skills/admin-emdash-fleet/test/<file>`.

## 8. Done-when, evidence and report

All 10 acceptance criteria met; full verdict table + mapping table pasted in your return; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
