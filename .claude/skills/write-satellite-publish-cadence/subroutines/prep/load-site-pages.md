---
name: load-site-pages
parent_skill: write-satellite-publish-cadence
inputs:
  required:
  - key: network_root
    type: path
    description: Satellite network root directory.
  optional: []
  variants: []
---

# Load Site Pages

Derive each processed site's page set by intersecting `03-ia/sitemap.json` entries (order preserved) with `04-content/weave-manifest.json` slugs, and hash every body from `04-content/pages/<slug>.md`. Missing sitemap, manifest, or page file hard-fails `MISSING_INPUT`. Typed-empty sites require the sitemap only; manifest and page files apply to full-output sites.
