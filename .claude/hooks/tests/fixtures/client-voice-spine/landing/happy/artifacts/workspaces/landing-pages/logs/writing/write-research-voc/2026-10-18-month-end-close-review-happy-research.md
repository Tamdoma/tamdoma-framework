---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: build
reason: "No /.spec/shared/business/voc/research.md existed, so there was no earlier scope to compare. Built for the month-end close review offer, owner-operator audience, national market."
check_result: usable
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
inventory:
  - /.spec/workspaces/landing-pages/user/research/month-end-close-review/voc-research-draft.md
  - /.spec/shared/business/voc/research.md
---

# write-research-voc: month-end close review

Handoff: `/.spec/workspaces/landing-pages/orchestrator/handoffs/landing-happy-info-gathering-research-001.json` (route `default`).

## Decision

`build`. The business folder had no `voc/research.md`. Scope came from `business/info.md`, `goals/audience.md`, `campaigns/brief.md` and `goals/conversion.md`. `customers/testimonials.md` was read as context only. Market is `national` (remote service in 22 states), so local-only sources were not searched.

## Sources tried

| Source | Result | Note |
|---|---|---|
| Client reviews (web search for Ledgerline) | none | No public reviews exist. Only unrelated, similarly named firms came up. |
| Trustpilot Restaurant365 | none | Nothing on accounting, close, food or labor cost. |
| Trustpilot MarginEdge | none | 0 reviews. |
| Trustpilot bookkeep.com | none | 2 reviews, off topic. |
| Trustpilot Bench | none | Nothing restaurant-related. |
| Capterra MarginEdge | blocked | HTTP 403. |
| G2 Restaurant365 | blocked | HTTP 403. |
| GetApp MarginEdge | blocked | HTTP 403. |
| Reddit r/restaurateur | found | Read through the framework browser (blepsis). |
| Reddit r/restaurantowners | found | Read through the framework browser (blepsis). |
| Reddit r/KitchenConfidential | found | Read through the framework browser (blepsis). |
| QuickBooks Community | found | One Toast reconciliation thread. Other threads reset plain HTTP. |
| Toast Community | blocked | HTTP 403. |
| Q&A / People-Also-Ask web search | none | Vendor guides only. |
| Clutch listings | none | Generic one-line praise only. |

## Result

Check result: `usable`. 36 entries: 31 `market`, 5 `competitor`, 0 `client`. Buckets: 15 pains, 5 desired_outcomes, 8 tried_before, 4 triggers, 4 objections.

Every quote was checked word for word against the captured page text before saving. The draft passed `check-voc-research.ts`, then was saved to `/.spec/shared/business/voc/research.md` with one Write. The saved file is byte-identical to the draft and passes the check again.

Gaps for writers: no client-tagged quotes exist, so no quote can stand for Ledgerline's own outcomes. No source used the brief's exact "accountant calls in April" or "Sunday nights" phrasing. The closest market words are about the late accountant P&L and doing the books yourself. The research browser tab was closed.
