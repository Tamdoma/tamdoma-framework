# Extract Image Slots

Slot discovery is deterministic and ordered.

1. Read `.render-coverage-report.json` when present. Treat `renderCoverage.imagePropWiring.perPage` as a freshness witness, then derive concrete slot identity from post-wiring route data files containing `images[]`.
2. Read `_component-map.json` and route data files. Any data entry whose `component` resolves to metadata with `requiresImage: true` declares one required slot even when `images[]` is absent.
3. Read `06-images/image-manifest.json` only when the producer or verifier handoff names `image_slots_path`.
4. When the first three sources find no slots for a rendered page, inspect rendered HTML elements with `data-slot="image"`.

The canonical slot identity is route, component or section id, and slot id. The first source that declares an identity wins.
