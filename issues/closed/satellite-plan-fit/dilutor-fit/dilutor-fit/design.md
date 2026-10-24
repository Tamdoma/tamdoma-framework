# Design: dilutor-fit

## Binding decisions, verbatim

### Dilutor fit
Verbatim from [dilutor-fit](../../../../chart/satellite-plan-fit/forks/dilutor-fit.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md) and [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). The research judgment lane writes a page-to-citation eligibility artifact against the page-draw preview, bound by hashes of config, planned pages and citations. Stale evidence fails (B).
2. Allocation keeps the configured count, filters to eligible URLs per page, allows reuse across pages, keeps per-page uniqueness and fails naming page, subject, need and candidates. It never fills from unrelated citations. Topic_cluster's hard-coded 2 to 4 follows the configured count (A,B).
3. Updates get their own leaf, dilutor-fit-updates, blocked by dilutor-fit. It gives appended pages and swaps eligibility from the existing approved-target evidence, with the same hash binding and deterministic selection, and removes cross-page exclusions on the append path. No second URL registry (B R3, A picks the separate leaf). Until it lands, updates keep their current behavior, and dilutor-fit requires no fit evidence on the update path.
4. Rejected: (b) (A,B: fewer links do not make them relevant), (c) (A,B: words do not judge topic fit).

2026-10-17 correction to item 3, A's under autopilot after [B's leaf review](../../../../chart/satellite-plan-fit/slots/leaf-review-B.md) F2, F5, F6 and F7:
- Update-path eligibility leaves this chart (A). The cadence engine runs no model judgment: it reads canned suggestions or local drafts (`write-satellite-publish-cadence/scripts/run-drip-cadence.ts:585`, `:595`, `:602`), and its caller forbids Skill (`admin-satellite-publish-cadence/SKILL.md:33`). The update replay has no stop before its live stage (`run-satellite-update-replay.ts:2402`, `:2530`). A producer and its capture are new work, so update fit goes to the operator as a new seed. Appends and swaps keep their current rule (B R3 permits this with a separate owner).
- dilutor-fit keeps every existing page's allocation stable through an update, for legacy and newly fitted networks, so the first update of a fitted network never halts with `PLAN_DRIFT` (`network-plan.ts:819`, `:332`, `:348`) (B F2).
- The fit rule is one shared definition stated in the judgment's instructions, proven with a known suitable and a known off-topic citation at the configured count. Allocation shortage stays a separate criterion (B F3).
- The research sequence produces bound eligibility before pools are accepted. Pools present with eligibility absent resume at the fit step, never pass and never halt (`arch-discover-providers/subroutines/finalize/build-pools-file.md:19-21`) (B F7). pool-parity owns candidate draw and fit validation before freeze in build mode, as well as `--check` (B F7).

