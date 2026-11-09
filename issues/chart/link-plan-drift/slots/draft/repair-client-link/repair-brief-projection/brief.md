# Brief: repair-brief-projection

## What

One pure helper in `.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts` projects a link-plan page's client link into the writer-facing `client_link` (url, anchor_type, anchor_text, position `body`), or none for an absent or footer placement. prepare-briefs uses it. verify-network's repairBrief removes any copied `client_link` and applies the projection to every page-style repair (copied prep base and synthesized base, every page kind). Dilutor-choice envelopes and display or chrome contexts carry no client link. verify-network validates every composed page-style repair brief against `data/page-brief.schema.json` before writing or dispatching it, halting through the existing verifier halt path with a named code, site, slug, repair path and schema errors.

## Why

Tamdoma/tamdoma-framework#572: repair briefs copied the planner's whole client link, including the planner-only `body_link_planning`, so `assemble-page.ts` rejected them with a schema error. Batch workers then assembled against the stale prep brief and the repair-specific content went unused. Prep already projected the link (brief-plan-projection), but repairs had their own copy and no check.

## Done-criteria

1. A verify-network repair for a top-N page with a body client link, whose link plan carries `body_link_planning`, emits a repair brief that the real `assemble-page.ts` accepts at the emitted repair path, with the plan's client link in the assembled body and the repair's refreshed update context present. This holds for a copied prep base and a synthesized base without prep.
2. A repair for a non-top-N page with a planned body link carries the projected four-field link; a repair for a page whose placement is footer or absent carries no client_link, even when its copied prep brief held one.
3. Every page-style repair base the verifier emits, including synthesized bases built from a real persona with a full editorial identity, passes `page-brief.schema.json`.
4. A composed page-style repair brief that fails the schema halts verify-network with the named code, site, slug, repair path and schema errors; the invalid payload is not written and no repair unit is dispatched for it. (A,B)
5. For the same plan input, prep retains its current projected body-link or no-link output and rejects a schema-invalid composed brief before writing it. (A,B)
