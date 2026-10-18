# Plan: registered-rule-loading

`debate: no` — synthesized directly from brief, design and live surfaces.

## Decisions

- D1: `loadRules` iterates `RULE_PRIORITIES` entries and requires `rules/<id>.ts` per registered id. `readdirSync`, `ALLOWED_RULE_IDS`, the unregistered-id throw, the duplicate-id check and the `?? 50` sort fallbacks are cut, not kept beside the new path. `fs.existsSync` stays for the missing-directory throw and the per-file missing throw (a clear named error instead of a bare MODULE_NOT_FOUND).
- D2: Fail closed, unchanged shape (lock `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md:5-6`): missing file throws `Registered rule file missing: <dir>/<id>.ts` (names file and id); load error throws `Failed to load rule <id>.ts: <cause>`; exported id mismatch throws `Rule file <id>.ts exports different id '<exported>'`; missing run throws `Rule file <id>.ts exports rule '<id>' without a run function`. The existing pretool catch turns any of these into an exit-2 block naming the file on stderr (verified live: bare `admin-factory-update` exits 0 with real rules, and the existing broken-rule case exits 2 today).
- D3: One file per registered id makes duplicates unrepresentable; `RULE_PRIORITIES[id]` in the sort is always defined, so the sort uses it directly. `getRulePriority` stays exported (`.claude/hooks/tests/user-phase-gate.test.ts:170-171`); its `?? 50` is live for unknown ids.
- D4: Tests replace the two cases that pin the old refusal (rogue file `:91-97`, duplicate id `:107-113`) per the operator's cut. Kept cases (`missing dir`, `load error`, `no-run`, `missing registered`) get updated temp fixtures: every fixture must supply all registered ids — files that `require` the real shipped rule by absolute path for pass cases, stubs only where the case is the fault itself — because the old one-stub fixtures now mean "8 missing registered files", not the tested fault.
- D5: The stray file in criterion 1 is a real `.ts` whose top level `writeFileSync`s a marker, required only if the engine scans the folder; absence of the marker after `loadRules` and the e2e run proves the file's top level never ran. A filename-registered stub would not prove this — the stray must be unregistered. The temp dir's registered files are thin re-export wrappers (`module.exports = require('<shipped>/<id>.ts')`), so each registered id loads the real shipped rule module with its relative imports intact.
- D6: The shipped-folder test derives the shipped dir from the test file location, lists `.ts` files, and asserts each basename maps to a `RULE_PRIORITIES` key. The planted-stray direction is proven by running that same membership check on a `cpSync`'d copy with a planted `stray.ts` and asserting it reports `['stray.ts']` — not by `loadRules` on the copy, since real rule files' relative imports break under any copied layout on both old and new code. The reverse direction (registered id, no file) stays proven by every `loadRules()` on the real folder.

## Read-first

- `brief.md`, `design.md` (this leaf folder)
- `.claude/hooks/infrastructure/enforcement/engine.ts` (`loadRules`, `getRulePriority`, `listRules`)
- `.claude/hooks/tests/engine.test.ts`
- `.claude/hooks/pretool/pretool-skill.ts` (`runAdmission` catch → `exitBlock`)
- `.claude/hooks/tests/harness/run-hook.ts` (`runCliHook` env merge)
- `issues/closed/hook-rule-load-integrity/mandatory-rule-loading/design.md` (carried lock)
- `learnings/LESSONS.md` (no directly-on-point lesson; `bun test` needs `./` prefix on hidden paths — 2026-09-13)

## Interfaces needed

Existing, reused as-is: `loadRules(rulesDir?: string): Rule[]`, `RULE_PRIORITIES`, `TAMDOMA_RULES_DIR`, `runCliHook('pretool/pretool-skill.ts', input, { env })`, `TAMDOMA_TEST_SPEC_ROOT`, `getRulePriority`. No new interface.

## Waves

Every unit pair shares no owned path and no test resource, but W2 depends on W1's committed tests turning green.

### W1 — tests (owns `.claude/hooks/tests/engine.test.ts`)