### Capacity check
Verbatim from [capacity-check](../../../../chart/satellite-plan-fit/forks/capacity-check.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md) and [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. Option (a) (A,B). One read-only calculation covers the persona cell, the sitemap group draw with config-order exclusions and the per-page dilutor counts. Writes stay in network-plan. A fresh network is certified. An update without its state inputs says so (B).
2. The check reports every independently checkable failure and the first failed dependent draw, with later dependent draws marked blocked. After all page draws succeed it collects every page-level fit shortage. It never invents allocations for a failed site or replays later sites against an undepleted pool (B R2, A adopts).
3. EMPTY and no-write behavior stay (A,B).
4. Leaves: page-draw-preview (no seed), then pool-parity (#282, #285) after dilutor-fit.
5. Rejected: (b) (A,B: a plan run writes state and hides which draw failed), (c) (A,B: totals cannot see per-page and per-group draws).

### Live proofs
Verbatim from [live-proofs](../../../../chart/satellite-plan-fit/forks/live-proofs.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. A prerequisite leaf, replay-cases, adds only the missing case orchestration to the existing full replay (B R4, standing design line 10). (i) The research session runs the finalize route the research skill declares, instead of the two subroutines its objective names today (`run-satellite-live-replay.ts:1135`), still on recorded observations and with no WebSearch. A new finalize judgment then runs live with real model judgment (A). (ii) A fixture-root option seeds a case network through `seedFixtureNetwork`'s existing `fixtureRoot`, with the plumbing fixture as the default. Proven by the default run seeding as today and a fixture root missing its control config failing before any session.
2. dilutor-fit puts its fit judgment in the research finalize route and proves it through the full replay on the plumbing fixture. neutral-identities adds a non-trade fixture root, its upstream research observations labelled synthetic because identity framing is the boundary under test, and runs the full replay on it, with the plumbing fixture as the trade regression. Both are blocked by replay-cases (A).
3. hub-child-links uses the existing full replay on the plumbing fixture and needs no prerequisite (B R4 P3).
4. page-draw-preview, pool-parity and brand-override are deterministic and need no live run.
5. 2026-10-17 correction after [B's leaf review](../../../../chart/satellite-plan-fit/slots/leaf-review-B.md) F1 and F6 (A): replay-cases also points the update replay's first-build research objective (`run-satellite-update-replay.ts:1272`) at the declared finalize route, so the update replay keeps working once fresh plans require fit. Update fit left the chart (see [dilutor-fit](dilutor-fit.md)), so no update capture is needed. Live leaves link the replay's real launch configuration (`--dangerously-skip-permissions`, `session-trace.ts:167`) per skill pin: Opus 5.5 medium is shown by recorded research session a7e911fb (Claude Code 2.1.301, 2026-10-16, bypassPermissions). The Sonnet 5.5 high pin used by content-prep and the Sonnet batch slots has no recorded launch, and its probe is pending with the operator.

### Replan
Verbatim from [replan](../../../../chart/satellite-plan-fit/forks/replan.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md).

1. Option (a) (B, A agrees). Frozen personas, identities and allocations stay. An operator replans by the existing path.
2. Rejected: (b) (A,B: silent rewrites of published sites).

### Other satellite-plan-fit decisions
Excluded: owned by the sibling leaves replay-cases, page-draw-preview, pool-parity, neutral-identities, brand-override, hub-child-links. The persona length cap ([persona-cap](../../../../chart/satellite-plan-fit/forks/persona-cap.md)) is held for the operator and is not part of this leaf.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one full replay through replay-cases on the plumbing fixture, because this leaf adds a model judgment. Session timeout basis 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`), no measured full-replay case recorded.
- Synthetic, labelled: the short eligible set, the stale hashes, the interrupted finalize and the known suitable and off-topic citations.
- The update cases use the existing appended-page path (`arch-plan-satellite-network/test/appended-page-records-e2e.test.ts:256`) and snapshot drift check (`network-plan.ts:332`, `:348`).
- No auth, secret or browser is involved beyond the local Claude Code login proved in readiness.

## Leaf architecture
Owned surfaces: `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`allocateDilutors` `:176-216`) and its tests, the fresh-plan call and the existing-page redraw in `network-plan.ts` (`:819`), the research finalize sequence (`arch-discover-providers/subroutines/finalize/build-pools-file.md:19-21`) with a new fit subroutine, the artifact schema with its loader, `write-satellite-content/subroutines/targeted/page-kind-topic_cluster.md:4`, and the plumbing fixture's recorded eligibility.

Literal interfaces: `INSUFFICIENT_AUTHORITIES` (`link-allocator.ts:193`), the dilutor count config (`satellite-network-config.schema.json:284-296`), `dilutors.schema.json` 1 to 10 per page, the page-draw-preview function.

States and their consumers: the eligibility artifact and per-page allocation. Consumers: network-plan, content-prep briefs, verify-network and pool-parity.

Exclusions: fit for appended pages and swaps (new seed), the check and candidate validation (pool-parity), frozen networks (replan).

Dependencies: page-draw-preview, replay-cases.

Open for the plan: the artifact's field names and where the research skill declares the new finalize step.
