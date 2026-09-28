# Brief 2: repair gate-run check in batch-lane.ts

## 1. Goal

Extend `batch-lane.ts repair` with the gate-run identity argument and refusal checks (plan D9, D10). The adapter from brief 1 writes `gate_handoff_id` into every envelope; this unit makes repair trust only the run the orchestrator names.

## 2. Numbered acceptance criteria

1. `repair` takes 9 positional args with `<gate-handoff>` appended; 8-arg calls fail usage (exit 2).
2. An envelope whose `gate_handoff_id` differs from the named handoff's `id` exits 1 with `GATE_HANDOFF_ID_MISMATCH` on stderr; a missing envelope id exits 1 with `GATE_HANDOFF_ID_MISSING`.
3. A named handoff whose `outputs.log_path` file is absent exits 1 with `GATE_LOG_MISSING`.
4. A named handoff whose log content is halted exits 1 with `GATE_LOG_HALTED`, using the skill-completion outcome rule: residue coverage via `logHasResidueCoverage` imports plus a HALT or `status: failed` match.
5. A matching run with `repairs: []` exits 0 emitting zero handoffs (acceptance no-op).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/_shared/scripts/batch-lane.ts` (the `repair` function; copy its `fail()` and arg-count style)
- `.claude/skills/_shared/scripts/gate-repairs.ts` (brief-1 output; envelope field names)
- `.claude/hooks/infrastructure/log-coverage.ts` (`logHasResidueCoverage`) and `.claude/hooks/posttool/skill-completion.ts` outcome rule near the residue/HALT/failed veto
- Pattern to copy: `batch-lane.ts` existing `fail('...')` checks inside `repair`.

## 4. Change list and needed interfaces

- Edit only `.claude/skills/_shared/scripts/batch-lane.ts`, in `repair` plus the usage string.
- New CLI: `repair <repairs> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <skill> <gate-handoff>`, where `<gate-handoff>` is the gate handoff JSON path (resolved with the existing `absPath`).
- Check order: parse envelope and handoff first (malformed JSON is a plain failure naming the file), then `GATE_HANDOFF_ID_MISSING`, `GATE_HANDOFF_ID_MISMATCH:<envelope-id>:<handoff-id>`, `GATE_LOG_MISSING:<path>`, `GATE_LOG_HALTED:<path>`. All checks run before any handoff staging or sidecar write.
- Log path resolution reuses the repo-path rules already in the file (`absPath`); the halt test reads the log file as text. Import `logHasResidueCoverage` from `../../../hooks/infrastructure/log-coverage` (import precedent: the file already imports from `hooks/validation` and `hooks/infrastructure`).
- Zero-repair acceptance keeps the existing sidecar behavior; no new output format.

## 5. Do-not, reasons and exceptions

- Do not edit `gate-repairs.ts`, any test file, or any doc; reason: other briefs own them. Exception: none.
- Do not weaken to a warning or make the 9th arg optional; reason: fail-closed is the locked design. Exception: return a mismatch with evidence instead of changing it.
- Do not invent a new halt-detection rule; reason: the design reuses the skill-completion outcome rule so dispatch outcome cannot disagree with repair. Exception: mismatch with evidence when the rule cannot be imported cleanly.
- Restated: only `batch-lane.ts` changes, refusals stay hard errors, halt detection reuses the shared rule; conflicts return as mismatches.

## 6. Ordered steps

1. Read the §3 files; grep all live `repair` callers (`batch-lane.ts repair` plus test call sites) and record the caller list for the report (brief 7 updates tests).
2. Write scratch fixtures under `.temp/gate-run-probe/`: gate handoff JSONs (matching id, newer id), logs (clean, halted, missing), envelopes (matching, stale, id-less, empty) covering criteria 2-5. Show red by running the current 8-arg CLI against the stale case (it accepts).
3. Implement the 9th arg and checks to green; probe all five criteria.
4. Delete `.temp/gate-run-probe/` and run the §7 command.

Advisory size: 1 file, about 6 turns.

## 7. Commands

From `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/gate-repairs` only:

```bash
export AKROGON_BASE=c537b316dc603a61bf259a506c3009df3b5bb916
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted checks for §6: the `repair` CLI probes above (use `TAMDOMA_TEST_SPEC_ROOT` plus `/.spec/...` log paths per the `.claude/hooks/tests/batch-lane-fixtures.test.ts` precedent so the logs-lane check passes).

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted probe outputs, plus the live-caller list for brief 7.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
