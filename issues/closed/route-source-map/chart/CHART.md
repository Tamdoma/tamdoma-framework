# Chart: Astro page tools know which files each page renders from

## Destination
The website build writes one page map (route, data file, template, source files). Paragraph coverage and the changelog link check both read it. An explicit canonical domain wins in the changelog.

## Forks taken
- [How tools learn which files a page renders from](forks/route-map.md): 3a (round 1): the build writes one page map both tools read.

## Open forks
None.

## Fog
None.

## Off route
- Inferring an import graph inside each consumer. Foreclosed by 3a.

Handed off 2026-09-28
