# hook-misfires final-shape check, slot B

Checked at HEAD on 2026-11-23. Paths are under `.claude/`. Problems only.

## Q1

- P1 (part 1), where the stamp is read. The intent path calls the same function as the normal path: `approveSatelliteGateFromIntent` calls `approveSatelliteGate` at `skills/admin-satellite-approve/scripts/resolve-gate.ts:278`. If `approveSatelliteGate` reads the stamp itself, the intent approve is refused, because that path runs with no operator prompt. Fix: the proof is a required parameter of `approveSatelliteGate` with no default. The CLI entry (`:341-355`) passes the stamp, and `:278` passes `recorded_intent`.
- P2 (part 1), unstated behavior change. Passing `stampedGate` switches a branch: with the phase state unavailable, an unstamped approve clears the gate ("legacy clear"), and a stamped one is refused (`hooks/infrastructure/hook-state-checkpoint.ts:514-529`). Every satellite approve becomes stamped, so fixtures that relied on the clear fail, and only `recorded_intent` still reaches it. Fix: delete the legacy clear for approve, so every approve needs a computable next phase.
- P3 (part 2), the command's source is not named. The gate holds only the name `approval_skill` (`hooks/infrastructure/hook-state-core.ts:63`), with no script path and no binding value. Fix: state the rule `skills/<approval_skill>/scripts/resolve-gate.ts`, which holds for the one owner today, and print the arguments as placeholders. The helper cannot know the spend caps.
- P4 (part 2), pitfall left open. The helper prints the approve command only. A reject at this gate still meets the `user-phase-gate` block with no command named, which is the #801 loop for `admin-satellite-reject`. Fix: record it in the leaf as a known remainder, or print the reject script beside the approve one for this owner.
- P5 (done-criterion), redundant case. The transition never reads the caller's agent id, so "refused from a forked caller" runs the same code as "refused from the approve script". Fix: drop the forked case (signpost 5a).
- P6 (done-criterion), "fixtures gain a stamp" has no method. `run-satellite-update-replay.ts` and `test-satellite-network-blueprint.ts` hold no `prompt_stamp` today, and the only writer is the private `stampCheckpointPrompt` (`hooks/userprompt/userprompt-controls.ts:269`). Fix: fixtures get the stamp by running the UserPromptSubmit hook.

## Q2

- P7 (part 2), a guard regression. Today `/^\.env/i` refuses a root `.envrc`. "A segment `.env` or starting `.env.`" lets `.envrc` pass at every depth. Fix: refuse a segment that starts with `.env`.
- P8 (part 2), case. Today's patterns carry `/i`. Fix: compare lowercased segments, or state that case now matters.
- Part 1, part 3 and the `credentials` deletion: no problem.
