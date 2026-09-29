# Intake: about-sentence-urls

## Scope
One leaf under satellite-network-simplify/satellite-content: `aboutSentences` in `verify-network.ts` stops splitting URLs into sentence fragments. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #8
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done

## Agent findings
live-replay labelled run 14, content-verify gate-1:

    fault gate expected one repair for site-1/dunbar-spring,
    got ["site-1/dunbar-spring", "site-1/unique-selling-points", "site-3/approach-to-sustainability"]

Both extra findings are `cross_site_sentence_repeat: "cabq" also on <other site>`. Confirmed in code: `verify-network.ts:710` `aboutSentences` splits bodies on `[.!?…]+` without removing links or URLs, so `https://www.cabq.gov/...` yields the fragment "cabq", which matches across two sites citing cabq.gov.
