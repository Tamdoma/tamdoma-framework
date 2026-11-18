# Brief: cheapest combination and profile seeding, slot C

You are slot C on chart `ia-revamp`, fork page-selection. Independent notes; you do not see other slots.

## Read
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/combo-measurements.md` (new).
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/browser-read-merged.md` (the last exchange, merged).
- blepsis source at `/home/ivan/Work/infra/blepsis` (scripts/cdp-core.mjs, scripts/blepsis.mjs, README.md) and framework source under `/home/ivan/Work/infra/tamdoma/framework/.claude/` and `integrations/` as needed, plus outside sources.

## Operator words (verbatim)
- "There are two problems. First, the Blepsys browser uses its own profile, but I need you to modify it and seed it so that it can actually use my existing profiles, which are already filled out and are not gonna trigger Google. This has to be a variable. That means that one of when one of my colleagues wants to use it, they have to point to the actual profile so that that profile can be used. Also, look at where data for SEO is still useful. For example, if it would be better to send the data over to Data for SEO, like the website URLs, so Haiku doesn't scrape them directly. Consult with the consultants to find the best combination so that we can lower the costs down and still keep data for SEO usefulness."
- Earlier: "The smaller Haiku model only needs to extract the data. It should not do the analysis. The actual classification will be done by a smarter model." / "We should only look at the top pages that are actual competitors to the client." / "also measure and compare time, this is extremely important."
- "I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms." / "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns."
- "Slot D is the most creative model, so put a little bit more weight into its decisions."

## Questions
1. Combination: for each data need (located SERP lists, competitor marking, competitor page content, search volume, GBP facts), which source and which model, and why. Give time and cost per client (12 phrases, one office) from the measurements, and say what Haiku still does, if anything.
2. Profile seeding in blepsis: how a user points blepsis at their own Chrome profile through a variable. Cover: Chrome's rule on remote debugging with the default user-data-dir (cite the source), the profile lock while that Chrome runs, what is copied and what must never be copied (passwords, payment data), when to re-seed, cookie decryption on Linux, macOS and Windows, and colleagues on other machines. Name the existing blepsis pattern each part follows.
3. Risks of running automated Google searches in a profile signed in to a Google account, and the stop rules.
4. Smallest proof for the seeded profile and for the combination.

## Rules
- Do not propose bypassing CAPTCHAs or bot detection, including rotating IPs, proxies, VPNs or fingerprint spoofing. Blocked stays blocked.
- Make no paid API calls and no browser calls. Never open any env file other than `.env.example`. Do not read files inside ~/.config/google-chrome.
- Keep it under 700 words. Number your points so they can be cited.

Reading rule: read process text by named section for the step you are answering, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once this session. Changed or compacted content stays readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Report
1. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/combo-C.md`.
2. Then run once: `hc send t1tm "done C: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/combo-C.md"`
