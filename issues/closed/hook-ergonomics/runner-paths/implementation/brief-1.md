# Sub-brief 1: shared report emitter + runner updates

## 1. Goal

Plan decisions D2, D3, D5: one shared report emitter that takes a report path and refuses the log path; both coverage runners write reports next to the log, never to it.

## 2. Acceptance criteria

1. `.claude/skills/_shared/libraries/report-emitter/index.ts` exports `writeJsonReport<T>(report: T, reportPath: string, logPath: string): void`. It throws an `Error` naming both paths when `path.resolve(reportPath) === path.resolve(logPath)`; otherwise it `mkdirSync(dirname(reportPath), { recursive: true })` and writes `JSON.stringify(report, null, 2)` plus a trailing newline.
2. `image-slot-coverage/scripts/lib/coverage-core.ts` derives `reportPath = `${context.log_path}.image-coverage.json`` and calls `writeJsonReport(report, reportPath, context.log_path)` at both write sites. `writeCoverageReport` is deleted from `lib/report-emitter.ts`; `buildReport`/`buildNoDistReport` stay.
3. `mockup-paragraph-coverage/scripts/lib/coverage-core.ts` resolves `outputs.log_path` once into `logPath`, writes to `${logPath}.mockup-coverage.json` via `writeJsonReport`, and its `lib/report-emitter.ts` file is deleted.
4. `image-slot-coverage/scripts/verify-fixtures.ts`: `runFixture` reads the report from `logPath + '.image-coverage.json'` (both `runTwice` reads) and asserts `!existsSync(logPath)` after the run; the canonical fixture asserts the derived report path exists under the sandbox and `logPath` does not.
5. `mockup-paragraph-coverage/scripts/verify-fixtures.ts`: `runFixture` asserts `!existsSync(logPath)` alongside the existing `!existsSync(producerLogPath)` in both the normal and `CoverageHalt` paths.
6. Both `INDEX.md` files state the runner writes its JSON report to `<log_path>.<suffix>.json` and never writes `log_path` (the skill run owns the log).
7. `bun run validators:verify-image-slot-coverage-fixtures` and `bun run validators:verify-mockup-coverage-fixtures` pass.

## 3. Read-first

- `.claude/skills/_shared/libraries/atomic-write/index.ts` — single-file library shape to copy (no INDEX.md needed)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/{coverage-core,report-emitter,handoff,types}.ts`
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/{coverage-core,report-emitter,types}.ts`
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/verify-fixtures.ts`
- `.claude/skills/_shared/libraries/{image-slot-coverage,mockup-paragraph-coverage}/INDEX.md`
- `ponytail.md` in this skill folder

## 4. Change list and interfaces

- Create `.claude/skills/_shared/libraries/report-emitter/index.ts` (new file).
- Edit `image-slot-coverage/scripts/lib/coverage-core.ts`: import `writeJsonReport` from `../../../report-emitter` (same depth as the existing `../../../repo-paths` import in `handoff.ts`); replace both `writeCoverageReport(report, context.log_path)` calls.
- Edit `image-slot-coverage/scripts/lib/report-emitter.ts`: remove `writeCoverageReport` and its now-unused `node:fs`/`node:path` imports.
- Edit `mockup-paragraph-coverage/scripts/lib/coverage-core.ts`: import `writeJsonReport` from `../../../report-emitter`; resolve `const logPath = resolveRepoPathField(testVerifyHandoff.outputs.log_path)` once; replace `writeCoverageReport(report, resolveRepoPathField(testVerifyHandoff.outputs.log_path))` with `writeJsonReport(report, `${logPath}.mockup-coverage.json`, logPath)`. Delete `lib/report-emitter.ts`.
- Edit both `verify-fixtures.ts` and both `INDEX.md` per criteria 4–6.

## 5. Do-not

- Do not add a `report_path` field to any handoff type or reader — the report path is derived, never declared. Reason: A99 fixes the emitter contract, not the handoff schema.
- Do not write to `log_path` anywhere in runner code, including the `IMAGE_COVERAGE_NO_DIST` early return. Reason: that halt path is exactly the collision the intake reports.
- Do not create an INDEX.md or fixtures dir for the new library. Reason: `repo-paths` and `atomic-write` are single-file libraries with neither.
- Do not touch `humanizer-validator` — its `emitReport` serializes to stdout only and never sees `log_path`.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. Create `report-emitter/index.ts` (criterion 1). Verify: `bun -e "import { writeJsonReport } from './.claude/skills/_shared/libraries/report-emitter/index.ts'; try { writeJsonReport({}, '/tmp/x.json', '/tmp/x.json'); console.log('NO THROW'); } catch (e) { console.log('THROWS:', (e as Error).message); }"` prints THROWS.
2. Update image-slot `coverage-core.ts` + `report-emitter.ts` (criterion 2), then `verify-fixtures.ts` (criterion 4). Run `bun run validators:verify-image-slot-coverage-fixtures` — expect PASS lines and no file at any fixture `log_path`.
3. Update mockup `coverage-core.ts`, delete its `report-emitter.ts`, update `verify-fixtures.ts` (criteria 3, 5). Run `bun run validators:verify-mockup-coverage-fixtures`.
4. Update both `INDEX.md` files (criterion 6).
5. Run the section-7 command.

Advisory size: about 8 files, under 40 turns.

## 7. Commands

`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=7634a42a8c45bf871eda062458c8e9d7a42a298e`

## 8. Done-when, evidence and report

Criteria 1–7 verified with pasted command output; both fixture suites print all-PASS; the emitter refusal is demonstrated by the step-1 check.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
