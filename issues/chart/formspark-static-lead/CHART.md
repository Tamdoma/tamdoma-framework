# Chart: formspark-static-lead

## Destination
Every framework-built Formspark form is a static POST with explicit `_redirect`, `_error` and `_append=false`; the thank-you and error pages are generated, noindex, sitemap-pruned pages; the `generate_lead` goal fires on a thank-you Page View with `form_name`/`form_location` seeded before the container loads; the AJAX mode and form-side `form_submit` custom event are gone from the subroutine, schema, validator, fixtures and analytics skill.

## Forks taken
- [ajax-retirement](forks/ajax-retirement.md): Q1: delete `ajax` everywhere; validator keeps the JSON probe transport.
- [lead-signal](forks/lead-signal.md): Q2: thank-you Page View trigger. Q3: exact path plus `form` query key plus sessionStorage flag, `_append=false`. Q4: delete the `form_submit` listener and custom event.
- [thank-you-pages](forks/thank-you-pages.md): Q5: page assembly emits the pages. Q6: shared page default with `form` query key; per-form path allowed.
- [sequencing](forks/sequencing.md): Q7: parallel. astro-mpa-generation merged before handoff, so no rebase is pending.

## Fog
None.

## Off route
- Locating the reporter's original double-count: never reproduced in isolation; retiring the class removes the need.
- Editing the dr-maintenance consumer repo or its GTM container from a leaf.

## Territory map
Single slot. Research split across forks/ajax-retirement.md, forks/lead-signal.md, forks/thank-you-pages.md, forks/sequencing.md.

Handed off 2026-09-18
