# Sub-brief 3: unit `fleet-install` — verdict pass on admin-emdash-fleet install tests + shared helper

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/admin-emdash-fleet/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10. You alone may edit `helpers/fake-runner.ts` if a verdict requires it.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion inside them in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; it lands and passes in the same commit before the old check is removed (mapping table).
4. Exact-output checks stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows removed; `advisory` rows name the consumer and become non-blocking.
6. Every changed file still passes `bun test ./<file>`.
7. `bun test ./.claude/skills/admin-emdash-fleet/test` exits 0 — this includes wave-sibling files `health-checks` etc.; run the whole dir before returning.
8. Mixed files are split at the smallest natural grouping; fixture moves recorded in the mapping table.
9. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation of the guarded behavior and passes without it. Paste seeded break description + red/green output.
10. No expected answer derived from the code under test.
11. If you edit `fake-runner.ts`, every consumer file must still pass; name the signature change in your report.

## 3. Read-first

- `.claude/skills/admin-emdash-fleet/test/{plan-watch,register,schedule-install,setup,watch-install}.test.ts` — your files.
- `.claude/skills/admin-emdash-fleet/test/helpers/fake-runner.ts` — yours to edit if a verdict needs it.
- `.claude/skills/admin-emdash-fleet/scripts/run-{register,schedule-install,setup,watch-install}.ts` and `kit/fleet-watch/plan-watch.ts`, `kit/fleet-watch/worker.ts` — code under test.
- One existing pattern to copy: `register.test.ts` (fake-runner boundary, no real spawns).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the five test files + `helpers/fake-runner.ts`. No production-code edits unless a seeded break reveals a real bug.

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own the other fleet files.
- Do not touch `package.json` or `fixtures/` — other units own them.
- Do not delete a check without replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break — expected answers never come from the code under test.
- Do not write verdicts into code comments.
- Do not change `fake-runner.ts`'s shape for convenience — only for a verdict that requires it; the other two units consume it unchanged.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no package.json/fixture edits, replace-before-remove, no test-derived expectations, minimal helper changes, mismatch over scope drift.

## 6. Ordered steps

1. Read all five test files and the scripts/kit code they cover.
2. Verdict each test with concrete evidence naming the guarantee (registration writes fleet entry, watch install creates trigger, schedule install binds cron).
3. Audit runners under your surface for first-failure-stops; note it.
4. Apply verdicts; replacements before removals.
5. Seeded breaks for every non-keep row; paste red, revert, paste green.
6. Split mixed files; record moves.
7. `bun test` per file, then whole dir; commit; return report.

Advisory size: ~5 test files + 1 helper + libs, under 40 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/admin-emdash-fleet/test/<file>`.

## 8. Done-when, evidence and report

All 11 criteria met; verdict + mapping tables pasted; seeded-break red/green pairs pasted; `fake-runner.ts` diff (if any) explained; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
