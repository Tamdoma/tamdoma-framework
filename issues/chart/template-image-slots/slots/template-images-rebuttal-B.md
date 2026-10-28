# Slot B rebuttal: template images

## Q1

none

## Q2

none on the proposed authoring, assignment and extraction contract. The final wired-source check remains disputed under Q3.

## Q3

Keep wired URL equality for reviewed assignments. A reviewed manifest key proves which image was selected, not which image the page now uses. `_shared/scripts/image-slot-assignment.ts`, `checkWired`, accepts any nonempty `src` and checks manifest slot presence. `dev-build-astro/scripts/extract-template-family.ts`, `loadAssignments` / `applyCompositionExtras`, binds correctly during extraction but cannot catch a later swap during data rewriting or wiring. `dev-build-astro/scripts/lib/composition/image-prop-wiring.js`, `validateImagePropWiring`, checks file existence and path safety, not correspondence to the selected asset.

Compare the reviewed assignment's identity through the existing site-media map with the actual wired `src`, before permitting reuse. A deliberately swapped, existing screenshot must fail. This verifies Q2's requested page-specific image outcome. Extending today's key-only custom exemption leaves that outcome unverified. Cost: pass the existing map into the wired checker, without another manifest or publisher.

## Q4

none
