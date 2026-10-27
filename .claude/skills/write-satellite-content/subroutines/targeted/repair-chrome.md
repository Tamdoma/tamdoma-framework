---
name: repair-chrome
parent_skill: write-satellite-content
inputs:
  required:
  - key: path
    type: path
    description: The site's 04-content/chrome.json file this unit rewrites.
  - key: spec_path
    type: path
    description: Chrome repair brief written by verify; site_id, editorial_identity, section_roots with display titles, and the label constraints.
---

# Targeted Repair: Chrome

A repair unit whose `repair.kind` is `chrome`. Its findings carry item code `chrome_copy_invalid` or `chrome_copy_repeat`. The unit rewrites only the named site's `chrome.json`; it runs no assembly and writes no page body or evidence draft. The output is the file at `path` itself.

`repair.items` lists every finding as `<code>: <detail>` strings naming the site and field, with `chrome_copy_invalid` items additionally naming the route; resolve every item, then write the complete repaired file.

## Item resolutions

- Missing or blank `nav_labels` entry for a selected route — write a label of 1-3 words and at most 22 characters that keeps the destination's meaning.
- Label for a route not in `nav_routes` — drop the entry.
- `nav_routes` missing on a site at renderer >=1.12.0 — write the ordered selection per `subroutines/shared/chrome-copy-instruction.md`, then ensure every route has a label.
- `nav_routes` present on a site pinned below 1.12.0 — drop the `nav_routes` key; the frozen renderer cannot consume it.
- `nav_routes` route not in the sitemap, `noindex`, or listed twice — remove the offending entries; when the sitemap lacks the route entirely, the repair must not invent a page, so pick the closest valid route or drop it.
- Section root omitted from `nav_routes` and not linked from the home page — either add the route to `nav_routes` (with its label), or leave it out only if the home page body already links it.
- Label over 22 characters — shorten it to at most 22 characters, 1-3 words, keeping the meaning.
- Blank required field, including a present-but-blank `strapline` — rewrite it from the brief's `editorial_identity`, or drop the `strapline` key when the identity does not support one.
- Unparseable or shape-wrong file — rewrite the whole file to the contract shape in `write-satellite-content/data/chrome.schema.json`.
- `chrome_copy_repeat` finding — rewrite only the fields named in the brief's `colliding_fields`, leave every other field byte-identical, and make each new string normalize-distinct from the brief's `peer_strings`; the uniqueness rule itself is in `subroutines/shared/chrome-copy-instruction.md`.

Every constraint in `subroutines/shared/chrome-copy-instruction.md` applies to the rewrite: labels keep meaning and stay within the limits, `strapline` is absent unless the identity supports it, and nothing is invented about the publisher.

Write the repaired file to `path` and stop. There is no evidence draft, no anchor judgment, and no assembly run.
