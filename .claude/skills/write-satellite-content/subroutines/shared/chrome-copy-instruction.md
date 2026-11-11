# Chrome copy instruction

This file is the single source of the chrome writing rule. The prep step and the chrome repair subroutine point here; never restate the rule elsewhere.

Chrome copy is the site's navigation and structural text: the ordered nav selection, nav labels, the menu label, the 404 page copy, the footer line, and an optional strapline. Write it from the persona's `editorial_identity` fields and the sitemap's `display_title` values.

The site-package save check and satellite audit enforce reachability on rendered links, while `nav_routes` selects the header menu.

## Which contract applies

- Site rendering at renderer **1.12.0 or newer** (every site that has not already been built on an older renderer, and any site named in `00-network/renderer-upgrade.json`): the **selection contract** — write `nav_routes` plus `nav_labels`.
- Site already built and pinned **below 1.12.0** (`07-build/build-record.json` renderer_version below 1.12.0, and not in the upgrade intent): the **roots contract** — `nav_labels` keyed by section roots only, **no `nav_routes` key**; a frozen pooled renderer cannot consume it.

## Selection contract (renderer >= 1.12.0)

- `nav_routes` is the ordered list of routes that appear in the header menu, in menu order. Compose it deliberately: the routes a reader needs first, in an order that reads naturally — this replaces the old every-section-root-plus-About default.
- Every `nav_routes` entry must be a `url_path` that exists in the site's `03-ia/sitemap.json`, must not be `noindex`, and may not appear twice. Home (`/`), contact, and any section page are all selectable.
- One `nav_labels` entry per `nav_routes` route, keyed by route — no more, no fewer.
- `nav_routes` may be empty only when the design genuinely wants no header menu.
- A selected route whose sitemap parent (`parent_url_path`) is also selected shows inside that parent's group in the rendered menu.

## Roots contract (renderer < 1.12.0)

- One `nav_labels` entry per section root, keyed by route. Section roots come from `sectionRoots` in `.claude/skills/_shared/libraries/chrome-copy.ts`: sitemap pages whose `kind` is in the site-type set and whose `parent_url_path` is `/`, in sitemap order, with the `about` page last. `home`, `contact`, `noindex`, and child pages are never roots; never give them a label.

## Label rules (both contracts)

- Every label is at most the label limit printed under `## Chrome facts`, and keeps the destination's meaning: the label of a route must still describe what that page is.
- `strapline` is absent unless the editorial identity supports one; when the key is present it is never blank.
- Label fields — every `nav_labels:<route>` label and `not_found.return_link` — may never repeat across a network's sites at any length, and a network of N sites needs N distinct destination-true labels per route meaning.
- Prose fields (`menu_label`, `not_found.heading`, `not_found.body`, `footer_line`, `strapline`) keep the four-word rule: a string of 4 or more words may never repeat across any site pair; short conventional prose under 4 words is exempt.
- Invent nothing about the publisher: no headcount, background, location, or credential that the persona and `supplied_facts` do not state.
- Functional strings (Skip to content, Close) are renderer constants and never appear in the file.

File shape (`04-content/chrome.json`):

```json
{
  "_schema_version": "1.0.0",
  "site_id": "<site id>",
  "nav_routes": ["<route>", "<route>"],
  "nav_labels": { "<route>": "<label>" },
  "menu_label": "<label>",
  "not_found": { "heading": "...", "body": "...", "return_link": "..." },
  "footer_line": "...",
  "strapline": "..."
}
```

Sites under the roots contract omit the `nav_routes` key entirely.

The contract doc is `write-satellite-content/data/chrome.schema.json`; enforcement is `parseChromeJson` in the chrome-copy library. The `chrome-copy-complete` gate and verify emit `chrome_copy_invalid`/`CHROME_SET_INVALID` for a `nav_routes` route missing from the sitemap, a `noindex` or duplicated route, a missing label for a selected route, a label for a route outside `nav_routes`, a missing `nav_routes` on a >=1.12.0 site or a present one below it, a label over the printed limit, or a blank required field.

Verify emits `chrome_copy_repeat` when a label field repeats another site's chrome string at any length or a string of 4 or more words repeats on a prose field, and the network audit halts `CHROME_COPY_REPEAT` on the same comparison over pooled sites.
