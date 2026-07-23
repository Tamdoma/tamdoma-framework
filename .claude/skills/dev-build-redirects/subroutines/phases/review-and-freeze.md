---
name: phases/review-and-freeze
parent_skill: dev-build-redirects
version: "1.0.0"
description: Rebuild the proposal from edited decisions, halt on unresolved items, and write the canonical approved redirect map.
inputs:
  required:
    - key: existing_url_inventory_path
      type: path
    - key: mapping_decisions_path
      type: path
    - key: pages_root
      type: path
    - key: proposed_redirect_map_path
      type: path
    - key: approved_redirect_map_path
      type: path
outputs:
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
  --decisions <mapping_decisions_path> \
  --pages-root <pages_root> \
  --proposal-output <proposed_redirect_map_path> \
  --approved-output <approved_redirect_map_path>
```

On unresolved entries, return a concrete halt containing every source. The extension phase checkpoint is the operator approval boundary after this deterministic freeze succeeds.
