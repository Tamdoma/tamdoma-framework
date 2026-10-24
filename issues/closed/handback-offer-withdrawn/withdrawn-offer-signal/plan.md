# Plan: withdrawn-offer-signal

Source of truth: `brief.md` + `design.md` in this folder (debate `no`; direct synthesis). Owned code lives in worktree `/home/ivan/.akrogon/worktrees/framework/withdrawn-offer-signal` on branch `withdrawn-offer-signal`.

## Read-first

- `design.md` (this folder) — chart bindings 1a and 2a verbatim, inherited locks, leaf architecture, exclusions.
- `brief.md` (this folder) — three done-criteria; (A,B,C) tags mark the 2a recovery sub-cases (own handback / own withdrawal).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `offerSignal` at ~`:511-544` (the changed branch), `resolveHandbackOffer` at ~`:568-606` (attribution check runs on every non-null signal), `waitForForkComplete` at `:738`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` at `:1253` (the one terminal-stop rule: offer, running shells, child latest-stop-before) and `recordAgentStop` at `:1318` (freezes `stop.offer` on the stop event).
- `.claude/hooks/posttool/subagentstop-skill.ts` — `handleSubagentStop` at `:61` (resolves the offer, records the stop, suspends/completes the bound dispatch).
- `.claude/hooks/posttool/lifecycle-posttool.ts` — `handleLifecyclePosttool` at `:38` (`Agent` `isAsync` receipt → `recordAgentLaunch`; `SubagentHandback` `success:true` receipt → `recordHandback`).
- `.claude/hooks/scripts/recheck-completion.ts` — `replaySuspended` at `:369` (re-judges the latest stop event's frozen offer with `evaluateAgentStopBefore` at the stop's `at`; never re-resolves).
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — replay harness: `offerEntry` at `:436`, `p11Variant` at `:422`, `expectNotOfferedP11` at `:574`, `refusalVariant` at `:688`, `runPosttoolReceipt` at `:366` (spawn pattern for hook scripts in TEMP_ROOT).
- `learnings/LESSONS.md` — `bun test` needs the `./` path prefix (2026-09-13); ledger order judges supersession, not timestamps (2026-10-17).

## Decisions

- **D1 — Withdrawal is a typed `not-offered` signal (binding 1a).** In `offerSignal`'s attachment branch, after the `deferred_tools_delta` type check: `addedNames` containing `SubagentHandback` returns `offered` (this subsumes the both-names delta — 1a's locked pick); otherwise `removedNames` being an array containing `SubagentHandback` returns `not-offered`; otherwise `null`. A delta whose `removedNames` is missing, not an array, or names only other tools is no signal and changes nothing. `resolveHandbackOffer`'s existing attribution check already runs on every non-null signal, so a removal not attributed to this worker resolves `unknown` — unchanged code path.
- **D2 — Latest-own-signal ordering is already the mechanism.** No ordering code is added: `resolveHandbackOffer`'s loop lets a later addition, `tool_use`, or refused result override the removal. Both-names-as-`offered` never excuses a recorded handback and stays replaceable (1a rationale; standing dissent B noted in review, rejected).
- **D3 — Doc comments name the new signal.** The block comment above `HANDBACK_OFFER_REMINDER` (:494) and the `offerSignal` doc (:504) name the withdrawal delta; the `resolveHandbackOffer` doc (:552) adds it to the `not-offered` causes. No `.md` doc names the signals — none is edited.
- **D4 — Frozen evidence is never re-resolved (binding 2a).** No change to `recordAgentStop`/`evaluateAgentStopBefore`/`replaySuspended`/`handleSubagentStop`. Stuck runs close only through new stops judged under the corrected rule, bottom-up (child then ancestors), via `SubagentStart` + `SubagentStop`. `replaySuspended` stays unchanged — it already reads the frozen `event.offer`, which is exactly what keeps pre-fix stops unresolved until a new stop lands.
- **D5 — Criterion-3 replay reproduces the pre-fix freeze without old code.** A stopped worker's transcript only grows, so at base a transcript carrying only the add delta resolves the same `offered` the pre-fix code froze; the new stops' transcripts append the removal delta (or the parent's handback pair). New stops run through `handleSubagentStop` with `SubagentStart` resume events, so the frozen-event fidelity the criterion names is real, not injected.
- **D6 — The stuck child needs no bound dispatch.** Unbound child stops land `held` with `rule_outcome` on the ledger and pending record; the parent's rule reads `agent_lifecycle` only. Fresh synthetic session/agent ids and a shared `test-stop-worker` dispatch for the parent.
- **D7 — No env, no blockers.** Design names no credentials; `inputs/produces/grants` empty; `akrogon status` shows `env_names: []`, no `Missing:` lines.

## Interfaces

- `resolveHandbackOffer(transcriptPath, agentId, sessionId): HandbackOffer` — entry point the tests hit for signal-order proofs.
- `offerSignal(entry, priorHandbackCallIds): OfferSignal | null` — internal; the delta branch is the only edited body.
- `handleSubagentStop(raw, forkWaitMs?)` — real stop path; tests pass `0` for synthetic runs.
- `handleSubagentStart(raw)` — resume events (ledger `start` events).
- `handleLifecyclePosttool(raw)` — the `Agent` async receipt that registers `launched_agents` and the `SubagentHandback` `success:true` receipt that records the parent's handback.
- `recordAgentStop` / `evaluateAgentStopBefore` — recording + judging, frozen offer on the event.
- Spawned `bun .claude/hooks/scripts/recheck-completion.ts --step test-stop-worker --session <s> --window <k> --opened_at <t>` — the real recheck entry; env `CLAUDE_PROJECT_DIR=TEMP_ROOT`, `TAMDOMA_TEST_MODE=true`, `TAMDOMA_TEST_SPEC_ROOT=TEMP_ROOT/.spec`, `cwd=TEMP_ROOT`.

## Acceptance criteria → proof map

| # | Criterion (brief) | Test | Proof command | Observation proving it | Size / rerun |
|---|---|---|---|---|---|
| 1 | Add-then-remove with no call resolves `not-offered`; the stop records `terminal` when nothing else blocks; a later parent stop counts that child terminal. | `withdrawn offer: add-then-remove resolves not-offered and the parent stop counts the child terminal` | `akrogon run-check --name c1 -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t "add-then-remove"` | p11 variant with add+remove deltas spliced at index 2, replayed through `expectNotOfferedP11`: waiting stop `suspended` on `child-not-terminal` only (no `missing-handback`), final stop `completed`, dispatch `completed_at` set, last stop event `offer.state === 'not-offered'` — the parent stop completing proves it counted the child's terminal verdict. Red at base: final stop returns `suspended` (latest signal still `offered`) and the event freezes `offered`. | seconds; rerun when the offer-signal branches change |
| 2 | Order and attribution: add→remove→add = `offered`; add→remove→call→refused = `not-offered`; both-names delta = `offered`; unattributed removal = `unknown`; missing/non-array/other-only `removedNames` changes nothing. | `withdrawn offer: signal order and attribution in resolveHandbackOffer` | `akrogon run-check --name c2 -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t "signal order and attribution"` | Synthetic transcripts against `resolveHandbackOffer`: `['add','remove','add']` → `offered`; `['add','remove']` → `not-offered`; `['add','remove']` + verbatim refusal pair → `not-offered`; `['remove']` → `not-offered`; `['both']` → `offered`; `['add','remove-foreign']` → `unknown`; `['add']` + `removedNames` missing / `'SubagentHandback'` string / `['SomeOtherTool']` → `offered`. Red at base: the first assertion, `own addition then own removal resolves not-offered`, resolves `offered` (`check c2` log); the foreign-removal attribution case fails the same way once reached since an unattributed delta is a signal that resolves `unknown` only after the fix reads `removedNames`. | seconds; rerun when `offerSignal` or attribution changes |
| 3 | Pre-fix suspended child+parent stays `unresolved` on recheck with events unchanged; after the child re-stops, then the parent re-stops (own handback or own withdrawal), the dispatch completes and no earlier stop event is rewritten. | `withdrawn offer: an already-stuck run closes on new child-then-parent stops, never rewriting frozen events` | `akrogon run-check --name c3 -- bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts -t "already-stuck run"` | Synthetic stuck run per variant `{parentRecovery: 'removal' \| 'handback'}`: child stop `held`/`suspended` with `offer.state 'offered'`, parent stop `suspended` with `child-not-terminal` + `missing-handback` and `offer 'offered'`; spawned recheck exits 1 printing `unresolved` while `agent_lifecycle` snapshots are byte-identical; child `SubagentStart` + appended removal delta → child stop `held` with ledger `outcome 'terminal'`; parent `SubagentStart` + (removal delta | handback call+result pair + `SubagentHandback success:true` receipt) → parent stop `completed`, `completed_at` set, and both event arrays still hold only their original stops plus the new ones with no field changed. Red at base: the child's second stop stays `suspended` (add-only reading), so it is never terminal and the parent never completes. | minutes (two inTempRoot runs, ~5ms inter-stop waits); rerun when stop recording, offer resolution, or `replaySuspended` changes |

No criterion needs `merge_checks`; the brief names no whole-suite run. All proofs run the real hook functions or the real recheck script at their real boundaries — no new proof machinery.

## File/criterion checklist

One unit; serial-solo run (single wave of one unit — implement-issue A implements directly, no workers).

**W1/U1** — all owned surfaces, criteria 1-3:

Test-side edits (committed first, `Test-Change:` trailer naming this file):
- `.claude/hooks/tests/fork-terminal-stop.test.ts`:
  - `offerEntry` kind union gains `'remove'` and `'both'`; the delta branch builds `removedNames: ['SubagentHandback'], addedNames: []` and `removedNames: ['SubagentHandback']` alongside `addedNames: ['SubagentHandback']` respectively, keeping the real delta field set (`addedLines`, `wireHiddenNames`, `readdedNames`, `surfacedNames`, `surfacedDefinitions`).
  - New helper `offerTranscript(filePath, agentId, sessionId, entries, lastText)` writing `forkPromptEntry` + given entries + a matching-model attributed assistant text ending.
  - Three tests above, placed after the refusal attribution tests (~`:760`).

Product-side edits (committed after the tests):
- `.claude/hooks/infrastructure/effort-evidence.ts` — `offerSignal` attachment branch per D1; comments per D3.

Shared test resources: none beyond the suite's TEMP_ROOT/spec fixture (in-use). Depends on nothing.

Docs checklist: no agent or human doc is affected — the signal list lives only in `effort-evidence.ts` comments (grep `deferred_tools_delta`/`addedNames` across `.claude/**.md`, `docs/`: zero hits).

## Blockers

None. `akrogon status withdrawn-offer-signal` reports `env_names: []` and no `Missing:` lines.

## Notes for review

- B's standing dissent (both-names should stay ambiguous pending a real harness transcript) is preserved here: 1a's pick treats both-names as `offered`; criterion 2 pins it. If review later wants ambiguity, that is a new signal state, not this leaf.
- Known limitation preserved: a removal attributed to this worker resolves `not-offered` even when the harness re-offers later in a way that produces no transcript delta (outside observed evidence); a later real signal still wins.
- Recovery of a run whose sessions cannot be resumed is outside this leaf (design exclusion).
