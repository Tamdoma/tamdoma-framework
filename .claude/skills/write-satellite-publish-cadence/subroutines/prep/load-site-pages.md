---
name: load-site-pages
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_id
    type: string
    description: Satellite network id.
  optional: []
  variants: []
---

# Load Site Pages

Derive each full-output site's page set by intersecting `03-ia/sitemap.json` entries (order preserved) with `04-content/weave-manifest.json` slugs, and hash every body from `04-content/pages/<slug>.md`.

Page ids in the proposal are the sitemap slugs. The engine refuses `PROPOSAL_PAGE_UNKNOWN` when an idea names a page outside that intersection, so propose only loaded page ids. A missing sitemap, manifest, or page file is `MISSING_INPUT`. Typed-empty sites need no page set.
