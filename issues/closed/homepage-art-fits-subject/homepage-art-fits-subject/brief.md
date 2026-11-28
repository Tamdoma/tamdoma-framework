# Brief: homepage-art-fits-subject

## What

The network planner's rules 3 and 4 require every motif, illustration, icon or decorative image a direction or kind idea names to depict something from the site's subject (client `industry`, the site's `persona_angle` and `target_keywords`), with sites differing through composition, typography, nav, lockup, pinning and arrangement, never a borrowed theme, and abstract geometry allowed. The site designer is told package artwork relates to the site's subject and pages, that the subject wins over an off-subject motif in a direction, and that a variety reason is met without off-subject art. The directions check stops refusing subject words that also appear in a site name.

## Why

Tamdoma/tamdoma-framework#870: a foot-care network got plant, wave and street-map art because the planner's rules let sites differ by borrowed themes and the designer follows the direction word for word.

## Done-criteria

1. `network-plan.md` rules 3 and 4 state the subject-fit rule with its subject sources, the abstract-geometry allowance and the existing ban on naming the client, brand, business names and domains; `site-design.md` carries the artwork sentence including the variety-reason line. Model choice: the planner and designer choose the motifs and record them in the directions file and the saved package, which the reviewing seat reads; unproven and stated: the motifs a real network run picks, since no run is in this leaf.
2. `check-homepage-directions.ts` accepts a direction naming a word from any site's `persona_angle`, `target_keywords` or `per_site_overrides[].overrides.target_keywords` even when that word appears in a site name or domain, and still refuses a client or site name token found in none of those sources or `client.industry`. Proof: the leaf's own test, failing on the current exemption before the change.
