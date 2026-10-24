# Plan: refused-handback-terminal

Synthesis for slot A. `debate: no`, so this plan derives from brief + locked design against the live checkout. The design names no credentials; `akrogon status` shows no `Missing:` lines.

## Decisions

- D1: A refused `SubagentHandback` is the user `tool_result` entry carrying top-level `toolUseResult.success === false` whose `tool_use_id` belongs to a `SubagentHandback` `tool_use` earlier in the same transcript. Read the structured `toolUseResult` object only (mirrors `isSuccessfulHandbackResult`); never parse the result's text content and never match the message wording. Resolves design's open question.
- D2: `offerSignal` gains a `priorHandbackCallIds: Set<string>` parameter. `resolveHandbackOffer` maintains the set: each entry's `SubagentHandback` `tool_use` ids are collected before the signal test, then `offerSignal(entry, ids)` runs. A result entry whose `tool_use_id` is in the set and whose `toolUseResult.success` is `false` returns `not-offered`; `success === true` is not a not-offered signal. The existing latest-signal-wins loop is unchanged.
- D3: Attribution unchanged: a signal-shaped entry whose `sessionId`/`agentId` do not name this worker resolves `unknown` per the existing rule, refused results included.
- D4: Re-offer needs no special casing: a later `deferred_tools_delta` advert or a new worker `SubagentHandback` tool_use is already an `offered` signal placed after the refusal.
- D5: Consumers `hook-state-tracking.ts evaluateAgentStopBefore` and `recheck-completion.ts` need no change (grep verified: `not-offered` and the `offer` snapshot are the only offer consumers; `evaluateAgentStopBefore` already treats `not-offered` as owing no handback). No other surface reads `toolUseResult`.
- D6: Proof boundary is `handleSubagentStop` in `fork-terminal-stop.test.ts` (same pattern as the `p11 drain` held-stop test): `handleSubagentStop(..., 0)` on a seeded run, asserting `pending_skill_stops[...].rule_outcome`. This exercises the real resolve→judge→ledger chain without binding a dispatch, so `checkContextDelivery` never runs against the fingerprint-less fixture.
- D7: Fixture `transcript-refusal.jsonl` under `.claude/hooks/tests/fixtures/fork-terminal-stop/` contains lines 151-152 copied verbatim from `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/subagents/agent-a73419208ec8e4b07.jsonl` (Claude Code session b689b695, 2026-10-06 recording, agent `a73419208ec8e4b07`, session `b689b695-5ee7-422b-bbeb-ff7594f7056d`). No hand edits; synthetic variants append labelled entries to the verbatim pair in temp files.
- D8: Doc surface: `.claude/hooks/AREA.md` names `resolveHandbackOffer` generically ("offer evidence"); the mechanism change does not stale it. No agent or human doc is affected.

## Read-first

- `.claude/hooks/infrastructure/effort-evidence.ts` (`offerSignal` ~L507, `resolveHandbackOffer` ~L549, `isSuccessfulHandbackResult` ~L310, `toolResultToolUseId` ~L284)
- `.claude/hooks/infrastructure/hook-state-tracking.ts` (`evaluateAgentStopBefore` ~L1194, `recordAgentStop` ~L1258, `holdPendingStop` ~L1296)
- `.claude/hooks/posttool/subagentstop-skill.ts` (`handleSubagentStop` ~L61: unknown-offer re-resolve + `waitForForkComplete`)
- `.claude/hooks/tests/fork-terminal-stop.test.ts` (`offerEntry` ~L433, `p11 drain` test ~L605, `each offer signal alone...` ~L646, foreign-attribution cases ~L695)
- `.claude/hooks/AREA.md`, `docs/reference-index.md`
- Recording: `/home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/b689b695-5ee7-422b-bbeb-ff7594f7056d/subagents/agent-a73419208ec8e4b07.jsonl` lines 151-152

## Needed interfaces

- `offerSignal(entry: TranscriptEntry, priorHandbackCallIds: Set<string>): OfferSignal | null` — signature change; private to `effort-evidence.ts` (only caller is `resolveHandbackOffer`).
- Test helpers (file-local): constants `REFUSAL_AGENT = 'a73419208ec8e4b07'`, `REFUSAL_SESSION = 'b689b695-5ee7-422b-bbeb-ff7594f7056d'`; `refusalVariant(mutate)` mirroring `p11Variant` that copies the fixture verbatim then mutates; `refusalPair(): Record<string,unknown>[]` returning the two parsed fixture lines.

## Implementation checklist

Serial-solo: one unit, implemented by A directly (implement-issue serial-solo rule). Every artifact below is one coherent change; tests are committed first at plan.synthesis.

- W1/U1 — fixture + product change (lands after the test-first commit):
  - `.claude/hooks/tests/fixtures/fork-terminal-stop/transcript-refusal.jsonl` (new; verbatim lines 151-152, source named in test comment)
  - `.claude/hooks/infrastructure/effort-evidence.ts`: `offerSignal` refusal branch + `resolveHandbackOffer` call-id collection (D1-D4); update the evidence-list comment to name the refused result
  - verify: `bun run hooks:typecheck` clean; new tests green

