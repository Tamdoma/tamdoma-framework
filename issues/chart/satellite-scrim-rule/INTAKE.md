# Intake: satellite-scrim-rule

## Scope

Destination: the rendered-review rubric passes hero text on the renderer's pinned `.hero-scrim` when the PNG reads clearly, still fails any other translucent or non-pair surface, and keeps section-background strict. One issue, one leaf. Split 2026-10-24 from ../satellite-render-defects (fork renderer-release-shape, A's autopilot pick) because its paid re-record grant needs operator approval and would hold the renderer fix. The fork scrim-rule moved here with its Findings and Taken.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#381
- Operator: door pane wA:pMT, 2026-10-24 (autopilot switch-on)

## Source: operator 2026-10-24 autopilot switch-on

Door question before it: "Should I start a pass on #381–#386 with B and C?"

Do it on autopilot unti everything's charted out, please. Continue using the consultants.

## Source: Tamdoma/tamdoma-framework#381

# Rendered-review rubric fails any translucent scrim, but renderer 1.10.3 paints every hero-background title on a translucent rgba(0,0,0,.65) scrim

Source: Tamdoma/tamdoma-framework#381
URL: https://github.com/Tamdoma/tamdoma-framework/issues/381

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

The rendered-review rubric and renderer 1.10.3 disagree about text over hero photos.

- The rubric at `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:66` passes text over a `hero-background` or `section-background` photo only when an opaque `bg-surface-card` wrapper with the stamped `surface_foreground` pair covers it. It says: "A translucent scrim or any non-pair classes fail the page at that width."
- Renderer 1.10.3 (release 48c1d7023, from #366/#371) now puts hero text on `.hero-scrim { background: rgba(0,0,0,.65) }`. See `.claude/skills/dev-render-satellite/templates/styles.ts:283`. The colour allowlist accepts it at `scripts/check-colour-allowlist.ts:171`, and `test/hero-photo.test.ts:301` asserts it.

This came up in blueprint satellite-network-v2, network `metro-pain-clifton-2026-q4`, rendered-review round 3. The batch log is `.spec/testing/logs/test-rendered-satellite-batch/2026-10-23-rendered-review-r3-b1.md:75`. The scrim appears on 52 default captures across all 10 sites. The white text read clearly in every PNG checked, so the reviewer passed those entries on readability and added notes. That goes against the rubric's literal wording.

## Location

Satellite-network rendered review (test-rendered-satellite-batch, using the rendered-satellite-review rubric) on sites built with dev-render-satellite renderer 1.10.3.

## Reproduction

1. Render a satellite network with renderer 1.10.3 where pages carry a `hero-background` photo.
2. Run review-prep and test-rendered-satellite-batch.
3. Every hero-background capture shows the title on the 0.65 scrim, which the rubric's line 66 says fails.

Frequency: every site with a hero-background photo (10/10 here).

## Expected behavior

The rubric and the renderer agree on whether the renderer's 0.65 scrim passes, so a review outcome does not depend on whether the reviewer applies the rule literally.

## Urgency

The review result is up to the reviewer on every network rendered with 1.10.3. Under a strict reading of the rubric every site fails. No pinned hero module avoids the scrim, so repairs would route to renderer_upgrade with no fix available, and the network could be blocked before the human gate.

Workaround: the reviewer judges readability and notes the conflict, as round 3 did.

## Suspected cause

The #371 change (an opaque `bg-surface-card` wrapper replaced by a translucent `.hero-scrim`) updated the renderer, the allowlist and the tests. It did not update the rendered-review rubric, which still requires the opaque surface pair.

- View: both reporter and agent.
- Files read: `rendered-satellite-review.md:66`, `styles.ts:283`, `check-colour-allowlist.ts:171,537`, `hero-photo.test.ts:301`, the batch log line 75. These are installed copies from release 48c1d7023, not the destination source.
- Not inspected: whether any other rubric or verify subroutine encodes the same opaque-only rule. Evidence that #371 deliberately left the rubric strict would disprove this.
- Related reports: Tamdoma/tamdoma-framework#371 (introduced the scrim) and #366 (open, asks for a photo-led hero with a scrim). Neither body mentions the rubric. Searched Tamdoma/tamdoma-framework, all states, "hero scrim" (limit 8, found #366) and "translucent scrim rubric" (limit 8, none), plus this account's reports since 2026-10-21 (limit 20).

## Agent findings

Moved from ../satellite-render-defects/INTAKE.md "Agent findings" (shared opening map ../satellite-binding-seed/slots/map-merged.md section "#381 rubric vs hero scrim"). Fork notes and rebuttals: ../satellite-render-defects/slots/forks-B.md, forks-C.md, forks-merged.md, forks-rebuttal-B.md, forks-rebuttal-C.md, section "scrim-rule".
