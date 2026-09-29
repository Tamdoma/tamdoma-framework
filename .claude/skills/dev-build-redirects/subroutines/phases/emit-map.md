---
name: phases/emit-map
parent_skill: dev-build-redirects
version: "1.0.0"
description: Emit deterministic Cloudflare static redirect rules from the frozen approved redirect map.
inputs:
  required:
    - key: approved_redirect_map_path
      type: path
      description: Destination or input path for the frozen map.
    - key: public_redirects_path
      type: path
      path_class: write-destination
      description: Destination public/_redirects path.
outputs:
  - key: public-redirects
    type: path
---

# Emit Redirect Map

Run:

```bash
bun .claude/skills/dev-build-redirects/scripts/emit-map.ts \
  --approved <approved_redirect_map_path> \
  --output <public_redirects_path>
```

Record the final rule count and source-to-expanded-line attribution. Sources are path-only because Cloudflare Static Assets does not support matching query parameters there; destination query strings remain valid. Do not invoke a build; the following `dev-build-astro` phase owns rebuilding `dist/`.
