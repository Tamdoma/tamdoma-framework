---
name: phases/propose-map
parent_skill: dev-build-redirects
version: "1.0.0"
description: Build the proposed redirect map from the existing-URL inventory (a crawl and/or supplied URL lists), agent-drafted decisions, and assembled Astro page routes.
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
      description: Agent-drafted mapping-decisions.yaml.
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

The command normalizes and schema-validates the authoring YAML into the canonical JSON before proposal generation; the script supplies facts only and makes no routing judgment. A source is marked `live-route` only when it equals a static route exactly; assembled `src/pages` routes never end in `/`, so on a directory-built site the proposal still marks `/about` `live-route` and the continuity verifier, which reads `dist/`, decides the final form. Each `unresolved` source whose slash twin is a static route is reported as `slash_twins` on the result line for the agent to decide. Present every `unresolved` source and every dynamic route pattern in the execution log. Then draft a decision with a `reason` for every `unresolved` row, judging from the old path, the available new routes, and the assembled source pages. An existing decisions file is kept and extended, never rewritten from scratch, so a rerun keeps earlier decisions. On a first run with no authored file the script materializes an empty decisions JSON, the authoring YAML is the durable decisions record a rerun keeps and extends, and the canonical JSON is regenerated on every materialize call. The checkpoint approves the drafted decisions.
