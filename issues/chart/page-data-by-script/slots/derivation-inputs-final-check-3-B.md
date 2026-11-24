# Final-shape check round 3, slot B (page-data-by-script, derivation-inputs, 2026-11-24)

Read: slots/derivation-inputs-final-shape-3.md. Checked the [R3] lines only, on framework main cd021adb3d and Buffalo's working tree, read only. Break codes continue from round 2 (B19 to B24).

Result: four breaks (B25 to B28). Every other [R3] line holds.

## [C1]

- Gallery items from grammar plus image fold: holds on Buffalo. `custom/about-us.json` binds `photos` to four H3 slices and the section has four slots (`photo-1` to `photo-4`). One constraint: nothing ties slice to slot but position, so a count mismatch must halt. Committed photos hold `src`, `heading` and `caption` only, so the derived file gains `alt`, `width`, `height` and `candidates`.
- `field_roles` in the same edit, `block-map.test.ts` owed: holds.

## [C2]

- Lone link writes `{title, href}`: holds. `itemTitle` reads `title` and `itemHref` reads `href` in `section-content.ts`.
- Sub-field names are what the walk's components read, registry edited in the same leaf: holds.
- B25. The halt rule stops good sections. This is the fix I proposed in round 2, and its key was too coarse. `list-items` declares `items[].title` and `items[].description`, and it is also the role of the sentence-bullet sections. A regex census of Buffalo's writer list lines against the bound role gives lines with no bold lead, no link and no `Label:` start:

| Role | Component | Plain lines | Member sections |
|---|---|---|---|
| `list-items` | `comp-section-trust-signals` | 32 | 6 |
| `list-items` | `comp-section-feature-blocks` | 32 | 8 |
| `process-steps` | `comp-section-process-steps` | 5 | 1 |
| `related-links` | `comp-section-services-grid` | 4 | 2 |
| `child-listing` | `comp-section-service-area-map` | 1 | 1 |

  Example: homepage `trust-signals`, "A state-certified, licensed and insured pest control operator." The walk renders these as text through `itemTitle` and `itemBody`. Under the [R3] rule all 18 member sections halt. Fix: key the halt on the role's existing `required_fields`. A role that requires an item sub-field (`faq`, and the member-reading roles of the next line) halts on a line that matches no form. Every other role writes a text item.
- B26. `callout` does not fit testimonials. Its fields are `quote` and `attribution`, with no `items[]`. `SectionTestimonials.astro` binds `items`, so under `callout` that is an unknown (role, prop) pair and [C1] halts. A new role is needed. Size on Buffalo: 13 composition sections change role (10 testimonials, 2 office directory, 1 TV appearances). The composer writes `shape` (`design-create-compositions/kit/contracts.md`, rule 14 "Section shape declaration"), so the role guidance changes in the same leaf. Without it the next site writes `list-items` again, and with B25 fixed that renders blank with no halt.

## [C5]

- Plain JS module, `generated` skip kept for `/404`: holds.
- Checker imports the function, Step 4 scope names `status`: holds. `check-extracted-entries.js` runs under `bun` and already requires `.ts` and `.js` modules from `_shared`.

## [C6]

- B27. The writer does not set the section count. `custom-page.md` writes "one section per `inputs.sections` id, in order", and its checklist repeats that. `write-content/kit/contracts.md` says `sections` are "the route's wireframe section ids in order (prep Step 5c)". A "Status pages" line that asks for a second section either does nothing or contradicts that rule. Fix at the real producer: the wireframe stem list for a status page holds two sections.

## [C9]

- Source inputs optional, non-data edits keep their route: holds. `validate-handoff-schema.test.ts` pins `inputs.required.output_path` on both routes plus `repair` and `annotations_path`, and added optional inputs break none of them. The `analytics-config-contracts.test.ts` assertion is on the `arch-create-analytics-config` targeted route.
- B28. Source paths cannot go in `affected_files`. `review_deploy` passes them to `commitExactFiles`, and `exactProjectPaths` in `repo-provision.ts` halts `SOURCE_COMMIT_FAILED` ("declared source path escapes the project root") for any path outside `project_root`. `apply-site-annotations.md` declares `affected_files` relative to `output_path`. On Buffalo that is `website/`, and `.spec/` is its sibling. Fix: `affected_files` and `touched_files` list the derived files under `output_path`, and the source paths go in their own field. Not traced: whether `project_root` on a real review deploy is the Astro root or the repository root.

## Most important

1. B25: the halt rule as written stops 18 good member sections on Buffalo. Key it on `required_fields`.
2. B26: `callout` has no `items[]`. Testimonials need a new role, and the composer guidance moves with it.
3. B27 and B28: each fix sits one step away from where [R3] put it (wireframe stems, a separate source-path field).
