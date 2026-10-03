# Sub-brief 4: unit `conversion-a` — verdict pass on dev-build-emdash conversion entry tests

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/dev-build-emdash/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; it lands and passes in the same commit before the old check is removed (mapping table).
4. Exact-output checks (verbatim stdout/stderr or snapshot) stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows removed; `advisory` rows name the consumer and become non-blocking.
6. Every changed file still passes `bun test ./<file>`.
7. `bun test` on each of your five files exits 0.
8. Mixed files are split at the smallest natural grouping; fixture moves recorded in the mapping table.
9. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation of the guarded behavior and passes without it. Paste seeded break + red/green output.
10. No expected answer derived from the code under test; fixture inputs may derive from sources of truth (seed.json, composition maps).
11. Fixtures you own (`fixture/`, `fixture-simple-banner/`, `landing/`, `negative/{build-seed,import,write-profile}/`) stay consistent with the surviving tests; deleted checks' exclusive fixtures may be deleted with them (record it).

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/{write-profile,import,build-seed,fixture-structure,simple-banner}.test.ts` — your files.
- `.claude/skills/dev-build-emdash/test/fixture/`, `fixture-simple-banner/`, `landing/`, `negative/{build-seed,import,write-profile}/` — your fixtures.
- `.claude/skills/dev-build-emdash/scripts/{write-profile,import,build-seed,fill-local}.ts` and `scripts/lib/{labels,contrast,normalize}.ts` — code under test.
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture` (read-only; scratch must live outside git, see lesson 2026-09-30).
- One existing pattern to copy: `build-seed.test.ts` negative-case table driven by `negative/build-seed/` dirs.
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: five test files + the four fixture trees above. `helpers/` read-only. No production-code edits unless a seeded break reveals a real bug (fix root cause, record it).

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own `unit/`, `gates/`, other `.test.ts` files, `recordings/`, `e2e.spec.ts`.
- Do not touch `package.json`, `helpers/`, `negative/logo-contrast-low/` (owned by `conversion-b`) or `fixtures/upgrade/` (owned by `upgrade-misc`).
- Do not delete a check without its replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break.
- Do not write verdicts into code comments.
- Do not add network, env or Playwright requirements — these are `bun test` unit files.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no shared-resource edits, replace-before-remove, no test-derived expectations, mismatch over scope drift.

## 6. Ordered steps

1. Read the five test files and the scripts/libs they cover; map which fixtures each test consumes.
2. Verdict each test with concrete evidence (conversion receipt correctness, negative-case codes, fixture invariants like `fixture-structure` C4/U10 which guard the kit's own contract).
3. Apply verdicts; replacements land green before removals.
4. Seeded breaks for every non-keep row (e.g. drop a write-profile guard, skip a build-seed validation); paste red, revert, paste green.
5. Split mixed files; record moves.
6. `bun test` per file; commit only your chunk; return report.

Advisory size: ~5 test files + fixtures, under 50 turns.

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/dev-build-emdash/test/<file>`.

## 8. Done-when, evidence and report

All 11 criteria met; verdict + mapping tables pasted; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
