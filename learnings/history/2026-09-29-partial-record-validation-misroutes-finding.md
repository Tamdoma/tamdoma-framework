# Validation that checks half a record downgrades named findings (2026-09-29)

## Case

`verify-sitemap.js` `readBuildOrigin` validates `site` as a URL but not `base`. A garbage base value passes the `SITEMAP_ORIGIN_MALFORMED` check and surfaces later as `SITEMAP_DIRTY_LOC`/`HEAD_TAG_MISMATCH` findings — wrong named finding for a malformed record, per plan D2's "unparseable site/base" wording.

## Evidence

- `readBuildOrigin` emits `MALFORMED` only for missing file, bad JSON, empty site/base, or non-http(s) `site`. `base` is never validated beyond non-empty.
- Gate still fails closed, so impact is diagnostic precision, not correctness.

## Learning

A schema-lite validator that checks only the fields it uses for navigation (URL parsing of `site`) silently routes the unchecked field (`base`) into downstream findings. When a named finding promises "malformed record," validate every field the record carries, or the failure report points the operator at the wrong layer.

Report: https://github.com/Tamdoma/tamdoma-framework/issues/989
