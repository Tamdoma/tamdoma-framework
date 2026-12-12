# Intake: checker-false-reds

## Scope

Both reports are checkers failing correct work in framework. #1060: cut the bare lorem branch in deliverable verification. #1058: the proper-noun reader splits list items, quoted list items and table cells into sentences. One issue, one leaf.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1058
- GitHub: Tamdoma/tamdoma-framework#1060
- Operator: door message 2026-12-12 (switch-on)

## Source: Tamdoma/tamdoma-framework#1058

# test-verify proper-noun check reads "Dr. Cavazos. He" as one unknown person in numbered list items, so correct pages fail content-writing-verify

Source: Tamdoma/tamdoma-framework#1058
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1058

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

On a `local-business-website` run, phase `content-writing-verify`, `check-writing-pages.ts` exited 1 with 4 `proper-noun-source` violations on 4 service pages. The copy was correct, and the evidence record lists the doctor as `Dr. Cavazos ("Dr. C")`:

- `service-pages/mens-hormone-health.md` line 71: `person: Dr. Cavazos. He`
- `service-pages/womens-hormone-health.md` line 84: `person: Dr. Cavazos. He`
- `service-pages/migraine-relief-iv-therapy.md` line 67: `person: Dr. Cavazos. He`
- `service-pages/low-t-alternative-therapies.md` line 56: `person: Dr. Cavazos. Testing`

All four lines are numbered list items, for example:

```
1. **Consultation.** You meet with Dr. Cavazos. He asks about your symptoms, health history, lifestyle and goals.
```

Other mentions of "Dr. Cavazos" on the same pages passed.

## Location

`.claude/skills/test-verify/scripts/proper-noun-core.ts` (`TITLE_PATTERN`, `extractCandidatesFromMarkdown`), used by `.claude/skills/test-verify/scripts/check-writing-pages.ts` in `verify/content-writing-coverage`.

## Reproduction

1. Write a page with a numbered or bulleted list item where a title name ends a sentence and another sentence follows: `1. You meet with Dr. Cavazos. He asks about your symptoms.`
2. Make sure the evidence holds `Dr. Cavazos`.
3. Run `bun .claude/skills/test-verify/scripts/check-writing-pages.ts <gate handoff>`.
4. The result is a `proper-noun-source` violation `person: Dr. Cavazos. He`. This happens every time.

## Expected behavior

A name ends at the sentence end. The candidate is `Dr. Cavazos`, which matches the evidence, and the page passes.

## Urgency

Any page that writes "Dr. <Surname>." at a sentence end inside a list item fails the gate and starts a repair round that changes nothing real. The workaround is to reword the sentence ("You meet with Dr. Cavazos, who asks …"), which bends correct copy to the checker.

## Suspected cause

There are two conditions, and both must be present:

1. `paragraph-splitter.ts` `sentencesFor` returns a list item as one sentence (`forceSingle` when `LIST_MARKER_PATTERN = /^([-*]|\d+\.)\s+/` matches). Checked: plain prose `You meet with Dr. Cavazos. He asks…` splits into two sentences and passes. The same text as `1. **Consultation.** …` comes back as one sentence.
2. `TITLE_NAME_TOKEN_PATTERN = "[A-Z][A-Za-z.'-]+"` (`proper-noun-core.ts` line 14) allows `.` inside a name token. So `TITLE_PATTERN` (line 15) takes `Cavazos.` plus the next capitalized word as a second name token (`{1,3}`). `normalizeCandidateSurface` only strips a trailing period, so `Dr. Cavazos. He` never matches the allowlist form `Dr. Cavazos`.

Whose view: agent, confirmed by running `splitParagraphs` on both forms.

Files read: `.claude/skills/test-verify/scripts/proper-noun-core.ts`, `.claude/skills/test-verify/scripts/check-writing-pages.ts`, `.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts`. These are the installed copies in the consumer repo at framework release 7b152ec225829b2ace77756bda0154ef50193d95, not the destination source.

