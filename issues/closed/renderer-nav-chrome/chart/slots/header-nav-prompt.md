Blind round, framework repo (/home/ivan/Work/infra/tamdoma/framework), chart renderer-nav-chrome, fork header-nav.

Read: /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-nav-chrome/INTAKE.md (#79, #84), CHART.md, forks/header-nav.md. Code: .claude/skills/dev-render-satellite (render-page.ts, site-dist.ts, styles.ts, modules.json, variant-assignment.ts, freeze-renderer.ts), generate-sitemap.ts, the rendered satellite review subroutine, and the open leaves under issues/open/ that touch the renderer (one-client-link, contact-page) so you do not duplicate them.

Operator facts: #84 wants sticky or pinned headers on most sites, some static on purpose, variation across the network, anchor offsets and menu fixes under a pinned header. #79 wants varied mobile menus (not all a flat list pushed under the header), nav labels that fit one row at desktop, varied chrome copy, and a network check for repeated chrome strings and identical menu patterns.

Answer independently:
1. Header behaviour options (2-3), good and bad, recommend one. Say which variants, how many sites get each, and how they are assigned across a network with read-only peers.
2. Mobile menu options: which patterns (drawer, overlay, sheet, pushed list), JS or CSS-only, accessibility rules. Cite an outside source with access date.
3. Nav contents and label fit: fix for depth-0 only nav (site-dist.ts:397), short labels, where they come from.
4. Chrome copy variation and the cross-site chrome check: what varies, who writes it, what the check compares. Say what is already covered.
5. What must be reviewed (open menu, scrolled, long titles) and by what.
6. 404 noindex fix. Anything this fork should hand to v2-photos.

Plain short sentences. No semicolons. Under 70 lines. Write to /home/ivan/Work/infra/tamdoma/framework/issues/chart/renderer-nav-chrome/slots/header-nav-<SLOT>.md and reply only with the path.
