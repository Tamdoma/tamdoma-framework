# Design: contact-route

## Binding decisions, verbatim

### Contact naming (forks/contact-naming.md)

A's pick under autopilot, 2026-10-26: 1a. New plans give every site's contact page the route `/contact/` and an honest label ("Contact" or a voiced equivalent that still names contacting). The contact slug pool requirement, its exclusivity and its draw are removed for new plans. Built sites keep their routes. Reason: honest names, fewer moving parts, no capacity pressure. Rejected: 1b (unique names across many sites invite misleading synonyms and recreate pool pressure), 1c (filter is a judgment over a pool that should not exist). Dissent: none (B proposed 1a; A changed to it).

### Chain (A, autopilot, 2026-10-26; corrected after leaf review, A,B)

No chain spine applies: each leaf's model output is consumed only by code the same leaf owns. editorial-direction's direction file is read by its own gate, brief builder and repair inputs. site-nav-routes keeps the nav selection in `chrome.json`, which the prep session writes and `site-dist.ts` reads, and which build freshness already hashes (`_shared/libraries/build-record.ts`). network-copy-review's verdict is read by its own routing. `homepage-chain-spine.test.ts` inspects `buildSteps()` metadata only, so a proof that needs a stage to run uses `executeSteps` in `run-fixture-network.ts`. (A,B)

Operator locks: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer."; "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."; "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."

Not carried: forks/outline-source.md, forks/voice-inputs.md, forks/identity-reason.md, forks/nav-composition.md, forks/copy-check.md, forks/part-label-check.md belong to other leaves of this issue.

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation: no model stage changes, so proof is the real planning, pool and preview scripts over hand-written fixtures. No group-size rule remains for contact, because exclusivity is removed.

## Leaf architecture

- Owned: `arch-plan-satellite-network/scripts/network-plan.ts` (contact pool requirement), `arch-discover-providers/scripts/build-pools.ts` (contact provisioning), `arch-discover-providers/subroutines/discovery/search-pools-citations.md` (contact search), `_shared/scripts/site-draws.ts` (contact draw and preview), `arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts` (title from route).
- Old pool files on disk are ignored by new plans and never deleted by this leaf.
- Open for the plan: every other consumer of the contact pool path (grep the pool path and `contactPairs` in `satellite-vocabulary.ts`), and whether the honest label is voiced by the prep session's chrome or stays "Contact" in the sitemap title.
- Excluded: contact page body copy and the form (issues/open/satellite-generated-design/contact-form-copy), page order (editorial-direction).
