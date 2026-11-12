---
name: phases/review-and-freeze
parent_skill: dev-build-redirects
version: "1.0.0"
description: Rebuild the proposal from edited decisions, halt on unresolved items, and write the canonical approved redirect map.
inputs:
  required:
    - key: existing_url_inventory_path
      type: path
      description: Canonical inventory produced by test-audit-technical-seo.
    - key: mapping_decisions_path
      type: path
      description: Canonical normalized mapping-decisions.json.
    - key: mapping_decisions_authoring_path
      type: path
      description: Agent-drafted mapping-decisions.yaml.
    - key: pages_root
      type: path
      description: Assembled Astro src/pages directory.
    - key: proposed_redirect_map_path
      type: path
      description: Destination or input path for the proposal.
    - key: approved_redirect_map_path
      type: path
      path_class: write-destination
      description: Destination or input path for the frozen map.
outputs:
  - key: mapping-decisions
    type: path
  - key: proposed-redirect-map
    type: path
  - key: approved-redirect-map
    type: path
---

# Review And Freeze Redirect Map

Run:

```bash
bun .claude/skills/dev-build-redirects/scripts/review-and-freeze.ts \
  --inventory <existing_url_inventory_path> \
  --decisions-authoring <mapping_decisions_authoring_path> \
  --decisions-json <mapping_decisions_path> \
  --pages-root <pages_root> \
  --proposal-output <proposed_redirect_map_path> \
  --approved-output <approved_redirect_map_path>
```

Re-normalize the edited authoring YAML into the canonical JSON before rebuilding the proposal. On unresolved entries, return a concrete halt containing every unresolved source and every excluded source with its reason and confirmation. On success, print the same itemized exclusion evidence. Read the `fan_in` and `live_routes` fields in each result line for the fan-in view when judging exclusions: map old URLs one by one to the most relevant new page, consolidate only content that truly merged, and keep redirects in place for at least a year, following Google's site-move guidance. The extension phase checkpoint is the operator approval boundary after this deterministic freeze succeeds.
