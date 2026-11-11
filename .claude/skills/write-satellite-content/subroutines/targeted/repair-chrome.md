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
    description: Chrome repair brief written by verify; site_id, editorial_identity, and section_roots with display titles.
---

# Targeted Repair: Chrome

A repair unit whose `repair.kind` is `chrome`. Its findings carry item code `chrome_copy_invalid` or `chrome_copy_repeat`. The unit rewrites only the named site's `chrome.json`; it runs no assembly and writes no page body or evidence draft. The output is the file at `path` itself.

`repair.items` lists every finding as `<code>: <detail>` strings naming the site and field, with `chrome_copy_invalid` items additionally naming the route; resolve every item, then write the complete repaired file.

Per-code repair instructions arrive on the brief's remedies; the checks' details name the site and field.

`chrome_copy_repeat` rewrites only the fields named in the brief's `colliding_fields`, leaves every other field byte-identical, and makes each new string normalize-distinct from the brief's `peer_strings`; the uniqueness rule itself is in `subroutines/shared/chrome-copy-instruction.md`.

Every constraint in `subroutines/shared/chrome-copy-instruction.md` applies to the rewrite: labels keep meaning and stay within the limits, `strapline` is absent unless the identity supports it, and nothing is invented about the publisher.

Write the repaired file to `path` and stop. There is no evidence draft, no anchor judgment, and no assembly run.
