# Sub-brief 6: unit `launch-a` — verdict pass on dev-build-emdash launch tests

## 1. Goal

Judge every assertion/scenario in your owned test files under `.claude/skills/dev-build-emdash/test/` against the locked verdict question (design fork 1a), record the verdict table, repair brittleness at the cheapest level, and prove replaced/removed checks fail on a seeded break first. Implements plan.md D3, D4, D8–D10.

## 2. Acceptance criteria

1. Every `test(...)`/`it(...)` and every assertion in your owned files carries one verdict: `keep | merge | replace | advisory | delete | open`, decided by: "if a real guarantee broke (required behavior, security, money/spend, data), would this check catch it?"
2. `open` rows keep running unchanged and name the missing evidence.
3. `merge`/`replace` rows name the surviving or replacement proof; it lands and passes in the same commit before the old check is removed (mapping table).
4. Exact-output checks stay blocking only for a named contract or consumer; otherwise assert parsed fields/real output or go advisory with a named user.
5. `delete` rows removed; `advisory` rows name the consumer and become non-blocking.
6. Every changed file still passes `bun test ./<file>`; `bun run test:emdash-launch` exits 0.
7. Mixed files split at the smallest natural grouping; recording/fixture moves recorded in the mapping table.
8. For every removed/replaced/advisory check: a kept or added test fails on a seeded source mutation and passes without it. Paste seeded break + red/green output.
9. No expected answer derived from the code under test; `recordings/emdash-launch/` are operator-recorded upstream outputs (allowed as inputs).
10. These tests replay recorded L4/L5 calls against stubbed spawns; keep that boundary — no new live spawns.

## 3. Read-first

- `.claude/skills/dev-build-emdash/test/{launch-preflight,launch-sequence,first-boot,go-live-checks,client-acceptance}.test.ts` — your files.
- `.claude/skills/dev-build-emdash/test/recordings/` — your fixtures (recorded deployed-site responses; `recordings/emdash-launch/README.md` explains provenance).
- `.claude/skills/dev-build-emdash/scripts/{launch-core,run-acceptance,verify-client-acceptance,verify-first-boot,verify-go-live}.ts`, `scripts/acceptance-labels.playwright.ts`, `scripts/setup-claim.playwright.ts` — code under test.
- `.claude/skills/dev-build-emdash/scripts/lib/step-record.ts`, `lib/pending-draft.ts` — shared libs used by launch flow.
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `copyFixture`, `freePort` (read-only).
- One existing pattern to copy: `launch-sequence.test.ts` (`stubDepsFor` dep-injection, recorded call order).
- `ponytail.md` in `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owns: the five test files + `recordings/`. `helpers/` read-only. No production-code edits unless a seeded break reveals a real bug.

Report: verdict table `| file | check | verdict | evidence | proof |` covering every check, plus mapping table `| old check | new proof | proof lands | old removed |` for every non-keep row.

## 5. Do-not, reasons and exceptions

- Do not edit files outside your owned list — parallel units own `gates/`, `unit/`, fixtures, `e2e.spec.ts`, `spine.test.ts` (spine consumes `recordings/` read-only).
- Do not touch `package.json` or `helpers/`.
- Do not delete a check without replacement proven green first — locked design 3a.
- Do not weaken assertions to pass a seeded break.
- Do not delete or rewrite `recordings/` content unless its only consumer's check is removed — they are recorded production truth; a re-record names the requirement that changed (design 2a) and is out of scope here (record as `open` instead).
- Do not write verdicts into code comments.
- Return a mismatch with evidence instead of changing scope; exception: a revised brief from A.

Restated: stay inside owned paths, no recording re-capture, replace-before-remove, no test-derived expectations, mismatch over scope drift.

## 6. Ordered steps

1. Read the five test files and the launch scripts they cover.
2. Verdict each test with concrete evidence (gate ordering protects a paid launch step; first-boot findings guard data correctness on a live site; call-order stub proofs guard sequencing).
3. Apply verdicts; replacements land green before removals.
4. Seeded breaks for every non-keep row (e.g. reorder `SPINE`/launch call sequence is out of scope — use a lib mutation like dropping a `findings.push` branch or a gate predicate); paste red, revert, paste green.
5. Split mixed files; record moves.
6. `bun test` per file, then `bun run test:emdash-launch`; commit only your chunk; return report.

Advisory size: ~5 test files + scripts, under 60 turns (first-boot test is 862 lines — budget reads).

## 7. Commands

`AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c && bun run hooks:parity && bun run contracts:verify`

Run once at the end. Per-file: `bun test ./.claude/skills/dev-build-emdash/test/<file>`; suite: `bun run test:emdash-launch`.

## 8. Done-when, evidence and report

All 10 criteria met; verdict + mapping tables pasted; seeded-break red/green pairs pasted; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
