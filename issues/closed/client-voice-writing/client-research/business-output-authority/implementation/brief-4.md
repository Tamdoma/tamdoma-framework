# Brief 4 (U4): reachability and spec-path business lane

## 1. Goal

The write-lane reachability scan stops reporting business-folder `produces` entries as reachable when runtime would refuse them. A business `produces` entry is reachable only when it is an exact file declared by that skill, outside `from-client/`. `validate-spec-path.ts` keeps its catalog entry, and a test pins that it accepts the two research paths. Plan decisions D5, D6.

## 2. Numbered acceptance criteria

1. `checkSkillWriteLanes` with a fixture contract (`outputType: null`) producing `/.spec/shared/business/voc/research.md` and `/.spec/shared/business/facts/local.md`, using `evaluateLiveWriteLaneProbe`, returns no violations.
2. A fixture contract producing `/.spec/shared/business/from-client/x.md` gets one `PATH_ALLOWLIST_REJECTED` violation. So does a contract producing `/.spec/shared/business/voc/`, a directory pattern that materializes to `voc/fixture.md`. Fail-first: the from-client case returns no violations at base. Paste that red run.
3. `evaluateLiveWriteLaneProbe({ kind: 'declared-output', path: '.spec/shared/business/brand/voice.md', contract })`, for a contract whose `produces` lacks that path, returns `{ allowed: false, reason: 'path-rejected' }`.
4. `decideSpecPath('.spec/shared/business/voc/research.md', <ws>)` and `decideSpecPath('.spec/shared/business/facts/local.md', <ws>)` are allowed. Add this case to `validate-spec-path.test.ts`.
5. The existing test "live repository has no unreachable declared write lanes" stays green, as do all other existing tests in both files.

Extend the existing test files and add no new file. Change no existing assertion.

## 3. Read-first list

- `/home/ivan/.claude/skills/implement-issue/ponytail.md`
- `.claude/hooks/validation/validate-write-lane-reachability.ts` (whole file, 134 lines), especially `evaluateLiveWriteLaneProbe` :103-124 and `materializeOutputPath` :46-56
- `.claude/hooks/validation/business-write-gate.ts`: `classifyDeclaredBusinessPath(rawPath: string, produces: ProducesEntry[] | null): 'declared' | 'invalid' | 'undeclared'`, and `resolveBusinessRealPath(filePath).status`, which is not `outside-root` for business paths. Both were added by U2 and are in your worktree.
- `.claude/hooks/infrastructure/paths.ts` `businessDir()` and `normalizeRepoRelative`
- `.claude/hooks/validation/validate-spec-path.ts:361-364` (business catalog entry, not to be changed)
- Patterns: `.claude/hooks/tests/write-lane-reachability.test.ts` :157-175 (pure checker with fixture contracts) and :222-226 (live scan). For spec-path cases, copy an existing `decideSpecPath` test in `.claude/hooks/tests/validate-spec-path.test.ts`.

## 4. Change list and needed interfaces

- `validate-write-lane-reachability.ts`: in `evaluateLiveWriteLaneProbe`, for `kind === 'declared-output'`, when `resolveBusinessRealPath(probe.path).status !== 'outside-root'` (a business path or business-claiming spelling), return `classifyDeclaredBusinessPath(probe.path, probe.contract.produces) === 'declared' ? { allowed: true } : { allowed: false, reason: 'path-rejected' }`. Put this before the existing `decideSpecPath` branch. Leave the rest unchanged.
- `validate-spec-path.ts`: no change.
- Owned paths: `.claude/hooks/validation/validate-write-lane-reachability.ts`, `.claude/hooks/tests/write-lane-reachability.test.ts`, `.claude/hooks/tests/validate-spec-path.test.ts`.
- Prerequisite: U2 helper, in your worktree's HEAD. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `validate-spec-path.ts`. It has no skill input and already accepts every business path (plan D6, N2). Adding skill awareness there would duplicate the gate.
- Do not edit `business-write-gate.ts`, `validate-handoff-schema.ts`, the window files or `checksums.json`. Other units own them.
- Do not change any existing assertion.
- If the helper or the evaluator shape does not match this brief, return a mismatch with evidence. The exception is a revised brief from A.

Restated: spec-path stays path-only by plan D6. Other units own the remaining files. Existing assertions stay unchanged. A mismatch goes back to A unless A revises the brief.

## 6. Ordered steps

1. Add the tests for criteria 1-4. Run `bun test --isolate ./.claude/hooks/tests/write-lane-reachability.test.ts ./.claude/hooks/tests/validate-spec-path.test.ts` and paste the red output for criteria 2-3. Criteria 1 and 4 already pass at base.
2. Implement the evaluator branch.
3. Rerun until green. Run `bun run hooks:typecheck`.
4. Commit only this chunk. The message ends with two trailers:
   - `Test-Change: .claude/hooks/tests/write-lane-reachability.test.ts added business produces lane cases; no existing expectation changed`
   - `Test-Change: .claude/hooks/tests/validate-spec-path.test.ts added business research path acceptance case; no existing expectation changed`

Advisory size: about 3 files and under 12 turns.

## 7. Commands

```sh
AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=b2a54c47402d645c0d639b1ea7a152385af49ea2 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Also run the test files in step 1 and `bun run hooks:typecheck`.

## 8. Done-when, evidence and report

Done when criteria 1-5 pass with the red evidence pasted, the typecheck is clean, the changed-test command is green and one commit exists. Return the commit ID with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
