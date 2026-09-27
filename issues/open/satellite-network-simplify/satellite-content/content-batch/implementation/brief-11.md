# Brief 11: negative and phase-close tests

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/content-batch`. Run all commands from the worktree root.

## 1. Goal

Prove zero production API calls and the real phase closes (plan D13; AC7, AC10, plus the AC6 no-envelope cases).

## 2. Numbered acceptance criteria

- AC11.1 A test runs prep, assembly, finalize, and verify on fixture bodies with `ANTHROPIC_API_KEY` unset and `fetch` replaced by a throwing trap; it passes and the trap records zero calls.
- AC11.2 A fixture page with its recorded body missing fails with a named code and generates nothing (no page, no evidence, no manifest write for that page).
- AC11.3 An unmapped finding and a HALT each leave no accepted envelope for the current run (no `repairs.json` written for that run).
- AC11.4 Tests run each close on fixture output with the real `advance-phase`: content-writing through the `parallelizable` branch with the prep manifest, content-verify through the `repairs_with` branch with the verify gate handoff; prep and finalize close from completion.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Leaf `plan.md` D7 and D13 with the implementation notes (isolated hook state, hermetic tmp)
- `scripts/prepare-briefs.ts`, `assemble-page.ts`, `finalize-network.ts`, `verify-network.ts` (fixed CLIs from units 4-7)
- `.claude/workflow/scripts/advance-phase.ts` (branch inputs and evidence rules) and one existing hook-state test for the isolation pattern
- Pattern to copy: the hermetic tmp fixtures in `test/prepare-briefs.test.ts`.

## 4. Change list and needed interfaces

- `test/content-batch-negative.test.ts` (new, `bun:test`): AC11.1-AC11.3 driving the four real scripts on tmp fixtures; the trap replaces global `fetch` and counts calls; env scrubbed of `ANTHROPIC_API_KEY` for the run.
- `test/phase-close.test.ts` (new, `bun:test`): AC11.4 with staged isolated hook state plus a minimal fixture `satellite-network-v2` blueprint; no live `.spec` mutation.
- Confirm exact script CLIs in the worktree on arrival; on conflict return a mismatch.

## 5. Do-not, reasons and exceptions

- Do not touch live `.spec` state or the checked-in fixture tree; isolation is a plan constraint. Exception: none.
- Do not change scripts, skills, or schemas to fit the tests; the tests prove the shipped code. Exception: none.
- Do not perform the AC13 live run; unit 12 owns it. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from B authorizing that change. Reasons restated: isolation, test integrity, and unit boundaries stay intact unless B revises this brief.

## 6. Ordered steps

1. Write `test/content-batch-negative.test.ts` for AC11.1-AC11.3; run red against a deliberately failing assertion first, then green.
2. Write `test/phase-close.test.ts` for AC11.4; run green.
3. Run the section 7 command.

Advisory size: about 2 files and under 14 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

```bash
export AKROGON_BASE=a96cd9eaf48495ec5b1bf7285256752d650adfed
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when AC11.1-AC11.4 hold with pasted output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