## Tests written at plan.synthesis (committed before product code, `Test-Change` trailer)

All in `.claude/hooks/tests/fork-terminal-stop.test.ts`, inserted after the `each offer signal alone` test:

- `test('refusal: the recorded refused SubagentHandback resolves not-offered and the stop is terminal')` — `seedRun` (session `b689b695-...`), `recordAgentStart(REFUSAL_SESSION, REFUSAL_AGENT)`, `handleSubagentStop({session_id, agent_id, last_assistant_message:'', agent_transcript_path: recordingCopy('transcript-refusal.jsonl'), permission_mode:'default'}, 0)` → `'held'` with `pending_skill_stops[...].rule_outcome === 'terminal'`, ledger stop event `offer.state === 'not-offered'`. **Base-red:** `rule_outcome === 'suspended'` + `missing-handback` (the tool_use is an offered signal, the refusal is invisible at base).
- `test('refusal: a later advert or call re-offers the handback (synthetic variants)')` — `resolveHandbackOffer` on the pair alone must read `not-offered`, then verbatim pair + appended `deferred_tools_delta` (SubagentHandback) variant, and verbatim pair + appended new `SubagentHandback` tool_use (`toolu_synth_reoffer`) variant → each resolves `offered`, stop `'held'` with `rule_outcome 'suspended'`, `missing-handback`. **Base-red:** the pair-only resolution reads `offered` at base because the refusal is not yet a signal.
- `test('refusal: an unrelated refused tool result leaves the offer owed (synthetic variant)')` — labelled synthetic: `deferred_tools_delta` offer, then `Bash` `tool_use` `toolu_synth_bash`, then a `toolUseResult:{success:false}` result for `toolu_synth_bash` → `'held'`, `rule_outcome 'suspended'`, `missing-handback`, and no `not-offered` freeze. Proves criterion 3's "no refusal" includes refused results for tools that are not SubagentHandback.
- Criterion 3's base shape (offered, no refusal, no handback → suspended) is already proven by the `tool_use:` case in `each offer signal alone makes the handback owed` (fork-terminal-stop.test.ts ~L660); this file is the same checklist entry naming it.

## Done-criterion proofs

| Criterion | Observation proving it | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1. Recorded refusal resolves not-offered; stop terminal (base leaves suspended) | `pending_skill_stops[b689b695-…:a73419208ec8e4b07].rule_outcome` after `handleSubagentStop`; catches "stop waits for a handback the harness can never record" | `akrogon run-check --name c1-refusal-terminal -- bun test -t "recorded refused SubagentHandback" ./.claude/hooks/tests/fork-terminal-stop.test.ts` | seconds | any change to `offerSignal`/`resolveHandbackOffer` or `evaluateAgentStop`; model-facing inputs: none (recorded transcript, verbatim) |
| 2. Later advert or call re-offers | `rule_outcome 'suspended'` + `missing-handback` condition on the post-refusal stop | `akrogon run-check --name c2-reoffer -- bun test -t "later advert or call re-offers" ./.claude/hooks/tests/fork-terminal-stop.test.ts` | seconds | same surface |
| 3. Offered, no refusal, no handback → held | `rule_outcome 'suspended'` + `missing-handback`; existing `tool_use:` case proves the base shape; new case adds the unrelated-refusal boundary | `akrogon run-check --name c3-still-held -- bun test -t "offer signal alone|unrelated refused" ./.claude/hooks/tests/fork-terminal-stop.test.ts` | seconds | same surface |

Recorded-output rule: the host stage replays the committed 2-line fixture (source + date named above); only criteria-2/3 variants are hand-written, labelled synthetic in test names/comments. No live model run; no new proof machinery (the fixture is copied test input, `handleSubagentStop` is the real consumer).

## Expected base-red outputs

- `check c1-refusal-terminal: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/resumed-agent-completion/refused-handback-terminal/implementation/check-c1-refusal-terminal-1792570597391-2269098.log` — `the refused call resolves not-offered: the stop is terminal` expected `"terminal"`, received `"suspended"`.
- `check c2-reoffer: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/resumed-agent-completion/refused-handback-terminal/implementation/check-c2-reoffer-1792570633939-2270940.log` — `the recorded refusal resolves not-offered` expected `"not-offered"`, received `"offered"`.
- `check c3-still-held: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/resumed-agent-completion/refused-handback-terminal/implementation/check-c3-still-held-1792570641016-2271077.log` — green at base (negative boundary; criterion 3's base shape stays proven by the existing `tool_use:` case).

## Notes for review

- Brief vs design: none conflict.
- Open limitation preserved: only the structured `toolUseResult.success` field withdraws the offer; a refusal encoded only in text content (a shape no consumer today produces) would still resolve `offered`.
