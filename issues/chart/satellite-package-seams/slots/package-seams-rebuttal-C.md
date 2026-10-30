# Rebuttal, slot C: package-seams

Disagreements only. Evidence tiers: `E1` live source or git history read 2026-10-29 (working tree at dbeb9a1de9). `E2` INTAKE.md reports.

## R1. Q1 differ: A's no-chrome halt contradicts the renderer's existing boundary

Point: A holds that package rendering requires `chrome.json`, so an absent file is a halt naming the path and no "Menu" fallback is needed.

Why: absent `chrome.json` is a supported renderer input today, not an error the menu fix should newly create. `loadSiteInputs` parses the file only when it exists and its own comment states the contract: "absent file -> callers fall back to the derived nav." `packageNav` implements that fallback (depth-0 pages plus section roots, labeled by `display_title`). The chrome-copy gate refusing a missing `nav_routes` key at content stage says nothing about the renderer boundary, which the save check and `dev_source` renders also cross. Making the package renderer halt on absent chrome is a contract change with no report behind it, added to a leaf whose job is reading an existing field. Keeping `"Menu"` only for the no-chrome path is not a new silent fallback; it is the label side of the derived-nav path the renderer already sanctions.

Evidence: E1 `.claude/skills/dev-render-satellite/scripts/site-dist.ts` `loadSiteInputs` (conditional parse, absent-file comment); E1 `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` `packageNav` fallback branch; E1 `dev-render-satellite/SKILL.md` (nav falls back when the file is absent), all read 2026-10-29.

Write instead: the toggle label is `loaded.chrome?.menu_label ?? "Menu"`, read at the same two call sites that already fall back in `packageNav`. No new halt.

## R2. Q3 differ: A's drop of all package-era prepare deletes the detour's only real-design preview

Point: A drops `prepareSiteDist` and `commitPackageFavicon` from photo-gate for package sites too, because the build also runs `commitPackageFavicon` and regenerates design inputs.

Why: the favicon half is right, the preview half is not priced. `prepareSiteDist` writes the no-photo preview to `06-images/preview/`, and the placement instructions tell the placement agent to open that preview so placement matches real content and layout. The build runs in a later phase and writes dist, not the preview the placement step consumes. In the design detour the order is photo-gate dispatch (b) before the parallel site-design handoffs (c), for sites that already have a package, so the preview at placement time shows the actual design that will ship. Markdown-only placement is the accepted cost where a preview cannot exist (no package). Where a package exists, the branch already works and costs no new code; deleting a working input to the placement agent to get from three cases to two trades function for shape. A's version also has to rewrite the placement instructions to markdown-only for every package-era site, which the merged note does not carry.

Evidence: E1 `site-dist.ts` `prepareSiteDist` (prepare pipeline, `distDir` under `06-images/preview`); E1 `dev-render-satellite/subroutines/phases/photo-gate.md` placement agent instructions (read markdown, open the preview); E1 `design-satellite-homepage/SKILL.md` step 3 dispatch order; E1 `render-sites.ts` runs `commitPackageFavicon` at build, confirming only the favicon is duplicated, read 2026-10-29.

Write instead: package-era sites with a package keep `prepareSiteDist` in photo-gate. Dropping their `commitPackageFavicon` call is safe, since the build commits it; keep or drop that call, but keep the preview prepare.

## R3. Q4 differ: B's traversal-from-home adds a product rule no report states

Point: B wants reachable-by-traversal from home instead of any inbound anchor from another route.

Why: every reported instance is a page with zero inbound links. Traversal encodes a stronger rule, that every indexable page sits in the home-rooted crawl tree, which no intake, instruction or operator word states; B's own merged question shows direct home linking is an unsettled product question. Satellite pages are built to be entered from search and are all in `sitemap.xml`, so a page linked from one other page is findable and crawlable even outside the home tree. The isolated-pair case traversal catches is real but unreported, and traversal widens audit failures on already-built networks beyond the orphan class the chart is fixing. Any-inbound is also one pass over anchors the rule already extracts, where traversal needs the full graph with cycle handling and route normalization on every edge.

Evidence: E2 #473 (contact pages with no inbound link at all, 2 of 5 sites); E1 `verify-network.ts` deleted check's stated purpose ("a page no visitor can find") which any-inbound satisfies once a page is linked from anywhere a visitor or crawler can reach through the sitemap, read 2026-10-29.

Write instead: any inbound anchor from another route, self-links excluded, with B's relative-anchor resolution and existing route normalization kept. Traversal enters only if the operator names home-reachability as a product rule.

## R4. Q5 pick: A's minor `1.14.0` breaks the version precedent in this repo

Point: A picked minor `1.14.0` for the freeze carrying #471 and #472.

Why: the last two bumps set the precedent by change kind, not by size. `1.12.1` shipped responsive photo srcset, an output-behaviour change, as a patch. `1.13.0` shipped contact-form profiles, which added a new input (the design spec's `contact_profile`), as a minor. Both changes here are output-only: `menu_label` is already a required `chrome.json` field and `section-background` is already in the photos schema, so no site input changes shape. That is the `1.12.1` case. A minor also implies a contract step to anyone reading renderer-upgrade selections later.

Evidence: E1 git history read 2026-10-29: `09b5f06aba` "renderer 1.12.1 with responsive photo srcset"; `d437c39052` and `b5d8c67228` contact-form profiles emitting `contact_profile`, bump and freeze at `1.13.0`; E1 `_shared/libraries/chrome-copy.ts` already requires `menu_label`; E1 photos schema already lists `section-background`.

Write instead: one freeze at patch `1.13.1`, as B and C picked.
