# Rebuttal: page-selection, slot C

## Disagreements

1. **Directory handling (differ 1): D's frequency rule deletes real evidence.** Excluding any page appearing for over half the phrases also excludes a strong competitor's general service page ranking legitimately for most phrases. That is merge evidence, not noise. Site-type exclusion by the model, recorded per domain (my position), separates "ranks because directory" from "ranks because one page serves the intent".

2. **Missing from open questions:** who generates and caps the candidate phrase variant list (my Q1 unasked). Every variant costs a read and can manufacture a cluster. Differ 3 (call step) cannot settle until this has an owner.

3. Minor misattribution: "pack factor 24 (C,D)" is not from my notes. I cited Whitespark local organic factor 1 (dedicated service page) and pack led by primary category and proximity.

No disagreement with the rest.

## New evidence (P25, P26, AWR)

I accept the reading, with its limits: 3 phrases, one city, one day, one browser profile is not every searcher. But P25 plus AWR's poisoned-SERP mechanism (ads and pack normal, organic scrambled for automated queries) explain P22, P24's generic answers and the browser mismatch at once. Two consequences follow. First, the recorded repeat-agreement trust check (mine and D's) is worthless for validity: P23 and P24 agreed with each other yet shared only 0-3 of 8 hosts with the browser. Repetition measures consistency, not truth. Second, no DataForSEO organic count so far can merge or demote anything. Until a source passes the browser comparison, only the default page-per-service, the keyword duplicate check and operator exceptions decide. The volume command is unaffected: Ads volume is not a scraped SERP.

**Source the rule should rest on:** a headed real-Chrome SERP read in the main session, opening the same `uule` search URL form as each answer's `check_url`, one browser per batch, queries read sequentially, organic top results saved as an observations JSON the counting script already consumes. This is an existing pattern, not a new mechanism: `_shared/subroutines/connectors/browser-automation.md` (Runtime shape, Control live Chrome) is the sanctioned path, and `arch-discover-providers/subroutines/discovery/search-providers.md` already runs exactly this shape against Google Maps — one headed launch per batch, sequential reads, `{url, observed_at, outcome}` records, and captcha or unusual-traffic halts to the operator instead of guessing. A search-results read swaps Maps for the search page and nothing else. Nothing here bypasses bot detection: a consent wall or CAPTCHA stops the batch for the operator, per that subroutine. This also settles differ 3 toward the main session, since a headed browser on the operator's desktop cannot run inside a forked IA dispatch.

**Smallest proof:** three phrases for one office (one obvious same-intent pair, one distinct service), each read once through the connector and once typed into the operator's normal Chrome as in P25, same sitting. Require at least 6 of 8 shared organic hosts on at least 2 of the 3. Time only, no spend. If it fails, the overlap rule stays parked and IA ships the default page list.
