# Brief: repeats-move-to-verify

## What

Cross-page repeats move from the website review to content-writing-verify. `content-writing-coverage.md` runs `find-repeated-passages.ts` on the writer manifest; the verify model decides each candidate, records its choice and reason in the verify log, and for each defect writes a `violations` repair telling the writer to cut the passage or fold its fact into a sentence only that page carries, never to reword it, naming the page that keeps it. `lanes/website.md`: the review reads no other page for repeats; on a full run a cross-page repeat is not its defect; on a `--units` run it decides cross-page repeats for the selected pages from `find-repeated-passages.ts --units` evidence and applies the same cut-or-fold rule; within-page repeats stay its defect; it reviews each page whole, sends that page's fixes as Edit calls in one message, and leaves a defect-free page untouched. The recordings whose sessions read this text are re-recorded once: review/website (review and verify), verify/website and the website/rewrite chain, with website-rewrite.test.ts c2, r4 and r5 updated to the new recordings; the plan lists any other recording holding a content-writing-verify or website-lane review session and re-records or states it.

The rewrite chain's planted cross-page sentence is replaced by one at or above the evidence script's floor (the current plant is 8 words). The review/website and verify/website captures run one after another because capture-verify.ts places review/website/after as verify's input (:120); the rewrite chain may run beside them.

## Why

The review made 1,458 edits for 131 pages, 78% of them cross-page repeats found by reading siblings, about $97 on Opus (Tamdoma/tamdoma-framework#729). The writer should fix repeats it creates, from script evidence a model judges.

Blocked-by repeat-evidence-list (this leaf runs its CLI) and reviewed-pages-stay-complete (the re-recorded chain runs skill-completion.ts, so it records after the supersede lands). Blocked-by capture-inputs-stamped (added 2026-11-20, Tamdoma/tamdoma-framework#761): the rewrite capture consumes its committed website inputs, the stamped shared page plan and the rewrite-owned page plan, meta-mapping and wireframes, which get the rewrite case's prep past Steps 4 and 5c.

## Done-criteria

1. On the re-recorded verify/website case, which holds no planted defect, verify runs the evidence script and its log records a choice and reason for each listed candidate, and the case still passes. The reviewing seat reads the choices and reasons on that recording. Unproven by recording: verify's repair for a true cross-page repeat.
2. The re-recorded review/website session reads no page outside the one it is reviewing to look for repeats and sends each page's fixes in one message; the existing review plants pass on it. The reviewing seat reads the session; the plant checks run in the existing suite.
3. On the re-recorded website/rewrite chain, the `--units` review removes the planted cross-page repeat from the selected page using the `--units` evidence, and the rewrite recording's existing checks pass on the new recording.
