# Sub-brief 2: unit `fleet-ops` — verdict pass on admin-emdash-fleet ops tests

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/admin-emdash-fleet/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10. `run-backup.test.ts` is flagged for verbatim-output-shaped assertions (D4) — audit it first.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion inside them in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; that proof lands and passes in the same commit before the old check is removed (old-to-new mapping table).
4. Exact-output checks (verbatim stdout/stderr string or snapshot comparison) stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows have no replacement and are removed; `advisory` rows name who consumes the signal and are converted to non-blocking.
6. Every changed file still passes `bun test ./<file>`.
7. `bun test ./.claude/skills/admin-emdash-fleet/test` exits 0.
8. Mixed files are split at the smallest natural grouping; fixture moves recorded in the mapping table.
9. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation of the guarded behavior and passes without it. Paste the seeded break description and red/green output.
10. No expected answer derived from the code under test; fixture inputs may derive from sources of truth.

## 3. Read-first

- `.claude/skills/admin-emdash-fleet/test/{alert-test,backup-site,backup-store,export-tool,restore-drill,run-backup,run-health}.test.ts` — your files.
- `.claude/skills/admin-emdash-fleet/test/fixtures/{builds.json,deployments.json,export-raw.sql,README.md}` — your fixtures.
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` — shared spawn fake (read-only for you).
- `.claude/skills/admin-emdash-fleet/scripts/libraries/{backup-store,cf-builds,contracts,deployed-commit,halt}.ts` and `scripts/run-{alert-test,backup,health,restore-drill}.ts`, `scripts/{backup-site,health-site}.ts` — code under test.
- One existing pattern to copy: `backup-store.test.ts` (real fs temp dirs, no mocks).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the seven test files + four fixture files above. No production-code edits unless a seeded break reveals a real bug (fix root cause, record it). `fake-runner.ts` read-only.

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own them.
- Do not touch `package.json`, `helpers/fake-runner.ts`, or `fixtures/health/` — other units own them.
- Do not delete a check without its replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break — expected answers never come from the code under test.
- Do not write verdicts into code comments.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no helper/fixture or package.json edits, replace-before-remove, no test-derived expectations, mismatch over scope drift.

## 6. Ordered steps

1. Read `run-backup.test.ts` first — audit the verbatim-output assertions (D4) and decide blocking vs parsed-field vs advisory per criterion 4.
2. Read the remaining six test files and the scripts/libraries they cover.
3. Verdict each test with concrete evidence naming the guarantee (backup integrity, restore proof, alert delivery, export shape).
4. Audit runners under your surface (`run-backup`, `run-health`, `run-restore-drill`): does any stop at its own first failure when given two independent failures? Note it.
5. Apply verdicts; land replacements before removals.
6. Seeded breaks for every non-keep row (e.g. make `backup-store` skip the manifest write, drop an export column): paste red, revert, paste green.
7. Split mixed files; record fixture moves.
8. `bun test` per file, then whole dir; commit; return report.

Advisory size: ~7 test files + libs, under 50 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/admin-emdash-fleet/test/<file>`.

## 8. Done-when, evidence and report

All 10 criteria met; verdict + mapping tables pasted; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
