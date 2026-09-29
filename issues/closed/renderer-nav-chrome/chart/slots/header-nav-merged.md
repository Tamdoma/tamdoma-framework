# header-nav merged (A, B, C)

## Agreed (both)
- Header behaviour: three CSS-sticky values, whole header pinned, nav row or bar pinned, static. No compact-on-scroll. Static on about one site in five. Anchor offsets come from the pinned height (scroll-margin-top). Pinned surfaces are opaque.
- Mobile menu: three presentations, drawer, full-screen overlay, sheet. Button with expanded state, Escape closes and returns focus, links stay in a labelled nav with no menu role, JS-off still reaches the links, reduced motion respected. The open panel scrolls internally.
- Nav: sections are pages whose parent rule is `/` (site-dist.ts:396-401 depth-0 filter is a defect). About last or utility. Every header variant exposes section access (nav-minimal has none today, render-page.ts:122-123). Short authored nav labels, never truncated. One desktop row, and overflow is caught by review.
- Chrome copy: each site gets authored chrome strings (nav labels, menu button, 404 copy, footer line) written from the QQ-O1 identity. Functional labels (Skip to content, Menu, Close) may stay common.
- Review: add open-menu and scrolled captures, anchor arrival, longest-label header at 1024 and 1440. P2 compares open-menu captures across peers.
- 404: robots noindex, no canonical, out of sitemap.xml (render-page.ts:209-251). One noindex flag serves 404 and contact-page's thank_you.
- New frozen renderer version. Released versions unchanged.
- Hand to v2-photos: image bootstrap still runs (site-dist.ts:355-365), no photo slot exists, hero variants are the natural slot.

## Disagreements
- D1 assignment: B allocates with network quotas, peers read first, halting on a named conflict (variant-assignment.ts:134-141 cannot enforce quotas). C weights the seeded hash pick (static listed once, others twice), accepting roughly one in five.
- D2 menu mechanism: B uses native modal dialog plus one small controller script with focus containment and inert background. C uses <details> CSS-only with an under-20-line script for Escape.
- D3 label source: B has the content phase write a per-site chrome artifact holding nav labels and chrome copy. C puts `nav_label` on the sitemap page, written by research beside the page record, with chrome copy separately from the home brief.
- D4 check: B extends the existing review with repeat candidates, and an agent judges. C adds an audit-core pairwise check where equal normalized chrome strings across two sites fail.
