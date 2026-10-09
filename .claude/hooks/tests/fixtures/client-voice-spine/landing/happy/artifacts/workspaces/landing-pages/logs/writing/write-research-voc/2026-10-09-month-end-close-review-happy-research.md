---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: build
reason: "No /.spec/shared/business/voc/research.md existed, so the research file was built for the current scope (free month-end close review, owner-operators of one or two independent restaurants, national market)."
check_result: usable
inventory:
  - /.spec/workspaces/landing-pages/user/research/month-end-close-review/voc-research-draft.md
  - /.spec/shared/business/voc/research.md
local_plans:
  - discovery/gather-quotes
  - finalize/save-research
---

# write-research-voc: month-end close review

Handoff `landing-happy-research-001` was read first. Scope came from `business/info.md`, `goals/audience.md` and `campaigns/brief.md`. `customers/testimonials.md` was read as context only. The market is national, so local-only sources were skipped.

## Decision

`build`. No research file existed under the business folder.

## Sources tried

| Source | Result | Note |
|---|---|---|
| Client reviews (Ledgerline search) | none | No public Ledgerline reviews exist |
| Restaurant Accounting Services testimonials | found | 2 competitor entries |
| Bistro Accounting testimonials | found | 2 competitor entries |
| RemoteBooksOnline | blocked | HTTP 403 |
| Trustpilot restaurant bookkeepers | none | 0 to 3 reviews, nothing usable |
| G2 Restaurant365 | blocked | HTTP 403 and empty bot-check page in browser |
| Reddit r/restaurantowners, 3 threads | found | 18 market entries, read in the framework browser |
| Reddit r/restaurantowners, bookkeeper pricing thread | none | Prices only |
| Cookshack forum, payroll and food costs | found | 3 market entries, thread from 2004 |
| Quora and People-Also-Ask | none | Vendor blogs only |
| Market listings | none | Vendor pages only |

## Entries

27 entries: 23 market, 4 competitor, 0 client. Buckets: 8 pains, 7 desired_outcomes, 5 tried_before, 3 triggers, 4 objections. Quotes in the Cookshack and Reddit threads and the competitor pages were checked against the page text.

## Check result

`check-voc-research.ts` printed `usable` (exit 0) on the draft. The draft was saved to `/.spec/shared/business/voc/research.md` with one Write. The browser tab opened for Reddit and G2 was closed.
