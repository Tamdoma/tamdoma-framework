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
    - key: pages_root
      type: path
      description: Assembled Astro src/pages directory, read for static routes when deciding which slash forms to emit.
outputs:
  - key: public-redirects
    type: path
---

# Emit Redirect Map

Run:

```bash
bun .claude/skills/dev-build-redirects/scripts/emit-map.ts \
  --approved <approved_redirect_map_path> \
  --output <public_redirects_path> \
  --pages-root <pages_root>
```

Record the final rule count and source-to-expanded-line attribution.

Emission writes the rendered rules inside a marked region of `public/_redirects`:

```
# tamdoma:redirects:begin
<rendered lines>
# tamdoma:redirects:end
```

Every line outside the region stays byte-exact. With no existing region the block is inserted immediately before the first non-blank, non-`#`-comment line; a file holding only comments and blanks takes it at the end. A missing or empty file ends up holding the region only. An existing region is replaced in place, so re-emitting the same map changes no byte. Marker lines are matched by trimmed whole-line equality; an unclosed, repeated, or stray marker refuses emission naming its `line <N>`.

A foreign line equal in source, target and status to an emitted rule stands, regardless of field spacing. A foreign line of exactly 3 whitespace-separated fields whose first field equals an emitted rule's source but whose target or status differs refuses emission before any write; stderr names both lines and points at `redirect-map-review`. Emission is atomic: content goes to `<output>.tmp` then `rename`. Sources are path-only because Cloudflare Static Assets does not support matching query parameters there; destination query strings remain valid. A path-like source emits both slash forms. For `redirect` and `merged` rows, skip a form equal to the row's target path and the twin form — the form other than the map's own source — when it is a static route of the new site read from `pages_root`; a twin matching only a dynamic `[slug]` pattern is still emitted. An `external` row keeps every form, including a twin that is a static route; the continuity verifier refuses any emitted form that shadows a built page. Do not invoke a build; the following `dev-build-astro` phase owns rebuilding `dist/`.
