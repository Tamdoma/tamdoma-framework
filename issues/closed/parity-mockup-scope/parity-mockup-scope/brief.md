# Brief: parity-mockup-scope

## What

Land the Buffalo walk's variant parity fix on main: `.claude/skills/dev-build-astro/scripts/verify-variant-parity.ts`, `dev-build-astro/test/variant-parity-fixtures/fail-layout-box/dist/index.html` and the six new fixture folders byte for byte, and the walk's hunks to `design-create-components/kit/contracts.md` and `design-create-components/subroutines/build/component-construction.md` unchanged (their stash base differs from main) (B) (`composition-owned-changes`, `fail-action-hidden`, `fail-missing-selector`, `fail-unknown-action-arg`, `mobile-viewport-scenario`, `state-class-unmatched`), taken from Buffalo `git diff stash@{0}^1 stash@{0}` and `git show stash@{0}^3` (read only). Then:

- A carried selector absent in dist fails `code-selectors` with a message naming both readings: the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns `_variant-code/`).
- The CLI becomes `--variant --library --dist --out`. The script finds `_variant-code/manifest.json` and `_motion-record.json` in the library folder, taking `--library` as a file or a folder. `--code` and `--record` are refused by name. (A,B,C) Each fixture's `manifest.json` and `record.json` move to `_variant-code/manifest.json` and `_motion-record.json` with contents unchanged.
- Parity enters `dev-build-astro/verification-gates.json` on route `build-verify` with `--variant ${chosen_variant_path} --library ${component_library_path} --dist ${dist_root} --out ${project_path}/.variant-parity`, `timeout_ms` 600000 and `"artifacts": []`. (C) A failed run's output names the report folder. A project whose library has no `_variant-code/` passes with a no-op line.
- `chosen_variant_path` becomes a required input in `phases/build-verify.md`, which is the gate's binding source. The four shipped blueprints (`local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`) add it to their development-build-verify inputs with the `final.html` path they bind on development-page-assembly. `global/blueprints/_template.md` is unchanged, and `dev-build-astro/SKILL.md` keeps it optional with a corrected description. (B,C)
- The parity step leaves `post-build-gate.md`, and the walk's scope sentence is not applied. In `one-gate-path.test.ts` criterion 6, this leaf removes its parity assertion and corrects the test title. If that was the last assertion, it deletes the test. The script joins `gate-route-binding-replay.test.ts` `deferred`. The build-verify handoffs in `gate-route-binding-live-list.test.ts`, `gate-input-sources.test.ts` and `validate-handoff-schema.test.ts` gain `chosen_variant_path`. (B,C)

## Why

Variant parity failed valid builds on items 1 to 7 of Tamdoma/tamdoma-framework#809, because it checked what compositions, content and the kit own, not what the mockup owns. The walk fixed this in local framework files. The operator's decision makes that fix canonical, and the operator verified the walk on 2026-12-03 (N6). Item 8, a client-review footer change, failed `code-selectors` with no message naming who owns `_variant-code/`. Parity runs only from prose today. No one records the run, and the landed one-gate-path leaf (#824) left it for this leaf to move into the runner.

## Done-criteria

1. With the walk's bytes in place, the parity self-test (`bun run test:variant-parity`) passes with the six walk fixtures, and it passes again after the input change.
2. A dist missing a carried selector fails `code-selectors`, and the message names both readings and both owners (#809 item 8).
3. On route `build-verify`, the gate runner binds and launches parity from the handoff keys. Through the new CLI, parity passes on a matching fixture, passes with the no-op line on a library with no `_variant-code/`, and on a failing fixture exits 1 with output naming the report folder. (B)
4. Passing `--code` or `--record` exits non-zero naming the flag.
5. `post-build-gate.md` holds no parity command, and the gate-binding, handoff-schema and one-gate-path suites pass. (B,C)
