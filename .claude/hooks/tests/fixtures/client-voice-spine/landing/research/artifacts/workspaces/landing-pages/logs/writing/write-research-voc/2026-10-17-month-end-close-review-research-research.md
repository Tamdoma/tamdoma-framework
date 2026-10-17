---
skill: write-research-voc
result: DONE
coverage: complete
research_decision: build
reason: "No /.spec/shared/business/voc/research.md existed"
check_result: usable
inventory:
  - /.spec/workspaces/landing-pages/user/research/month-end-close-review/voc-research-draft.md
  - /.spec/shared/business/voc/research.md
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
---

# write-research-voc: month-end close review

Handoff: `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-research-info-gathering-research-001.json`, route `default`.

Scope: Ledgerline free month-end close review, owner-operators of one or two independent restaurants, market `national`.

## Sources tried

| Source | URL | Result | Reason |
|---|---|---|---|
| Client reviews (web search) | https://www.trustpilot.com/review/ledgerloopbkpg.com | none | Only similarly named firms; no Ledgerline reviews online |
| Competitor reviews (Trustpilot, Bench) | https://www.trustpilot.com/review/bench.co?search=restaurant | none | No restaurant matches |
| Competitor reviews (web search) | https://www.straighttalkcpas.com/bookkeeping-services/restaurants | none | Firm self-descriptions only |
| Reddit search JSON (plain HTTP) | https://www.reddit.com/r/restaurantowners/search.json?q=bookkeeper&restrict_sr=1 | blocked | HTTP 403; escalated to browser connector |
| Reddit r/restaurantowners (browser) | https://www.reddit.com/r/restaurantowners/search/?q=bookkeeper | found | Seven threads read |
| Q&A and People-Also-Ask | https://www.fsrmagazine.com/feature/learn-right-way-calculate-restaurant-food-cost/ | none | Vendor guides only |
| Market listings | https://www.designrush.com/agency/profile/the-foodbookkeeper | none | No client reviews |

## Result

31 entries: 27 `market`, 4 `competitor`, 0 `client`. Buckets: pains 12, desired_outcomes 6, tried_before 5, triggers 3, objections 5. Every quote was string-matched against the re-fetched thread text before saving.

Check `check-voc-research.ts` on the draft: exit 0, `usable`. Saved to `/.spec/shared/business/voc/research.md` with one Write. The browser tab opened for this run was closed.
