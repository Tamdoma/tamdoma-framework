# Chart: review-metadata-suffix

## Destination

The website review lane promises only what its check compares: the frontmatter, the section markers in order, the single `<!-- METADATA -->` delimiter and the approved spans. The promise that the writer's notes after the delimiter stay byte-identical is removed from the lane text. The check is unchanged.

Map result, 2026-11-11 (slots/map-merged.md): report #597 is confirmed. A changed note after the delimiter passes the check. No step reads the notes, no recorded review changed one, and the promise kept false notes in three recorded reviews. The freeze was never a decision: the leaf that built the review protected only the delimiter.

Split: one destination, one issue, one leaf (`review-suffix-promise`), no prerequisite, no input, no grant, free proof.

Route: lifecycle

## Forks taken

- [suffix-promise](forks/suffix-promise.md): 1a the freeze of the notes leaves the lane text and the check stays as it is, 2a the lane says nothing about correcting notes (A's autopilot pick, B agrees, B dissents on the quickref line)

## Open forks

## Fog

## Off route

- Comparing the text after the delimiter in the check (1b). A new refusal for text no step reads. A change to what blocks, the operator's to make, not picked.
- Telling the reviewer to correct notes its edit made false (2b). A new behavior that needs a paid capture.
- The quickref line "`check-review-edit.ts check` proves it" (B's dissent D1, forks/suffix-promise.md). Shared by four lanes. Candidate for framework-check-review with B's wording "Run `check-review-edit.ts check`".
- The `metadata_delimiter` count in `check-review-edit.ts`. `test-verify/scripts/check-writing-pages.ts` `structureIssues` refuses a missing delimiter and a delimiter before the last section marker one phase later. B keeps the count, A sees a duplicate. Removing it changes what blocks. Candidate for framework-check-review (slots/map-merged.md D1).
- Sibling promises with no comparison (slots/map-B.md F8, slots/map-merged.md): G5 meta-mapping titles, G7 and G9 landing and pitch approved exact-wording lines, G10 satellite link targets wider than the dilutor targets, G12 satellite title bytes against the parsed value. Candidates for framework-check-review.
- Moving the notes out of the page file (map-B O7). Far wider than the defect.

## Pending steps

none

## Mode record

- mode 2026-11-11T13:32:45Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/9a3a350d-fad3-445b-b716-c563cd22fcb1.jsonl: on autopilot (operator answers were given for the signposts, A answers every fork after); handed in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit; consultants B t13z fw-slot-b (door-created, codex, gpt-6.1-sol, high); no new intake is imported, operator words in INTAKE.md `## Source: operator 2026-11-11 autopilot switch-on`
- mode 2026-11-11T17:48:06Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/72187d12-c366-4a9a-9ee1-04b611a9e385.jsonl: handover 2026-11-11T17:48:06Z /home/ivan/Work/infra/tamdoma/framework/issues/chart/review-metadata-suffix/door-reset.log: handed humanizer-occurrence-count (parked 2026-11-11: it waits for the operator's reply to its forks/rule-fate.md questions 1 to 4, reply key `1a 2a 3a 4a`, needs row N3 late; the operator's next message in the door resumes it: record the reply verbatim under that fork's Taken, then write the leaf for 1a, 1b or 1c, or record the deferral for 1d), directions-duplicate-site (parked 2026-11-11: it waits for the operator's reply to its forks/duplicate-row.md question 1, reply key `directions 1a`, needs row N4 late; a reply that starts with `directions` belongs to it: record the reply verbatim under that fork's Taken, then write one leaf from the fork's Findings L1 to L6 for 1a, the last-row-wins leaf for 1b, or append Closed and close #596 for 1c), review-metadata-suffix, framework-check-review (candidates recorded for it: issues/chart/unnamed-verify-reds/CHART.md Off route with forks/repairs.md Taken Q1, issues/chart/writer-checker-rule-source/CHART.md Off route, issues/chart/humanizer-occurrence-count/CHART.md Off route with forks/rule-fate.md Findings, the other eight humanizer rules and the validator as a whole, pending the operator's answer to question 2 there, and issues/chart/directions-duplicate-site/CHART.md Off route, the config-side repeat and three shared-script repeat gaps), topic-theme-fit (in-flight-plan-upgrade, unnamed-verify-reds and batch-library-selection were handed off 2026-11-11); consultants B t18v fw-slot-b (door-created, recipe codex, gpt-6.1-sol, high; every turn collected; restart it with an empty context before the next chart's first exchange); signposts issues/chart/framework-systemic-wins/forks/signposts.md; instructions (1) operator 2026-11-10 door pane t3k, verbatim "Also, make sure to respawn slot b agent (codex).", scope: the session keeps a codex slot B; (2) operator 2026-11-10 and 2026-11-11 door pane t3k, verbatim "elid" after each round and once "elid, dumb it down even more.", scope: wording of operator rounds in this session (A's reading: write every round in the simplest words from the first showing); (3) operator 2026-11-11 door pane t3k, verbatim "Don't pull any new issues, finish these first.", scope: this session imports no new intake (also in INTAKE.md `## Source: operator 2026-11-11 autopilot switch-on`); every other operator answer is in the signposts record's Taken and Needs
- mode 2026-11-11T17:49:05Z t3k /home/ivan/.claude/projects/-home-ivan-Work-infra-tamdoma-framework/94fde6b2-3f4d-4b3f-896f-f21e7efe4892.jsonl: continue autopilot (handover 2026-11-11T17:48:06Z)

## Autopilot

- switch-on: INTAKE.md `## Source: operator 2026-11-11 autopilot switch-on`
- consultant: B t19k fw-slot-b (door-created, codex, gpt-6.1-sol, high). Restarted with an empty context before this chart's map, new address t19k. Earlier addresses t13z, t168, t178, t185, t18v. Four exchanges, all collected: map, fork notes, rebuttal, leaf review. No loss.
- signposts: operator — original in issues/chart/framework-systemic-wins/forks/signposts.md
- route: lifecycle
- handed off: review-metadata-suffix/review-suffix-promise, 2026-11-11, phase plan.synthesis, no grant, no input, sources Tamdoma/tamdoma-framework#597. It waits for the operator's watcher, which the door cannot check. `akrogon status` shows no pause.
- recorded only: seed 597 is this chart's source, a full match confirmed by A, and stays open until the leaf completes. Seed 595 names the review check and belongs to humanizer-occurrence-count. Candidates for framework-check-review, all in Off route above: the quickref line "`check-review-edit.ts check` proves it" (B's dissent D1), the `metadata_delimiter` count beside `check-writing-pages.ts` `structureIssues`, and the sibling promises G5, G7, G9, G10, G12.
- friction: A's first design draft copied the fork's Taken from the first mention of that heading, not from the section, so it carried research text as binding. B found it in the leaf review. A's first brief missed the `default` route, which delivers the website lane, and left the other routes unproven. A found it at its own audit and ran the builder for all five routes (forks/suffix-promise.md R5b). The session compacted once inside the chart.
- usage: `chart review-metadata-suffix - operator wait 30.2 min, operator turns 1; A=75929, B=40280 output`, outcome done (USAGE.md).

Handed off 2026-11-11
