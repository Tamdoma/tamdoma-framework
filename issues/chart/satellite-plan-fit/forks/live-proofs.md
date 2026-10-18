# Live proofs

## Question
Q-proof: which existing captures prove the model-facing leaves, and what machinery is missing?

## Findings
- The full live replay seeds the fixed plumbing fixture (`run-satellite-live-replay.ts:1107`). Its research session replays recorded observations through finalize with no WebSearch (`:1125-1140`), so it never makes a new fit judgment (B R4 P1).
- `seedFixtureNetwork` already accepts `fixtureRoot` (`lib/satellite-replay-consumer.ts:50`, `:239`). `lib/session-trace.ts:248` launches sessions (B R4).
- The single-site recorder writes chrome itself (`record-satellite-write-stage.ts:329`) and places an authored persona (`:132`, `:322`), so it does not prove the persona producer or model-written chrome (B R4 P2).
- The plumbing fixture holds 171 topic_hub and 19 topic_cluster pages. The full replay runs network-plan, prep and writer on it (`:1195`, `:1197`, `:1217`) (A, B R4 P3).

## Proof records
- 2026-10-18T06:0xZ, operator: `claude -p --output-format json --model claude-sonnet-5-5 --effort high "Reply with the single word READY." --dangerously-skip-permissions`, run with `!` in the operator's session (cwd the framework git checkout, not a scratch folder). Identity: operator's local Claude Code login. Claude Code 2.1.302. is_error false, subtype success, result READY, 1981 ms, $0.0857, modelUsage claude-sonnet-5-5, permission_denials []. Session b1f85c5a-cded-44f9-8684-dce49cd675b1. No resource created. Limits: proves the Sonnet 5.5 high launch with `--dangerously-skip-permissions` on this host, not a skill run or output quality.

## Taken
2026-10-17, A's pick in autopilot (not an operator answer), after [B's rebuttal](../slots/forks-rebuttal-B.md).

1. A prerequisite leaf, replay-cases, adds only the missing case orchestration to the existing full replay (B R4, standing design line 10). (i) The research session runs the finalize route the research skill declares, instead of the two subroutines its objective names today (`run-satellite-live-replay.ts:1135`), still on recorded observations and with no WebSearch. A new finalize judgment then runs live with real model judgment (A). (ii) A fixture-root option seeds a case network through `seedFixtureNetwork`'s existing `fixtureRoot`, with the plumbing fixture as the default. Proven by the default run seeding as today and a fixture root missing its control config failing before any session.
2. dilutor-fit puts its fit judgment in the research finalize route and proves it through the full replay on the plumbing fixture. neutral-identities adds a non-trade fixture root, its upstream research observations labelled synthetic because identity framing is the boundary under test, and runs the full replay on it, with the plumbing fixture as the trade regression. Both are blocked by replay-cases (A).
3. hub-child-links uses the existing full replay on the plumbing fixture and needs no prerequisite (B R4 P3).
4. page-draw-preview, pool-parity and brand-override are deterministic and need no live run.
5. 2026-10-17 correction after [B's leaf review](../slots/leaf-review-B.md) F1 and F6 (A): replay-cases also points the update replay's first-build research objective (`run-satellite-update-replay.ts:1272`) at the declared finalize route, so the update replay keeps working once fresh plans require fit. Update fit left the chart (see [dilutor-fit](dilutor-fit.md)), so no update capture is needed. Live leaves link the replay's real launch configuration (`--dangerously-skip-permissions`, `session-trace.ts:167`) per skill pin: Opus 5.5 medium is shown by recorded research session a7e911fb (Claude Code 2.1.301, 2026-10-16, bypassPermissions). The Sonnet 5.5 high pin used by content-prep and the Sonnet batch slots has no recorded launch, and its probe is pending with the operator.
