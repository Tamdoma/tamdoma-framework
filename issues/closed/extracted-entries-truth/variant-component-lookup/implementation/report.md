# Implementation report: variant-component-lookup

Slot A, phase=implement. Serial-solo run: plan wave 1 holds one unit owning both checker files.

## Changed files and reasons

- `8e36dfd108 fix(checkers): resolve section component through sectionComponent so image variants load their own Props`
  - `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `normalizeSections` resolves the map entry through `sectionComponent` (`variant: "image"` follows `imageVariant`), require added.
  - `.claude/skills/design-create-compositions/scripts/check-candidate-bindings.js` — same replacement in `normalizedSections`.
  - Mechanism ported verbatim from the consumer (Buffalo Exterminators `61909e327`) per signpost 2a; a resolver `{finding}` maps to `components[resolvedEntry.component]` so the loader reports the resolved entry's unreadable file. Base id kept as the `props-unavailable` target text (plan D2, reviewable).

- Test commits (plan.synthesis, before product code):
  - `1dad15c406` — `test/check-extracted-entries/{image-variant,image-variant-shown-misfit,image-variant-missing-file}/` fixture dirs.
  - `7fc47734af` — `test/action-check-fixtures/cases/image-variant/` + `test/variant-component-lookup.test.ts` (new file, no existing test files touched — no `Test-Change:` trailer owed).

## Refreshes

- Start of pass: fetched origin, branch already up to date with `origin/main`; `AKROGON_BASE` `008cc39638`. No rebase moved the branch.
- Post-commit refresh: fetched, `rebase origin/main` → already up to date.

## Commands run

| Command | Head | Result |
|---|---|---|
| `bun run test:check-extracted-entries` | 8e36dfd108 | green — `check variant-entries-green: 0 implementation/check-variant-entries-green-1795246274049-1378527.log` |
| `bun test --isolate ./.claude/skills/design-create-compositions/test/` | 8e36dfd108 | green, 21 pass — `check variant-bindings-green: 0 implementation/check-variant-bindings-green-1795246276419-1380051.log` |
| `node .claude/skills/design-create-compositions/test/verify-action-check-fixtures.js` | uncommitted 8e36dfd tree | green — all cases including new `image-variant` |
| `akrogon verify` | 8e36dfd108 | `verify leaf 8e36dfd1085694f99ac7552d4025b662fc751d99: green` |

## Done-criterion proof

Criterion: an `imageVariant` section binding a prop only the variant has passes both checkers; a binding to a prop neither has fails; a variant whose file is missing yields `props-unavailable` with no base fallback. Proof: fixture cases in `bun run test:check-extracted-entries` and a candidate-binding case in `bun test --isolate ./.claude/skills/design-create-compositions/test/`, each new pass case failing on main.

- Extracted-entries: `image-variant` (variant-only `image` prop passes), `image-variant-shown-misfit` (`bogus` in shown → `props-misfit bogus design-create-compositions` + `blank-shown bogus dev-extract-batch`), `image-variant-missing-file` (variant astroComponent missing → `props-unavailable`, no base fallback). All green on head; all red on base (`check-variant-entries-red-1795246204489-1355191.log`).
- Candidate-bindings: `variant-component-lookup.test.ts` — pass case (`composition.json` binds `outside.image`, variant-only) green on head, red on base; `composition-bad.json` → `props-misfit bogus` (fails before and after, as the criterion requires); `composition-missing-file.json` → `props-unavailable` on head, `props-misfit image` on base (`check-variant-bindings-red-1795246208126-1360802.log`).

## check.fix pass (2026-11-21, handed item F2)

Reviewed head `8e36dfd108`; repaired head `8d8e3d41de`. review-B handed F2 (strengthen the missing-file assertion).

- `8d8e3d41de` — `variant-component-lookup.test.ts` missing-file case now asserts the exact single line `page1 hero props-unavailable comp-hero-image:unreadable design-create-compositions`. `Test-Change:` trailer cites review-B F2.
- Deliberate-break proof: a patched copy `check-candidate-bindings.broken.js` that loaded base Props after the `unreadable` finding printed `props-unavailable` plus `props-misfit image`; the strengthened test failed on the extra line (`1 fail`, tmp copy removed).
- Post-repair runs on head `8d8e3d41de`: `check checkfix-bindings: 0` (23 pass), `check checkfix-entries: 0` (all fixtures), `verify-action-check-fixtures` green, `akrogon verify` → `verify leaf 8d8e3d41debc5c848e5f4cb4fda14a99b8213f1a: green`.
- B's repairs landed `37463291f8`, `4dd68a9f1c` (F1: loader reports unreadable on file-read failure), `60266c32e1`, `eedfca06ab` (F3: `props-unavailable` target names the resolved component via `componentIdOf`, superseding plan D2).

## Grants / env

No credentials named; `env_names: []`, no `Missing:` lines. No paid or live launches — no count lines owed.

## Known limitations / notes for review

- The `props-unavailable` finding target keeps `section.component` (base id) verbatim from the port (plan D2).
- A `variant: "image"` section whose `imageVariant` id is absent or `needs-creation` in the map resolves to no Props (silent, matching base-entry-absent precedent); outside the criterion.
- No doc is affected: contracts.md already declares the `variant`/`imageVariant` contract; the change is checker internals.
