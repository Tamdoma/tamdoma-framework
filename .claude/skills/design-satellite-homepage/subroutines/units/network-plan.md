---
name: network-plan
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Write the network homepage directions file, one industry-derived direction per site.
inputs:
  required:
    - key: directions_path
      type: path
      description: Path of the homepage-directions.json file this unit writes.
    - key: network_config_path
      type: path
      description: Path of the network config JSON naming the sites and client identity fields.
---

# Network Plan

Read the network config at `network_config_path`. Write `directions_path` as a JSON array:

```json
[{"site_id": "<site>", "direction": "<direction>"}]
```

Rules:

1. The array carries exactly one direction per site the config lists, covering every site and no other site.
2. Every direction names only industry-derived design ideas: visual language, typography, mood, composition. It never names the client's `name`, `brand`, `business_name_override`, or `domain`, and never names a site's real business name or domain.
3. No two sites share a direction. Each site gets a distinct direction so the rendered homepages diverge.

Before finishing, run:

```bash
bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <directions_path> <network_config_path>
```

A non-zero exit means the file is invalid: fix the named problem and re-run until it exits 0.
