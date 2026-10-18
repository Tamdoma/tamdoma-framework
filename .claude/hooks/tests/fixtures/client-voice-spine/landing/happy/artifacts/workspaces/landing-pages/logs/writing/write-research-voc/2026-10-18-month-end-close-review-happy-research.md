---
skill: write-research-voc
result: DONE
status: success
coverage: complete
research_decision: build
reason: "No /.spec/shared/business/voc/research.md existed, so the file was built for the month-end close review scope."
check_result: usable
local_plans: [discovery/gather-quotes, finalize/save-research]
inventory:
  - /.spec/workspaces/landing-pages/user/research/month-end-close-review/voc-research-draft.md
  - /.spec/shared/business/voc/research.md
---

# write-research-voc: month-end close review

Handoff `72c80044-bfc9-4d62-a24b-291753371c5e` read first. Route `default`, `refresh` not set.

## Scope

- Offer: free month-end close review for Ledgerline (restaurant-only bookkeeping, from $450 per month per location).
- Audience: owner-operators of one or two independent restaurants doing their own books or using a general bookkeeper.
- Market: national. Local-only sources were not searched.

## Sources tried

| Source | Result | Reason |
|---|---|---|
| Client reviews (web search for Ledgerline) | none | No public Ledgerline reviews exist. |
| Trustpilot, Bench (3-star) | blocked | Bot verification page. |
| Trustpilot, The Food Bookkeeper | blocked | Bot verification page. |
| Trustpilot, other restaurant bookkeepers | none | 0 to 3 reviews each, no usable owner text. |
| Reddit r/restaurantowners | found | Quotes saved. |
| Reddit r/restaurateur | found | Quotes saved. |
| Reddit JSON API and old.reddit | blocked | 403 and login wall. Rendered pages used instead. |
| Cookshack BBQ forum | none | Only a summarized fetch, so no confirmed verbatim text. |
| Q&A and People-Also-Ask | none | No PAA block from the search tool. Vendor guides only. |
| Market listings (vendor guides) | none | No customer language. |

## Entries

37 entries. Each quote was checked by exact substring match against the saved page text.

- By `source_tag`: market 36, competitor 1 (Bench), client 0.
- By `bucket`: pains 16, desired_outcomes 6, tried_before 7, triggers 3, objections 5.

## Check result

`check-voc-research.ts` printed `usable` on the draft and on the saved file. The saved file was written with one Write call and is byte-identical to the draft.

## Notes for writers

- No client-tagged quotes exist. Ledgerline's own outcomes must come from `customers/testimonials.md`, not from this file.
- The strongest theme for the offer: late or useless month-end numbers ("What good is a P&L that's a month old?") and bookkeepers who do not understand food cost.
- The browser tab opened for this run was closed.
