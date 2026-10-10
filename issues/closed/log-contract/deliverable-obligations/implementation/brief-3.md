# Brief-3: checkpoint recheck and drain order (U3)

## 1. Goal

Typing A with an unresolved verification failure gets a plain refusal naming phase plus failed checks while the phase stays put; the notice drain no longer swallows A (plan D6-D8). Starts from the lane HEAD with U1 landed.

## 2. Numbered acceptance criteria

1. With an armed checkpoint gate plus an open deliverable failure for the latest completed dispatch, prompt `A` through the real userprompt entry returns a reply naming the phase and the failed checks, and the workspace phase is unchanged.
2. With no armed checkpoint gate, prompt `A` behaves as today (falls through, no checkpoint output).
3. After the missing files are created, prompt `A` clears the latest dispatch's records and advances as today.
4. A deliverable failure accepted via residue-triage `recordAnswer` (good enough) lets `A` proceed.
5. With a notice pending, prompt `A`/`APPROVE` resolves the checkpoint in the same call, and the queued notice still drains on a later prompt.

## 3. Read-first list

- `.claude/hooks/userprompt/userprompt-controls.ts` (`dispatchPrompt`, `handleCheckpoint`, `drainCompletionNotices`)
- `.claude/hooks/infrastructure/deliverable-verification.ts` as landed by U1 (`runDeliverableVerification`, `recordDeliverableOutcome`, `openDeliverableProblems`)
- `.claude/hooks/infrastructure/walk-receipt.ts` as landed by U1 (`latestCompletedPhaseDispatch`)
- `.claude/hooks/infrastructure/residue-triage.ts` (`recordAnswer`, `readResidueFreshness`)
- `.claude/hooks/tests/phase-advance-replays.test.ts` (copy the `spawnSync bun <script>` runHook plus childEnv pattern and the PROMPT_HOOK payload shape)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `userprompt-controls.ts`, `tests/userprompt-deliverable-gate.test.ts` (new). Lands after U1; consumes `latestCompletedPhaseDispatch(state, blueprint, phase)`, `runDeliverableVerification(logPath, handoff, skillName)`, `recordDeliverableOutcome(...)`, `openDeliverableProblems(state, {phase, skill?, dispatch?}, readResidueFreshness())`. Shared test resources: none.

- In `handleCheckpoint`, approve action only, after the gate-actionable check: resolve the latest completed dispatch for (gate.blueprint, gate.phase). Found with a parsable handoff: re-verify current evidence, record the outcome, collect open deliverable problems for dispatch equal to windowKey; none open means resolve as today, some open means emit BLOCK plus `additionalContext` naming phase plus failed checks and return handled without resolving. Not found or unparsable: refuse on recorded open problems for (phase, skill), else resolve as today. Blocking means disposition other than accepted. Reply shape e.g. `Phase "<phase>" still fails verification for skill <skill>: <details>. Evidence: <logPath>.`
- `B`/`C`/`D`, resume, and overrides unchanged. Move the `drainCompletionNotices` call to just before the final `exitAllow` in `dispatchPrompt`.
- Tests spawn the real `userprompt-controls.ts` via stdin payloads with sandbox hook state (armed gate, completed dispatch, handoff/log files, triage problems); refusal and no-gate cases need no state.md; the criterion 3 advance case copies the minimal blueprint setup.

## 5. Do-not, reasons and exceptions

- Do not change verification verdicts, record shape, or completion behavior: U1/U2 own them; a wrong input is a mismatch. Exception: none.
- Do not reorder task-notification or compact handling: only the drain moves. Exception: none.
- Do not invent an operator acceptance command in the reply text: name phase, checks, evidence only. Exception: none.
- Do not touch skill-completion or posttool-core: U2 owns them. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Restated: U1/U2 surfaces, handler order beyond the drain, and reply content stay as specified unless A revises this brief.

## 6. Ordered steps

1. Write `tests/userprompt-deliverable-gate.test.ts` for criteria 1-5; run red.
2. Implement the approve-path recheck plus refusal (criteria 1-4).
3. Move the drain call last (criterion 5); run section 7; show one deliberate break turning a test red, then green.

Advisory size: about 2 files and under 10 turns.

## 7. Commands

```
bun test ./.claude/hooks/tests/userprompt-deliverable-gate.test.ts
bun run hooks:typecheck
AKROGON_BASE=495ef81382c71efdce5e5c8152909bef77c7bf7b bun run hooks:parity && bun run contracts:verify
```

Install deps first if `node_modules` is absent: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'`.

## 8. Done-when, evidence and report

All criteria green with pasted results. Report links each criterion to its test. Commit only this chunk (the new test file needs no trailer).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
