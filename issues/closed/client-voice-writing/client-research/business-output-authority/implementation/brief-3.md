# Brief 3 (U3): dispatch admission refuses undeclared business paths

## 1. Goal

Handoff validation refuses any `outputs.business_paths` entry that is not an exact file in the handoff skill's own `produces`, or is not a valid business file. A refused handoff blocks the Skill dispatch, so no window opens. A handoff-only declaration therefore grants nothing. Plan decision D2.

## 2. Numbered acceptance criteria

1. If the handoff skill's `produces` lacks a business path listed in `outputs.business_paths`, `validateHandoffSchema` returns invalid. The error starts `handoff-business-path-undeclared:` and names the index, path and skill.
2. Entries `/.spec/shared/business/from-client/x.md`, `/.spec/shared/business/`, `/.spec/shared/business/voc/` and a non-string entry each give an error starting `handoff-business-path-invalid:`. A non-array `business_paths` gives the same code.
3. A handoff listing `/.spec/shared/business/voc/research.md` for a skill whose `produces` lists it has no `handoff-business-path-*` error.
4. A handoff without `business_paths` behaves exactly as before. All existing tests in `validate-handoff-schema.test.ts` stay green unchanged.

Criteria 1-3 can be one table-driven test with one fixture skill. Extend `validate-handoff-schema.test.ts` and add no new file. Change no existing assertion.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/validation/validate-handoff-schema.ts`: `validateHandoffOutputs` (:1346-1356), `validateHandoffEnvelope` (:1252-1291) and the call order in `validateHandoffSchema` (:1705-1730)
- `.claude/hooks/validation/business-write-gate.ts`: `classifyDeclaredBusinessPath(rawPath: string, produces: ProducesEntry[] | null): 'declared' | 'invalid' | 'undeclared'` (added by U2, already in your worktree)
- `.claude/hooks/infrastructure/skill-registry.ts` `getSkillByName(name)` (:365), which returns `produces: ProducesEntry[] | null`
- Pattern to copy for a temp fixture skill: `writeRouteFixtureSkill` in `validate-handoff-schema.test.ts` (:3240-3290), plus the registry cache reset the surrounding tests use (`invalidateSkillRegistryCache`).

## 4. Change list and needed interfaces

- `validate-handoff-schema.ts`: in `validateHandoffOutputs`, when `h.outputs.business_paths !== undefined`:
  - If it is not an array, push `handoff-business-path-invalid: outputs.business_paths must be an array of file paths`.
  - Otherwise, for each entry: a non-string entry pushes `handoff-business-path-invalid`. Otherwise call `classifyDeclaredBusinessPath(entry, getSkillByName(h.skill ?? '')?.produces ?? null)`:
    - `invalid` pushes `handoff-business-path-invalid: outputs.business_paths[<i>] <path> is not a file inside /.spec/shared/business/ (from-client, root, directory and symlink paths are refused)`
    - `undeclared` pushes `handoff-business-path-undeclared: outputs.business_paths[<i>] <path> is not in <skill> produces`
  - `h.skill` is the worker skill, also for slot dispatches.
- Owned paths: `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/tests/validate-handoff-schema.test.ts`.
- Prerequisites: U1 (types) and U2 (helper), both in your worktree's HEAD. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `business-write-gate.ts`, the window files, `validate-write-lane-reachability.ts` or `checksums.json`. Other units own them.
- Do not duplicate the classification logic. Call the helper so admission and reachability stay one rule.
- Do not change any other handoff validation or existing assertion.
- If the helper or the types do not match this brief, return a mismatch with evidence. The exception is a revised brief from A.

Restated: other units own the remaining files. One helper keeps one rule. Other validation and existing assertions stay unchanged. A mismatch goes back to A unless A revises the brief.

## 6. Ordered steps

1. Add the table-driven test. Run `bun test --isolate ./.claude/hooks/tests/validate-handoff-schema.test.ts` and paste the red output.
2. Implement the check in `validateHandoffOutputs`.
3. Rerun until green. Run `bun run hooks:typecheck`.
4. Deliberate break: skip the `undeclared` push and confirm criterion 1 turns red. Revert, then paste both outputs.
5. Commit only this chunk. The message ends with `Test-Change: .claude/hooks/tests/validate-handoff-schema.test.ts added business_paths admission cases; no existing expectation changed`.

Advisory size: about 2 files and under 10 turns.

## 7. Commands

```sh
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also run the unit test file in step 1 and `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-4 pass with the red evidence pasted, the typecheck is clean, the changed-test command is green and one commit exists. Return the commit ID with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
