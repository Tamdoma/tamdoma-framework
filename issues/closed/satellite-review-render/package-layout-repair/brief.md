# Brief: package-layout-repair

## What

The rendered reviewer files `kind: design` when its evidence names the package file or selector (template, `chrome.html`, `site.css`) that causes a P1 failure on a package site. Wrong words stay `page_content` or `chrome`, a bad photo entry stays `photo`, and a defect owned by anything else (renderer menu script, measurement) or with no identified owner stays `page_content`, the operator stop. A design finding no longer needs a `heading` field: it is `url_path` plus `failure`, and its request reason is `<url_path>: <failure>`. `network-review-verify` runs the design-request merge at any site count. Variety pairs are only read with two or more sites. The halt order and the request `source` value stay as they are.

## Why

Package CSS that hid an H1 or wrapped the Menu label was filed as `page_content`, and verify halted `PAGE_CONTENT_REPAIR_REQUIRED` with no route (#437). The design route already exists, but the reviewer instructions reserve `design` for leaked template-name headings. A one-site network also never merges design findings, because the merge sits inside the two-or-more-sites block.

## Done-criteria

1. A package site's failed review whose only finding is a `design` finding without `heading`, citing a package selector, makes `network-review-verify` write that site's `05-design-system/design-review-request.json` with the finding as its reason and an operator design repair entry, instead of halting. `design-prep` then emits one repair unit for that site at the next revision.
2. The same holds on a one-site network.
3. On a network where one site carries a design layout finding and a same_design pair names it, the site gets one request carrying both reasons. A site whose repair allowance is spent gets a blocked row instead.
4. A `page_content` finding still halts `PAGE_CONTENT_REPAIR_REQUIRED`, and a `photo` finding still halts `PHOTO_REPAIR_REQUIRED`.
5. The rendered reviewer instructions state the ownership rule for `design`, `page_content`, `chrome` and `photo` as decided, including that a defect with no identified package owner stays `page_content`.