- Replace rogue-file and duplicate-id cases with the criterion-1 stray-file case (loadRules + e2e exit 0 + marker absent).
- Rewrite the fail-closed temp fixtures per D4; add missing-registered-file case and the table covering load-error / wrong-id / no-run with both file and id named.
- Replace the existing e2e exit-2 case with the missing-registered-file variant (stderr names `checkpoint-gate.ts`).
- Add shipped-folder membership test + planted-stray copy test.
- Extend the existing priority-sort smoke assertion to exact registry order (`rules.map(r => r.id)` equals `Object.keys(RULE_PRIORITIES)`).
- Commit this file alone on the leaf branch with the `Test-Change` trailer, before product code.

### W2 — engine (owns `.claude/hooks/infrastructure/enforcement/engine.ts`)

- Rebuild `loadRules` per D1-D3; delete `ALLOWED_RULE_IDS`.
- Keep `getRulePriority`, `listRules`, `TAMDOMA_DEV_MODE` cache clearing, exports unchanged.

Doc surface: no agent or human doc affected — `loadRules` is an internal loader; no doc describes the folder scan.

## Acceptance criteria → tests → evidence

- C1 (stray never runs): test `stray .ts file is never loaded` in engine.test.ts — temp dir of 9 registered wrappers + `stray.ts` marker-writer; asserts 9 ids in `RULE_PRIORITIES` order, marker absent, `pretool-skill` exit 0, marker still absent. Command: `bun test ./.claude/hooks/tests/engine.test.ts`. Size: seconds. Rerun trigger: engine.ts or engine.test.ts changes. Red now: current code requires `stray.ts`, marker exists and unregistered-id throw fires.
- C2 (fail closed): tests `throws naming missing registered rule file`, `registered rule failure variants` (3 cases), `pretool-skill exits 2 naming the missing registered rule file`. Command: same file. Size: seconds. Red now: missing-file variant throws the aggregate `Registered rules missing from <dir>` (no filename); wrong-id fixture leaves 8 missing registered ids, so the current throw never reaches the id check.
- C3 (shipped membership): tests `every shipped rules file is a registered rule` and `the shipped-folder check fails on a planted rules/stray.ts in a copy`. Command: same file. Green at base by design: the real folder is clean, and the planted copy asserts the check catches it — this is a guard for the new contract, not a reproducer of old behavior.
- C4 (suites): `bun test --isolate ./.claude/hooks/tests/engine.test.ts ./.claude/hooks/tests/rule-pipeline-order.test.ts ./.claude/hooks/tests/failure-path-close.test.ts` and `bun run hooks:verify`. Size: minutes. Rerun trigger: any hooks change. Corrected 2026-10-18 to the amended brief criterion (operator, same date): `--isolate` is the shipped runner mode (`hooks:selftest`, `.claude/hooks/AREA.md`); the shared-process run is red at base from a sibling test-state leak outside this leaf.
- C5 (deliberate break): during implementation, re-add a `readdirSync`-driven require in a scratch edit and observe C1's test turn red; revert. Size: seconds.

## Open questions

None — design lists none; no credential is named.

## Implementation notes

- 2026-10-18: Brief criterion 4 was amended by the operator to `bun test --isolate` over the same three files; plan C4 corrected to match. Executable check: `akrogon run-check --name criterion-tests -- bun test --isolate ./.claude/hooks/tests/engine.test.ts ./.claude/hooks/tests/rule-pipeline-order.test.ts ./.claude/hooks/tests/failure-path-close.test.ts`, which A runs and keeps.

## Red run at plan time

`akrogon run-check --name criterion-tests -- bun test ./.claude/hooks/tests/engine.test.ts` (log: `implementation/check-criterion-tests-1792310272975-1172434.log`, exit 1): 11 pass, 3 fail.

- `a stray .ts file is never loaded and its top level never runs` — `Rule file stray.ts exports unregistered rule id '<missing>'` (C1).
- `throws naming the file and id when a registered rule file is missing` — throws `Registered rules missing from <dir>: checkpoint-gate`, no filename (C2).
- `pretool-skill exits 2 naming the missing registered rule file on stderr` — exit 2 correct, stderr lacks `checkpoint-gate.ts` (C2).

The two remaining new tests pass at base: the shipped-folder membership test asserts the current clean state, and the planted-copy test asserts the check itself — green is the correct shape for both (C3).
