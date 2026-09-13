# Mirrored checker drops sibling assertion

## Case

`site-identity-input` added `site-url-check.js` mirroring `sitemap-finalizer-check.js`. The sibling parses the config and asserts both the exact helper import (`hasExactImport`) and the call site; the new check regex-matched only `site: resolveSiteUrl(` and skipped the import assertion.

## Evidence

`sitemap-finalizer-check.js` reports `Missing sibling sitemap finalizer default import` via `analyzeConfig`; `site-url-check.js` has no equivalent, so a config calling `resolveSiteUrl` without importing it passes the check and crashes at config load.

## Learning

When a new check mirrors an existing one, diff the assertion set, not just the shape. Each assertion the sibling carries guards a failure mode; dropping one silently narrows coverage.