Not inspected: whether other `TITLE_PATTERN` users (`verify-proper-noun-consistency-fixtures.ts`) share the case, and whether bullet `-` items behave the same. Likely yes, given the same pattern.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, with "proper-noun-source", "proper noun sentence", "TITLE_PATTERN", "proper-noun-core", "proper noun evidence prose", "proper noun false positive", "list item sentence" (limit 8 each), plus this account's reports since 2026-12-08.

## Source: Tamdoma/tamdoma-framework#1060

# Deliverable verification fails mockup-prep briefs as placeholder content because their rule "no lorem ipsum" contains the words

Source: Tamdoma/tamdoma-framework#1060
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1060

Origin repo: MDConsultingNY/drc-360-wellness

Unverified intake.

## Observation

On a `local-business-website` run, phase `mockups-prep` (`design-create-mockup`, route `variant-planner`), the skill finished with 5 complete variant briefs and a passing batch fit. The post-run deliverable verification then blocked the phase:

```
Skill design-create-mockup blocked: VERIFICATION_FAILED — file: .../unit-specs/variant-01-brief.md … variant-05-brief.md, field: placeholder
```

The only match in each brief is a hard-requirement line that bans filler text:

```
- **req-3:** All copy comes verbatim from `core-pages/homepage.md`. No paraphrase, no added marketing lines, no lorem ipsum. …
```

The briefs hold no filler text.

## Location

`.claude/hooks/infrastructure/deliverable-verification.ts` `findPlaceholderPattern` (line 232: `if (/lorem ipsum/i.test(content)) return 'Lorem ipsum';`), run on declared outputs after a skill completes.

## Reproduction

1. Run any skill whose declared output contains the phrase "lorem ipsum" in any context, for example a brief rule "no lorem ipsum".
2. The skill completes, and deliverable verification reports `VERIFICATION_FAILED … field: placeholder` for that file.

This happens every time the phrase appears. The variant planner wrote it unprompted in all 5 briefs.

## Expected behavior

Text that bans or mentions filler text is not itself filler, so a complete brief passes verification.

## Urgency

The phase is blocked even though the output is complete. The workaround is to rerun the whole prep with an instruction never to write the words. That cost about 5 minutes and a full prep run here. Any brief, spec or QA file that states a "no lorem ipsum" rule will hit this.

## Suspected cause

`findPlaceholderPattern` treats any case-insensitive occurrence of "lorem ipsum" as unfinished content, with no check for the actual filler sentence ("Lorem ipsum dolor sit amet"). Framework-authored subroutines and prep briefs state "no lorem ipsum" as a rule, so the producer and the check disagree. The `[TODO]` and `[PLACEHOLDER]` patterns are bracketed and unlikely to collide. The bare phrase is not.

Whose view: agent.

Files read: `.claude/hooks/infrastructure/deliverable-verification.ts` (installed copy in the consumer repo at framework release 7b152ec225829b2ace77756bda0154ef50193d95, not the destination source).

Not inspected: which framework subroutines or libraries carry the "no lorem ipsum" wording the planner copied.

Related reports: Tamdoma/tamdoma-framework#12 (closed) is the same phrase blocking a write-time placeholder hook on `/.spec/schema.md`. It is a different hook and code path. Searched all states for "lorem ipsum", "placeholder deliverable-verification", "VERIFICATION_FAILED placeholder" and "findPlaceholderPattern", plus this account's reports since 2026-12-09.

## Source: operator door message 2026-12-12 (switch-on)

Check all the issues that I just pulled but remember where we stopped. Consolidate and discuss with the subagents, please. Full autopilot mode. Run akrogon next after each handoff. For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view. Full autopilot, I'm going to sleep.

## Agent findings

- Reproduced on main eae14ea96b, 2026-12-12 (A, free local run): list, bullet and table lines give `Dr. Cavazos. He`, `Dr. Cavazos. Testing`, `Dr. J. R. Smith. He`, `Austin. Jane Doe, MD`; prose gives none. Details and peer evidence in forks/checker-fixes.md.
- Operator's test note checked: no test covering `proper-noun-core`, `paragraph-splitter`, `check-writing-pages` or `deliverable-verification` was deleted since 2026-12-04 (B, C), and no test covers the lorem branch.
