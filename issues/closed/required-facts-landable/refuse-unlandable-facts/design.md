# Design: refuse-unlandable-facts

## Binding decisions, verbatim

### Required facts that pages cannot carry (#876) (/home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/required-facts-landable.md)

Question:

1. Should prep refuse a required fact whose proper nouns no page may carry, or should those names become allowed on the pages?
   - 1a (recommended) `check-editorial-direction.ts` runs `unknownProperNoun` on each `required_facts` entry against the site-wide allowlist (site list plus `siteRegionNames`), built by one extracted `buildSiteProperNounAllowlist` that replaces the duplicated ternary in `prepare-briefs.ts`, `verify-network.ts` and `home-display.ts`. prep.md states the rule.
   - 1b Feed the facts' capitalized runs into each page allowlist inside `pageBrief`.
   - 1c Refuse in `pageBrief` (after the gate). 1d Drop `required_facts`.

Taken:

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

Signposts carried (A's picks under full autopilot, /home/ivan/Work/infra/tamdoma/framework/issues/chart/satellite-content-lane/forks/signposts.md `## Taken`): 1a one home per fact, one executable contract every side imports, a test only as a done-criterion's proof, new walks only with no migration code; 3a fix the earliest point and delete what it makes redundant; 4a fix once at the shared layer; 5a a fact a script computes lives where only the script writes it; 6a deterministic test at the real boundary over fixtures and recorded output. Operator words 2026-11-25: "Most elegant simple solutions always lean towards reducing the redundancy by removing redundant code and testing that everything works after. Only if new functionality is absolutely needed, add on to it. Stick to the core principles. Simplicity, clarity, elegance. Function over form. No flaky tests."

Standing design: /home/ivan/.akrogon/releases/4325f9ce566c5d8588f84b7a214422e1dffe62a0/skills/chart-issues/assets/standing-design.md. Here: no live or paid call; fixture networks under the existing write-satellite-content test fixtures drive the real check script; the prep agent's rewrite of a refused fact is a model choice and is not tested, only the refusal and the passing cases are; no new test machinery.

## Leaf architecture

Owned surfaces:
- `.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts`: reads each site's `required_facts`; builds the allowlist of every page `prepare-briefs.ts` writes a direction-carrying brief for (sitemap pages plus live pending `new_article` slugs, `planned_slug ?? idea.slug`, excluding `dilutor_choice`) with `buildPageProperNounAllowlist` from the same inputs `page-brief.ts` `pageBrief` uses (site list from `buildSiteProperNounAllowlist`, `siteRegionNames`, page title and dilutor runs, topic-fact publishers, `00-network/citations.json` via `readPlanCitations`, `<site>/04-content/dilutors.json` via `loadDilutors`), and refuses a fact when any page's allowlist misses a noun `unknownProperNoun` finds in it. Error code: the plan names it beside `DIRECTION_INVALID` and `DIRECTION_MISSING`.
- `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` (or the plan's chosen shared home): `buildSiteProperNounAllowlist(site inputs)` holding today's `geography === null ? [client, city, author] : buildReviewProperNounAllowlist(...)`.
- `prepare-briefs.ts`, `verify-network.ts`, `home-display.ts`: import it; the local ternaries are deleted.
- `subroutines/phases/prep.md` § Editorial direction: the rule text.

Consumers relying on unchanged state: `page-brief.ts` `pageBrief`, `assemble-page.ts`, `verify-network.ts` `checkPage` keep their page allowlists as today (#559 four-caller parity).

Open for the plan: how the check loads those inputs (providers.json, persona, sitemap, topic facts, citations, dilutors), and whether a helper that `prepare-briefs.ts` already uses to assemble page inputs can be called without writing briefs.

Exclusions: presence of a required fact at verify (C Q1) and single-token names (C Q2) stay off route; no migration of existing direction files (signpost 1a, new walks only).
