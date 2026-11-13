# Brief: keyword-duplicates

## What

`arch-create-ia` refuses to report done, on each of its routes (`default`, `ecommerce`, `national-brand`, `targeted`), when two distinct routes in the written IA hold the same primary keyword after normalization, naming both routes and the shared phrase. Normalization: decode the HTML entities `&amp; &lt; &gt; &quot; &#39;` and numeric character references, Unicode NFC, lowercase, strip surrounding quotes, trim and collapse whitespace; a cell that is empty or `-` claims nothing (the contracts rule from keyword-intent says a noindex page carries `-`). A cell is split on " / " and each part is compared against every part of every other route. No diacritic folding, stemming, plural folding or page-type word list: intent overlap stays with the producer's instructions. The check reads rows through the existing IA row parser (`parseIaRows` in `.claude/skills/write-content/scripts/map-unit-types.ts`), extended to return the keyword cell, and accepts that parser's row set; no second IA parser.

Consumes from keyword-intent (blocked-by): the contracts rule and the changed ECOM-6 and SAB-6 text, so no step still prescribes a collision this check refuses, and `kit/process-ecommerce.md` is changed by one leaf only.

## Why

Report Tamdoma/tamdoma-framework#603: on Flexadur three category/product pairs held the identical keyword ("garage floor tiles", "podloga protiv umora", "gumeni pod za štalu") and every check passed. The IA writer is an agent and cannot guarantee a cross-row property, and the collision reached production silently (signposts 4a).

## Done-criteria

1. The check exits non-zero naming both routes and the phrase on an IA whose category and product rows hold "Podloga protiv umora" and "podloga  protiv umora"; on cells "garažni pod / garage floor tiles" and "garažne podne ploče / garage floor tiles" (naming "garage floor tiles"); on cells differing only by "&amp;" vs "&"; on a composed vs decomposed "garažni"; and on a quoted vs unquoted phrase.
2. The check passes on an IA where one row holds "garažni pod" and another "garazni pod", one holds "pod za garažu" and another "pod za garažu vodič", FUNCTIONAL rows hold `-`, and a second table repeats routes already in the tree with the same keywords.
3. The route text of `arch-create-ia/SKILL.md` and `subroutines/targeted/apply-change.md` tells the agent, on every route, to run the check on the written IA and, on a non-zero exit, to fix the keyword and run it again before reporting done.
4. `map-unit-types.ts` output for the committed spine e-commerce IA fixture is unchanged by the parser extension.
5. The check's own tests run under the repository's existing hooks selftest command with no new package script.
