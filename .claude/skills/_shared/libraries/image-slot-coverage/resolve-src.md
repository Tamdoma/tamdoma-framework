# Resolve Src

Resolution order:

1. Match typed known-external allowlist entries.
2. Reject unsafe forms: `data:`, `javascript:`, protocol-relative, and traversal paths.
3. Resolve absolute site paths under `dist_path`.
4. Resolve relative paths against the rendered page directory.
5. Mark unresolved or missing files as `BROKEN_SRC`.
6. Mark existing local stand-ins as `STAND_IN_SRC`, a PASS-level review finding recorded in `classifications`/citations, not a FAIL.

CSS backgrounds from the browser second look are left out before this order when they are `data:`, or SVG backgrounds the approved list does not name (posters: `data:` only), so the allowlist cannot rescue them; a left-out slot background leaves the slot `EMPTY` rather than `BROKEN_SRC`.

Allowlist matching:
- `{ "type": "host", "value": "cdn.example.com" }` matches parsed URL host exactly.
- `{ "type": "prefix", "value": "https://cdn.example.com/v2/" }` matches trimmed `src` prefix.

The allowlist is the only way to permit external URLs or data URI prefixes.

Stand-in matching:
- `placeholder.svg` always classifies as `STAND_IN_SRC` after local file existence is proven.
- `placeholder`, `stock`, and `generic` match only as filename or path-segment tokens.
- `<video>` `poster`/`src`/`source` bindings resolve the same way as `media_kind: 'video'`; a missing `poster` binding is `EMPTY`. A video's file is its `src`, else its `data-src`.
- CSS `background-image` photos read in the browser second look (pages with an `EMPTY` slot or poster finding, at 1440 and 360 px) resolve the same way: local existence, allowlist, and stand-in rules. A `data:` background never fills a slot and an SVG background fills one only when the approved list names it; both are left out before resolution. A CSS photo that clears a missing poster must resolve like a `poster` attribute (exist locally or match the allowlist), takes no approved-list check (an SVG poster counts on cover and painted size alone), and must cover the video box painted at least as wide or as tall as the video.
- Local provenance exceptions can exempt token matches, but do not change external allowlist behavior.
