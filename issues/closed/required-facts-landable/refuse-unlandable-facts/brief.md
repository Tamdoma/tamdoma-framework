# Brief: refuse-unlandable-facts

## What

`check-editorial-direction.ts` refuses a site's `required_facts` entry unless every planned page of that site may carry every proper noun in it (each brief receives every required fact), so the `editorial-direction-complete` gate stops before any brief or batch exists. A page may carry a noun when that page's allowlist, built by the same `buildPageProperNounAllowlist` and `unknownProperNoun` the assembler uses, holds it. The refusal names the site, the fact and the noun, and says a real service-area region is added by the operator to `geography.service_area` in the network config. One extracted `buildSiteProperNounAllowlist` replaces the duplicated site-allowlist ternary in `prepare-briefs.ts`, `verify-network.ts` and `home-display.ts`, and the check uses it too. prep.md § Editorial direction states the rule.

## Why

Tamdoma/tamdoma-framework#876: prep wrote a required fact naming North Fulton, Mountain Park and the Chattahoochee Nature Center, which were on the allowlist of 2 of 49 site-2 pages at most (and on none for sites 5 and 8), so the assembler refused the sentence on most pages and nothing caught it before the batches. The report's expected behavior: a required fact every page must carry is landable on every page of that site, or prep refuses it. Refusing at the direction check is the earliest point, and the allowlist stays the only home of names a page may carry.

## Done-criteria

1. On a fixture network, a site whose `required_facts` holds a fact naming a two-word place that only some planned pages' allowlists hold (the #876 site-2 shape) makes `check-editorial-direction.ts` exit non-zero with a line naming the site, the fact and the noun, and so does a place every sitemap page holds but a pending `new_article` page's allowlist lacks, and a place no page holds; the same network with that fact removed exits 0. Proof: own test (red before the change, green after).
2. A required fact naming only the site's client, target city or a region listed in the network config's `geography.service_area` passes the check. Proof: own test over the same fixture.
3. `prepare-briefs.ts`, `verify-network.ts` and `home-display.ts` build the site allowlist through one shared `buildSiteProperNounAllowlist`, the three local ternaries are gone, and their existing allowlist behavior is unchanged. Proof: the existing write-satellite-content tests for those scripts pass.
4. prep.md § Editorial direction says a required fact names only proper nouns every page of that site may carry, and that a missing real region is the operator's `service_area` edit. Proof: the reviewing seat reads the text.
