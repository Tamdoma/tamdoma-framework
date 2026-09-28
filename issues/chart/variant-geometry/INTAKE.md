# Intake: variant-geometry

## Scope
One leaf under satellite-network-simplify/satellite-render: renderer variants and network assignment produce measurably distinct geometry per site pair, shipped as a new frozen renderer. Unblocks live-replay.

## Provenance
- Legacy path: issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md, blocker #7
- Operator: 2026-09-28 watch session messages

## Source: operator 2026-09-28
Restart them, don't ask me. If something's not working, you should be doing those things. Seed the issue to akrogon if the skill doesn't tell you to do that. The intent is for me not to be here at all. You are my complete replacement.
it's fine, whatever needs to be done

## Agent findings
live-replay rehearsal, network-review-verify gate after a green review session: repairs for site-1..site-4, all kind assignment, every finding P2 cross-site similarity. Examples: "Header band is identical in layout: 90px near-white band, logo mark plus underlined brand name left-aligned at x=168, single underlined 'Home' text link on a second row at x=168" (site-2 nav-minimal vs site-3 brand-center vs site-4). "Title band is the identical full-width white rounded card ... H1 at y=168 and lede at y=228" (site-1 hero-split vs site-3).

Confirmed in code:
- `render-page.ts:119-127` all three header variants share one markup shape. brand-center differs only by `text-align: center` (`styles.ts:68`), which does not move the brand link, so it renders left at x=168.
- `render-page.ts:132-139` hero-split is hero-lede plus `border-radius` and a surface colour (`styles.ts:73`). It is not split.
- `variant-assignment.ts:135` picks each site's slots by an independent hash, so sites collide (3 of 4 on brand-left in run 13) and nothing spreads them across the network.
