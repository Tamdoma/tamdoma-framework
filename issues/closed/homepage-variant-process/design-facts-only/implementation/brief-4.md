# Brief 4: audit fixture runner (run-fixtures.ts)

## 1. Goal

Update the impeccable-audit fixture runner for advisory severity, client-font exemption, schema-drift blocking, and stem-named smoke per plan D8, D10, D11, D12.

## 2. Numbered acceptance criteria

1. `Severity` type accepts `advisory` alongside `hard-fail` and `density-capped`.
2. `detect()` exempts an `overused-font` match when the matched family is listed in the fixture's `client-fonts.json` (`{families: string[]}`); absent file means no exemptions. Exemption matches case-insensitively on the family name in the `font-family` declaration.
3. `hardFailBlocks` is replaced by a schema-drift check: `validateRuleShape` run against a deliberately mismatched rule object (live advisory rule with `severity` flipped) throws containing `RULE_SCHEMA_MISMATCH`. No disk mutation.
4. `runBlueprintSmoke` expects content-verify at `${stem}-content-verify` where stem is the unit end name minus `-prep`/`-finalize` (same stem as the audit), instead of `${phases[start].name}-content-verify`.
5. The smoke list includes `test/blueprint-fixtures/single-phase.md` and `test/blueprint-fixtures/phase-triple.md` (brief 5 writes these files; this brief only references their paths).
6. A misnamed triple (content-verify named `mockups-prep-content-verify`) fails adjacency; covered by an inverted test case in the runner.
7. Existing runner behavior otherwise unchanged: waiver handling, density-capped calibration, allocate/resolve cases, pitch smoke.

## 3. Read-first list

- `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (full file, ~340 lines)
- `.claude/skills/_shared/libraries/impeccable-design-contract/fixtures/05-waived-finding/` (waiver mechanism to preserve)
- Copy this existing pattern: `waiverIds()` for reading an optional per-fixture file.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- Single file: `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`.
- `type Severity = 'hard-fail' | 'density-capped' | 'advisory'`.
- New helper mirroring `waiverIds()`: read `client-fonts.json` from the case dir, return lowercase family list or `[]`. Thread through `runCase` into `detect()`; in `detect()`, for the `overused-font` check only, skip pushing the finding when any exempt family appears in the matched `font-family` value. Simplest correct approach: extract the `font-family: ...;` value at the match site and test inclusion; do not change other checks.
- `findingFor` already derives `blocking` from `failure_output.blocks_phase`; no change needed there.
- Replace `hardFailBlocks(rules)` with `schemaDriftBlocks(rules)`: take `rules[0]`, spread with `severity: 'hard-fail'`, call `validateRuleShape` inside try/catch, return true only when the thrown message contains `RULE_SCHEMA_MISMATCH`. Smoke status becomes `adjacency && schemaDriftBlocks(rules)`.
- Smoke naming: `contentVerify?.name === \`${stem}-content-verify\``.
- Smoke list: add `{ family: 'single-phase', path: <test dir>/blueprint-fixtures/single-phase.md }` and `{ family: 'phase-triple', path: ... }` using paths relative to repo root consistent with existing entries. Add one more `CaseResult`: build the misnamed phase list in memory (or a third fixture path provided by brief 5) and require adjacency false. Prefer in-memory: call the adjacency logic on a synthetic phase array. If the current structure makes that awkward, extract the adjacency check into a pure function of phases.
- `readBlueprintPhases` throws on missing frontmatter; brief 5 lands after this brief, so the new smoke paths will fail until then. That ordering failure is expected; report it as unverified, do not create the fixture files yourself.

## 5. Do-not, reasons and exceptions

- Do not create or edit fixture dirs, `expected.json`, or blueprint fixtures (brief 5 owns them); reason: avoid collisions; exception: none.
- Do not change detection regexes except the overused-font exemption path; reason: detection behavior is locked; exception: none.
- Do not change the contract files (brief 3 owns them); reason: same; exception: none.
- Do not write temp files outside the existing `mkdtempSync` patterns; reason: repo hygiene; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: fixtures, regexes, contract files, and stray temp files are all out; scope or interface conflict means mismatch, fixed only by a revised brief from B.

## 6. Ordered steps

1. Severity type + exemption helper + `detect()`/`runCase` threading (criteria 1-2). Red evidence: craft a throwaway case dir under `/tmp` (not the repo) proving exempt vs non-exempt behavior, or paste the pre-change code path showing no exemption exists.
2. Drift check replacing `hardFailBlocks` (criterion 3). Red evidence: show the old function required a blocking gradient-text finding.
3. Stem naming + smoke list + inverted misname case (criteria 4-6).
4. Typecheck the file (`bunx tsc --noEmit` on the file is acceptable evidence; the repo typecheck is B's job). Run section 7 command. Expect the fixture run itself to fail until brief 5 lands; paste that failure as expected-ordering evidence, not as a defect.

Advisory size: 1 file, under 10 turns.

## 7. Commands

In `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/design-facts-only`, with `AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c`:

```bash
export AKROGON_BASE=661df5789552efe4c667a80e4c3f3c1f42072e3c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run only this command plus the section 6 evidence runs. Do not run the full suite.

## 8. Done-when, evidence and report

Done when criteria 1-7 hold (criterion 5 verified by path reference; full green runner run belongs to B after brief 5) and the section 7 command passes.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
