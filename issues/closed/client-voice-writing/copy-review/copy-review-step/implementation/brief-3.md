# Brief 3: effort pins derived from the oracle, operator-2026-10-07 basis (unit U2, wave 2)

## 1. Goal

Adding or removing a pinned skill needs no hand-edited skill or effort count, and `write-review-copy` gets its oracle row on basis `operator-2026-10-07`. This covers plan decision D11 (effort part) and criterion 6. U1, the skill, has landed on the lane before this unit starts.

## 2. Numbered acceptance criteria

1. `.claude/hooks/tests/skill-effort-pins.test.ts` imports `EFFORT_ORACLE`, `EXPECTED_MODEL` and `DEFAULT_EFFORT` from `.claude/workflow/scripts/contracts-verify.ts`. Expected model is `EFFORT_ORACLE[name]?.model ?? EXPECTED_MODEL`, and expected effort is `EFFORT_ORACLE[name]?.effort ?? DEFAULT_EFFORT`.
   - Delete the literal sets `SONNET_HIGH`, `SONNET_MEDIUM`, `EXPECTED_HIGH` and `EXPECTED_LOW` (:9-45), `expect(pins.length).toBe(92)` (:147), `expect(counts).toEqual({...})` (:152) and the sonnet-set equality (:153-157). These duplicated the oracle, which is the one pin table.
   - Keep the per-skill pin assertion, the two fixture rejection tests (their fixture skill `write-satellite-content` is a sonnet/high oracle row), the slot-group checks, the unpinned list and the nested-scan test.
   - Add one assertion that every oracle row names a scanned skill.
2. `contracts-verify.ts` gains:
   - basis kind `{ kind: 'operator-2026-10-07'; decision: 'writer-model Q2-2a' }` in `AssignmentBasis`
   - a frozen `export const OPERATOR_2026_10_07: Readonly<Record<string, { model: ExpectedModel; effort: Effort }>> = { 'write-review-copy': { model: 'claude-opus-5-5', effort: 'medium' } }`
   - a branch in `collectEffortOracleFindings`, in the loop at about :616-638, that yields `unknown-operator-basis` when the row is missing from the frozen list or differs from it
   - an `operator1007List` override parameter, threaded through `verifyContracts` overrides (:1094-1107) like `operator29List`
3. `EFFORT_ORACLE` gains `'write-review-copy': { model: 'claude-opus-5-5', effort: 'medium', basis: { kind: 'operator-2026-10-07', decision: 'writer-model Q2-2a' } }`.
4. `.claude/hooks/tests/contracts-verify.test.ts` gains two cases following the existing override-test pattern (find the tests that pass `operator29List`):
   - an `operator-2026-10-07` row not in the frozen list yields `unknown-operator-basis`
   - the live tree yields no oracle finding
5. `bun run contracts:verify` passes, and `bun test --isolate` on both test files passes.

## 3. Read-first list

- `.claude/workflow/scripts/contracts-verify.ts:414-484` (types, oracle, frozen lists), `:520-641` (`collectEffortOracleFindings`), `:1094-1107` (`verifyContracts` overrides)
- `.claude/hooks/tests/skill-effort-pins.test.ts`, the whole file
- `.claude/hooks/tests/contracts-verify.test.ts`. Search `operator29List` and `unknown-operator-basis` for the pattern to copy.
- Plan `/home/ivan/Work/infra/tamdoma/framework/issues/open/client-voice-writing/copy-review/copy-review-step/plan.md`, D11
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/skill-effort-pins.test.ts`
- `.claude/hooks/tests/contracts-verify.test.ts`

This unit needs U1 (`.claude/skills/write-review-copy/SKILL.md` must exist, or the row is `stale-oracle-entry`). It has no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not change any other skill's pin or row. The operator decisions are frozen. Exception: none.
- Do not touch blueprints or the new skill. U4 and U1 own them. Exception: none.
- Do not add a pin record file. The basis is an operator decision, not a paired check. Exception: none.
- If the type system makes threading the override awkward, return a mismatch instead of widening the API.

These exclusions keep the frozen operator decisions intact and keep this unit disjoint from U1 and U4. There is no exception other than a revised brief from A.

## 6. Ordered steps

1. Add the `contracts-verify.test.ts` cases (red: kind unknown).
2. Implement the basis kind, the frozen list, the branch, the override and the row (green).
3. Rewrite `skill-effort-pins.test.ts`. As a deliberate break, change `write-review-copy` to `effort: high` in a temp copy and confirm the pin test goes red. Revert.
4. Commit with the message `test: derive effort pins from the oracle; operator-2026-10-07 basis for write-review-copy (U2)`. Add these trailers:
   - `Test-Change: .claude/hooks/tests/skill-effort-pins.test.ts plan criterion 6 (no hand-edited skill or effort count); literal totals and duplicate sets replaced by EFFORT_ORACLE derivation`
   - `Test-Change: .claude/hooks/tests/contracts-verify.test.ts added operator-2026-10-07 basis cases; no existing expectation changed`

   Add no co-author line.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && AKROGON_BASE=d112fde3ade107402c0655d4e1670fa62ac36ae1 sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
bun test --isolate ./.claude/hooks/tests/skill-effort-pins.test.ts ./.claude/hooks/tests/contracts-verify.test.ts
```

## 8. Done-when, evidence and report

Paste the red and green output. One commit with trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
