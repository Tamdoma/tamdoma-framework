# Design: replay-cases

## Binding decisions, verbatim

### Live proofs
Verbatim from [live-proofs](../../../../chart/satellite-plan-fit/forks/live-proofs.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. A prerequisite leaf, replay-cases, adds only the missing case orchestration to the existing full replay (B R4, standing design line 10). (i) The research session runs the finalize route the research skill declares, instead of the two subroutines its objective names today (`run-satellite-live-replay.ts:1135`), still on recorded observations and with no WebSearch. A new finalize judgment then runs live with real model judgment (A). (ii) A fixture-root option seeds a case network through `seedFixtureNetwork`'s existing `fixtureRoot`, with the plumbing fixture as the default. Proven by the default run seeding as today and a fixture root missing its control config failing before any session.
2. dilutor-fit puts its fit judgment in the research finalize route and proves it through the full replay on the plumbing fixture. neutral-identities adds a non-trade fixture root, its upstream research observations labelled synthetic because identity framing is the boundary under test, and runs the full replay on it, with the plumbing fixture as the trade regression. Both are blocked by replay-cases (A).
3. hub-child-links uses the existing full replay on the plumbing fixture and needs no prerequisite (B R4 P3).
4. page-draw-preview, pool-parity and brand-override are deterministic and need no live run.
5. 2026-10-17 correction after [B's leaf review](../../../../chart/satellite-plan-fit/slots/leaf-review-B.md) F1 and F6 (A): replay-cases also points the update replay's first-build research objective (`run-satellite-update-replay.ts:1272`) at the declared finalize route, so the update replay keeps working once fresh plans require fit. Update fit left the chart (see [dilutor-fit](dilutor-fit.md)), so no update capture is needed. Live leaves link the replay's real launch configuration (`--dangerously-skip-permissions`, `session-trace.ts:167`) per skill pin: Opus 5.5 medium is shown by recorded research session a7e911fb (Claude Code 2.1.301, 2026-10-16, bypassPermissions). The Sonnet 5.5 high pin used by content-prep and the Sonnet batch slots has no recorded launch, and its probe is pending with the operator.

### Other satellite-plan-fit decisions
Excluded: owned by the sibling leaves page-draw-preview, dilutor-fit, pool-parity, neutral-identities, brand-override, hub-child-links. The persona length cap ([persona-cap](../../../../chart/satellite-plan-fit/forks/persona-cap.md)) is held for the operator and is not part of this leaf.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one full replay on the plumbing fixture (`.claude/workspaces/seo/satellite-network/test/fixture-network/`), because this leaf changes the research handoff text a model reads. Session timeout basis 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`), no measured full-replay case recorded.
- Synthetic, labelled: the fixture root missing its control config or `00-network`.
- No auth, secret or browser is involved beyond the local Claude Code login proved in readiness.

## Leaf architecture
Owned surfaces: `.claude/workflow/scripts/run-satellite-live-replay.ts` (research handoff at `:1125-1140`, fixture seeding at `:1107`), the first-build research objective in `run-satellite-update-replay.ts:1272`, their existing tests, `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` only where it passes `fixtureRoot` (`:50`, `:239`).

Literal interfaces: `seedFixtureNetwork` options (`satellite-replay-consumer.ts:50`), the research skill's finalize route declaration, the recorded observation files `provider-observations.json` and `pool-observations.json`.

States and their consumers: the seeded case network and the research outputs. Consumers: network-plan and every later replay stage. Leaves dilutor-fit and neutral-identities use the options.

Exclusions: a live search mode, new fixtures, trial mode and the update replay's cycle stages.

Dependencies: none.

Open for the plan: where the research skill declares its finalize route, so the replay reads it without a second list.
