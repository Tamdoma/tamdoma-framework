# Brief: satellite-renderer-1-10-3

## What

Freeze renderer 1.10.3 as the current `dev-render-satellite` version, carrying six output fixes. Body prose wraps inside the column at 360px (#364). Surface foreground aliases follow the active colour scheme (#367). A `hero-background` photo is one prioritized, sized `<img>` in the first HTML instead of a CSS background (#371). Hero text sits in white on a dark scrim over that photo with no white card (part of #366). The one font preload is the body family's regular face (#372). The open phone menu never covers its own toggle or links (#373). Frozen 1.0.0 through 1.10.2 stay byte-identical.

## Why

1.10.2 is frozen and pinned by consumer networks. Each of these defects halts or fails a network today (rendered review at 360px, `CONTRAST_BELOW_AA`, `LIGHTHOUSE_FLOOR_FAILED` twice, `PAGE_CONTENT_REPAIR_REQUIRED`) or leaves the homepage opening on a boxed "Home" card. Consumers have no repair route inside the workflow. The fixes reach them only through a new frozen version.

## Done-criteria

1. At 360px, a paragraph or list item holding `www.advancedskinandbodysolutions.com` wraps inside the column and the page has no horizontal scroll (`document.documentElement.scrollWidth` equals `clientWidth`). A wide table still scrolls inside `.table-scroll`.
2. On a profile with a card, elevated or flat surface rhythm and `themeMode: both`, body, heading, muted and link text on every surface class (profile cards and the split hero aside included) use the foreground of the active scheme in light and in dark. The existing per-site rendered contrast check passes on that output in both schemes.
3. For each hero variant (`hero-lede`, `hero-split`, `hero-plain`, `hero-band`) with a `hero-background` photo, on the homepage and on a non-home page, at 360px and 1440px: the h1 and any lede the variant already emits render in white on the scrim over the photo with no card behind them; `hero-plain` remains title-only and not-found pages retain their existing lede omission, the title is not clipped with a long title, the page has no horizontal scroll, and the existing rendered contrast evaluator passes (A,B). The same page with the scrim weakened below the AA bound or with the hero text set to the dark default foreground fails that evaluator. A variant without a background photo renders as on 1.10.2.
4. The renderer colour allowlist check accepts the hero's white backing, black scrim and white hero aliases, and still rejects an unrelated literal colour on another component.
5. A page with a `hero-background` photo has, in its first HTML, one `<img>` for that photo with `width`, `height`, `loading="eager"`, `fetchpriority="high"`, a `srcset` of WebP sizes the frozen bundle makes with `Bun.Image`, none wider than the source, with the copied source file as the largest candidate (A), and the photo gate's alt or decorative choice. No CSS `background-image` for it exists. The site's source photo and `photos.json` stay unchanged.
6. On a site with a large real photo as `hero-background` (the representative input is `.claude/skills/dev-build-astro/test/remote-image/site/src/assets/hero.jpg`), the existing per-site audit's Lighthouse check passes its configured floors on the frozen 1.10.3 output. The report names the input, command, Lighthouse version, scores and output path, and states that it is not the #371 photo.
7. On a profile whose heading family sorts before its body family (for example `prof-editorial`), every page has exactly one font preload, and it is the body family's 400 face. `font-display: swap` stays on every face.
8. At 390px and 360px, for drawer, overlay and sheet menus on each header variant, the open menu's toggle and every nav link are each visible, none overlaps another, and a real tap on each link and on the toggle reaches it.
9. `RENDERER_VERSION` and `modules.json` name 1.10.3. `renderers/1.10.3/` is a complete freeze whose recorded expectations reproduce, current source agrees with it, and every file under `renderers/1.0.0` through `renderers/1.10.2` matches the branch base.
