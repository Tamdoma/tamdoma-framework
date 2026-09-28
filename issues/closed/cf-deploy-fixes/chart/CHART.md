# Chart: pitch deploys reach workers.dev and all-noindex landing sites deploy

## Destination
A pitch whose target is a `*.workers.dev` host deploys with `workers_dev: true` and no custom-domain route. A site whose built pages are all noindex deploys without a sitemap, and the skip is recorded.

## Forks taken
- [How deploy knows a site is all noindex](forks/noindex-source.md): 1a (round 2): derive it from the built pages, skip the sitemap and record the skip.

## Open forks
None.

## Fog
None.

## Off route
- Mixed-indexability sites. They keep requiring a sitemap.

Handed off 2026-09-28
