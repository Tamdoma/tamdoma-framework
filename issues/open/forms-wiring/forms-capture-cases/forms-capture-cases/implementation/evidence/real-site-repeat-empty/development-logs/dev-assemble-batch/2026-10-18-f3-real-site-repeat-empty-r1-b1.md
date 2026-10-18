---
skill: dev-assemble-batch
result: DONE
status: success
coverage: complete
units:
  - unit_id: index
    result: done
    outputs:
      - /website/f3-repeat-empty/src/pages/index.astro
  - unit_id: about
    result: done
    outputs:
      - /website/f3-repeat-empty/src/pages/about.astro
inventory:
  - /website/f3-repeat-empty/src/pages/index.astro
  - /website/f3-repeat-empty/src/pages/about.astro
---

# dev-assemble-batch f3-real-site-repeat-empty-r1-b1

Turns: 2 (no lookup rounds)

## Units

- index (`/`, HOME root, `src/pages/index.astro`): sections hero (comp-hero -> PageHero), body (comp-body -> ContentBlock), joined by consumer IDs `hero`, `body`.
- about (`/about/`, CUSTOM, `src/pages/about.astro`): section body (comp-body -> ContentBlock), consumer ID `body`.

## Schema

One JSON-LD script per page. `@graph` is `schema_facts.graph` verbatim, `</script` escaped, no residual tokens.

## Checks

- Fidelity: no `fidelity_source`, gate skipped.
- Orphan keys: none.
- Unrendered keys: none.
- Forms: none, no forms-config-v1 entries.

## Page bindings

- route: / | data_file: src/data/_approved/index.json | template: src/layouts/BaseLayout.astro | sources: [src/data/_approved/index.json, src/layouts/BaseLayout.astro, src/pages/index.astro]
- route: /about/ | data_file: src/data/_approved/about.json | template: src/layouts/BaseLayout.astro | sources: [src/data/_approved/about.json, src/layouts/BaseLayout.astro, src/pages/about.astro]

## Notes

The layout is assumed at `src/layouts/BaseLayout.astro` with `title`/`description` props and a `head` slot for JSON-LD. The worker may not read it, so the build must confirm this.
