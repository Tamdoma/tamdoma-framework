# Intake: humanizer-occurrence-count

## Scope

One GitHub report, Tamdoma/tamdoma-framework#595. Added to this session's chart list by the operator on 2026-11-10. Destination and grouping are written by fresh A after its map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#595
- Operator: 2026-11-10 door pane t3k, chart list answer
- Operator: 2026-11-11 door pane t3k, autopilot switch-on and the no-new-issues instruction

## Source: Tamdoma/tamdoma-framework#595

# Humanizer em-dash rule never trips its per-paragraph cap: three em dashes in one paragraph pass

Source: Tamdoma/tamdoma-framework#595
URL: https://github.com/Tamdoma/tamdoma-framework/issues/595

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

The humanizer validator's em-dash rule sets `per_paragraph: 2` and `per_thousand_words: 12`. A local run of `runRules` over one 200-word paragraph holding three em dashes returned pass with no violations.

Seen 2026-11-10 at `d41fd0ce3f` during charting (chart `writer-checker-rule-source`, slot B map section J1). The probe was a pure-function call and wrote no files.

## Location

- `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts`: `runPatternRule`, `matchesForParagraph`
- `.claude/skills/_shared/libraries/humanizer-validator/kit/rules/em-dash.yaml`: `patterns: [—]`, `threshold.per_paragraph: 2`, `threshold.per_thousand_words: 12`
- `.claude/skills/_shared/libraries/humanizer-contract/rules/em-dash.md`: "Count `—` characters used in prose", "Selected cap: `per_thousand_words: 12`, `per_paragraph: 2`"

## Reproduction

1. Load the em-dash adapter.
2. Call `runRules` with one paragraph of about 200 words that contains three `—` characters.
3. The report passes with no em-dash violation.

Reproduced once, deterministic code path.

## Expected behavior

The contract text says em dashes are counted per character, capped at 2 per paragraph and 12 per 1,000 words. Three in one paragraph is over the paragraph cap.

## Urgency

Not provided. No live writer rejection or miss was observed. The website writer's quickref lists only `writer-brief` under Required Libraries, so whether this validator runs on current website copy was not traced.

## Suspected cause

`matchesForParagraph` filters the rule's patterns with `lowerText.includes(pattern)` and emits one match per pattern that is present, not one per occurrence. The em-dash adapter has a single pattern, so a paragraph yields at most one match. `runPatternRule` then compares `matches.length > perParagraphLimit` with a limit of 2, which one match can never exceed. The file density is computed from the same matches, so it counts paragraphs that contain a dash, not dashes.

Contributing condition: `verify-rule-consistency.ts` compares adapter metadata (contract source, severity, pass, thresholds) with the contract, and passed locally. It does not compare counting behaviour.

View: agent.

Files read: `rule-runner.ts` (`runRules`, `runPatternRule`, `matchesForParagraph`), `em-dash.yaml`, `em-dash.md` (threshold and detection lines). All in the framework checkout, which is the destination source.

Not inspected: the other eight rule adapters and whether any shares the single-pattern shape, the callers of `run-validator.ts` in live skills, and the compound-date-range exception in the contract. A case that would disprove this: an upstream step that splits a paragraph per dash before `runRules`.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-11-08 (limit 40), "em-dash humanizer" (limit 8).

## Source: operator 2026-11-10 chart list answer

"1a | 2b | 3a | 4a |"

Answering round 1 of writer-checker-rule-source (its forks/scope.md), question 4 option 4a. The record of what that answer added is in the session's signposts (`forks/signposts.md`, `## Taken`): three charts at the end of the session's order, one per report filed that day, humanizer-occurrence-count (Tamdoma/tamdoma-framework#595) among them. The chart name is A's.

## Source: operator 2026-11-11 autopilot switch-on

"1a | 2a | 3b | From now on, do these on autopilot."

Sent while the door was recording that answer: "Don't pull any new issues, finish these first."

A's reading, not operator words: "these" is the rest of this session's chart list in its recorded order (in-flight-plan-upgrade, unnamed-verify-reds, batch-library-selection, humanizer-occurrence-count, directions-duplicate-site, review-metadata-suffix, framework-check-review, topic-theme-fit). The first three picks answer the replan-contract round of in-flight-plan-upgrade and stay the operator's. Nothing new is imported this session.

## Agent findings


## Source: operator door message 2026-11-24 (changed list, switch-on)

"yeah, so we need to chart all of that" (after A listed: browser-gate-cost site-review-rerecord, humanizer-occurrence-count, seeds #873, #874, #875), then to A's round: "1a | 2a | 3a - you have it in the .env | 4a" (1a full autopilot, 2a four charts, 3a needs row N4 supplied, 4a order). Recorded in issues/chart/satellite-batch-state/forks/signposts.md "Changed list 2026-11-24".
