---
name: phases/propose-map
parent_skill: dev-build-redirects
version: "1.0.0"
description: Build the proposed redirect map from the existing-URL inventory (a crawl and/or supplied URL lists), operator decisions, and assembled Astro page routes.
inputs:
  required:
    - key: existing_url_inventory_path
      type: path
      description: Canonical inventory produced by test-audit-technical-seo.
    - key: mapping_decisions_path
      type: path
      path_class: write-destination
      description: Canonical normalized mapping-decisions.json.
    - key: mapping_decisions_authoring_path
      type: path
      description: Operator-authored mapping-decisions.yaml.
    - key: pages_root
      type: path
      description: Assembled Astro src/pages directory.
    - key: proposed_redirect_map_path
      type: path
      path_class: write-destination
      description: Destination or input path for the proposal.
outputs:
  - key: mapping-decisions
    type: path
  - key: proposed-redirect-map
    type: path
---

# Propose Redirect Map

Run:

```bash
bun .claude/skills/dev-build-redirects/scripts/propose-map.ts \
  --inventory <existing_url_inventory_path> \
  --decisions-authoring <mapping_decisions_authoring_path> \
  --decisions-json <mapping_decisions_path> \
  --pages-root <pages_root> \
  --output <proposed_redirect_map_path>
```

The command normalizes and schema-validates the authoring YAML into the canonical JSON before proposal generation. Present every `unresolved` source and every dynamic route pattern in the execution log. Do not infer decisions for URLs that are not unchanged live routes.
