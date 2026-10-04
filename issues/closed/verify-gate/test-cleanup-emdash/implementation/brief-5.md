# Sub-brief 5: unit `conversion-b` — verdict pass on dev-build-emdash conversion lib + unit tests

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/dev-build-emdash/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; it lands and passes in the same commit before the old check is removed (mapping table).
4. Exact-output checks stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows removed; `advisory` rows name the consumer and become non-blocking.
6. Every changed file still passes `bun test ./<file>`.
7. `bun test` on each owned file exits 0.
8. Mixed files split at the smallest natural grouping; fixture moves recorded in mapping table.
9. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation and passes without it. Paste seeded break + red/green output.
10. No expected answer derived from the code under test.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/{fill-local,contrast,crawl-compare,export,markdown-roundtrip,removal-persistence}.test.ts` + `test/unit/{block-mapping,capture,compare,labels,normalize,redirect-split,step-record}.test.ts` — your files.
- `.claude/skills/dev-build-emdash/test/negative/logo-contrast-low/` — your fixture.
- `.claude/skills/dev-build-emdash/scripts/lib/{contrast,compare,labels,normalize,block-mapping,markdown-roundtrip,redirect-split,step-record,pending-draft}.ts`, `scripts/lib/label-expectations.ts` — code under test for `unit/`; `scripts/{fill-local,crawl-compare,export}.ts` for the top-level files.
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture` (read-only).
- One existing pattern to copy: `unit/compare.test.ts` (compact object-literal fixtures, no fs).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: six top-level test files + `unit/` dir + `negative/logo-contrast-low/`. `helpers/` read-only. No production-code edits unless a seeded break reveals a real bug.

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own `fixture/`, `landing/`, `gates/`, `recordings/`, `e2e.spec.ts`, other `.test.ts` files.
- Do not touch `package.json`, `helpers/`, `negative/{build-seed,import,write-profile}/`, `fixtures/upgrade/`.
- Do not delete a check without replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break.
- Do not write verdicts into code comments.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no shared-resource edits, replace-before-remove, no test-derived expectations, mismatch over scope drift.

## 6. Ordered steps

1. Read the 13 test files and the libs/scripts they cover.
2. Verdict each test with concrete evidence (contrast ratio is an accessibility boundary, redirect-split guards data loss in export, label expectations guard admin UI contract).
3. Apply verdicts; replacements land green before removals.
4. Seeded breaks for every non-keep row (e.g. neuter `assertLogoContrast` to always pass, drop a compare aspect); paste red, revert, paste green.
5. Split mixed files; record moves.
6. `bun test` per file; commit only your chunk; return report.

Advisory size: ~13 test files + libs, under 60 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/dev-build-emdash/test/<file>`.

## 8. Done-when, evidence and report

All 10 criteria met; verdict + mapping tables pasted; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
