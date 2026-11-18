# Final-shape check: business-facts, slot C

Defects only.

1. **C2 misreads a lean as settled.** The operator wrote "I'm leaning towards recommendation A, but I would also like to see the SERP comparisons" and asked for consultant input. C2 hardens one part of A (services file = operator exceptions only) into the final shape before that evidence (the page-selection exchange) lands. "Final content waits on page-selection" covers the schema, not the exceptions-only decision. Mark C2 provisional on page-selection Taken, or drop it here.

2. **C4 leaves the merged-topic case and the label's home unspecified.** Organically inserted can mean the topic sits inside a differently named SERP section with no heading of its own. Then no anchor exists for "the up-link still targets that section", and page-plan Taken covers only the dropped case (parent page, no fragment). C4 must say what a merged topic gets. It also never says whether the page-plan lock still stores the exact record string (checkable against the record) while only the rendered heading is free. An implementer must guess which layer lost the fixed label.

3. **C1's fix-and-re-read loop has no order or write path.** Item 6: the saved list mirrors the profile. C1: warn at confirmation, client fixes, office re-read. With item 3's create-only lane, an implementer cannot tell whether a nonsense category blocks the first save or is saved then replaced, and if replaced, what edits the created YAML after the project leaves `info-gathering`. State the order and the update writer.

No defect in C3, C5.
