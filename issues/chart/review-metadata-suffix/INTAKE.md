# Intake: review-metadata-suffix

## Scope

One GitHub report, Tamdoma/tamdoma-framework#597. Added to this session's chart list by the operator on 2026-11-10. Destination and grouping are written by fresh A after its map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#597
- Operator: 2026-11-10 door pane t3k, chart list answer
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: Tamdoma/tamdoma-framework#597

# check-review-edit does not compare the text after the METADATA delimiter that the website review lane says stays byte-identical

Source: Tamdoma/tamdoma-framework#597
URL: https://github.com/Tamdoma/tamdoma-framework/issues/597

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

In a website review edit, a value under Handoff Notes after the `<!-- METADATA -->` delimiter was changed and `compareLane` returned no findings.

Seen 2026-11-10 at `d41fd0ce3f` during charting (chart `writer-checker-rule-source`, slot B map section W4). The probe ran in a temp folder outside the checkout, which was deleted afterwards.

## Location

- `.claude/skills/write-review-copy/scripts/check-review-edit.ts`: `websitePage`, `comparePage`, `compareLane`
- `.claude/skills/write-review-copy/subroutines/lanes/website.md`, `## Process` step 3: "Keep byte-identical: ... the single `<!-- METADATA -->` delimiter and everything the brief places after it"

## Reproduction

1. Take a website page with one `<!-- METADATA -->` delimiter and text after it.
2. Produce a reviewed copy that changes only a value after the delimiter.
3. Run the lane comparison. It returns an empty findings list.

Reproduced once, deterministic code path.

## Expected behavior

Not provided. The lane text promises the suffix stays byte-identical. Whether the check should enforce that or the promise should be narrowed is undecided.

## Urgency

Not provided. No harmful edit in a real review was observed.

## Suspected cause

`websitePage` records `metadata_delimiters` as a count of delimiter lines and no copy of the text after the delimiter. `comparePage` reports `metadata_delimiter` only when that count is not 1, so a changed suffix has nothing to be compared against.

View: agent.

Files read: `check-review-edit.ts` (the `WebsitePage` type, `websitePage`, the `metadata_delimiter` finding), `website.md` Process step 3. Both in the framework checkout, which is the destination source.

Not inspected: downstream readers of the text after the delimiter and whether any later gate hashes it. A case that would disprove this as a gap: another check in the review phase that compares the suffix.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-08 (limit 40), "check-review-edit metadata" (limit 8).

## Source: operator 2026-11-10 chart list answer

"1a | 2b | 3a | 4a |"

Answering round 1 of writer-checker-rule-source (its forks/scope.md), question 4 option 4a. The record of what that answer added is in the session's signposts (`forks/signposts.md`, `## Taken`): three charts at the end of the session's order, one per report filed that day, review-metadata-suffix (Tamdoma/tamdoma-framework#597) among them. The chart name is A's.

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings

- 2026-11-11, slots A and B: the report holds. `check-review-edit.ts` counts the delimiter line and compares no text after it (forks/suffix-promise.md R1).
- The text after the delimiter is the writer's `## Handoff Notes`. No later step reads it (R2). The freeze appears only in `lanes/website.md` Process step 3 and was never a decision (R4). It kept false notes in three recorded reviews (R3).
- Outcome: the promise is removed from the lane text and the check stays as it is. Leaf issues/open/review-metadata-suffix/review-suffix-promise.
