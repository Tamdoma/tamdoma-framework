# Issue: renderer-nav-chrome

- [chrome-copy](chrome-copy/brief.md): each site writes its own nav labels, menu label, 404 text and footer line, the renderer reads them, repeats across sites fail, and the 404 page is noindex.
- [site-nav](site-nav/brief.md): nav links every section on one desktop row, headers pin or scroll by a planned per-network mix, phones get one of three menus, and review captures open-menu and scrolled states.
- [operator-photos](operator-photos/brief.md): an optional step asks the operator for photos for the whole network at once, an agent places each supplied photo in a varied way, and unused raster prompts go.

`chrome-copy` waits on `editorial-identity`, because its copy is written from the site identity. `site-nav` waits on `chrome-copy` for its labels. `operator-photos` is independent. All three ship renderer changes as new frozen versions. Whichever lands later rebases onto the earlier version, as do `renderer-release-1-0-1`, `one-client-link` and `contact-page` (C). No brief names a version number. `chrome-copy` writes `footer_line` into the footer as `one-client-link` leaves it.
