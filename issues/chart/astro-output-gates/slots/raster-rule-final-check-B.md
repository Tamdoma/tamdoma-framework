# raster-rule: focused final-shape check B, round 1

none.

The correction closes the public-assets-directory bypass raised in R7. The accepted contract is now the stated output rule, not proof of component use or image transformation.

Evidence, inspected 2026-11-08, tier better-than-training: installed Astro 7.3.3 `node_modules/astro/dist/assets/vite-plugin-assets.js`, `astro:assets:esm` load handler, calls `emitImageMetadata` with the build file emitter. In `node_modules/astro/dist/assets/utils/node.js`, `emitImageMetadata` emits the original `fileData` as the asset source. Thus an imported PNG rendered through its metadata src remains an unprocessed PNG and fails 2b. An unchanged imported WebP/AVIF can pass 2b, which is consistent with the newly specified output rule. Do not describe that permission as proof that Astro transformed or optimized those bytes.

The publisher-map lane preserves the previously inspected kept-logo behavior. Its entry URL can pass regardless of raster format. Removing the universal dimension claim and replacing both prohibition texts with this output rule match the concessions in my rebuttal. The proposed real-CLI cases cover the specific public-prefix and unprocessed-PNG corrections.
