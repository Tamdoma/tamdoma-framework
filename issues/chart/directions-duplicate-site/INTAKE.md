# Intake: directions-duplicate-site

## Scope

One GitHub report, Tamdoma/tamdoma-framework#596. Added to this session's chart list by the operator on 2026-11-10. Destination and grouping are written by fresh A after its map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#596
- Operator: 2026-11-10 door pane t3k, chart list answer
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: Tamdoma/tamdoma-framework#596

# check-homepage-directions accepts two direction rows for the same site

Source: Tamdoma/tamdoma-framework#596
URL: https://github.com/Tamdoma/tamdoma-framework/issues/596

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

`validateHomepageDirections` returned `valid: true` for a directions array that held two different rows for one configured site, and returned both rows.

Seen 2026-11-10 at `d41fd0ce3f` during charting (chart `writer-checker-rule-source`, slot B map section G4). The probe was a pure-function call with one config site and two direction rows for it, and wrote no files.

## Location

- `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts`: `validateHomepageDirections`
- `.claude/skills/design-satellite-homepage/subroutines/units/network-plan.md`, rule 1: "The array carries exactly one entry per site the config lists, covering every site and no other site."

## Reproduction

1. Build a config with one site.
2. Pass a directions array with two entries for that `site_id`, each with a different non-empty direction and valid kinds, lockup and pinning.
3. The function returns `valid: true` and both entries.

Reproduced once, deterministic code path.

## Expected behavior

The writer rule says exactly one entry per configured site. A second entry for the same site is not accepted.

## Urgency

Not provided. No real directions file with a duplicate row was observed. What a consumer does with two rows for one site was not inspected.

## Suspected cause

The coverage check builds `configIds` and `directionIds` as Sets and reports only unknown and missing ids, so a repeated `site_id` collapses in the Set and is never counted. The later loop processes every entry and appends each to the returned list.

View: agent.

Files read: `check-homepage-directions.ts` (`validateHomepageDirections`, the coverage block and the per-entry loop), `network-plan.md` rule 1. Both in the framework checkout, which is the destination source.

Not inspected: design-prep and the site handoffs that read the validated directions per site, and whether a later map keyed by `site_id` silently keeps the last row. A case that would disprove this as a defect: a caller that rejects duplicate ids before calling the validator.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-08 (limit 40), "homepage directions duplicate" (limit 8).

## Source: operator 2026-11-10 chart list answer

"1a | 2b | 3a | 4a |"

Answering round 1 of writer-checker-rule-source (its forks/scope.md), question 4 option 4a. The record of what that answer added is in the session's signposts (`forks/signposts.md`, `## Taken`): three charts at the end of the session's order, one per report filed that day, directions-duplicate-site (Tamdoma/tamdoma-framework#596) among them. The chart name is A's.

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings

- 2026-11-11, A and B (slots/map-merged.md): the report is confirmed by pure calls at `46f03ccc3a`. Added to it: the first returned row mixes row 1's direction, lockup and pinning with the last row's ideas and arrangements. The one production reader, `design-prep.ts`, keeps the last row per site, so the site gets a coherent, fully checked row. The report's open point ("whether a later map keyed by `site_id` silently keeps the last row") is answered yes. No caller rejects a repeat first. No real file with a repeat was found on this machine.

## Source: operator 2026-11-13 full autopilot switch-on

Door pane t3k, 2026-11-13, verbatim, in this order. After A's handoff review for framework-check-review, the operator asked: "why are you not doing this on autopilot?" A answered that the session was attended and proposed: "If you want autopilot, say "autopilot" and name the charts: this one, then directions-duplicate-site, then topic-theme-fit." The operator replied: "yes, go full autopilot."

Scope (A's reading): full autopilot, A answers the signposts and every fork; the session's signposts (issues/chart/form-delivery/forks/signposts.md) were answered by the operator on 2026-11-12 and stay the operator's. Handed list, in this order: framework-check-review, directions-duplicate-site, topic-theme-fit. Consultants unchanged: B, C, D. Approvals stay operator-only.
