# Brief: repeat-evidence-list

## What

A new CLI, `.claude/skills/test-verify/scripts/find-repeated-passages.ts <manifest.yaml> [--units <unit_id>[,<unit_id>...]]`, reads a write-content manifest and its pages and prints `{"candidates":[...]}`: groups of prose passages, table rows included, repeated across pages of the same frontmatter `page_type`. Each group names the page that keeps the passage (shallower route first) and each page asked to change, with `unit_id`, the passage text and the matching text on the kept page. Legal and custom pages, approved spans (both marker forms), review quotes and headings are never compared. With `--units`, only selected pages are asked to change; untouched pages are read as comparison only. The script never fails a check: exit 0 on readable input, exit 2 with the reason on stderr for usage errors or unreadable input. `check-writing-pages.ts` is not changed.

## Why

The website review spent 78% of its 1,458 edits on cross-page repeats it found by reading sibling pages (Tamdoma/tamdoma-framework#729). Cross-page repeats move to content-writing-verify, which a model decides from this list (repeats-move-to-verify, waiting on its grant). The list is evidence, never a verdict.

## Done-criteria

1. On a synthetic manifest where a deeper-route page repeats a long sentence of its parent-route sibling of the same `page_type`, the CLI lists one group keeping the parent page and asking the deeper page to change, and exits 0. Proof: the script's own CLI test, with one deliberate break turning it red.
2. A link-table row repeated across sibling pages with only the link name changed is listed like prose. Proof: same CLI test.
3. Legal and custom pages, text inside approved spans, review quotes and headings never appear in any group, even when repeated verbatim. Proof: same CLI test.
4. With `--units`, a passage shared by a selected page and an untouched page always names the selected page as the one to change, even when the selected page has the shallower route, and untouched pages never appear as pages to change. Proof: same CLI test.
5. A missing or unreadable manifest exits 2 naming the path on stderr. Proof: same CLI test.
