# Rebuttal: hook-guards forks (Slot C)

## Factual corrections & traced claim

- **Line 15 (Buffalo `model-mismatch`)**: Verified A's check — `47bc65cf` and `132dd59a` both have `observed.models = ["claude-sonnet-5-5", "<synthetic>"]` (#688, fixed by `38d6fe1131`). Buffalo had **zero** true mismatches across 565 records; my `map-C.md` misread that record as real.
- **Line 16 (`effort-veto` cross-spawn effect, traced)**: `setEffortFailure` (`.claude/hooks/infrastructure/hook-state-tracking.ts:2226-2237`) writes a `kind: 'hard-break'` problem via `hardBreakProblem('effort', ...)`. `.claude/hooks/infrastructure/enforcement/rules/verification-gate-failure.ts:86-91` filters `problem.kind !== 'checker'`, so `effort-veto` **never blocks other spawns**; its only reader is `effort-evidence-reconcile.ts:176` (`reconcileBlocked`), and `clearEffortFailure` (`hook-state-tracking.ts:2251`) deletes it. Only the `listEffortFailures()` branch (`verification-gate-failure.ts:103-128`) blocks unrelated dispatches.

## Forks

### K1 · #796 approval record and its guards
- **Misstatement (line 27)**: `map-C.md` recommended the CLI script (`F1a`), not a skill wrapper (listed only as rejected `F1b`).
- **Position**: No disagreement with CLI script + moving `deliverableRefusal` and `approval_skill` into `resolveCheckpointGate` (signpost 3a), provided `admin-satellite-approve/scripts/resolve-gate.ts:213` and `admin-satellite-reject/scripts/resolve-gate.ts:38` (0.3.0 approve path) pass the owning skill name. Consequence if omitted: 0.3.0 satellite reject breaks.

### K2 · #796 what else leaves the hook
- No disagreement with `(A, C)` (keep literal `CHECKPOINT OVERRIDE: SKIP` and `RESUME`; delete `review`/`changes` states and `D|STOP` prompt match; keep `stopped` for `admin-satellite-reject`).

### K3 · #822 the TaskStop input
- **Disagree with the "Against" on line 40; switch to B (delete `hookEffortLevel`, `hookOk`, and `hook-effort-mismatch` everywhere)**.
- **Evidence**: In `.claude/hooks/infrastructure/effort-guard.ts:166-178` (`classifyEvidence`), `assistantMessages === 0` returns `'no-model-request'` before `hookOk` runs, and for `assistantMessages >= 1`, `effortsOk` already requires `observed.efforts.length === observed.assistantMessages && observed.efforts.every(e => e === expected.effort)`. Thus `hookOk` can **never** catch an effort mismatch that `effortsOk` missed — it can only fire when every API turn ran at the pinned effort yet the hook payload's `effort.level` disagreed (pure false-positive generator, zero detection power).
- **Consequence if kept on `SubagentStop`**: Retains dead redundancy (violates 3a/4a) and leaves `hook-effort-mismatch` live as a future false-block path on any host payload drift.

### K4 · #822 what a mismatch stops
- **Switch to B** after A's zero-true-mismatch check on Buffalo and tracing `effort-veto` above.
- **Evidence**: Pre-spend protection already lives in `pretool-skill.ts:311,342` (`evaluateDispatch`, `evaluateHostVersion`), and `skill-completion.ts:403,405` (`effortEligible`) already stops a mismatched dispatch from closing its phase. Meanwhile `verification-gate-failure.ts:103-128` (`effort-failure`) caused 4 false-block incidents (#104, #324, #688, #822) and 0 real catches on Buffalo.
- **Consequence if kept**: Any future transcript/host quirk again wedges every unrelated batch dispatch across the walk.

### K5 · #822 clearing a false record
- **Disagree with A's "no extension"**. Even with K3(B)+K4(B), a misclassified fork record still holds its own dispatch via `skill-completion.ts:403` (`effortEligible`), forcing a full rerun unless `effort-evidence-reconcile.ts` can re-read open `effort_failures` from persisted `transcript_path` and clear verified ones (matches #822's explicit expected behavior). Small change (~15 lines in `effort-evidence-reconcile.ts`).

### K6 · other hooks under 4a
- No disagreement.

### K7 · closing #830 and #831
- **Disagree with A's "no committed fixture"**: P8 exists because #830 repeated #699 without a real-size fixture, and #831's replay is still unrun. Commit both Buffalo-derived replay cases directly in `held-files.test.ts` and `gate-input-scope.test.ts` (fold into L2 if avoiding a 3rd leaf).

## Open questions (B Q1)
- Remove all three A/B/C/D menus + example flow in `.claude/workflow/orchestrator/interaction-checkpoints.md` (lines 254–270, 370–375, 417–422, 495–507), since all sit in the checkpoint runbook; leave `parallel.md` and `CONFIRM` prose untouched.
