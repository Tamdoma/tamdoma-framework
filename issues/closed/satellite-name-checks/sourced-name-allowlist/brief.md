# Brief: sourced-name-allowlist

## What

One shared helper extracts the proper-noun checker's run shape (two or more capitalized tokens), including shorter contiguous forms, from sourced text: each provider fact `claim` of the geography and the ranking label. `buildReviewProperNounAllowlist` adds its output, so prep and verify agree, and assembly also allows the helper's output over the brief's own `provider_context`, so briefs prepared before the change pass without re-prep. Writer text says names in the brief's provider facts and ranking label are allowed.

This leaf consumes criterion-label's ranking parse function (the label for any ranking, stored or derived), which is why it waits for that leaf.

## Why

The review allowlist ignores provider facts, so a sourced physician name fails assembly as `unknown_proper_noun` (#319), and capitalized runs in the ranking basis the methodology note must print (`GLP-1, IV`) fail the same check, so the two checks cannot both pass on plain text (#318). Briefs bake the allowlist at prep, and re-prep is network-wide and queues new create rounds, so a fix that reached only new briefs would leave in-flight networks failing.

## Done-criteria

1. In both proper-noun checkers (content-weaver-contract.ts `assertKnownProperNouns` through `runReviewPageChecks` in verify, and assemble-page.ts `unknownProperNoun` in assembly), a review body naming a person from a sourced provider fact of its geography passes in each of the forms "Dr. Vaidehi Patel, MD", "Dr. Vaidehi Patel" and "Vaidehi Patel" when the fact claim reads "...; physician Dr. Vaidehi Patel, MD".
2. In both checkers, a two-token capitalized name that appears in no fact, label, provider, persona or other allowlist source (for example "Dr. John Smith") still fails `unknown_proper_noun`.
3. A topn_list or comparison body whose methodology note prints, as plain text outside any link, a label containing `GLP-1, IV` passes assembly and content verify.
4. A brief prepared before this change (no label in `provider_context.ranking`, baked `proper_noun_allowlist` without fact names) assembles a body naming a fact person and the label's runs, without re-running prepare-briefs.
5. write-satellite-content/SKILL.md, kit/quickref.md, every page-kind template that limits names to `proper_noun_allowlist`, and the `unknown_proper_noun` and closing allowlist lines of repair-links.md, repair-paragraphs.md and repair-review.md say that names in the brief's provider facts and ranking label are also allowed. (B,C)
