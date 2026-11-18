# Brief: located search, other website types, and final-shape check, slot D

You are slot D on chart `ia-revamp`, fork page-selection. Independent notes; you do not see other slots. You may challenge operator answers with a sourced argument ("you can always challenge me back ... but you must have good arguments").

## Read
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/page-selection.md` (the last Taken entries: operator answers and the E19 correction, verbatim).
- `slots/arch-skill-merged.md` and `slots/arch-skill-rebuttal-{B,C,D}.md` (same folder).
- blepsis `set_geolocation`: `/home/ivan/Work/infra/blepsis/scripts/cdp-core.mjs` and `scripts/blepsis.mjs`; framework connector `/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/subroutines/connectors/browser-automation.md`; global skill `/home/ivan/.claude/skills/chrome-cdp/SKILL.md`; `.claude/workflow/orchestrator.md` Browser Access; `.claude/skills/arch-create-ia/kit/process-national.md` and `process-ecommerce.md` (or whatever the kit names are); `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ecommerce-keywords/forks/keyword-ownership.md`. Outside sources for Google location behavior and keyword practice.

## Operator words (verbatim)
- E10b: "Look at Chrome CDP. It needs to be able to change the position to the actual location where the client is. We can't be searching just for that.We need to move over to that specific location."
- E18: "yes, But keep in mind, we need to create subroutines for other website types that we're building as well. Those will not contain the location. But we need to consult with consultants on what types of keywords those will be targeting"
- E17: "we need the best way to do it for those types of websites."
- E15c: "shared steps, yes. Others in subroutines, whatever is the most elegant way according to the framework"
- Earlier: "ignore blepsis tool completely for now. Just use standard claude-in-chrome." (Haiku test only) and the Haiku pick (E1).
- Standing: technical parts must fit framework patterns, no new mechanisms; slot D gets more weight.

## Part 1. Final-shape check (answer "agree" or name a concrete defect)
F1. E10a: each service's target is the highest-volume term in the office area among terms naming that service; the broad business-type term ("pest control") goes to the homepage / GBP landing page.
F2. E18: single location: menu service pages are "<service> <city>" pages; no second office-city service page; homepage is the GBP landing page.
F3. E19 corrected: every physical location gets a location-service page for every service it offers, volume or not. Multi-location menu service pages are city-neutral hubs linking to each office's version. Town / geo pages (no office there) are built only when research shows the office's pages do not cover that town (E12 test); a town+service page only with E13 evidence. Hidden-address offices go to the locations fork.
F4. E15c: one shared set of steps; type-specific parts (phrase building, location handling) are subroutines selected by the framework's route pattern.

## Part 2. Questions
1. E10b located search: how does the competition-data skill make Google show results as a searcher at the client's office would see them? Compare: (a) `uule` parameter in the search URL (already used, Google's own location parameter), (b) CDP `Emulation.setGeolocationOverride` via blepsis `set_geolocation` (framework connector) in blepsis's own profile, (c) CDP attach to the operator's running Chrome via the chrome-cdp route (chrome://inspect remote debugging), (d) combinations. For each: does Google web search actually use it for organic and map results (cite sources; browser geolocation needs a site permission and Google labels results by "precise location" vs IP), does it fit the framework (connector, hook, Haiku pin, E5/E15d), what it costs and what breaks. Name the smallest free proof that tells us which works. Does this change E1 (Haiku in claude-in-chrome) and E15d (hook exception)?
2. E17/E18 national sites: what keywords do their service/solution/industry pages target (no location), where are searches made from, how does the overlap test and volume apply, which phrases the skill reads. Cite practitioner sources.
3. E17/E18 e-commerce sites: same for category, product and guide pages; reconcile with `ecommerce-keywords` keyword-ownership (a category exists only for a query distinct from its products). Cite practitioner sources.
4. For 2-3: which subroutines the competition-data skill gets per type, following the framework route pattern, and what stays shared.
5. Risks and the smallest check before handoff.

## Rules
- Do not propose bypassing CAPTCHAs or bot detection, including rotating IPs, proxies, VPNs or fingerprint spoofing. Blocked stays blocked. Location override for local search results is in scope; hiding automation is not.
- No paid API calls and no browser calls. Never open any env file other than `.env.example`. Do not read files inside ~/.config/google-chrome.
- Under 900 words, numbered points.

Reading rule: read process text by named section for the step you are answering, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once this session. Name sections, never line ranges.

## Report
1. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/geo-types-D.md`.
2. Then run once: `hc send t1tm "done D: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/geo-types-D.md"`
