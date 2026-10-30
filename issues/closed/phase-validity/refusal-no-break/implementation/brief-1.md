# Brief U1: handoff-schema `refuse` stops recording contract-input hard-breaks

## 1. Goal

Plan decision D1 of `refusal-no-break`: `handoff-schema.ts` `refuse` keeps `pushBlock` (and so the block-ledger line and unchanged code/message) and records no hard-break, for every refusal code.

## 2. Numbered acceptance criteria

1. `rule.run` on a Skill invocation that fails handoff-schema (`handoff-missing`, `argument-kind-invalid`, `handoff-invalid`, `handoff-schema-invalid`) still pushes exactly its existing block (code and message unchanged) and writes nothing to `state.hard_breaks` or `state.triage_problems`.
2. The planned tests run green: `.claude/hooks/tests/residue-hard-break.test.ts` (all 4 tests) and `.claude/hooks/tests/refusal-no-break.test.ts` (both spawned-hook tests; the second covers `skill-not-allowed-in-phase` via `handoff-schema-invalid`).
3. `recordHardBreak` and `normalizeRepoRelative` imports are gone (both were only for the deleted call); `HardBreakBoundary` keeps `'contract-input'` (stored facts still carry it; do not touch `hook-state-core.ts`).
4. The stale comment "Every refusal below records a contract-input hard-break fact from this originating boundary" is removed with the call; add no replacement comment beyond a minimal statement if the surrounding style needs one — prefer none.

## 3. Read-first list

- `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` — the whole file; `refuse` closure at lines ~61-71 is the only change site.
- `.claude/hooks/infrastructure/hook-logger.ts` — `pushBlock`/`exitBlock`: `pushBlock` emits and collects; the ledger line is appended by `exitBlock` in `pretool-skill.ts`, unchanged.
- `.claude/hooks/infrastructure/residue-triage.ts` — `recordHardBreak` definition (read only; do not edit).
- `.claude/hooks/tests/residue-hard-break.test.ts` — rewritten expectations the edit must satisfy.
- `.claude/hooks/tests/refusal-no-break.test.ts` — spawned-hook expectations.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/infrastructure/enforcement/rules/handoff-schema.ts` only.

- Remove the `recordHardBreak('contract-input', {…})` call inside `refuse`, keeping `pushBlock(result, code, message, detail)` exactly as-is.
- Remove `import { recordHardBreak } from '../../residue-triage';` and `import { normalizeRepoRelative } from '../../paths';` (both become unused — verify by grep before deleting).
- Remove the comment block above `refuse` describing the contract-input recording.
- `invocation.handoff?.phase` and `invocation.handoffPath` were only used to feed the deleted call; keep all other uses untouched.

Chunks that must land first: none (wave 1). Shared test resources: none. Consumed outputs: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: a planned test that is wrong or red once product code is correct is a mismatch returned with evidence, never a test fix.
- Do NOT touch `residue-triage.ts`, `advance-phase.ts` or `hook-state-core.ts` — sibling units own them; the boundary union keeps `'contract-input'` because stored facts carry it.
- Do NOT change block codes or messages — criterion 1 requires the existing code and the ledger line's `rule`/`code` fields.
- Do NOT add fallback handling or restructure `refuse`'s signature.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Reasons restated: minimal diff, no test edits, no scope widening; exceptions only via a revised brief.

## 6. Ordered steps

1. Read `handoff-schema.ts` fully; grep its uses of `recordHardBreak` and `normalizeRepoRelative`.
2. Make the edit per section 4 (criteria 1, 3, 4).
3. Run `bun install --frozen-lockfile --backend=copyfile` in the worktree (needed once for tests).
4. Run the section 7 commands; both must go green (criterion 2).

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `akrogon run-check --name u1-rule -- bun test --isolate ./.claude/hooks/tests/residue-hard-break.test.ts`
- `akrogon run-check --name u1-spawned -- bun test --isolate ./.claude/hooks/tests/refusal-no-break.test.ts`
- `bun run hooks:typecheck` (paste result; run directly, not via run-check — it is not a kept log requirement, but run-check keeping is fine too if you prefer)

## 8. Done-when, evidence and report

Done when both test files pass in full on the worktree with only the one edited file, and typecheck is clean. Commit on the worktree's detached HEAD with a `fix(refusal-no-break)` style message; no `Test-Change:` trailer needed (no test file changed by you).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
