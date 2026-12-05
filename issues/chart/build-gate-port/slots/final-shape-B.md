# Final-shape check, slot B: build-gate-port leaf review

Main 7277b65be1, read 2026-12-03. `DBA` = `.claude/skills/dev-build-astro`, `HT` = `.claude/hooks/tests`. Items not listed: none.

## P2: the stated binding route is not how the binder works

- A route-bound gate's binding source is the route's own `required` list, not a blueprint's phase inputs. `HT/gate-input-sources.test.ts` `bindingViolations` builds the context as `{ route, phase: null, blueprint: null, inputs: {} }`, and `bindableKeys` reads `required` and `variants` from the route's first entry (`phases/build-verify.md`).
- So `component_library_path` binds on build-verify because `DBA/subroutines/phases/build-verify.md:20` lists it as required. The landing-page blueprint leaves it out of its phase inputs and still passes, because the handoff must carry every required input and the orchestrator resolves it. `.claude/workflow/skill-dependencies.yaml:66,94` already holds producer entries for both `chosen_variant_path` and `component_library_path`.
- `_template.md` needs nothing. `collectPhases` skips blueprint files whose name starts with `_`, and `HT/validate-handoff-schema.test.ts:6049` lists `global/_template:development-build-verify` as an authorized skip.
- Fix to P2's wording: the binding is the `required` entry in `build-verify.md`. The four shipped blueprints add `chosen_variant_path` to their development-build-verify inputs for clarity, with the `final.html` path they bind on development-page-assembly. `_template.md` is unchanged. The plan confirms the `skill-dependencies.yaml` entry resolves on the landing-page lane.
- This sharpens my leaf-review point 4 instead of removing it. A landing-page or Direct mode build-verify with no `final.html` to resolve is now refused at the handoff, before the script's no-op can run. That is loud and acceptable. The Exclusions should say it.

## P11: correct

- `DBA/scripts/verify-variant-parity.ts` main block: `else if (argv[i].startsWith('--')) { opts[argv[i].slice(2)] = argv[i + 1] ?? ''; i += 1; }`. Any flag is stored. Once the script stops reading `opts.code` and `opts.record`, both are ignored silently. An explicit refusal is needed. `usage()` already exits 2, so the refusal can reuse it with the flag named.

## E1: correct, with one limit on its stated reason

- `DBA/scripts/build-entry.ts:57-60`: `halt` prints `HALT: <code>: <detail>` and exits 1. Refusing `--embed` by name through it works. Note the exit code is 1 here and 2 in write-policy and the freshness script. Criterion 2 says "non-zero", so nothing breaks.
- The reason given for rejecting "refuse every unknown key" holds only on build-verify. E5 cuts the freshness check from the default and page-assembly-finalize routes. On those two routes a mistyped `--analytics` is still stored and ignored, and no gate catches it. I accept the pick on scope. Record this as a known residual in the leaf's Exclusions so the reason is not read as covering every route.

## T4: correct, with one gap

- `DBA/kit/astro-baseline.mjs:16-17,39-40` holds `tailwindcss` and `@tailwindcss/vite` at 4.3.3 and has no typography entry. `DBA/kit/pattern-package.json` has none either. Leaving both unchanged matches "install only when prose classes use `prose`" (`DBA/libraries/tailwind-integration.md:124`).
- Gap: the guide's `@0.5.20` becomes a second copy of a version that also sits in root `package.json` devDependencies, and nothing ties them. A bump of one leaves the guide naming a version the test did not run.
- Fix: the compile test already reads the guide. It also checks that the version in the guide's install line equals the installed `@tailwindcss/typography` version. One assertion, no new file.

## Conflicts with locks or taken decisions

- None. P6 and E5 cut routes that the gate-registration pick never covered (it names build-verify only). P8 keeps seed #809's "that fix becomes canonical" intact for the script and fixtures.
