# Brief-4: F1 repair, bogus halt code (Unit 4)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/prose-variance-u4` (detached at lane HEAD). Edit only inside that worktree.

## 1. Goal

Fix review-A F1: `check-llm-tic.md` Halt Conditions lists `SENTENCE_VARIANCE_OUT_OF_BOUNDS`, which has zero emitters. Binds plan N5 and checklist step 4 (docs reflect live contracts).

## 2. Numbered acceptance criteria

- U4.1: the `SENTENCE_VARIANCE_OUT_OF_BOUNDS` line is gone from `subroutines/validation/check-llm-tic.md` Halt Conditions; `LLM_TIC_DETECTED` and `TOKENIZER_VERSION_MISMATCH` remain.
- U4.2: grep evidence: `SENTENCE_VARIANCE_OUT_OF_BOUNDS` has zero hits under `.claude/skills/test-audit-satellite-network/` (code, fixtures, docs), while `TOKENIZER_VERSION_MISMATCH` still has emitter hits in `scripts/`.

## 3. Read-first list

- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` lines 38-46 (Halt Conditions)
- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts` line 867 (variance halt emitter, read-only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Open the grounding index only for a gap in this list.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/test-audit-satellite-network/subroutines/validation/check-llm-tic.md` only (one-line deletion).
- Must land first: none. No prerequisite; doc-only repair on current lane HEAD.
- Shared test resource: none.
- No code interface.

## 5. Do-not, reasons and exceptions

- Do not touch code, fixtures, or tests: the repair is one doc line. Exception: a revised brief from B.
- Do not remove `TOKENIZER_VERSION_MISMATCH`: it is a real emitted code (audit-core.ts:341-342). Exception: none.
- Do not reword other sections: minimal diff. Exception: none.
- Return a mismatch with evidence to B instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: one-line doc scope, real code stays, minimal diff.

## 6. Ordered steps

1. Delete the `SENTENCE_VARIANCE_OUT_OF_BOUNDS` line from Halt Conditions (U4.1). (Advisory size: 1 file, under 4 turns.)
2. Run the U4.2 greps and record output (U4.2).
3. Run the section 7 command.
4. `git add` only the subroutine doc and commit with message `prose-variance u4: drop bogus halt code`.

## 7. Commands

Run with the lane base (B's supplied value, already resolved):

```bash
export AKROGON_BASE=172cdc14cff486b9c2025d1d3c31dfb508b5d625
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Run `bun install` in the worktree first if `node_modules` is absent (restore `bun.lock` afterward if install regenerates it). B runs further checks separately.

## 8. Done-when, evidence and report

Done when U4.1-U4.2 hold, the section 7 command exits 0, and one commit holds only the subroutine doc. Paste the grep output and the command result in the return. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
