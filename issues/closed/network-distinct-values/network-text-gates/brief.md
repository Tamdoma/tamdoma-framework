# Brief: network-text-gates

## What

The network build and the review-prep step each run the complete cross-site text comparison before they do anything else, and refuse when it finds a repeat or cannot read a required source. The comparison is the collector that leaf `network-text-inventory` delivers. This leaf consumes its list of entries, its comparison and its writable-site rule, and adds no second reader.

A refusal names, for each finding, both sites, the text, the writable site, the source file and field, the owner kind and the blueprint phase to enter for the repair. For a finding on design package text it also writes the design-review request that the design step already consumes.

The design step's network check runs on the same collector in place of its own package sentence comparison. The design package check refuses CSS `content` values that produce words.

## Why

Display text, photo alt text and design packages are written after content verify, so the check at content verify cannot prove the network clean (chart network-distinct-values, forks/text-check.md Findings Q1). A run can enter the blueprint straight at the build, so a check that lives only in an earlier step can be skipped. A network that was built before this rule and is not live would never meet a check that lives only in the build, so review-prep runs it too (forks/closing-pass.md Taken 7b). Words in a package stylesheet's `content` rule would reach the page without passing through any text source the collector reads.

## Done-criteria

1. On a slim network of 10 sites, a build refuses before any build write when one site's page body and another site's late source (home display, photo alt text or design package text) hold the same text. No file under any site's build folder, no ledger entry, no assignment file and no failure receipt changes.
2. The refusal lists each finding with both sites, the text, the writable site, the source file and field, the owner kind and the entry phase: `content-review` for body, meta description, chrome and home display text, `network-homepage-design` for design package text, `network-photo-gate` for alt text.
3. The comparison covers the whole network when the build is given a subset of sites, when the run enters straight at the build, and with `--dev-source`. A missing late source on a site this build was asked to build refuses the build. The same missing source on an unbuilt site outside the subset does not. (A,B)
4. For a finding on design package text on a writable site, the refusal leaves a design-review request under that site that the design step's prep turns into a repair unit. A site whose repair allowance is spent takes today's blocked row. Nothing is written under a read-only site.
5. After one side of a repeat is repaired through its named route, the walk forward repairs nothing on the other side: the design step's prep emits no repair for a request whose repeat is gone, and the next build finds no repeat and builds. (A,B)
6. Review-prep refuses with the same list when the comparison finds a repeat on a network whose build predates this rule, and prepares the review when the comparison is clean.
7. The design step's network check reports, on a writable site, a design package heading of any length and a package sentence, attribute, button text or link text of 4 words or more that repeats another site's text from any source, a heading that equals another site's plan-made page title included, and still reports every repeat between writable sites that the package sentence comparison reported before.
8. The design package check refuses a package whose stylesheet, `<style>` block or style attribute holds a `content` value that can produce words, `attr()` and `var()` included, and accepts glyph strings and `counter()`. (A,B) The build and review-prep refuse a network where a writable site's saved package holds such a value, and name the site, the file and the rule. (A,B)
9. A clean network builds and reaches review exactly as before, and no stored "clean" result is read by either step.
