# Render Changelog

Render sourced narrative lines into client-facing markdown.

1. Parse each claim line and require `[source:...]`.
2. Group changes by explicit `[area:...]` or `Product Updates`.
3. Keep language plain and client-facing.
4. Emit a typed claim-to-source map for validation.

Script owner: `scripts/render-changelog.ts`.
