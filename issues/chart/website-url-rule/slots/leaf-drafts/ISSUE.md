---
slots:
  a: { harness: claude, model: claude-opus-5-5, effort: medium }
  b: { harness: claude, model: claude-opus-5-5, effort: medium }
---
# Issue: website-url-rule

- [build-routes](build-routes/brief.md): the Astro build serves each named-family member at its IA route through one root rest route file per family, links use recorded routes, `has_child_pages` follows the IA tree when the IA has one, and downstream route examples stop showing `/services/<service>`
- [url-rule](url-rule/brief.md) (blocked by build-routes): arch-create-ia states the operator's URL rule once, in a `URL Rule` section of `kit/contracts.md` (at most 2 path segments, main services at root, `/services` a hub only, a service in a town at `/<service>/<town>`, live URLs kept on rebuilds); the other IA files, two website blueprints and two audit guides point to it; recorded real local, national and e-commerce IA runs show the writer follows it
