# Intake: topic-theme-fit

## Scope

One GitHub report, Tamdoma/tamdoma-framework#583: the satellite network plan picks each site's topic hubs and articles without the site's theme. The destination is in CHART.md. Fork fit is taken (A's pick under autopilot). Fork shortage-and-recording waits for the operator (needs row N6).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#583
- Operator: 2026-11-11 door pane t3k, the answer to round 1 of in-flight-plan-upgrade that added this chart to the session's list
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: Tamdoma/tamdoma-framework#583

# Satellite network-plan draws each site's topic hubs and articles at random, ignoring persona_angle and target_keywords, so themed sites get off-theme pages

Source: Tamdoma/tamdoma-framework#583
URL: https://github.com/Tamdoma/tamdoma-framework/issues/583

Origin repo: MDConsultingNY/dream-spine-and-wellness

Unverified intake.

## Observation

On network `dream-spine-aurora-co-2026-11` (framework HEAD `60ad64a08`), `network-plan` finished on 2026-11-09 with no halts, but the planned topic hubs and articles do not fit the operator's site themes, names or domains:

- site-2 "Centennial Joint Journal" (`centennialjointjournal.com`, persona_angle "Knee, hip and shoulder pain for active adults", keywords "knee pain treatment centennial co", "shoulder pain doctor centennial") drew `spinal-injections-back-and-neck`, `neck-pain-causes-and-treatments`, `cervical-radiculopathy-arm-pain`, `cervical-herniated-disc-symptoms`, `medial-branch-nerve-block`, `transforaminal-epidural-injection`, `facet-joint-block`. It has no knee or hip page.
- site-3 "Healing Tissue Notes" (`healingtissuenotes.com`, persona_angle "Plain guide to PRP, prolotherapy and neural prolotherapy", keywords "prp injections parker co", "prolotherapy aurora co") drew `low-back-pain-causes-and-care`, `elbow-wrist-and-hand-pain`, `radiofrequency-ablation-and-nerve-treatments`, `carpal-tunnel-numbness`, `tennis-elbow`, `lumbar-spinal-stenosis-leg-pain`, `nerve-hydrodissection`. It has no PRP or prolotherapy page.
- site-1 "Front Range Spine Notes" (spine and disc theme) drew `prp-for-knee-osteoarthritis`, `platelet-rich-plasma-injections` and `dextrose-prolotherapy`, which is site-3's theme.

The network-research worker flagged the same thing before planning: "site-2 is the joints site but it drew spinal injections and neck pain".

## Location

Satellite network v2 blueprint, phase `network-plan` (`arch-plan-satellite-network` route `plan`). Sitemap draw in `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts`, called from `.claude/skills/_shared/scripts/site-draws.ts`. Evidence files: `seo/satellite-network/dream-spine-aurora-co-2026-11/site-*/03-ia/` sitemap files.

## Reproduction

1. Configure a network whose info_or_blog / local_qa sites each have a distinct `persona_angle` and `target_keywords` (for example joints, regenerative injections, spine).
2. Run `foundation-init`, `network-research`, then `network-plan`.
3. Compare each site's drawn topic hubs and articles against its persona_angle and keywords.

Frequency: seen on every site with a narrow theme in this network. Other networks were not checked.

## Expected behavior

Each site's topic hubs and articles are drawn from records that fit that site's persona_angle and target_keywords, and sibling sites stay disjoint. An already-planned, never-deployed network (like this one, paused before `content-prep`) can be replanned onto the fitted draw without releasing hosting or re-running research.

## Urgency

The operator chose site names and domains for topical relevance, and the content contradicts them, so every themed network gets off-theme sites. There is no operator-side workaround. The config has no field to pin topics, and a config edit before any update cycle halts `CONFIG_HASH_MISMATCH`. Tearing the network down and re-initing (releasing hosting accounts and re-running research) still gives a random draw. This network is paused before `content-prep` until a fix lands.

## Suspected cause

`generate-sitemap.ts` `seedDigest` (line ~240) seeds each site's PRNG from `persona_id|niche|city|region|seed` only. `jointSelection` (line ~423) shuffles the section pool and the child pool by that PRNG and takes the first section combination whose group-matched children cover the count. No input carries the site's `persona_angle`, `target_keywords` or `working_title`, so topic choice has no affinity to the site's theme. A contributing condition is that the site schema (`site_id`, `site_type`, `working_title`, `persona_angle`, `business_name_override`, `region`, `target_city`, `target_keywords`, `domain`, `client_target_url`, `entity_intake`, `supplied_facts`) offers no per-site topic pin or weight. The draw seed also derives from the config hash (`network-plan.ts` `drawSeedHash`), so changing config only gives a different random draw.

Whose view: both (reporter observation, agent code reading).

Files read: `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (seedDigest, jointSelection), `.claude/skills/_shared/scripts/site-draws.ts` (generateSitemap call, line ~1073), `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (seed hash), `.claude/workspaces/seo/satellite-network/schemas/satellite-network-config.schema.json` (`$defs.site`, `$defs.site_override`). These are consumer copies at `60ad64a08` of the destination source.

Not inspected: how `build-pools.ts` groups page records into topic hubs, and whether the pool holds enough on-theme records per site for a fitted draw. A pool too small to give each site disjoint on-theme hubs would limit any fix.

Related reports: Tamdoma/tamdoma-framework#68 (articles filed under sections round-robin, ignoring topic; a different stage), #462 (local_qa siblings drew the same QA questions; disjointness, not theme fit), #512 and #280 (brand name vs domain alignment; name, not content). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-07 (limit 30), "generate-sitemap draw" (limit 10), plus "topic persona", "topic hub theme", "site theme", "sitemap topics".

## Source: operator 2026-11-11 chart list change

Answering round 1 of in-flight-plan-upgrade (its forks/scope.md), question 3 option 3a: "1a | 2a | 3a |"

The record of what that answer added is in the session's signposts (`forks/signposts.md`, `## Taken`): one chart at the end of the session's order, topic-theme-fit (Tamdoma/tamdoma-framework#583: the planner picks each site's topics without the site's theme). The chart name is A's.

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings

Pointers only, not decided:

- issues/chart/in-flight-plan-upgrade/CHART.md Off route and forks/scope.md: report #583 was split out of that chart as its own destination.

## Source: operator 2026-11-13 full autopilot switch-on

Door pane t3k, 2026-11-13, verbatim, in this order. After A's handoff review for framework-check-review, the operator asked: "why are you not doing this on autopilot?" A answered that the session was attended and proposed: "If you want autopilot, say "autopilot" and name the charts: this one, then directions-duplicate-site, then topic-theme-fit." The operator replied: "yes, go full autopilot."

Scope (A's reading): full autopilot, A answers the signposts and every fork; the session's signposts (issues/chart/form-delivery/forks/signposts.md) were answered by the operator on 2026-11-12 and stay the operator's. Handed list, in this order: framework-check-review, directions-duplicate-site, topic-theme-fit. Consultants unchanged: B, C, D. Approvals stay operator-only.

## Source: operator 2026-11-13T20:29:43Z answers and changed list

Door pane t3k, 2026-11-13T20:29:43Z, verbatim, replying to A's list of unanswered items (N10, N11, C1, N4 form-delivery late item, N5, N9, N7, N8): "yes, run everything you need to. Chart everything you need to. I told Yalepest about the forms, don't worry about it. Find the best solution for the future."
