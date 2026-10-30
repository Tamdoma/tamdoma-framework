# Brief: rendered-reachability

## What

One pure evaluator, beside `evaluateClientLinkPlan` in `test-audit-satellite-network/scripts/link-payload-core.ts`, takes a site's rendered pages by route and its base URL, turns same-site anchors into route edges, walks them from home, and returns each indexable sitemap page (not `noindex`, not home, not the generated 404) that is not reached. The package save check (`check-site-design.ts` through `checkPackagePagesRender`) and the satellite network audit (`audit-core.ts`) both run it and refuse an unreached page by route. The markdown section-root check in `verify-network.ts` and the two statements of it in `chrome-copy-instruction.md` are deleted.

## Why

#473: built contact pages on 2 of 5 sites had no header, footer or home link, and the audit and rendered review passed. The only reachability rule ran on markdown before design, covered section roots only and could not see the package chrome, nav or item links that exist only after render. One rule on the rendered output covers contact and every other page and replaces the partial one. Built networks that carry unreachable pages will start failing the audit on rebuild, which is the intended signal.

## Done-criteria

1. The package save check on a site whose rendered pages leave the contact page unreachable from home exits 1 naming that route; adding a contact link to the package `chrome.html` footer makes the same site pass. On the base the unreachable case passes.
2. The satellite network audit over built dist HTML reports an unreached indexable page by route, and passes the same site once the page is linked from a page reachable from home.
3. Two pages that link only to each other are reported; links written relative, as `/contact` versus `/contact/`, with a query or with a fragment reach their page; an absolute link to another origin with the same pathname (the client link) does not; `noindex` pages and the generated 404 are never required but are walked through.
4. Content verify no longer refuses a section root omitted from `nav_routes` that the home body does not link.
