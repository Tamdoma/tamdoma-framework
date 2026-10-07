# Brief: mockup-asset-bundle

## What
Each mockup delivery folder is self-contained: its photos sit under its own `assets/` with prefix-safe relative URLs, and a source-to-delivery provenance map records each delivered file's pool source path, derivative hash and delivered path. Review, refine and publish use the delivery copy. Both assemblers, the inline page flow and design-create-mockup `SKILL.md:206` drop the "src resolves under media_path" rule. Mockup prep (blueprint and Direct mode) stages the declared photo pool from the managed photo tree before parallel builds, checks for a current optimization result and routes back to the optimizer when it is missing. Workers write delivery paths and never write binaries, and nothing is resized at mockup time. Logos are staged byte-for-byte with their hashes bound to the bundle. A later pool rerun never changes an existing bundle. The site build carries the exact reviewed derivative through a bundle-to-build adapter keyed by derivative path and hash, never re-resolving to the current pool file.

It consumes photo-intake-optimizer's managed photo tree and `photo-map.json` (staged bytes and their hashes). It produces the bundle provenance map and the bundle-to-build adapter consumed by mockup-video-delivery and site-media-publisher.

## Why
GitHub Tamdoma/tamdoma-framework#127: the mockup photo-path rule requires src under media_path while rendered variant review requires self-contained files, so every compliant mockup fails P1, and Lens cannot serve photos outside the uploaded folder.

## Done-criteria
1. A blueprint mockup walk with two designs produces two delivery folders whose HTML references only files inside the folder by relative URL. Under consumer-local Playwright (headless Chromium, trace on, no video), a load of each folder from the rendered review root and from a Lens-style prefix (`/<slug>/<design>/`) gets every photo with no request outside the folder (A,B). The rendered review itself stays on its product path.
2. Each folder's provenance map lists every staged file with pool source path, derivative hash and delivered path, and each delivered file's hash equals its map entry.
3. Prep stages the declared pool before builds start, and no worker writes a binary file (a worker attempt is refused). With no current optimization result, prep routes to the optimizer instead of building.
4. Logos staged into a bundle are byte-identical to their sources, with hashes in the provenance map.
5. Rerunning the photo optimizer after a source photo changes leaves every existing bundle byte-identical.
6. The bundle-to-build adapter, given a reviewed bundle, returns each reviewed derivative by path and hash. With the pool file since replaced, the adapter still returns the reviewed bytes, and a missing reviewed derivative is a named error.
7. No producer prose, assembler or checker in design-create-mockup states the "src under media_path" rule.
8. Real run (A,B): the criterion 1 walk is recorded once with the changed builder and assembler instructions (model, date, source revision and capture command). It is replayed in `bun run hooks:selftest` through the real prep staging, provenance map and adapter, and shows workers writing delivery paths and no binary.
9. Spine (A,B): this leaf adds the mockup bundle stage (builder and assembler replay, then the real bundle and adapter) to the media spine in `bun run hooks:selftest` and deletes its stand-in.
