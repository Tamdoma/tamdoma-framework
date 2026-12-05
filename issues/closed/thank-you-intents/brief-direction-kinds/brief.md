# Brief: brief-direction-kinds

## What

Thank-you and contact briefs carry no `direction` block, the way `dilutor_choice` briefs already do (`page-brief.ts`). One exported kind set in `.claude/skills/write-satellite-content/scripts/editorial-direction.ts` holds `dilutor_choice`, `thank_you` and `contact`, and every reader uses it: `page-brief.ts`, both loops of `check-editorial-direction.ts` (missing-kind and cross-site collision), and `projectDirectionPages` in `prepare-briefs.ts` (its sitemap seed and its resolution loop). Prep's Editorial direction step asks for no `section_intents` for these kinds. `page-kind-thank_you.md` and `page-kind-contact.md` drop the `direction.section_intents` splice line and the section-plan and precedence sentence. `kit/quickref.md`, `verification-gates.json` and `write-review-copy/subroutines/lanes/satellite.md` say the same in the same diff. Stored entries for these kinds stay schema-valid and are never read.

## Why

#1004: on network `360wellness-houma-la-2026-12` every thank-you brief asked the page to "confirm the message arrived", which `page-kind-thank_you.md` forbids. Contact intents on three of the five sites asked the page to say what happens after sending, which `page-kind-contact.md` forbids in the same words. Prep writes free intents for every page kind, and the brief copies them, so the writer gets a task its own page rule refuses and every review round flags it. Removing the block for the two kinds whose content their rule file already fixes removes the conflict at the producer (signpost 1a).

## Done-criteria

1. Content prep on a network whose sitemaps include thank_you and contact pages, with direction files that hold no thank_you or contact intents, passes the direction gate (`check-editorial-direction.ts` exits 0), and the thank-you and contact briefs carry no `direction` key while every other kind's brief still carries `direction.section_intents`. On the base the gate refuses with `DIRECTION_INVALID` naming the omitted kind (`section_intents/thank_you` or `section_intents/contact`). (A,C)
2. A stored direction file that still holds thank_you and contact intents, including two sites with identical lists for those kinds, passes the gate, and none of those intents reaches a brief.
3. A required fact whose noun every page except the thank-you and contact pages can carry produces no `DIRECTION_UNLANDABLE_FACT`.
4. Prep's Editorial direction step names exactly the kinds in the exported set as taking no intents, and the two page-kind files, `kit/quickref.md`, `verification-gates.json`, the review lane's satellite file and `repair-paragraphs.md` agree with that set. (A,B,C)
