# Brief 1: shared output rule + resolver missing-outputs

## 1. Goal

Implement plan D1-D7: one exported requirement function used by validator and resolver, `handoff_contract` source, resolver missing block. No test-file or doc edits.

## 2. Acceptance criteria

1. `getRequiredOutputKeys` exported from `.claude/hooks/validation/validate-handoff-schema.ts`, returns ordered `['outputs.log_path', 'outputs.deliverable_dir']` subset: `log_path` always; `deliverable_dir` when `getSkillByName(skill)?.outputType !== 'log'` or `work.items` is a non-empty array. Unknown or missing skill counts as non-log.
2. `validateHandoffOutputs` calls it and keeps all three messages byte-identical: log message, non-log dir message, batch message via unchanged `validateBatchOutputs` call. Artifact + batch + missing still emits both dir errors.
3. `ResolverSource` gains `'handoff_contract'` and nothing else.
4. `draft()` in `handoff-resolver.ts` computes required keys on `draftHandoff` after `applyRemainingOverlayInputs` and the `outputOverlayError` throw, before `resolverReport`. Absent check is falsy (`!value`), not trim. Each absent key appends one D5 field and one D6 step after existing entries. No `verification_actions` for outputs. Invalid overlay outputs still throw before this block.
5. `bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct` exits 0 with `status MISSING` and both keys in `missing_fields`; with an overlay supplying both keys neither is reported.

## 3. Read-first

- `.claude/hooks/validation/validate-handoff-schema.ts:1266-1310` — current output checks to preserve
- `.claude/hooks/infrastructure/handoff-resolver.ts:601-631,861-928` — draft creation and insertion point
- `.claude/hooks/types/contracts.ts:155-210` — source union and field shapes
- `.claude/hooks/AREA.md` — test sandbox rule (run from repo root)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Copy pattern: `makeField` + `addNextStep` helpers in `handoff-resolver.ts:382-430`.

## 4. Change list and needed interfaces

Owns: `.claude/hooks/types/contracts.ts`, `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts`. No other paths. Prereqs: none. Must land before brief-3.

```ts
export function getRequiredOutputKeys(handoff: Pick<HandoffObject, 'skill' | 'work'>): Array<'outputs.log_path' | 'outputs.deliverable_dir'>;
```

Field: `{ key, status: 'MISSING', source: 'handoff_contract', verification_required: false }`. Step: `{ type: 'provide_output', field, message: 'Supply <dotted> via --existing-handoff or --overlay per invoke-contract Step 5; the destination need not exist yet. Ask the user only when no authorized destination exists.' }` with no `candidates`/`producer_skill` keys. Absent: `!draftHandoff.outputs?.[shortKey]`.

## 5. Do-not, reasons and exceptions

- Do not change any validator message string or acceptance — design forbids it; mismatch if the shared function cannot preserve the double-error case.
- Do not use `hasValue` trim check for outputs — validator uses falsy; trim would diverge on whitespace.
- Do not add `verification_actions`, filesystem checks, directory creation, or path derivation for outputs — design excludes all four.
- Do not edit test files, docs, or checksums — owned by brief-2/brief-3 and A.
- Do not change status-precedence code — `resolverReport` already orders AMBIGUOUS > MISSING > RESOLVED.
- A conflict with the plan returns as mismatch with evidence; exception is a revised brief from A.

Restated: messages byte-identical, falsy absent, no verification or fs work for outputs, only the three owned files; conflicts are mismatches.

## 6. Ordered steps

1. Add the literal to `contracts.ts` (criterion 3).
2. Add `getRequiredOutputKeys` above `validateHandoffOutputs` and refactor that function per criterion 2; export the new function (criteria 1-2).
3. Import it in `handoff-resolver.ts` and add the missing block per criterion 4 with D5/D6 shapes (criterion 4).
4. Verify: typecheck, validator test file passes unchanged, CLI shows MISSING then clean with overlay (criterion 5). Expect `handoff-resolver.test.ts` RESOLVED cases to go red here; do not fix them (brief-3 owns them).

Advisory size: 3 files, under 12 turns.

## 7. Commands

```bash
AKROGON_BASE=7025ba6787cbb129d131ebc6fe745ae3f29ca93a bash -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun run hooks:typecheck
bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts
bun .claude/hooks/infrastructure/handoff-resolver.ts draft cast-draft-changelog --mode direct
```

Run from the brief worktree root. Install deps there first with `bun install`.

## 8. Done-when, evidence and report

Criteria 1-5 hold; pasted outputs for typecheck, parity/contracts, validator test, and both CLI runs. Note the expected `handoff-resolver.test.ts` red as out-of-scope for this brief.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
