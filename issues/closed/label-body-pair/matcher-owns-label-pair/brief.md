# Brief: matcher-owns-label-pair

## What

The split "Label: body" rule moves into the shared matcher: `matchSentence` in `.claude/skills/_shared/libraries/mockup-paragraph-coverage/scripts/lib/matcher.ts` derives the label and body from `sentence.normalized` (exactly one `: `, label of 80 characters or fewer with no `.`, `!` or `?`) and matches when both render. The `pair` field of `WriterSentence` (`types.ts`) and `labelBodyPair` plus its two `pair` spreads in `render-paragraph-coverage/scripts/lib/data-extractor.ts` are deleted. `mockup-paragraph-coverage/INDEX.md` states the rule.

## Why

The mockup content gate failed three homepage variants because writer list items written `Label: body` were rendered as a heading plus a paragraph; the render census already accepts that split, but only it sets `pair`, so the mockup check never used the fallback (Tamdoma/tamdoma-framework#912). One rule in the one function both gates call removes the gap and a producer-side copy.

## Done-criteria

1. Mockup content coverage, run through `mockup-paragraph-coverage`'s `run-coverage.ts` CLI on a fixture, reports MATCHED for a writer item `- Label: body text` whose mockup renders the label and the body in separate elements with other text between them, and for the same item written `- **Label:** body text`; on the base both report MISSING. The fixture label appears nowhere else on the page. Shown red on the base, green after.
2. The same writer item reports MISSING when the mockup renders the label but not the body.
3. The render census fixture suite (`render-paragraph-coverage/scripts/verify-fixtures.ts`) passes with its fixtures unchanged, and the split rule has one definition, in `matcher.ts`.
