# Brief-4: repair red full suite, gate-result convention (dispatch-scratch unit 4)

## 1. Goal

Repair the one red test from B's full-suite run without weakening any criterion. Plan D1 ordering (fork-scratch checked before orchestrator-work) stays; only the results-array convention changes to match the neighbor gate.

## 2. Numbered acceptance criteria

1. `pre-write pipeline preserves orchestrator-work gate precedence` in `.claude/hooks/tests/write-lane-reachability.test.ts` passes with that test file unmodified.
2. `.claude/hooks/tests/fork-scratch.test.ts` still passes 6/6 with the test file unmodified.
3. `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/index.ts` `preWriteValidation` (current fork-scratch push plus the orchestrator-work gate directly below it; copy the neighbor's push-only-on-block shape)
- `.claude/hooks/tests/write-lane-reachability.test.ts` lines 563-568 (the failing test; read-only)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`; read it before editing
- Open the grounding index only on a gap in this list.

## 4. Change list and needed interfaces

- Edit one hunk in `.claude/hooks/index.ts`: the fork-scratch gate currently pushes `{ hook: 'fork-scratch', ...result }` unconditionally, so an allowed check shifts `results[0]` and breaks the pipeline's stop-at-first-gate shape (`results.length === 1` on block). Change it to push only when blocked, exactly like the orchestrator-work gate below it:
  - Before: push, then `if (!allowed) return {allowed:false, results}`.
  - After: `if (!forkScratchResult.allowed) { results.push({ hook: 'fork-scratch', ...forkScratchResult }); return { allowed: false, results }; }`, then continue to the orchestrator check.
- No signature, message, or ordering change; the rule still runs first and still returns early on block.
- Failing output pasted for the record:
  `test('pre-write pipeline preserves orchestrator-work gate precedence')` fails at line 566 with `error: Expected orchestrator-work to answer before spec-path / Expected: true / Received: false` because `results[0]` is the allowed fork-scratch entry instead of the blocking orchestrator-work entry. Full suite: 1739 pass, 1 fail across 113 files.

## 5. Do-not, reasons and exceptions

- Do not modify either test file; the failing test pins intended gate precedence and the fork-scratch test pins the new rule, so both must pass as landed. Exception: none.
- Do not change rule order, the block message, or any validator logic; this repair is results-array shape only. Exception: none.
- Do not touch any other file, including checksums (B regenerates last). Exception: none.
- Do not change scope or an interface; return a mismatch with evidence instead. Exception: a revised brief from B.
- Do not run the full suite. Exception: none.
- Restated: tests stay frozen because both pin intended behavior that must hold simultaneously; logic and order stay frozen because only the push convention is wrong; checksums stay with B because regeneration must be the last write; scope changes return as mismatch unless B revises; no full suite because B reruns it once after this repair.

## 6. Ordered steps

1. (All criteria) Apply the section 4 hunk in `index.ts`.
2. Run `bun test ./.claude/hooks/tests/write-lane-reachability.test.ts` and `bun test ./.claude/hooks/tests/fork-scratch.test.ts` from the repo root; both fully green.
3. Run `bun run hooks:typecheck` and the section 7 command; paste all results.

Advisory size: 1 file, under 6 turns.

## 7. Commands

```bash
export AKROGON_BASE=240e9b8540b3dac2790bfb1f3d4a8fe51c1ee8b6
bun run hooks:parity && bun run contracts:verify
```

Run from the worktree root. The two `bun test ./` files and `bun run hooks:typecheck` are additionally allowed in steps 2-3 only.

## 8. Done-when, evidence and report

Done when both test files pass unmodified, typecheck and the section 7 command are green with pasted output, and the diff is the one-hunk convention fix. Limitations and unverified criteria stay explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
