# Per-site navigation

## Question

Q1. How does each site's menu stop being "section roots plus About" (#407 nav part)?

Options: 1a the editorial pass picks each site's ordered header nav routes from its sitemap, validated (every section root reachable from home or nav, routes exist, consistent on every page of the site), rendered through the renderer's nav binding on 1.12.0; 1b shuffle roots; 1c package markup invents links.

### Carries

- Operator: "make the websites in the satellite network unique from each other. For smaller forks, pick the best, most intuitive answer." (INTAKE.md)
- Lock from satellite-generated-design: "All custom page templates have to look different across the network. Do not use any predictable patterns for any of them."
- Lock: "let's not do any testing. We'll do the testing live and then check the results and file new seed issues if they don't work."
- Visual parts owned by issues/open/satellite-generated-design.

## Findings

- `_shared/libraries/chrome-copy.ts:73` returns section roots then About; parser `:137` rejects other routes; `chrome-copy-instruction.md:7` repeats it; `site-dist.ts:884` consumes it. (A,B)
- The renderer's nav binding is defined by `issues/open/satellite-generated-design/site-design-contract` (binding grammar, `{{{nav}}}` renderer-owned) and rendered by `renderer-package-cutover`. (B, rebuttal)
- Research: primary docs, W3C WCAG 2.2 SC 3.2.3 consistent navigation (same order on every page of a site). Smaller fork: picked directly.

## Taken

A's pick under autopilot, 2026-10-26: 1a. Item counts and labels are not forced to differ; selection and order come from the site's direction. Pinned pooled sites keep `sectionRoots`. Reason: changes the shape, not only the words, with truthful links. Rejected: 1b (still the same set), 1c (unchecked destinations). Dissent: none (A,B).

Leaf review correction 2026-10-26 (slots/leaf-review-B.md F1-F3): the prep session stores the ordered nav selection in each site's `chrome.json`, which build freshness already hashes, not in the editorial direction file. The nav rule adds the existing non-`noindex` requirement, and `check-chrome-set.ts` and verify's chrome checks accept the same selection the renderer renders. site-nav-routes therefore waits only on renderer-package-cutover. (A,B)
