# Client link rule: A

Read 2026-09-28, framework main.

1. Today v2 gives every page one client link. `link-allocator.ts:83` types `client_link` as required on `LinkPlanPage`. `placementsFor` (`:216-250`) puts `round(0.4 * pages)` eligible pages in body and every other page in footer. local_qa uses `qa_client_cta_density` for body and footer for the rest. plan-script `brief.md:33` criterion 6 locks "exactly one primary-client referral".
2. The renderer turns footer position into a site-wide link. `site-dist.ts:173-189` takes the first footer-position plan entry and makes one hostname link. `render-page.ts:169-170` emits it in the site footer of every page. So every page links the client twice in effect: once in body or footer plan, and 100% in chrome.
3. Recommendation: body only. The planner picks a per-site count from a network range that allows zero, and only topically relevant non-home/about/contact pages. `position: footer` leaves the plan schema, and the renderer emits no client link in chrome. Anchor types keep the anchor-distribution quotas across the planned links only.
4. A client-domain citation (#77 provider facts on the client's own site) is a client link and counts against the page's budget. #77's intake says so. #76 (dilutor anchors from raw titles) and #77 (citation render form) are now sharp: readable link text on the phrase, no raw URL, no page title, reject challenge-page titles. One fork, "citation text".
5. Changes together: `link-allocator.ts` types and placement, `link-plan.schema.json` (`write-network-link-plan`), `site-dist.ts` and `render-page.ts` footer link, content-batch client-link counts, verify and audit counts, plan-script criterion 6 (superseded, not edited). One leaf for the rule. A second leaf for citation text if taken separately.
6. Pitfall: an "allow zero" range with a small network could plan zero links network-wide. The range needs a network floor.
