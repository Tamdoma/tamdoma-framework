# Brief: display-design-rule-owner

## What

Two rule texts for writers of a satellite homepage each get one owner and reach their writers from it.

The display copy rule is prose with no computed value. One file owns it. The context builder includes that file once for the writer that creates home display copy and once for the writer that repairs it. The constant `DISPLAY_COPY_RULE` in `home-display.ts`, which no script reads, is deleted with the test that holds two documents equal to it, and the two word-for-word copies in `targeted/display-copy.md` and `targeted/repair-display.md` are deleted.

The site package rules are a list of sentences built in code: `sitePackageRules` in `_shared/libraries/site-design.ts`. It describes what the package check refuses. It is not what the check runs. The context builder prints that list once for the design writer and the design repair writer. The copies in the designer's subroutines are deleted, and with them the one check that holds each copy equal to the constant (`checkRuleBlock` in `check-design-instructions.ts`). Every other check in that script stays. (A,B) Today the default design route shows the whole list twice. After the change it shows once.

No model session runs in this leaf. It claims that the text arrives once, not what a designer does with it.

## Why

A rule kept as a constant plus copies, with a test that compares them word for word, is the pattern this chart removes: the copies cost a test and an edit in three places for every change, and the test proves that documents match, not that a writer receives the rule. The display create writer is dispatched with no brief, and the repair writer gets its own copy. The design route's double list spends context on every design session.

## Done-criteria

1. The display copy rule exists in one file. The context built for the display create dispatch and the context built for a display repair each hold it once. No constant and no second copy of it remains.
2. The context built for the design route and for the design repair route each holds the site package rule list once, printed from `sitePackageRules`. A sentence changed in that function changes the printed text. Where the list prints a value that the package check also reads from code, the printed value and the check's value come from the same export and move together. No designer subroutine holds a copy of the list. (A,B)
3. Every skill and route that needs neither text gets the same context as before this leaf, byte for byte. The added text is part of what the batch size fit measures.
4. The display check and the site package check accept and refuse the same inputs as before this leaf.
5. Nothing in the repo still compares a document to either rule text word for word. The other instruction checks of `check-design-instructions.ts` (the vendored skill reference, the drawn-constraint rule and override, the network-plan direction rules, `--spec`) accept and refuse what they do today. (A,B)
