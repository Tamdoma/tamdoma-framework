# Intake: name-coverage

## Scope

A mockup that drops a title or initial from a person's name fails the mockup content check.

Grouping (A): the five reports are four causes. name-coverage (#1070), first-update-scripts (#1074), composition-refs (#1071), variant-rounds (#1072, #1073).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#1070
- Operator: door message 2026-12-16 (switch-on)
- Operator: door message 2026-12-16 (dispatch)

## Source: Tamdoma/tamdoma-framework#1070

# Mockup coverage passes a mockup that drops "Dr." from a name: the cut-off piece is skipped as below the prose floor

Source: Tamdoma/tamdoma-framework#1070
URL: https://github.com/Tamdoma/tamdoma-framework/issues/1070

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Run in memory on main 4b52ec7220 on 2026-12-15, with the real normalizer, sentence splitter and matcher of the mockup coverage check. Writer line:

```
**Dr. Smith:** Registered Nurse in IV therapy
```

Page text holding only `Smith` and the description, with no `Dr.`:

- `dr.` is reported `SKIPPED:BELOW_MIN_PROSE_CHARS`
- `smith: registered nurse in iv therapy` is reported `MATCHED`

Nothing is reported missing, so the dropped title does not fail the check. `John D. Smith` with only `Smith` rendered gives the same result.

Not observed on a real client run.

## Location

`.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/normalizer.ts` (`splitSentences`, `MIN_PROSE_CHARS`) and `scripts/lib/matcher.ts` (`matchSentence`), used by the `mockups-content-verify` phase.

## Reproduction

1. Pass the writer line above through `normalizeText` and `splitSentences`.
2. Pass each piece to `matchSentence` against a page text holding `Smith` and the description only.

Frequency: every time, for a name with a title or a middle initial followed by a space.

## Expected behavior

Not provided.

## Urgency

Low to medium. A mockup can lose a professional title or an initial from a person's name and still pass the content check. Known workaround: none in this check. The later rendered-page check reads whole paragraphs and reports the dropped title.

## Suspected cause

Supported hypothesis, agent's view. `splitSentences` cuts after any `.`, `!` or `?` followed by whitespace, so it cuts a name after `Dr.` or `D.`. The cut piece is shorter than the 12-character floor, so `matchSentence` skips it, and the remaining `smith: ...` pair matches on its own.
Files read: `normalizer.ts`, `matcher.ts`, `writer-extractor.ts`, `coverage-core.ts` (mockup and render).
Not inspected: how often real writer copy holds such a name, and what else the 12-character floor skips.
Related reports: Tamdoma/tamdoma-framework#1066 (open; the label test in the same matcher refuses a label with a period, which gives a false miss; this report is a false pass from the splitter and the floor; #1066 mentions the skipped fragments without following them). Tamdoma/tamdoma-framework#771 (closed; false misses in the rendered-page check). Searched Tamdoma/tamdoma-framework, all states: own reports since 2026-12-13 (limit 30), "MIN_PROSE_CHARS", "splitSentences abbreviation", "mockup coverage dropped title" (limit 8 each).

## Source: operator door message 2026-12-16 (switch-on)

I just pulled 5 issues. Consolidate them and conuslt with slot b (pi gpt 6.3 astra high effort). Full autopilot mode. Less code is always better. Approach it like a systems thinker.

## Source: operator door message 2026-12-16 (dispatch)

When you're done, run akrogon next after each chart handoff.

## Agent findings

