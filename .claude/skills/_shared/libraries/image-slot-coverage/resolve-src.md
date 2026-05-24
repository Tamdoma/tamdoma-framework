# Resolve Src

Resolution order:

1. Match typed known-external allowlist entries.
2. Reject unsafe forms: `data:`, `javascript:`, protocol-relative, and traversal paths.
3. Resolve absolute site paths under `dist_path`.
4. Resolve relative paths against the rendered page directory.
5. Mark unresolved or missing files as `BROKEN_SRC`.

Allowlist matching:
- `{ "type": "host", "value": "cdn.example.com" }` matches parsed URL host exactly.
- `{ "type": "prefix", "value": "https://cdn.example.com/v2/" }` matches trimmed `src` prefix.

The allowlist is the only way to permit external URLs or data URI prefixes.
