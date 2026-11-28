# Brief: page-data-build-entry

## What

Make the framework build derive page data: one build entry command runs media publish, then the derivation, clearing only the files of its own units, then CSP policy and `astro build`, and every framework build phase and gate calls it. Remove the post-derivation page-data writes, and send hand edits of page data to their source. Consumes the derivation and the switch from page-data-spine-rerecord, so it writes at the derived path pages already read.

## Why

Stored page data goes stale against the writer pages (#823). Image-prop wiring and the media steps write into page data after extraction recorded its hash, so every image change costs a no-change extraction run to re-record (#835); with the derivation owning every byte of its files and no extraction unit, that record cannot go stale.

## Done-criteria

1. After a writer page changes, the next run of the build entry command shows the change in the built page with no other step.
2. A derivation run deletes data files of removed units by its own unit file list, never by folder, and leaves `shared/`, `analytics.public.json`, `/404` data, offer receipt data and family folder files it does not write (`_section-map.ts`, `_types.ts`, `_registry.ts`) in place.
3. #835: website template and custom image fields come from the derivation pass (composition, `assignment-manifest.json`, map entry). `image-prop-wiring.md` Step 5 no longer writes website page data (offer data and the satellite adapter keep it; the published-byte check stays after publish). `media-asset-integration.md` Steps 4, 4B and 5 and `team-data-integration.md` Step 5 no longer write page data, their inputs read by the derivation where given; `offer-scoping/run-fixtures.ts` follows, and the website fixtures of `verify-image-prop-wiring-fixtures.js` move to typed-prop data so its `verify-composition-coverage.js` image gates keep their cases. After an image binding changes, the next build entry run shows the new image with no extraction run and no re-record. `site-media-publisher.ts` is unchanged: publish runs before the derivation, and `derive --check` is clean after publish.
4. The site's own `npm run build` stays `astro build`, and `phases/rebuild.md`, deploy and client handover build committed data without `.spec/` or `.claude/`.
5. A first-walk writer page that does not fit its composition stops the build entry command naming file and line.
6. `targeted/apply-change.md` and `targeted/apply-site-annotations.md` take optional writer and composition inputs, required only when the target is derived page data. Such a round edits the writer page or composition, ends through the build entry, lists the rewritten derived files in `affected_files` and `touched_files` and the source paths in their own field. Rounds with other targets keep their route (`validate-handoff-schema.test.ts` passes).
