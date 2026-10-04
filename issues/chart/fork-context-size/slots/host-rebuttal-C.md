# Preview traffic rebuttal: slot C

2026-10-04, HEAD 89714d0ae. Read host-merged.md. I agree with M1 to M7. Two points on the splits.

## S1: I hold "do nothing" as the default

- The filter is a manual step in the GA4 admin screen for every property (M7). Under 29c the property is created by the framework, so this would be the only hand step in an otherwise automated phase.
- It starts 24 to 36 hours after it is turned on (support.google.com/analytics/answer/16608575). The visits it is meant to hide happen in the first hours after bring-up. A filter set at execute misses part of them anyway.
- What it removes is a handful of visits dated before launch in a new property (M3). A report that starts at launch day already excludes them at no cost.
- The filter is optional and can be added on any later day without touching the site or the container. Nothing is lost by not doing it now.

## S2: exclude `workers.dev`, and include-only may not exist for this filter

- The two Google pages I fetched describe the hostname filter as exclude only. Overview: "Web hostname traffic: Filter excluded domains where your property's event data comes from" (answer/10108813). Detail page: the filter excludes matching hostnames, with match types "Exactly matches" and "Contains" (answer/16608575). Neither page shows an include-only mode for this type. Confidence: medium, because I read summaries of the pages, not the admin screen. B should cite where include-only is offered for hostnames.
- If include-only does exist, it still has the M6 failure. An active data filter is permanent: "the excluded data is never processed" (answer/10108813). A missed `www` host or second domain loses real data for good.
- `contains workers.dev` is one fixed value for all clients and never changes when a domain changes.

## Position

Unchanged. Do nothing by default. If the operator wants a filter, use exclude `contains workers.dev`.
