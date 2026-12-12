# Brief: checkers-pass-correct-pages

## What

Two checkers stop failing correct work.

1. Deliverable verification (`.claude/hooks/infrastructure/deliverable-verification.ts` `findPlaceholderPattern`) no longer fails a declared output for containing the words "lorem ipsum". The bare `/lorem ipsum/i` branch is deleted. In the same commit, `.claude/workflow/orchestrator/verification.md` step 5 drops its lorem clause and names the `[Your X]` check as an unsubstituted `[Your …]` slot (not followed by `(`), matching the code.
2. The proper-noun reader (`.claude/skills/_shared/libraries/humanizer-validator/scripts/lib/paragraph-splitter.ts` `splitParagraphs`) gives list items, blockquoted list items and table cells (header rows included) real sentences, split from the text with markdown emphasis markers removed, so a titled name that ends a sentence (`Dr. Cavazos.`) never joins the next sentence's first word and a bold or italic titled name stays whole. The proper-noun gate stays blocking and its name patterns in `proper-noun-core.ts` are not changed.

## Why

Tamdoma/tamdoma-framework#1060: five complete `design-create-mockup` variant briefs were blocked because their rule line said "no lorem ipsum"; the fix cost a full prep rerun. Tamdoma/tamdoma-framework#1058: four correct DRC 360 service pages failed `content-writing-verify` with `person: Dr. Cavazos. He` from numbered list items, and the only workaround bent correct copy to the checker.

## Done-criteria

Each page line below sits in its own block, with a blank line before and after it; a table is a full table (header row, separator row, content row).

1. `runDeliverableVerification` on a declared output whose only "lorem" text is the #1060 line `- **req-3:** All copy comes verbatim from \`core-pages/homepage.md\`. No paraphrase, no added marketing lines, no lorem ipsum.` passes its placeholder check (red on the base, green after); an output holding `[TODO]`, `[PLACEHOLDER]` or `[Your Company]` still fails it.
2. `check-writing-pages.ts` (through `checkWritingPages` or the CLI) on a page holding these lines, with evidence that holds `Dr. Cavazos` and `Jane Roe, MD`, reports no `proper-noun-source` violation for them (red on the base, green after): `1. **Consultation.** You meet with Dr. Cavazos. He asks about your symptoms.`; `- Ask About Results. Jane Roe, MD reviews each plan.`; `1. Trained at Tampa General. Summit Health Clinic is open daily.`; `> 1. You meet with Dr. Cavazos. He asks about your symptoms.`; a table whose content row cell reads `You meet with Dr. Cavazos. He asks about your symptoms.`; and, with evidence holding `Dr. Maya Stone, DDS`, `- **Dr. Maya Stone, DDS:** checks every patient.` (passes on the base and still passes)
3. The same check, with evidence that lacks Dr. Maria Lopez, still fails with a `proper-noun-source` violation whose candidate is exactly `person: Dr. Maria Lopez` for each of: `- You meet with Dr. Maria Lopez. She asks.` (the base reports `person: Dr. Maria Lopez. She`); `- **Dr. Maria Lopez** leads care.`; `- *Dr. Maria Lopez* leads care.`; a table cell `**Dr. Maria Lopez**`; and a table header cell `Dr. Maria Lopez`.
