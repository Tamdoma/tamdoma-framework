# Brief: name-start-checked

## What

The mockup coverage check stops skipping a short sentence piece that is the start of a person's name. A piece under the 12-character floor that ends in a title (Dr, Mr, Mrs, Ms, Prof) or a single initial is checked together with the rest of the name, so "Dr. Smith" rendered as "Smith" is reported missing. `INDEX.md` of the mockup coverage library states the rule.

## Why

Tamdoma/tamdoma-framework#1070. The splitter cuts after "Dr." and after "John D.", the piece is too short to check, and the mockup passes without the title or the initial.

## Done-criteria

1. With the writer line `**Dr. Smith:** Registered Nurse in IV therapy`, the mockup coverage report marks `dr. smith` as missing and gives a fail status to a mockup that shows only `Smith` and the description, also when the page names another doctor such as `Dr. Jones`. On the base revision that mockup has a pass status.
2. With the writer line `**John D. Smith:** Registered Nurse in IV therapy`, a mockup that shows `John Smith` and the description gets a fail status. With `**Dr. John D. Smith:** …`, so does a mockup that shows `John D. Smith` and the description beside another person named `Dr. John D. Jones`. On the base revision both have a pass status.
3. The three writer lines are matched when the mockup shows the full name in a heading and the description in a separate element with other words between them.
4. Short copy that is not a name start keeps its result: a separate `Yes.` before a sentence, and the kept sentence-split, list-paragraphs and short-prose-skipped fixtures, give the same verdicts as on the base revision.
5. The mockup coverage `INDEX.md` describes the rule and its place beside the prose floor.
