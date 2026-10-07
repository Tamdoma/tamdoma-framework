# Sub-brief 3 (unit U3+U4): advance-phase shared receipt resolution + parallel.md lines

## 1. Goal

Make `advance-phase.ts` resolve the gate receipt through the shared `gateReceiptDirs` rule so a log-only gate handoff binds `<log_dir>/<handoff.id>` and other gates resolve exactly as before (brief criteria 1, 2, 4; plan decisions D1, D4, D5, D9).

## 2. Numbered acceptance criteria

1. `advance-phase.ts` deletes its private `repairsFileCandidates` and calls `gateReceiptDirs(latest.handoff, phaseOutputs)` from `../../skills/_shared/scripts/gate-repairs` (U1 landed — read its export signature; `phaseOutputs` is the already-parsed `parseHandoffFile(phaseHandoffPath)?.handoff.outputs` value the deleted function computed — pass `null` when absent so no double parse happens).
2. The candidate list is byte-identical to the old one except the last entry is `dirname(resolveRepoPathField(outputs.log_path))/<handoff.id>` instead of bare `dirname(...)`. `checkGateRule`'s loop, `tried` tracking, parse-skip and `repairs.length` rules unchanged; refusal strings unchanged.
3. New test in `phase-advance-replays.test.ts`: two log-only gate handoffs (no `reportDir`) for the same phase share one logs dir; a stale `repairs.json` at the bare logs dir plus the bound receipt at `<log_dir>/<g2.id>` → `--gate-handoff g2` closes (status 0). A second case (same test or separate — worker's call): bare-dir receipt only → close refused naming `repairs.json`. Also cover the negative: a `repairs.json` under `<log_dir>/<other-id>` for a different handoff does not satisfy `g2`'s close.
4. `writeRepairs` helper gains an optional id-subdir variant or the new test writes the bound path directly — smallest diff; do not move the existing `reportDir`-based call sites (they still pass: `report_dir` is itself a bound dir).
5. `parallel.md` two edits: line ~95 bullet — note `<repairs>` is the gate run's bound receipt (`test-verify` resolves `dirname(log_path)/<gate-handoff-id>/repairs.json`, other gates their declared dir); lines ~181-185 — update the parenthetical location list to say test-verify writes `repairs.json` under `<log_dir>/<gate_handoff_id>/` (other three locations unchanged). Keep line counts tight; no new sections.
6. `bun test .claude/hooks/tests/phase-advance-replays.test.ts` all green.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/workflow/scripts/advance-phase.ts` lines 282-390 (`repairsFileCandidates`, `checkGateRule`)
- `.claude/skills/_shared/scripts/gate-repairs.ts` in YOUR worktree — read `gateReceiptDirs` signature and reuse it verbatim
- `.claude/hooks/tests/phase-advance-replays.test.ts` lines 405-590 (helpers: `phaseHandoff`, `admit`, `writeLogFor`, `forkedReceipt`, `stopAgent`, `writeRepairs`, `specRef`, `blueprintState`, `resetAll`) and the r3 test at 771-820 (the stale-vs-bound pattern to mirror)
- `.claude/workflow/orchestrator/parallel.md` lines 90-100 and 178-190
- `.claude/hooks/infrastructure/handoff.ts` (`parseHandoffFile`) — already imported by advance-phase

## 4. Change list and needed interfaces

- `.claude/workflow/scripts/advance-phase.ts`: remove `repairsFileCandidates`; in `checkGateRule` compute the phase-handoff outputs once (`latest.handoff.inputs?.phase_handoff_path` → `parseHandoffFile(...)?.handoff.outputs ?? null`) and iterate `gateReceiptDirs(latest.handoff, phaseOutputs)`. Keep `import type` for `RepairsEnvelope` as-is.
- `.claude/hooks/tests/phase-advance-replays.test.ts`: new test(s) per criterion 3.
- `.claude/workflow/orchestrator/parallel.md`: per criterion 5.

Owns: those three files. Shared test resource: none. Must land after U1 (imports its export); U2 (`batch-lane.ts`) touches different files and shares your wave.

## 5. Do-not

- Do not reorder the other candidates or drop `outputs.run_dir`/`report_dir`/minted-scan/`deliverable_dir`/`_variant-review` — content-quality, variant review and composition audit must resolve unchanged (criterion 4).
- Do not add bare `dirname(log_path)` back as a candidate — that is the stale-receipt hole this fix closes.
- Do not change `checkGateRule`'s record checks (latest-opened, opened_at vs phase_entered_at, completed_at, failure_evidence) or its refusal text.
- Do not modify `writeRepairs`'s signature if a call-site-local path join is smaller; do not touch other tests.
- Do not edit `gate-repairs.ts`, `batch-lane.ts`, `test-verify/SKILL.md` — other units own them.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from A.

## 6. Ordered steps

1. Write the new test(s) first (criterion 3): they should fail on the current code — the bare-dir receipt still binds today, so a bare-only case currently closes; assert the new behavior.
2. Replace `repairsFileCandidates` usage with `gateReceiptDirs` (criteria 1-2); delete the private function.
3. Run the replay test file — full green.
4. Edit `parallel.md` (criterion 5).
5. Run Commands.

Advisory size: 3 files, under ~40 turns.

## 7. Commands

```bash
cd <your worktree> && bun install --silent
cd <your worktree> && bun test .claude/hooks/tests/phase-advance-replays.test.ts
cd <your worktree> && : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

`AKROGON_BASE=3e9545c2c2aece124e3846e211c80678564a7557`

## 8. Done-when, evidence and report

All green with pasted results. Commit message ends with `Test-Change: .claude/hooks/tests/phase-advance-replays.test.ts added bound-run-dir close tests; no existing expectation changed, no source cited` in the final trailer block.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
