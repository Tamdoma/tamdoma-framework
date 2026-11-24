# Brief: parity-mockup-scope

## What

Copy the walk's `verify-variant-parity.ts`, `design-create-components/kit/contracts.md`, `component-construction.md` and `fail-layout-box/dist/index.html` byte for byte (identical between the walk base and main), and its six fixture folders, with the self-test green. Then change inputs: the CLI becomes `--variant --library --dist --out`, reading `_variant-code/manifest.json` and `_motion-record.json` beside the library HTML file; `--code` and `--record` are removed and each fixture's `manifest.json` and `record.json` move to those names with contents unchanged. A carried selector absent in dist fails naming both readings: the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns `_variant-code/`). Parity enters `dev-build-astro/verification-gates.json` on `build-verify` with `${chosen_variant_path}`, `${component_library_path}`, `${dist_root}`, an `--out` folder under `${project_path}`, `timeout_ms` 600000 and only files in `artifacts`; it joins `gate-route-binding-replay.test.ts`'s `deferred` set. Every blueprint that dispatches development-build-verify binds `chosen_variant_path` and `component_library_path` there, and `gate-route-binding-live-list.test.ts`'s handoff gains both. A project with no `_variant-code/` passes with a no-op line. The parity prose step in `post-build-gate.md` is deleted; the walk's scope sentence is not applied.

## Why

Variant parity failed valid builds on items 1 to 7 of Tamdoma/tamdoma-framework#809 (checks of what the site, not the mockup, owns); the walk fixed them locally and the operator's decision makes that fix canonical after verifying the walk. Item 8, a client-review footer change, failed `code-selectors` with no message naming who owns `_variant-code/`. Parity runs from prose today, recorded by nobody.

## Done-criteria

1. `bun run test:variant-parity` passes after the byte-for-byte copy with the six walk fixtures, and again after the input change.
2. A dist missing a carried selector fails `code-selectors` with a message naming both readings and both owners.
3. The runner on `build-verify` runs parity from the bound keys in each of the five blueprints' handoff shape; a project with no `_variant-code/` passes with the no-op line; `gate-route-binding-live-list.test.ts` and `gate-route-binding-replay.test.ts` pass.
4. `post-build-gate.md` holds no parity command.
