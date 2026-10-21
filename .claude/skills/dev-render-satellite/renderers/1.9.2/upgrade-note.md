# Renderer 1.9.2 upgrade note

Header mark: the header brand is the site's recorded favicon mark plus the
business name once on every page. The separate generated logo image and its
`logo.<hash>.svg` dist file no longer ship; `SiteAssets.logo` is removed and
`favicon` is always set — `/favicon.png` on dist pages, `../favicon.png` on
photo-gate preview pages (the mark PNG is produced beside the previews).
Sites pinned to earlier renderers keep their template logo headers.
