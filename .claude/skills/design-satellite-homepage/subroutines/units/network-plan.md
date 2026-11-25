---
name: network-plan
parent_skill: design-satellite-homepage
version: "1.0.0"
description: Write the network directions file, one industry-derived direction plus one idea per page kind per site.
inputs:
  required:
    - key: directions_path
      type: path
      description: Path of the directions JSON file this unit writes.
    - key: network_config_path
      type: path
      description: Path of the network config JSON naming the sites and client identity fields.
    - key: network_root
      type: path
      description: Network root holding each site's 03-ia/sitemap.json.
  optional:
    - key: directions_violations
      type: array
      items_type: string
      description: "Violation list from the directions validator when the existing file failed it; absent when the file was missing."
---

# Network Plan

Read the network config at `network_config_path`. Write `directions_path` as a JSON array:

```json
[{"site_id": "<site>", "direction": "<direction>", "kinds": {"<page_kind>": "<idea>"}, "arrangements": {"<page_kind>": "<one-column|two-column|grid|stepped|split>"}, "lockup": "<integrated|separate>", "pinning": "<sticky|static>"}]
```

Rules:

1. The array carries exactly one entry per site the config lists, covering every site and no other site.
2. `kinds` carries one idea per page kind that site's sitemap uses — read each site's `<network_root>/<site_id>/03-ia/sitemap.json` (`network_root` arrives on the handoff inputs and the spec).
3. Every direction and every kind idea names design ideas: visual language, typography, mood, composition. Every motif, illustration, icon or decorative image a direction or kind idea names depicts something from the site's subject, read from the client `industry` and that site's `persona_angle` and `target_keywords` in `network_config_path` (a `per_site_overrides` entry's `target_keywords` included). Abstract geometric structure that depicts nothing is allowed. Neither may name the client's `name`, `brand`, `business_name_override`, or `domain`, nor a site's real business name or domain.
4. No two sites share a direction, and no two sites share the same idea for the same page kind. Sites differ through composition, typography, nav treatment, lockup, pinning and arrangements, never through a theme borrowed from another domain, so the rendered pages diverge while every site's art stays on its subject.
5. Every direction names its site's desktop nav treatment — an inline bar of links, a side rail, a grouped menu (dropdown, mega-panel or rail flyout), or the collapsed menu toggle — and the treatments vary across the network.
6. Every entry declares `lockup` — `integrated` (the site name is part of the logo artwork) or `separate` (a mark beside a text wordmark) — and `pinning` — `sticky` or `static`. On each run the gate prints each axis's value counts as coverage evidence; variety across the axes is a design judgment, not a refusal.
7. Every entry declares `arrangements` — one container arrangement per page kind that site's sitemap uses, keyed exactly like `kinds`, each value one of `one-column`, `two-column`, `grid`, `stepped` or `split`. The arrangement is that kind's container arrangement: the designer reads it on the site spec and arranges the kind's page container by it. On each run the gate prints each kind's arrangement counts across its participating sites as coverage evidence; variety is a design judgment, not a refusal.

Every site carries a drawn design constraint resolved from its network_id and site_id: the heading and body font families are picked from the spec's 4-family role shortlists and brand.accent/brand.accentHover in every palette scheme keep their hue inside the drawn interval (hue_centre ± hue_halfwidth degrees, wrapping at 360°) with HSL saturation at or above saturation_min%.

The resolved constraint overrides conflicting font or colour wording in an existing direction or kind idea. Write directions and kind ideas that steer the design inside each site's constraint rather than naming font families or accent colours it forbids.

## Repair mode

When `directions_violations` is present (the spec's `violations` field carries the same list), `directions_path` names an existing directions file that already held steering — it is both the old file and the write target. Read it, keep every direction and per-kind idea the violations do not name, and rewrite only the violating entries. A violation naming only an `arrangements` value adds or replaces that value and keeps every direction and idea text unchanged. Then run the gate below until exit 0.

Before finishing, run:

```bash
bun .claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts <directions_path> <network_config_path> <network_root>
```

A non-zero exit means the file is invalid: fix the named problem and re-run until it exits 0.
