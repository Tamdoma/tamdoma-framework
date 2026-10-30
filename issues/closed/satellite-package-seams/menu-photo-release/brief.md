# Brief: menu-photo-release

## What

The package renderer prints each site's `chrome.json` `menu_label` in the phone menu toggle and no longer supplies the ☰/× glyph; the empty `.menu-icon` span stays for the package to draw. A `section-background` photo is painted around its card under any package, through a zero-specificity renderer default that any package rule overrides. Both changes ship in one new frozen renderer, patch `1.13.1`, which fresh sites resolve. `renderer-pair-release.test.ts` runs its git and bundle spawns from the skill directory, so its byte-identity check holds in any `bun test` file grouping.

## Why

#471: every 1.12.1 site printed the same "☰ Menu" toggle, and the operator rejected a network over it; `menu_label` is written and validated per site but never read. #472: the renderer wraps a section photo around an opaque card that covers it unless the package happens to style the wrapper, and no check saw it. #494: the release test's `hash-object` spawn inherits a cwd that earlier test files deleted, so all ~707 frozen files read as changed. Every renderer fix costs a frozen directory, so both fixes share one.

## Done-criteria

1. A package site built through the frozen `1.13.1` bundle, with `menu_label` "Browse & book", shows that text (escaped) as its phone toggle label; with a package stylesheet that does not style `.menu-icon`, the toggle shows no glyph in a browser, open or closed; a site with no `chrome.json` shows "Menu". Opening, Escape and focus-out behave as before.
2. In a page built through the frozen `1.13.1` bundle whose package stylesheet has no rule for the photo section, a `section-background` photo is visibly painted around the card at phone (390px) and desktop (1440px) widths, measured in a browser; a package rule written with a single class or element selector for the wrapper replaces the default geometry.
3. A recordless package site resolves `1.13.1` and renders through `renderers/1.13.1/render.js`; a site whose build record pins `1.12.1` keeps `1.12.1` unless named in an explicit renderer upgrade; every earlier frozen renderer directory is byte-identical to its committed bytes.
4. (B,C) When the renderer release check runs in the same `bun test` invocation after test files that change into and delete the process working directory, it still reports every earlier frozen renderer directory as matching its committed bytes and starts frozen bundles; on the base, that same invocation reports them all changed.
