# Chart: redirect-inventory

## Destination
The redirect-continuity inventory builds from a real crawl of a static site: it reads a crawl CSV with a BOM, keeps only HTML pages and PDFs with a visible count of excluded rows, handles URL fragments, and crawls with a chosen approved profile, proven on one real crawl.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Crawl input](forks/crawl-input.md): How are hashbang app routes treated, and does the inventory pass an approved profile to its own crawl or read an existing crawl folder?

## Fog
- Whether the approved profile technical-audit-v1 renders JavaScript. C says it does. Its doc names only structured-data extraction (`integrations/seo-spider/docs/spider-config.md:88`). LOW CONFIDENCE.

## Off route
None.

## Pending steps
None.
