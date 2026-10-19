# Brief: satellite-no-inert-form

## What
A new satellite renderer version renders no form on contact pages. The contact and thank-you templates make no claim of sending, receipt or reading. Existing pins stay until an explicit upgrade. The sitemap keeps its thank-you page (A,B).

## Why
The renderer emits an inert GET form (`.claude/skills/dev-render-satellite/renderers/1.7.0/render.js`, `render-page.ts:403`, `:428`) and the templates claim receipt (`.claude/skills/write-satellite-content/subroutines/targeted/page-kind-contact.md:20`, `page-kind-thank_you.md:17`), so visitors send messages nothing receives (#297).

## Done-criteria
1. A site rendered with the new version has no `<form>` on any page.
2. A site pinned to an earlier version renders as before until an upgrade pin is applied.
3. Freshly written contact and thank-you bodies make no claim that a message was sent, received or will be read.
4. Freshly written contact and thank-you copy reaches rendered pages with no form and no receipt claim in a real network build at this leaf's head, recorded with revision, date and command.
