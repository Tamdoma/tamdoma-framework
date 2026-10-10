# Brief: candidate-binding-check

## What
The composer records, for every section it outputs, a candidate binding: consumer ID, normalized sources, component, the mapping from component props to source content, and the props the approved design shows on that page. One shared function check runs on these bindings at composition finalize for every member page of a family, not on 2-3 samples. This leaf owns the complete common check and its input contract, used at both stages: an independent source inventory built from the writer sources (comments and authoring metadata excluded), the relationships between its units (price to service, step order, link targets, caption to image), resolved N:1 bindings, Props fit and nonblank shown values. agent-content-extraction produces extracted entries and invokes the same contract after extraction. (B)

Required fields follow the approved design: a prop the approved design shows is required on that page, whatever the page type. This replaces the role-wide hero and CTA requirement table.

It consumes from section-content-authority the shared normalizer and stable consumer IDs, which key every binding.

## Why
#140, #155, #157: required fields come from a page-type table that does not match approved designs, and form problems are found only after extraction or build. A check that knows what the design shows can catch blank or broken values at design time, on every page.

## Done-criteria
1. Every custom and template section in composer output carries a candidate binding keyed by its consumer ID, with the shown props learned from the approved source before output.
2. At composition finalize the check runs on every member page of every family. A page where a shown prop would be blank, a prop value does not fit the component Props type, a link, asset or path does not resolve, an inventory unit is unbound, or a source relationship is broken fails with a named finding routed to its producer. (B)
3. A candidate that drops a price/service pair, or binds gallery captions to the wrong images, fails at design time. A candidate whose own mapping accounts for all of its props still fails when the independent inventory holds a unit it does not bind. A self-declared mapping never certifies completeness. (B)
4. A link CTA needs a label and a target. A form CTA needs a submit label and an action, and a fake href on a form CTA fails. (B)
5. A hero without an eyebrow passes when the approved design shows none. An optional prop that the approved design shows and that is blank on one page fails on that page only. (B)
6. The role-wide hero eyebrow and subheadline and cta ctaText and ctaHref requirements, the §G table, finalize coverage Step 4.1 page-type logic and the key-based hero lookup no longer decide required fields. section-contract.js, generate-emdash-block-map.ts and block-map.json give the same required set as the binding for the same page. (B)
7. One real composer run on the fixture family is recorded as spine stage 2 through `launchSkillSession` with `skipPermissions: false`, the trusted consumer `.temp/proof-34b/consumer` and a child model that writes effort (Sonnet 5.5). The recording carries source, revision, date and capture command, and the design-time check stage (5) runs on it in the composition spine (`bun run hooks:selftest`). (A,B)
