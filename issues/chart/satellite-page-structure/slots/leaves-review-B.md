# Slot B leaf review

## body-h1-detector

No disagreement.

## renderer-page-structure

No disagreement.

## writer-page-headings

F1. `brief.md`, done-criterion 5 names `.claude/hooks/tests/client-voice-spine.test.ts`. The contract rules in `shapes.md`, sections "Leaf files" and "Preflight and validation", explicitly refuse a done-criterion naming a test file, including through its command. Keep the observable stage-4 replay result and deletion of the obsolete recording in the criterion. Keep the spine command in `design.md`, where it is already recorded.

## ranked-list-rule

F2. `design.md`, "Leaf architecture", applies the predicate to the heading token's inline `content`, but `audit-core.ts::firstRankedListItem` applies it to rendered `element.text`. These are different inputs. A local markdown-it/DOM probe with `## [Our ranked list](https://example.com)` followed by an ordered list confirms that the audit accepts the heading, while canonicalizing the inline content ends in `example-com` and rejects it. This contradicts `brief.md` criterion 2 and page-structure-rules Taken Q2, which preserves audit acceptance. Specify rendered visible heading text as the predicate input at assembly, and include a formatted or linked heading among the observable agreement cases.

F3. `design.md`, "Leaf architecture", describes a flat token scan stopping at the next h1/h2, which does not reproduce `audit-core.ts::firstRankedListItem`. That function starts at the chosen heading's next DOM sibling, checks sibling h1/h2 boundaries, and accepts an ordered list nested inside another sibling. Local probes confirm both mismatches:

- `- ## Ranked list` followed by a top-level ordered list is rejected by the audit because the nested heading has no next sibling, but the proposed flat scan finds the list.
- `## Ranked list` followed by a blockquote containing `## Other` and an ordered list is accepted by the audit through the blockquote's nested list, but the proposed scan stops at `## Other`.

Specify a token traversal that preserves those DOM sibling and nesting semantics, or settle a different assembly implementation before handoff. Preserve the audit's acceptance and add these nested cases to criterion 2's observable agreement requirements. The current implementation recipe cannot satisfy that criterion.
