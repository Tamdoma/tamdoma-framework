# Map A: composition-contracts

Framework main 0977bcd96b, read 2026-11-21. Tier: better-than-training (inspected code) unless noted.

## M1 · #742 phone set

- Live: `check-candidate-bindings.js` stores one `--phone` (flag loop) into `businessContact`; `candidate-binding.js` contact rule compares every `tel:`/phone prop to one `expectedPhone`. `composition-validator.md` Gate 13 bullet tells the agent to read `business/info.md` `phone`. Buffalo records are prose markdown (`business/info.md` "Main phone", "Niagara Falls office phone"; `locations/<slug>/info.md` "Phone:"), no schema (`_shared/schemas` has no phone field).
- O1 (pick): port Buffalo's comma-separated `--phone` set; membership test; Gate 13 bullet says pass every phone the business records list. Cost: one prose line in composition-validator.md (finalize recording family input).
- O2 rejected: checker parses business records itself. Records are free prose with no phone field, so the parse would be a text match on prose, and it adds a parser.
- O3 rejected: per-page phone selection by the agent. More agent choice, same outcome.
- Pitfalls: a third number not in the records must still fail (done-criterion); landing invocation takes the same flag (both Gate 13 commands); email stays single.

## M2 · #743 reviewed media identity

- Live: `image-slot-assignment.ts` assign labels every custom fill and every `by_page` member `pool_revision: 'reviewed'`, whatever tree it names; it already claims a pool entry when the fill equals a photo-map `source_path`. `site-media-publisher.ts` honors `reviewed` only inside the bundle (`containedIdentity`) or the brand lane by exact path, else `derivativeMissing`. Buffalo's fill is the photo-map `output_path` (`media/web/photos/hero/...-8b7d94f9.webp`), byte-identical to the bundle copy `mockups/assets/photos/hero/...`.
- O1: composer prose rule in `page-composition.md` Step 6b: `media_path` is the mockup `src` resolved against the mockup file's folder. Fixes the producer, but it is a model rule and changes the design-compose-batch delivered prompt (composition-spine compose recordings).
- O2 (lean): the assigner owns the label. Bundle or brand-lane path stays `reviewed`; a photo-map entry (by `source_path` or `output_path`) becomes that entry's pool identity (`source_path`, `output_hash`, pool revision) and is claimed; anything else fails at assign with `SITE_MEDIA_DERIVATIVE_MISSING`. One script owns identity, no prose, no recording input change, the publisher unchanged. Cost: loses the "reviewed" label for a managed-tree fill, which is only a label; bytes are the same derivative.
- Rejected: publisher accepts the managed tree as reviewed (new acceptance path, 4a); basename or hash joining (publisher comment forbids it).
- Open: does anything downstream need `reviewed` on a mockup image (provenance, alt text, review evidence)? Does an `output_path` fill exist in other recordings?

## M3 · #744 family key

- Live: `family-membership.ts` `loadCompositions` sets `templateType` (lowercased, field wins over basename) as the family key; `familyOf` and the printed `families` map key by it, so two templates sharing a type overwrite in `families` and pass `PAGE_IN_TWO_FAMILIES`.
- Readers of `families`: `image-slot-assignment.ts` (`templateEntities.get(t.templateType)`, so a shared type gives both template docs the surviving page list: wrong image slots, silent), `extract-template-family.ts` `--family/--members` (writes `src/data/<family>/<unit_id>.json`), `finalize/coverage.md` scope, `unit-outcomes.ts` `script_families[review_for]`, `reader-consistency.test.ts`, `build-routes.test.ts`.
- O1 (pick): key families by the template file identity (basename); `templateType` stays an attribute. Readers look up by the file key they already hold. Single-type recordings (`templates/service.json`, type `service`) keep the same key.
- O2 rejected: fail on shared templateType. The prep plans one template unit per wireframe group sharing a type, so it refuses valid plans.
- Material fork: the data folder. If `--family` becomes the basename, `src/data/service-location-sanborn/` appears beside `src/data/service-location/`; route files and registries that glob `src/data/<templateType>/` would miss members. Keep the data folder at templateType (unit ids are unique, folders merge cleanly) or move it to the file key with every reader? Needs a reader inventory (page-assembly, `_registry.ts`, route templates).

## M4 · #748 item 1 form rule

- Live: `candidate-binding.js` `isForm` reads component Props; the CTA block's Props-wide action/submit sweep emits `blank-shown` for every unbound alias. The `shown` loop already checks shown props and honors `outside`. Reached from both `check-candidate-bindings.js` and `check-extracted-entries.js` (`checkBinding`).
- Pick: port Buffalo (binding-side `isForm` over `shown` plus bound props; sweep deleted). Seed's Done when is concrete and one-right-answer.
- Overlap only: extraction-lane `shown-rule-one-definition` owns blank-shown handling in `check-extracted-entries.js` and `shownFieldErrors`, not `isForm`; `loader-props-forms` owns `componentPropsFor`. No consumed output.

## M5 · #748 item 2 fragment on built output

- Live: `check-candidate-bindings.js` joins every inner id of each mounted component from the library specimen (`libraryAnchors`) into the route's fragments, so a variant that does not render the id passes. No built-output checker under dev-build-astro or test-verify checks fragment ids (grep).
- Pick: keep the href-gate `missing-fragment` check (4a: nothing else catches it on built output). Seed rules out the composition-time variant-aware check.
- Pitfalls: ids rendered only client-side (client:only islands) would be false findings; `#` and `#top` pass; a fragment to a page outside dist is skipped; percent-decoding. Who repairs a `missing-fragment` finding (composition owner) needs the finding-owner route (`gate-repairs.ts` `REPAIR_OWNERS`).

## Split (draft)

Four completion owners, five leaves: `contact-phone-set` (#742), `reviewed-media-identity` (#743), `family-file-key` (#744), `binding-form-rule` and `fragment-href-gate` (#748, one issue). No consumed-output edge seen.

## Questions for the merge

- Q-A1: which composition-spine replays read the Gate 13 bullet or Step 6b, and would a prose line owe a re-record under N1?
- Q-A2: the data folder fork in M3.
- Q-A3: does `href-gate` run where client-only islands exist (Svelte islands per dev-build-astro)?
