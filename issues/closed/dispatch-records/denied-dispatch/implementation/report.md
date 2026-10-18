# Implementation report — denied-dispatch

Slot A, implement phase. Three units, two waves (U1 solo, then U2 ∥ U3).

## Verdicts

- `hook-state-core.ts`: `SkillDispatch.caller_agent_id`/`caller_transcript_path`,
  `AttemptRecord.not_started: 'denied'`/`denial_kind`.
- `hook-state-tracking.ts`: `deriveAgentTranscriptPath` (moved, sole copy),
  `deniedToolUseKind(transcript, toolUseId, sessionId)`, `DenialKind`,
  `reconcileDeniedDispatchesInState`, `reconcileDeniedDispatches` (strict
  wrapper), caller fields on `DispatchIdentity`, `preserveAttemptRecord` extra
  arg, `resolveDispatchByToolUse(toolUseId, sessionId)`.
- `hook-state.ts`: facade re-exports.
- `posttool-taskstop-skill.ts`: imports the shared derivation, local copy deleted.
- `posttool-failure-skill.ts`: passes `hookData.sessionId`.
- `declared-output-window.ts`: `DispatchIdentityInput.callerAgentId`/
  `callerTranscriptPath` forwarded into the record.
- `pretool-skill.ts`: `reconcileDeniedDispatches` beside
  `reconcilePendingInline` in `runAdmission` and in `main()`'s non-framework
  early-allow path; caller fields passed to `openDeclaredOutputAuthority`.
- `advance-phase.ts`: `decide()` runs `reconcileDeniedDispatchesInState` inside
  `withProgression`'s single mutation before the refusals; conflicted keys are
  named `key (denial-conflict)` in every refusal that names them.

## Deviations from plan (recorded in plan.md implementation notes)

- D2 claim release matches by `session_id` + equal `tool_use_id`, not the
  `session_id + ':' + skill` key formula: strictly stronger (releases only this
  attempt's claim) and the only interpretation consistent with the seeded
  tests where the record's skill is the worker name.
- `deniedToolUseKind` takes `sessionId` (worker U3 flagged that U1 never
  compared the stamped entry's `sessionId` to `record.session_id`; A repaired
  in `2e8835d1c`).

## Criteria → evidence

| Plan criterion | Evidence |
|---|---|
| Denied Skill releases window, slot claim, cap count at next admission | `slot-dispatch.test.ts` spawned tests green: re-dispatch admitted, claim gone, sixth claim admitted past cap |
| Denied attempt preserved as not-started evidence | `close-attempt-records.test.ts` retirement test + `phase-advance-decisions.test.ts`: `not_started: 'denied'`, `denial_kind`, zero units |
| Nested subagent denial retires through its own transcript | `slot-dispatch.test.ts` p14 fixture test green; `caller_agent_id` on record |
| Stamped + receipt/claim/completion kept and reported | `phase-advance-decisions.test.ts` conflict test green; `emit('WARN','denied-dispatch-conflict')` + `(denial-conflict)` refusal suffix |
| interrupted/cancelled/unstamped kept | 3 slot-dispatch keep-tests green (fixtures built from real probe content) |
| Cross-session record never retired | `phase-advance-decisions.test.ts` cross-session test green |
| Phase close reconciles inside one mutation | `decide()` calls in-state variant; no nested strict mutation; unit-outcome-spine 26 pass |

## Proof logs (implementation/)

- `check-implement-proof-isolate-*`: 103 pass, 0 fail across the three spawned
  test files (`bun test --isolate`).
- `check-merge-checks-*`: `framework:verify:cheap` exit 0, no failures.
- `check-advance-solo-*`, `check-dispatch-outcome-solo-*`: solo-file confirms.
- `akrogon guard own-modules`: exit 0.

## Worker reports

| Unit | Worker | Commit | Result |
|---|---|---|---|
| U1 core | sa-1 (Legolas) | `15971696` → cherry-picked `808b218cb` | landed; flagged L1 claim-match deviation (accepted) + fixture-path mismatch (A fixed `d9e659acd`) |
| U2 admission | sa-2 (Pippin) | `4b6f720a` → `0a8e59673` | landed; flagged two A-authored test defects (fixed `2e8835d1c`) |
| U3 close | sa-3 (Merry) | `16623a76` → `82112a780` | landed; flagged U1 session-match gap (fixed `2e8835d1c`) |

## Known limitations

- Non-isolated `bun test <file1> <file2> <file3>` shows a pre-existing
  cross-file env race (unreadable-blueprint flake in an unrelated decide test
  and a dispatch-outcome flake) that also reproduces on base when the file set
  differs; every file passes solo and the whole suite passes under `--isolate`
  and inside `framework:verify:cheap` (`hooks:selftest`).
- Accepted-kind detection relies on the host's `toolDenialKind` stamp; a host
  that drops it restores today's behavior (fails safe, per D5).

## Unverified criteria

None.
