# Intake: subject-allowlist

## Scope
One leaf under satellite-network-simplify/satellite-content: the brief `proper_noun_allowlist` includes the page's own subject entities. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #10
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done

## Agent findings
live-replay labelled run 16, advance after content-writing:

    advance-phase: refused: manifest coverage incomplete for phase
    content-writing: missing unit outputs: site-1/rita-ranch

Page `site-1/rita-ranch` is about the Tucson neighborhood "Rita Ranch" and must name it. `buildReviewProperNounAllowlist` (`content-weaver-contract.ts:981` on origin/main) covers Google, target city, author, provider names and cities, and persona credentials, but never the page's own subject entities. Assembly flags `unknown_proper_noun`, the worker leaves PARTIAL residue, and advance refuses coverage.
