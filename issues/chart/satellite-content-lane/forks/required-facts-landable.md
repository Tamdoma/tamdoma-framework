# Required facts that pages cannot carry (#876)

## Question

1. Should prep refuse a required fact whose proper nouns no page may carry, or should those names become allowed on the pages?
   - 1a (recommended) `check-editorial-direction.ts` runs `unknownProperNoun` on each `required_facts` entry against the site-wide allowlist (site list plus `siteRegionNames`), built by one extracted `buildSiteProperNounAllowlist` that replaces the duplicated ternary in `prepare-briefs.ts`, `verify-network.ts` and `home-display.ts`. prep.md states the rule.
   - 1b Feed the facts' capitalized runs into each page allowlist inside `pageBrief`.
   - 1c Refuse in `pageBrief` (after the gate). 1d Drop `required_facts`.

### Carries

- Signposts (A's picks, forks/signposts.md `## Taken`): 1a one home per fact, one executable contract, new walks only; 3a fix the earliest point and delete what it makes redundant; 4a fix once at the shared layer; 5a script-computed facts where only the script writes; 6a deterministic test at the real boundary.
- Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it."
- Related closed: #319 (`sourcedProperNouns`), #559 (`buildPageProperNounAllowlist`, four-caller parity).

## Findings

Map sources: slots/map-A.md, map-B.md, map-C.md, merged slots/map-merged.md, rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md. All read at main bc8ea67550, 2026-11-25.

Research (tier better-than-training, inspected code this repository, 2026-11-25):
- prep.md § Editorial direction: required facts are "stated where relevant", so the report's "every page must carry" is refuted; the defect is a fact landable on few or no pages (A,C).
- `check-editorial-direction.ts` never reads `required_facts`; it runs before `prepare-briefs.ts`, the earliest script point (A,B,C).
- `page-brief.ts` copies `required_facts` into every brief; `buildPageProperNounAllowlist` (`content-weaver-contract.ts`) builds the page list; `unknownProperNoun` flags runs of 2+ capitalized tokens only (A,B,C).
- The site allowlist ternary `geography === null ? [client, city, author] : buildReviewProperNounAllowlist(...)` appears in `prepare-briefs.ts`, `verify-network.ts` and `home-display.ts` (A,B).
- `siteRegionNames` (`workspaces/seo/satellite-network/lib/pool-paths.ts`) returns the region plus network `config.geography.service_area` (C rebuttal R3). `satellite-network-config.json` is a prep input (`network_config_path` in prep.md inputs), not a file prep writes (A, checked 2026-11-25).
- 1b undoes #319 and #559 and breaks four-caller parity: assemble-page, verify-network and home-display rebuild the allowlist without the direction file (B rebuttal).
- The places in the report (North Fulton, Mountain Park, Chattahoochee Nature Center) have no source in any input (A).
- Open, recorded only: presence of a required fact at verify is unchecked (C Q1); single-token names are never checked (C Q2).

## Taken

A's pick under full autopilot (operator words 2026-11-25 "autopilot signposts"), not operator words: 1a.

- Reason: the allowlist is the only home of names a page may carry; refusing at the direction check stops the bad fact before any brief or batch exists (signposts 3a, 1a). The extracted site-allowlist builder removes three copies (4a, operator words). Rejected: 1b, launders unsourced names site-wide and breaks four-caller parity; 1c, same refusal one step later; 1d, loses operator scope facts.
- C's condition (rebuttal R3): the prep agent may not write `service_area`, so the refusal makes the agent narrow the fact to allowed names. The refusal line names the noun, the site and the fact, and says a real service-area region is added by the operator to `geography.service_area` in the network config. No dissent stands: C withdrew 1b.

Binding mechanisms carried into the leaf:
- `check-editorial-direction.ts` prints one refusal line per unlandable noun (`DIRECTION_INVALID`-style, naming site, fact index and noun) and exits non-zero, so the `editorial-direction-complete` gate refuses.
- One `buildSiteProperNounAllowlist` in `content-weaver-contract.ts` (or its current home) is imported by `prepare-briefs.ts`, `verify-network.ts`, `home-display.ts` and the check; the three ternaries are deleted.
- prep.md § Editorial direction states that a required fact names only the site's allowed names.

Correction 2026-11-25 (A's, after slots/final-shape-C.md D1 and slots/final-shape-B.md D4): the check is existential per page, not site-wide. A required fact passes when at least one planned page's allowlist, built by the same `buildPageProperNounAllowlist` from that page's inputs (site list, regions from `siteRegionNames`, title and dilutor runs, topic-fact publishers), covers every proper noun in it; otherwise it refuses. This keeps the designed "fact naming its publisher" shape (kit/quickref.md § Writing brief) and includes `service_area` regions, so the operator's region edit takes effect. The extracted `buildSiteProperNounAllowlist` still replaces the three ternaries and feeds the page builder.

Correction 2026-11-25 (A's re-pick, after slots/leaves-review-B.md R1-facts and R2-facts; supersedes the existential test above): the check is universal per page. `page-brief.ts` copies every required fact into every brief, and the report's expected behavior is "A required fact every page must carry is landable on every page of that site, or prep refuses it". So a required fact passes only when every planned page's allowlist, built by the same `buildPageProperNounAllowlist` from that page's inputs (site list, `siteRegionNames`, title and dilutor runs, topic-fact publishers, network citations, the site's dilutors), covers every proper noun in it. On #876's site-2, "North Fulton" was on 2 of 49 page allowlists, so the fact refuses. A fact tied to one publisher belongs in the per-page topic facts (`brief.topic_facts`), not in `required_facts` (B). Standing dissent (C, slots/final-shape-C.md D1): an existential test keeps a required fact naming a publisher.

Correction 2026-11-25 (A's, after slots/facts-final-check-C.md D1-facts and slots/facts-final-check-B.md; both accept the universal re-pick): the checked page set is the set `prepare-briefs.ts` writes direction-carrying briefs for, sitemap pages plus live pending `new_article` slugs (`planned_slug ?? idea.slug`), excluding `dilutor_choice`; prep.md says "every page".
