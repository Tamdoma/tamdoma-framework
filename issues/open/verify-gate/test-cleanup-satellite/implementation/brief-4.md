# Brief 4 — U2: arch suite (plan-network, anatomy, providers, entity)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/test-cleanup-satellite-u2`
Leaf folder (write artifacts here, absolute): `/home/ivan/Work/infra/tamdoma/framework/issues/open/verify-gate/test-cleanup-satellite`
Run `bun install` in the worktree before any test run.

## 1. Goal

Judge every tracked test file under `.claude/skills/arch-plan-satellite-network/test/**`, `arch-differentiate-satellite-anatomy/test/**`, `arch-discover-providers/test/**`, `arch-define-entity/test/**` (plan D1–D5, D9). None of these files is wired into `package.json` — every `keep` verdict names the `test:<name>` script U7 adds.

## 2. Acceptance criteria

1. Verdict row per file in `implementation/verdicts-u2.md`.
2. Known red-at-base files carry explicit verdicts with evidence — never silently repaired or left red unwired: `arch-plan-satellite-network/test/appended-page-records-e2e.test.ts` (3 fail), `one-client-link-e2e.test.ts` (1 fail), `arch-differentiate-satellite-anatomy/test/acceptance.test.ts` (1 error), `page-records-e2e.test.ts` (1 fail), `question-records.test.ts` (1 fail).
3. For every `keep` row the file exits 0 solo; for every delete row the evidence states which guarantee (if any) it touched and why nothing protects it now; for replace rows the replacement test lands in the same commit and is named in the row.
4. `one-client-link-e2e-runner.ts`, fixture markdown/JSON and `test/evidence/` files get rows too (helpers/evidence are judged as harness, not deleted silently).

## 3. Read-first

- The four `test/` dirs; each skill's `SKILL.md` (its guarantee surface)
- `arch-discover-providers/test/evidence/` — observation logs, judge as fixtures
- `learnings/LESSONS.md` lines 2026-09-13 (satellite skill-enumeration drift, `bun test ./` prefix), 2026-09-29 (occupancy scan, bare-blueprint naming) in the leaf worktree root `learnings/`
- akrogon `skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Scope (owns): the four `test/` trees (including `test/evidence/**`, `test/fixtures/**`, `*e2e.fixtures.ts`, `*e2e-runner.ts`) plus the scripts that exist solely to run them. `data/` pools and `scripts/` production code are out of scope.

Verdict rules: keep = a broken real guarantee caught; repair brittle wiring cheapest (a stale fixture path, renamed field, or moved helper is wiring; a broken guarantee is a real catch). merge/replace = name surviving/replacement proof landing and passing before removal. advisory = named consumer. delete = no guarantee. open = missing evidence, runs unchanged. Slow/old/red/snapshot never reasons. Expected answers never from code under test. Exact-output blocks only for a named contract/consumer.

Fragment: `<leaf>/implementation/verdicts-u2.md`, rows `| check | verdict | evidence | surviving-or-replacement proof | advisory consumer | seeded break |`.

No other unit touches these folders; `package.json` is U7's.

## 5. Do-not, reasons and exceptions

- Do not edit `package.json` or any `scripts/` production file — test-side repairs only (fixture paths, imports, expected-shape updates with named requirement).
- Do not bulk-delete red files; each red file is judged against its skill's guarantee surface first.
- Do not add tests beyond the verdict work — migrations only.
- Conflicts: return a mismatch with evidence; the exception is a revised brief.

## 6. Ordered steps

1. Baseline each file solo (`bun test ./<path>`), record pass/fail into scratch rows.
2. For each red file: read the failing assertion, trace the guarantee, verdict + repair/replace/delete evidence.
3. For each green file: verdict from its guarantee coverage; note duplicate coverage (merge candidates).
4. Apply verdicts (splits, deletions, repaired wiring); rerun every touched file.
5. Write fragment + report lines.

Size: ~19 files + fixtures; under ~70 turns.

## 7. Commands

`export AKROGON_BASE=23fe386316be7f45e4d79e3eb171c936653a109c`
then: `: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Fragment complete; return commit ID (or `none` if verdict-only) and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
