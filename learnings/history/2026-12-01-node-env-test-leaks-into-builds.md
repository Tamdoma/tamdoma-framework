# bun test's NODE_ENV=test leaks into spawned production builds

## Case

emdash-offer-production-hub converted the offer-flow hubs to serve the production build. The preview compare then failed with chunk fingerprint mismatches: the approved-side build, spawned from inside `bun test` with `env: { ...process.env }`, emitted a dev-shaped svelte runtime (`client.BARIBAok.js`, 36148 bytes, legacy-mount exports, 24 chunk letters) while the twin built outside the test runner emitted the production runtime (`client.Dug_4nB9.js`, 26870 bytes). Probe builds outside `bun test` were byte-stable for hours; the dev shape reproduced exactly when the same build ran inside a `bun test` process. `bun test` exports `NODE_ENV=test`; vite reads it as development mode and svelte compiles a dev client graph. `startProductionEmDash` already forced `NODE_ENV=production` for this mechanism; the approved-side builder did not.

## Evidence

In-runner hash probe: `client.BARIBAok.js` sha `19dac05ede` with `NODE_ENV: "test"` printed by the same test; after deleting `NODE_ENV` from the spawn env, `client.Dug_4nB9.js` sha `88c45d350e` matching the production twin. Leaf artifacts `implementation/check-final3-serial-*` (green after the fix) and the probe capture series under the emdash-offer-production-hub leaf `implementation/`.

## Learning

Any harness that spawns a build toolchain (vite/astro/webpack-class) from inside `bun test` must not inherit `NODE_ENV=test` when the bytes are meant to be production bytes. Delete `NODE_ENV` or set it to `production` in the spawn env; never pass `...process.env` unexamined into a build whose output is compared against production artifacts.

Seeded report: https://github.com/Tamdoma/tamdoma-framework/issues/958
