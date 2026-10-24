# Design: hub-child-links

## Binding decisions, verbatim

### Live proofs
Verbatim from [live-proofs](../../../../chart/satellite-plan-fit/forks/live-proofs.md) `## Taken`:

2026-10-17, A's pick in autopilot (not an operator answer), after [B's rebuttal](../../../../chart/satellite-plan-fit/slots/forks-rebuttal-B.md).

1. A prerequisite leaf, replay-cases, adds only the missing case orchestration to the existing full replay (B R4, standing design line 10). (i) The research session runs the finalize route the research skill declares, instead of the two subroutines its objective names today (`run-satellite-live-replay.ts:1135`), still on recorded observations and with no WebSearch. A new finalize judgment then runs live with real model judgment (A). (ii) A fixture-root option seeds a case network through `seedFixtureNetwork`'s existing `fixtureRoot`, with the plumbing fixture as the default. Proven by the default run seeding as today and a fixture root missing its control config failing before any session.
2. dilutor-fit puts its fit judgment in the research finalize route and proves it through the full replay on the plumbing fixture. neutral-identities adds a non-trade fixture root, its upstream research observations labelled synthetic because identity framing is the boundary under test, and runs the full replay on it, with the plumbing fixture as the trade regression. Both are blocked by replay-cases (A).
3. hub-child-links uses the existing full replay on the plumbing fixture and needs no prerequisite (B R4 P3).
4. page-draw-preview, pool-parity and brand-override are deterministic and need no live run.
5. 2026-10-17 correction after [B's leaf review](../../../../chart/satellite-plan-fit/slots/leaf-review-B.md) F1 and F6 (A): replay-cases also points the update replay's first-build research objective (`run-satellite-update-replay.ts:1272`) at the declared finalize route, so the update replay keeps working once fresh plans require fit. Update fit left the chart (see [dilutor-fit](dilutor-fit.md)), so no update capture is needed. Live leaves link the replay's real launch configuration (`--dangerously-skip-permissions`, `session-trace.ts:167`) per skill pin: Opus 5.5 medium is shown by recorded research session a7e911fb (Claude Code 2.1.301, 2026-10-16, bypassPermissions). The Sonnet 5.5 high pin used by content-prep and the Sonnet batch slots has no recorded launch, and its probe is pending with the operator.

### Merged leaf scope
Verbatim from [merged](../../../../chart/satellite-plan-fit/slots/forks-merged.md) `## Proposed leaves`:

7. hub-child-links (#294): briefs for topic_hub and topic_cluster carry child identities, titles and URLs from the sitemap. Both templates link every child. Verify adds `hub_child_link_missing` comparing body links with sitemap children, with a zero-child hub valid. An update that adds a child makes the parent hub a repair target (A,B; update case B).

### Other satellite-plan-fit decisions
Excluded: owned by the sibling leaves replay-cases, page-draw-preview, dilutor-fit, pool-parity, neutral-identities, brand-override. The persona length cap ([persona-cap](../../../../chart/satellite-plan-fit/forks/persona-cap.md)) is held for the operator and is not part of this leaf.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Real good case: one full replay on the plumbing fixture, which holds topic_hub and topic_cluster pages, because this leaf changes two writer templates. No prerequisite (B R4 P3). Session timeout basis 1,800,000 ms (`.claude/workflow/scripts/lib/session-trace.ts:14`), no measured full-replay case recorded.
- Synthetic, labelled: the hub body missing a child, and the added child.
- No auth, secret or browser is involved beyond the local Claude Code login proved in readiness.

## Leaf architecture
Owned surfaces: `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` (`briefJson`), the brief schema, `subroutines/targeted/page-kind-topic_hub.md` and `page-kind-topic_cluster.md`, `scripts/verify-network.ts` (`ITEM_KIND` `:100-135`, repair brief copy `:1019`, update refresh `:1057`) and their tests.

Literal interfaces: `parent_url_path` in `sitemap.schema.json`, `body_link_host` `linked-subtopic-list`, finding kind `links`.

States and their consumers: the child list and `hub_child_link_missing`. Consumers: the writers and the verify gate's repair.

Exclusions: dilutor counts in the cluster template (dilutor-fit).

Dependencies: none.

Open for the plan: the child list's field names.
