# Resolve Src

Resolution order:

1. Match typed known-external allowlist entries.
2. Reject unsafe forms: `data:`, `javascript:`, protocol-relative, and traversal paths.
3. Resolve absolute site paths under `dist_path`.
4. Resolve relative paths against the rendered page directory.
5. Mark unresolved or missing files as `BROKEN_SRC`.
6. Mark existing local stand-ins as `STAND_IN_SRC`, a PASS-level review finding recorded in `classifications`/citations, not a FAIL.

The browser reads visible background URL layers at 1440 and 360 px on pages with a missing picture. It skips `data:` backgrounds before resolution. It decodes local URL paths as the static server does and checks each distinct file, including responsive variants.

Allowlist matching:
- `{ "type": "host", "value": "cdn.example.com" }` matches parsed URL host exactly.
- `{ "type": "prefix", "value": "https://cdn.example.com/v2/" }` matches trimmed `src` prefix.

The allowlist is the only way to permit external URLs or data URI prefixes.

Stand-in matching:
- `placeholder.svg` always classifies as `STAND_IN_SRC` after local file existence is proven.
- `placeholder`, `stock`, and `generic` match only as filename or path-segment tokens.
- Local provenance exceptions can exempt token matches, but do not change external allowlist behavior.

A video uses `src`, else `data-src`, plus any `<source src>` bindings. A missing poster stays `EMPTY` unless a visible CSS layer covers that video's box and paints at least as wide or tall at the same viewport. A CSS poster, including an SVG, requires the same file or allowlist check as a poster attribute. Only slot fillers require approval. An SVG background can fill a slot only when the approved list names it.
