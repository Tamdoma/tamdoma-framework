# Intake: claim-gate-scope

## Scope

#554 (claim-binding and review-edit checks block inline credits, so ranked and profile pages keep stacked page-level Source lines) and #559 (the per-page proper-noun allowlist omits the page's own dilutor publishers and region names).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#554
- GitHub: Tamdoma/tamdoma-framework#559
- Operator: door pane t3k (herdr-app session infra), 2026-11-05

## Source: Tamdoma/tamdoma-framework#554

# Satellite ranked and profile pages cannot drop stacked page-level "Source:" lines: the claim-binding check and check-review-edit block inline credits on 23 of 28 pages

Source: Tamdoma/tamdoma-framework#554
URL: https://github.com/Tamdoma/tamdoma-framework/issues/554

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On network apollo-house-nyc-2026-q4 (framework snapshot 5ff37838c650bed1257a1637a94d8adc407ed889), 28 review/comparison/profile pages on sites 5-7 end with stacks of page-level lines like:

```
Source: apollohousenyc.com, 2026-10-16
Source: [Remedy Place Flatiron](https://www.google.com/maps/place/...), 2026-10-16
```

(149 lines in total, up to 9 on one page.) The operator reviewed the built pages and called this repeated content that must not appear anywhere in the network. A content-review re-entry (write-review-copy, handoff `.spec/workspaces/seo/orchestrator/handoffs/2026-11-04-content-review.json`) asked to remove every page-level Source line and credit each figure inline. The worker halted CONFLICT_WITH_SCRIPTS before editing: only 5 of 28 pages could pass both page assembly and the review check without the lines.

Blocking cases it reported:

1. Digits inside names count as sourced numbers. "57" in "Perfect Med Spa 57" matches the dossier's street address (57 W 57th St). On ranked lists the name sits on a numbered list line where links are not allowed. "GLP-1" on a body-contouring page demands a Google link for an unrelated provider.
2. Headings count as claim sentences, so headings like "A 5 from 49 reviewers" or "Reading 355 reviews next to a count of 4" would need a link inside the heading.
3. A website count read on a host that differs from the provider's dossier website (ilovetheupperwestside.com, or `www.mdlongevity.com` vs `mdlongevity.com`) is treated as a Google figure, so every sentence printing it needs a Google link.
4. `check-review-edit.ts` requires each page's sorted link-target list to stay identical. When the figure is already linked inline, deleting the Source line removes one occurrence, and the check fails it as a lost link. A provider printed in two sentences needs a second inline link, which the check also refuses.

## Location

- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` `assertClaimBindings` (shared `Source:` line handling around lines 906-925, number coverage after it).
- `.claude/skills/write-review-copy/scripts/check-review-edit.ts` (satellite body `link_targets`, line ~103).
- Phase content-review, blueprint satellite-network-v2.

## Reproduction

Take a satellite topn_list or profile body whose Google figures are credited by page-level `Source: [Name](gbp-url), date` lines. Remove those lines and move each link inline into the sentence that prints the figure. Run assembly and `check-review-edit.ts check`. Seen on 23 of 28 pages here.

## Expected behavior

A writer can credit every figure inline and drop all page-level Source lines. Digits inside proper names and product terms, and heading text, do not demand bindings. A website count matches its host with or without `www`. The review check allows a removed Source link when the same target stays inline on the page.

## Urgency

The network ships with stacked Source lines on 28 pages, which the operator rejected. Workaround: none inside the framework rules. The operator is deferring this fix until upstream changes.

## Suspected cause

Agent and worker view. `assertClaimBindings` scans every sentence, including heading lines and list lines (only list markers and Source lines are masked), against the full set of dossier numbers. It treats any digit run that equals any dossier value as a printed claim. Credit is either an inline GBP link in the same sentence or a shared page-level Source line, so writers fall back to Source lines. `check-review-edit.ts` then freezes the exact multiset of link targets, which forbids moving a Source link inline when the target already appears in the text.

Files read: content-weaver-contract.ts lines 888-950, check-review-edit.ts lines 1-130. Not inspected: where the dossier number set is built (`dossierNumberSet`), and whether addresses are meant to be part of it.

Related reports: #318 (closed, a proper-noun check rejected "GLP-1, IV", a different check), #504 (closed, fixed satellite templates). Searched Tamdoma/tamdoma-framework, all states, "Source line", "assertClaimBindings", "claim binding heading", "check-review-edit link", limit 6.

## Source: Tamdoma/tamdoma-framework#559

# Satellite writers cannot name the sources a page links to: the per-page proper-noun allowlist omits dilutor publishers and region names ("Cleveland Clinic", "KFF Health News", "Gulf Breeze", "Pensacola Beach")

Source: Tamdoma/tamdoma-framework#559
URL: https://github.com/Tamdoma/tamdoma-framework/issues/559

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

During content-writing for `dr-v-wellness-2026-11` (release 081f484a), write-satellite-batch workers got `unknown_proper_noun` when a body named the publisher of a dilutor that the page's own brief assigns. In r1-b12 (site-5), "KFF Health News" was rejected, and the worker removed it along with ClickOrlando and Endeavor Health. In r1-b10, "Cleveland Clinic" was rejected. In r1-b8 (site-4 home), "Gulf Breeze" was rejected, so the dilutor anchor became "a local city government site". "Florida Panhandle" was also rejected and became "the Panhandle". The site-4 home brief has `proper_noun_allowlist: ["Panhandle Longevity Log","Dr. V Wellness","Navarre"]`, while its `dilutors` include my.clevelandclinic.org and cityofgulfbreeze.us ("Home - City of Gulf Breeze").

## Location

`.claude/skills/write-satellite-content/scripts/prepare-briefs.ts:967`, `content-weaver-contract.ts:1184-1226`, `assemble-page.ts:321-396`.

## Reproduction

Any satellite page whose body names one of its own dilutor publishers, or a regional name of two capitalized words that is outside the city and geo_scope fields. Seen in 3 of 17 batches so far.

## Expected behavior

A page can name the sources it links to and the region it serves.

## Urgency

Medium. Pages link authorities without saying whose they are, and place names are vaguer than they need to be. The workaround is to omit the names.

## Suspected cause

The page allowlist is built from the site allowlist (Google, target city, sourced provider nouns, providers and persona credentials), title entities, city/geo_scope and topic-fact publishers. None of these include the page's dilutor publishers or titles, or the network's region names. `assertKnownProperNouns` rejects any unlisted run of two or more capitalized words.
Whose view: agent.
Files read: prepare-briefs.ts:967, content-weaver-contract.ts:1184-1226, assemble-page.ts:228-396, site-4 home brief.
Not inspected: whether dilutor publishers are deliberately kept unnamed.
Related reports: Tamdoma/tamdoma-framework#319 (closed, allowlist missing provider facts), #318 (closed). Searched "unknown proper noun", "dilutor proper noun allowlist", all states, limit 10.

## Source: operator door pane t3k 2026-11-05

Ok, there's a new set of issues that was just pulled in. Take them, consolidate them. Use slot b (codex), slot c (pi) and slot d (agy) as consultants. Full autopilot mode (autopilot signposts). Make sure to think about these issues from a systems thinking perspective. See if the stock and flow and reinforcing and balancing loops are wrong in their core somewhere, and fix them on a systemic issue without messing up with functionality. See if something's redundant, rather than just stacking more and more code.

## Agent findings

none yet
