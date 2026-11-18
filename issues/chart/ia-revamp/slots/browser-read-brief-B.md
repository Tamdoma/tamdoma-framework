# Brief: browser-read process design, slot B

You are slot B on chart `ia-revamp`, fork page-selection. Independent notes; you do not see other slots.

## Read
- `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/browser-read-measurements.md` (all measurements, new to you).
- Carries in `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/forks/page-selection.md`, section "Carries".
- Framework source under `/home/ivan/Work/infra/tamdoma/framework/.claude/` as needed, and outside sources.

## Operator words (verbatim)
- "consult with consultants about the process, figure out the best, most cost-efficient way to do it. Elegant solutions that won't block the person's IP while doing what it needs. DataForSEO obviously doesn't work for this."
- "If this works out, this will be a subroutine as a part of the entire process and one of the skills. So basically, we will replace data for SEO with real browsing with the cheapest model to get objective data, and then the smarter classifier will do the actual analysis."
- "The smaller Haiku model only needs to extract the data. It should not do the analysis. The actual classification will be done by a smarter model."
- "The rule should be not to use those big websites as reference points anyway. ... We should only look at the top pages that are actual competitors to the client."
- "also measure and compare time, this is extremely important."
- "ignore blepsis tool completely for now. Just use standard claude-in-chrome." (said during the test)
- "I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms." / "When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns."
- "Slot D is the most creative model, so put a little bit more weight into its decisions."

## Questions
1. Process: the stages, which model does each, where the competitor filter sits, and how extracted data reaches a file. Retyping tool output is most of the measured time and tokens: name the cheapest way to remove it inside framework patterns. Estimate time and cost per client (12 phrases) for your design from the measurements.
2. Keeping the operator's IP in good standing with Google and with competitor sites: query budget, pacing, order, reuse of earlier reads, stop rules. Cite a practitioner or primary source for any number, or say none was found.
3. Framework fit: the hook says subagents use blepsis, the operator said ignore blepsis for now. Which tool should the subroutine use, in which skill and step, and what changes (if any) to the hook. Name the existing pattern for every part.
4. Smallest proof before handoff that your design gives the same pages as a person searching from the office.

## Rules
- Do not propose bypassing CAPTCHAs or bot detection, including rotating IPs, proxies or VPNs to get past a block. Blocked pages stay blocked.
- Make no paid API calls and no browser calls. Never open any env file other than `.env.example`.
- Keep it under 700 words. Number your points so they can be cited.

Reading rule: read process text by named section for the step you are answering, locate the section before reading it, batch independent reads with output bounded to those sections, and read content you already hold at most once this session. Changed or compacted content stays readable, and the full source stays allowed when the source is the subject of the work. Name sections, never line ranges.

## Report
1. Write to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/browser-read-B.md`.
2. Then run: `hc send t1tm "done B: /home/ivan/Work/infra/tamdoma/framework/issues/chart/ia-revamp/slots/browser-read-B.md"`
