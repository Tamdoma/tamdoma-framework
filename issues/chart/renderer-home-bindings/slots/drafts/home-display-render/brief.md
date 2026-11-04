# Brief: home-display-render

## What

A new frozen satellite renderer version (above 1.15.0) renders the home page from the site's `home-display.json`: for the home source only, `<title>` (`<headline> | <Brand>`), og:title and the `{{page.title}}` h1 take the sidecar headline, and a new optional home-only binding `{{{display.lines}}}` renders the sidecar's 0-3 lines. On the 404 fallback that reuses the home template the collection renders empty and the title stays the 404's. A package home route without a sidecar halts `INPUT_MISSING`. The photo section's inner card gets a zero-specificity default padding with first/last-child margin resets, so package CSS still wins. Frozen bundles and older expectations are unchanged.

## Why

Networks planned before #504 render every homepage as `<title>Home | <Brand></title>` with a hidden `<h1>Home</h1>` because the plan keeps recorded titles (Tamdoma/tamdoma-framework#547). Home templates bake the display headline and lines in as literal text, so new display copy changes nothing on screen (Tamdoma/tamdoma-framework#548). The section-background photo card renders with no inner padding on 5 of 10 ayang packages (Tamdoma/tamdoma-framework#550). Each fix lives in the renderer, so existing networks repair when they rebuild on the new version.

## Done-criteria

1. A package site whose sitemap home title is "Home" renders, on the new version, `<title><headline> | <Brand></title>`, og:title with the headline and exactly one h1 holding the headline; non-home pages, nav labels and breadcrumbs are unchanged; the same site on its old pinned bundle renders as before.
2. A home template using `{{{display.lines}}}` renders zero, one and three sidecar lines with copy-only edits to the sidecar (package bytes unchanged), escapes line text, and a 404 that falls back to the home template renders no home lines and no unresolved binding.
3. A package home route with no sidecar halts `INPUT_MISSING` naming `04-content/home-display.json`; an invalid sidecar surfaces `HOME_DISPLAY_INVALID` from `parseHomeDisplay` unchanged.
4. A photo section's inner card without package CSS gets inner padding and no edge margins on its first and last child; a package rule for the card overrides the default; ordinary cards and sections without a background photo are unchanged.
5. The new version is frozen once after criteria 1-4 pass on source, its expectations are recorded with the sidecar supplied through the renderer-expectations seed pins (the homepage-chain seed stays sidecar-free), and every older version's expectations still reproduce.
