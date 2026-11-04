# Plan: forked-final-reply

Slot A plan.synthesis. Brief + design under this folder; source #522 fix in
`.claude/hooks/scripts/recheck-completion.ts`, evidence machinery in
`.claude/hooks/infrastructure/effort-evidence.ts`.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `legacyTerminalEvidence` (~line 470), `replayForkAttempt` (~625), `replayForkCompletion` (~697), `replayDeferred` (~520), `proveAbsentChildTerminal` (~295, the mirror that already accepts final-reply for judged children), header comment block (~1-45).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `inspectWorkerTranscript` (launches, `handbackMessage`, `terminal: WorkerTerminal`), `resolveHandbackOffer` (`offered|not-offered|unknown`), `lastEntryClosesRun` (fork completeness: handback result or reply-text equality with `lastAssistantMessage`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `bindAndClaimDispatchAttempt`, `deriveAgentTranscriptPath`, `pendingSkillStopKey`, `recordTranscriptPath`.
- `.claude/hooks/tests/lost-receipt-replay.test.ts` — the harness this leaf extends (temp root, spawned hooks, `seedLostReceipt`, `callerTranscript`, `receiptLine`, `forkPromptEntry`).
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `kindFor`/`domainCheck`/`reviewArtifactPath`: `test-rendered-satellite-batch` units are `rendered-review` and need a schema-valid site-review JSON (shape in `unit-outcomes.test.ts` `writeSiteReview`).
- `.claude/hooks/tests/unit-outcomes.test.ts` — `writeManifest`/`writeSiteReview` fixture shapes to mirror.
- `.claude/workflow/scripts/advance-phase.ts` — `coverageMissingUnits`, `unitsProvenComplete` (phase close reads the unit-outcomes store under `dirname(manifest)`).

## Decisions

- **D1 — acceptance rule**: in the no-ledger route, accept `inspection.terminal.shape === 'final-reply'` only when `resolveHandbackOffer(worker transcript, agent, session)` resolves `not-offered`. `offered` stays refused, `unknown` stays refused (unresolved), `ended` stays refused, `null` terminal stays refused, open launches refuse first. All inside `legacyTerminalEvidence`, exactly as locked in design "Binding decisions".
- **D2 — return shape, no mode flag** (answers the design's open question): `legacyTerminalEvidence` returns `{ terminal: { shape: 'handback' | 'final-reply'; evidence: string; lastMessage: string | null }; transcriptPath: string; agentId: string | null }` or `{ unresolved: string }`. `evidence` = the handback message or the final reply text; `lastMessage` = reply text for `final-reply`, null for `handback`. `replayDeferred` keeps handback-only behaviour by refusing any non-`'handback'` shape with today's exact string `worker transcript does not end on its own successful handback`; a shape check is single-purpose and matches the function's contract.
- **D3 — reply text flows to the completer**: for `final-reply`, `replayForkAttempt` and `replayForkCompletion` pass `terminal.evidence` as `terminalEvidence` and `terminal.lastMessage` as `lastAssistantMessage` into `completeDispatchResult`'s `effortEvidence`. `lastEntryClosesRun` requires the reply text equal to `lastAssistantMessage`, so it is not optional.
- **D4 — refusal order and reason strings** (deterministic, asserted by tests):
  1. open launches → `recorded launches still open: <names>` (unchanged)
  2. `terminal.shape === 'handback'` → accept
  3. offer `unknown` → `handback offer evidence unreadable (<detail>)` (covers unreadable transcript AND unattributed offer-shaped entry; null-terminal transcripts land here too)
  4. `terminal === null` → `worker transcript does not end on a handback or final reply`
  5. `terminal.shape === 'ended'` → `worker transcript ended without a final reply or handback`
  6. `final-reply` + offer `offered` → `worker was offered SubagentHandback and has not handed back` (reuses the ledger-path phrase)
  7. `final-reply` + `not-offered` → accept
- **D5 — tests extend `lost-receipt-replay.test.ts`**, reusing its harness. Additions: fixture `SKILL.md` for `test-rendered-satellite-batch` (`model: claude-opus-5-5`, `effort: medium`, `context: fork`), blueprint `test-ffr-rendered` (`review` phase → `done` phase), `reviewPhase()` state writer, `writeReviewManifest` (YAML manifest, `path: site-a/08-review/site-review.json`, unit-path resolved under the manifest dir), `writeSiteReviewJson` (schema-valid site review, shape copied from `unit-outcomes.test.ts`), `ffrWorkerTranscript` builder (ends on `final-reply|handback|tool-call|ended`, optional `offered|unknown` offer line, optional open Bash launch, `hook_cancelled` trailer by default), `seedForkedNoLedger` (real pretool admission + caller transcript receipt line, worker transcript written at the derived path `<callerDir>/<SESSION>/subagents/agent-<id>.jsonl`, no hooks run for the worker — both writes lost).
- **D6 — criterion-1 fixture uses `test-rendered-satellite-batch`** as the handoff skill so unit kind is `rendered-review` and the seed reproduces the real #533 close (advance-phase needs a schema-valid review artifact per unit). Invoked skill = the same fixture SKILL.md so `expected_pin` = `{claude-opus-5-5, medium}` and the worker transcript's assistant entries match.
- **D7 — header comment**: recheck-completion.ts's replay-kinds paragraph gains one clause naming the final-reply terminal for never-offered no-ledger workers. No agent or human doc is affected (grep found no doc naming the old rule).

## Conflicts / notes for review

- Brief calls the transplanted route "the no-ledger route"; the design names the same two functions. No conflict.
- `replayForkCompletion` (claimed record, killed/bound replay) can only reach `legacyTerminalEvidence` on a pre-ledger claimed record; it gets the same acceptance for free — consistent with design scope "the forked routes".

## Checklist (waves)

One unit; every wave holds exactly one → **serial-solo** run (implement-issue's rule: A implements itself, no workers).

- **U1** — `.claude/hooks/scripts/recheck-completion.ts` (D1–D4, D7) + criterion tests in `.claude/hooks/tests/lost-receipt-replay.test.ts` (already committed at planning; U1 makes them green).
  - Owns: `.claude/hooks/scripts/recheck-completion.ts`; no shared test resource beyond this suite; no prerequisites.
  - Doc line: no agent or human doc affected; the script's own header comment carries the contract (D7).

## Verification

No model or outside stage: proof is the real `recheck-completion.ts` CLI and `advance-phase.ts` spawned over seeded hook state and transcripts.

- **Criterion 1** — test `forked-final-reply criterion 1`: seeds the lost-receipt+lost-stop attempt over `test-ffr-rendered`/`review` units with a DONE log and schema-valid `site-review.json` per unit; observes record before (no `agent_id`, no claim, no `agent_lifecycle` entry) and after (`agent_id` = receipt's id, `task_id` from receipt, `forked: true`, claim, `completion_outcome: 'passed'`), `unitStatus(site-a) === 'complete'`, `advance-phase --from review --manifest` prints `review -> done`. `--step review` completes the first seed, the exact selector completes a second seed, a repeated selector prints `completion already passed` (also criterion 3's spot check). Command: `bun test --timeout=240000 ./.claude/hooks/tests/lost-receipt-replay.test.ts -t "forked-final-reply"`. Size: minutes. Rerun trigger: edits to recheck-completion.ts, effort-evidence.ts, hook-state-tracking.ts, unit-outcomes.ts.
- **Criterion 2** — tests `forked-final-reply criterion 2` (offered / unattributed-offer / unreadable / tool-call / ended / open-launch): each seeds the same no-ledger attempt, asserts exit 1 + `unresolved` + the D4 reason + no claim or completion written. Same command.
- **Criterion 3** — the replay suite stays green: full `lost-receipt-replay.test.ts` plus `phase-advance-replays.test.ts`, `pruned-child-replay.test.ts`, `fork-terminal-stop.test.ts` (ledger-backed forked, handback-ending legacy, deferred, suspended, pruned-child, killed replays; `trailer-c4b` locks the deferred handback-only string). Command: `bun test --timeout=240000 ./.claude/hooks/tests/lost-receipt-replay.test.ts ./.claude/hooks/tests/phase-advance-replays.test.ts ./.claude/hooks/tests/pruned-child-replay.test.ts ./.claude/hooks/tests/fork-terminal-stop.test.ts`. Size: minutes. Rerun trigger: same.

## Condition cases (D-checked, red-proofed at planning)

| Condition | Decision | Case / proof |
|---|---|---|
| `final-reply` accepted only when `not-offered` | D1 | 'offered' test; red under ungated acceptance: `recheck-completion: step 'review' completed` where `unresolved` was expected — `check ffr-viol-offered` |
| `unknown` stays unresolved | D1 | 'unattributed offer entry' test; red under gate accepting `unknown`: `step 'review' completed` — `check ffr-viol-unknown2` |
| `ended` stays refused | D1 | 'harness-ended transcript' test; red under `'ended'` acceptance: `step 'review' completed` — `check ffr-viol-ended3` |
| open launches refuse first | D1 | 'open background launch' test; red under acceptance before the launches check: `step 'review' completed` — `check ffr-viol-launch` |
| reply text must reach `lastAssistantMessage` | D3 | criterion-1 test; red under acceptance with `lastAssistantMessage` left null: `unresolved: ... EFFORT_UNVERIFIED — effort evidence unverified; progression deferred` — `check ffr-viol-lastmsg` |
| deferred keeps handback-only | D2 | existing `trailer-c4b`; red under shared final-reply acceptance: `unresolved: effort still unverified (incomplete-transcript)` instead of the handback-only refusal — `check ffr-viol-deferred` |
| feature absent (intended red) | all | criterion 1: `unresolved: worker transcript does not end on its own successful handback`; criterion 2 'offered': same old reason vs the expected offered reason — `check ffr-red-final` |

The 'unreadable transcript' and 'tool call' cases are new-wording refusals: their reason strings land only in the change, so they show red on the pre-change head under the intended-red run (`check ffr-red-final`). The 'unreadable' case's correctness under D4's order is proven by the 'unattributed offer entry' red (same `unknown` refusal branch).

## Verification commands (run at planning)

- `akrogon run-check --name <label> -- bun test --timeout=240000 ./.claude/hooks/tests/lost-receipt-replay.test.ts -t "<name>"` — labels: `ffr-red-final` (intended red), `ffr-viol-offered`, `ffr-viol-unknown2`, `ffr-viol-ended3`, `ffr-viol-launch`, `ffr-viol-lastmsg` (temporary-edit reds, all edits discarded before the test commit).
- `akrogon run-check --name ffr-viol-deferred -- bun test --timeout=240000 ./.claude/hooks/tests/phase-advance-replays.test.ts -t "trailer-c4b"` — deferred-route red under the ungated temp edit.

## Planning note

Fixture found during red-proofing: `evaluateAttempt` resolves `inputs.manifest_path` through the child process's spec-root, so the seeded handoff must carry a `/.spec/…` ref whose file exists under `TEST_SPEC_ROOT` (a double-`specRef` in an early draft produced `/.spec/../../…` and failed `ENOENT` inside `evaluateAttempt`, recorded as `unit-outcomes eval error` failure_evidence). Final seed passes `writeReviewManifest`'s own spec-ref directly.

## Blockers / env

Design names no credentials; `env: []`, `env_names: []`, `akrogon status` shows no `Missing:` lines. No operator action needed.

## Implementation notes

- 2026-11-03: D3's reply text comes from a file-local `terminalReplyText(transcriptPath, index)` re-reading the terminal entry's text blocks at the line index `inspectWorkerTranscript` records. `inspectWorkerTranscript`/`resolveHandbackOffer` stay unchanged (design's "reused unchanged" list); no shared type was extended.
- 2026-11-03: `final-reply` with an empty-text entry is unreachable (`inspectWorkerTranscript` requires non-empty text for that shape); `terminalReplyText` still returns null on it, and D4 gains no separate reason — the guard reports `worker transcript final-reply entry carries no text` as belt line, never reached by a real transcript.
