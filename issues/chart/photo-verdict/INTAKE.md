# Intake: photo-verdict

## Scope

An unchanged photo under unchanged judgment inputs keeps its earlier rendered-review verdict, so model variance no longer flips a pass to a fail and forces regeneration rounds (#616).

Split by A from issues/chart/review-records at its opening map, 2026-11-12 (review-records/slots/map-merged.md, split round 1a), because this work waits on needs row N4 (review-records item) and possibly N1. The opening map findings for #616 live in review-records/slots/map-A.md, map-B.md, map-C.md, map-D.md and map-merged.md. One of the charts of the 2026-11-12 full autopilot door session.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#616
- Operator: 2026-11-12, door pane t3k, `/chart-issues` arguments and one mid-turn message

## Source: operator 2026-11-12

Operator, 2026-11-12, door pane t3k, `/chart-issues` arguments, verbatim:

I just pulled a new set of issues. Use slot b (codex sol 6.1 high), slot c (pi, meta muse wonder full 1.0) and slot d (claude code fable 5.2 medium effort) as consultants. Your and their job is to think like systems thinkers and fix the underlying issues. Consolidate all issues, group them, and then do a full autopilot charting process (even the signposts). When you're done with each individual issue/epic, chart it and nudge the w-framework tab agent pane to start the process.

Operator, 2026-11-12, door pane t3k, mid-turn message, verbatim:

The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant.

## Source: Tamdoma/tamdoma-framework#616

# Satellite rendered review re-judges unchanged photos each round and flips earlier passes to fail: 10 photos with the same asset hash and rule 1.0.0 passed, then failed

Source: Tamdoma/tamdoma-framework#616
URL: https://github.com/Tamdoma/tamdoma-framework/issues/616

Origin repo: MDConsultingNY/new-beauty-company-aesthetics

Unverified intake.

## Observation

On network `new-beauty-st-johns-fl-2026-11` (blueprint `satellite-network-v2`, 15 sites), `network-rendered-review` ran 7 rounds. Across rounds, 10 photos with an identical content-hashed `asset_href` and the same `rule_version` 1.0.0 passed in an earlier round and failed in a later one. `network-review-verify` then halted `PHOTO_REPAIR_REQUIRED` each time.

Flips, from the git history of `seo/satellite-network/new-beauty-st-johns-fl-2026-11/site-N/08-review/site-review.json` (`photos[]`), with the commit where the fail appeared:

- site-4 `/assets/home.9f487d7f54f3b2b7.webp` (dd1aa9590)
- site-9 `/assets/home.a67162da5f1e4964.webp` (dd1aa9590)
- site-6 `/assets/microneedling-prp-recovery-timeline.22216626ec536450.webp` (81d6f4a89)
- site-10 `/assets/hormone-therapy-providers-what-weigh.bd46b8917804cd0b.webp` (81d6f4a89)
- site-11, 12, 13, 14 and 15 home photos, plus site-14 `/assets/medical-weight-loss-programs.e7c0a5c680555175.webp` (9d9a19d51)

Example: site-14 `/assets/home.bce3c858af89be90.webp` passed at cd8d49b4f, ee45e480f, aec7c9f69 and f4098085f. The verdict text was "Woman at a home kitchen counter with glass meal-prep containers and a blank notepad; neutral reader scene, not presented as a clinic (home)". It failed at 9d9a19d51 with "a residential kitchen, not a spa or business setting". The photo and the rule version did not change.

## Location

- Blueprint `satellite-network-v2`, phases `review-prep`, `network-rendered-review` and `network-review-verify`
- `.claude/skills/test-rendered-satellite-batch/SKILL.md` (Turn 1, review-mode units)
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`
- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`

## Reproduction

1. Run rendered review on a network, then repair one site, rebuild and run a further review round.
2. Compare `photos[].result` per `asset_href` between rounds.

Seen on 10 photos over 7 rounds of one 15-site network.

## Expected behavior

A photo verdict made under a rule version stays fixed for the same asset hash, or the review judges only photos whose asset or rule changed.

## Urgency

Each flip forced another photo regeneration, photo-gate detour, rebuild and full re-review round. About 31 photos were regenerated before all photos held a pass. There is no workaround except regenerating the flipped photo.

## Suspected cause

Supported hypothesis: `test-rendered-satellite-batch/SKILL.md` Turn 1 tells a review-mode unit to read its previous review "for context only, re-judge fr[om scratch]". Every round therefore re-judges every photo with no carried verdict, and model variance on borderline photos (home-setting reader scenes on home pages) surfaces as new failures. The contributing condition is that `verify-rendered-review.ts` halts on any photo fail, with no check against an earlier pass for the same asset and rule version.
Whose view: agent.
Files read: `.claude/skills/test-rendered-satellite-batch/SKILL.md` (lines 52-62); `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts` (photo verdict checks near lines 414-520); `prepare-rendered-review.ts` (round handling near lines 343 and 500).
Not inspected: the per-unit review subroutine text for the photo rule. Evidence against the hypothesis would be a prior verdict that is passed to the reviewer and then ignored.
Related reports: Tamdoma/tamdoma-framework#576 (photo sourcing, a different defect). Searches: `--author @me` created in the last two days (limit 40), and "photo relevance verdict" (state all, limit 10), which found none.

## Agent findings

From the review-records opening map (A,B,C,D), 2026-11-12, HEAD 07d7438ba6: the re-judge instruction is in `test-rendered-satellite-batch/SKILL.md` Turn 1 and `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md` Step 3; `prepare-rendered-review.ts` recaptures every affected site after a repair; `verify-rendered-review.ts` halts `PHOTO_REPAIR_REQUIRED` on any photo fail, naming only the first. One flip verified read-only on the consumer (site-14, pass f4098085f, fail 9d9a19d51). Open: the reuse key (asset hash, url_path, rule_version, plus page context or provenance or model id), and where reuse is enforced.
