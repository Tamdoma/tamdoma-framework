# Chart: satellite-page-kind-enum

## Destination
`write-satellite-content` accepts every canonical page kind in front matter, so a `local_qa` site weaves with its true sitemap kinds, and the front-matter enum cannot drift from `CANONICAL_PAGE_KINDS` again.

## Forks taken
- [Enum source](forks/enum-source.md): direct item, no operator question; the enum is the constant, guarded by a test.

## Open forks

## Fog

## Off route
- Any change to `arch-differentiate-satellite-anatomy` sitemap kinds: they already carry all 14 kinds (data/sitemap.schema.json:99-101).

Handed off 2026-09-22
