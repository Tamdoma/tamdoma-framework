# Leaf Review: truthful-gates (Slot C)

Concrete defects only, ordered by leaf:

## `runner-names-unbound-route`
- **Null `dispatchRoute` on phase-bound/gateless skills:** `hooks/infrastructure/verification-gates.ts` (`resolveGateApplicability`) leaves `dispatchRoute = null` whenever `routeBoundGates.length === 0` (the 3 phase-bound skills `arch-create-analytics-config`, `dev-build-emdash`, `dev-create-pitch`, plus any skill lacking `verification-gates.json`). Printing `no gate binds route <route>` without handling `dispatchRoute === null` will throw or print `route null` when zero gates match a phase-bound skill. Fall back to `target.phase` when `dispatchRoute` is null.

## `one-gate-path`
- **Breaks `gate-route-binding-replay.test.ts` Test 3:** `.claude/hooks/tests/fixtures/gate-route-binding/recordings/build-verify/commands.json` does **not** invoke `scripts/verify-metadata-boundary.js`. Adding `metadata-boundary` to `dev-build-astro/verification-gates.json` on `build-verify` fails `gate-route-binding-replay.test.ts` (`expect(gateRuns).toEqual(expected)`) unless `scripts/verify-metadata-boundary.js` is added to the test's `deferred` set (not named in `brief.md` or `design.md`).

## `check16-reads-imports`
- **No blocking defect.** Note: sibling Check 17 (`composition-checks.js` `checkOverflowCompliance`) has the same `!compositionMapsPath || !fs.existsSync(compositionMapsPath)` silent-skip branch; state explicitly if Check 17 stays excluded so the implementer does not guess.

## `inline-markdown-refuses-blocks`
- **Missing `marked` dependency in framework repo:** `package.json` has no `marked` dependency (only consumer projects install it in `phases/content-rendering-helpers.md`). Done-criterion 1 (`mdInline` throwing on block tokens) and direct tests of `kit/pattern-markdown-guard.ts` cannot run in the framework repo unless `marked` is added to `package.json` `devDependencies` (unlisted in `design.md` Owned).
- **Unconditional architecture check breaks existing fixtures:** `brief.md` and `design.md` do not say when the new `verify-astro-architecture.js` check triggers. Existing self-test fixtures and `csp-spine/site` have no `src/utils/markdown-guard.ts` (and many have no `src/utils/markdown.ts`). Gate the check on `src/utils/markdown.ts` existing (or update every fixture explicitly).
- **Undeclared dependency or duplicated TS resolver:** `design.md` says the import check resolves `typescript` "as in `check16-reads-imports`", while `state.draft.yaml` has `blocked-by: []`. Either add `check16-reads-imports` to `blocked-by` and share one helper, or state that each leaf writes its own resolver.

## `csp-finds-fonts-and-outputs`
- **Missed blueprints and tests breaking Done-criterion 4 (`rg -- '--font-delivery|--out-headers|--out-policy'`):**
  - `brief.md`/`design.md` remove `font_delivery_path` only from `local-business-website.md`, missing 4 blueprints with the same `development-build-verify` input: `global/blueprints/_template.md`, `landing-pages/blueprints/advertising-landing-page.md`, `website/blueprints/national-brand-website.md`, `website/blueprints/ecommerce-website.md`.
  - `design.md` Owned omits test files holding removed flags: `hooks/tests/csp-headers-freshness.test.ts`, `dev-build-emdash/test/write-profile.test.ts`, and `dev-cf-workers-deploy/test/deploy-core.test.ts`.
- **Missing source provenance:** `state.draft.yaml` `sources:` lists only `#825` and omits `#810`, though `brief.md`/`design.md` own `#810`'s font part and embed `seed-810.md`.

## `csp-embed-notes`
- **Breaks `gate-route-binding-replay.test.ts` Test 3:** Adding `csp-freshness` (`scripts/verify-csp-freshness.ts`) to `verification-gates.json` on `build-verify` fails `gate-route-binding-replay.test.ts` (`expect(gateRuns).toEqual(expected)`) unless `scripts/verify-csp-freshness.ts` is added to `deferred`.
- **Missed `--embed` callers in `design.md` Owned:** Done-criterion 3 requires `rg -- '--embed'` to find no caller, but `design.md` Owned omits `phases/setup.md`, `phases/build-verify.md`, `libraries/csp-security-guide.md`, `csp-spine.test.ts`, and `live-worker-proof.ts` (all still carry `--embed`).

## `parity-mockup-scope`
- **Fatal `GATE_ARTIFACT_NOT_FILE` crash on `${project_path}/.variant-parity`:** `brief.md` and `design.md` declare `--out ${project_path}/.variant-parity` as the gate's `artifacts` entry, but `verify-variant-parity.ts` (`runParity`) creates `opts.out` as a **directory** (`mkdirSync`). `hooks/infrastructure/verification-gates.ts` (`resolveGateApplicability`) fails closed with `GATE_ARTIFACT_NOT_FILE` whenever any declared artifact resolves to an existing directory — crashing every completion after the first parity run. Declare `${project_path}/.variant-parity/parity-report.json` (a file) or `artifacts: []`.
- **File vs directory mismatch on `component_library_path`:** `design.md` reads `<component_library_path>/_variant-code/manifest.json`, but `dev-build-astro/SKILL.md` declares `component_library_path` as the HTML file path (`_component-library.html`). Joining `/_variant-code/` onto a file yields `ENOTDIR` / false no-op. Resolve the parent directory when `isFile()` (matching `lib/component-map.js` `componentMapCandidateDirs`).
- **Self-contradiction on `post-build-gate.md`:** `brief.md` requires both *"hand-apply only its `post-build-gate.md` scope sentence"* and *"Its `post-build-gate.md` prose step is deleted"* (criterion 4: holds no parity command). Drop the `post-build-gate.md` hand-apply instruction; `verify-variant-parity.ts`'s header already carries the scope doc.
- **Breaks `gate-route-binding-replay.test.ts`, `gate-route-binding-live-list.test.ts`, and 4 other blueprints:**
  - Adding `scripts/verify-variant-parity.ts` on `build-verify` fails `gate-route-binding-replay.test.ts` Test 3 unless added to `deferred`, and fails `gate-route-binding-live-list.test.ts` unless its mock handoff binds `chosen_variant_path`.
  - Adding `chosen_variant_path` only to `local-business-website.md` leaves `national-brand-website.md`, `ecommerce-website.md`, `advertising-landing-page.md`, and `global/blueprints/_template.md` unbound on `development-build-verify` (`GATE_INPUT_UNBOUND` on every build).

## `tailwind-v4-guide`
- **Missing `@tailwindcss/node` dependency breaks Done-criterion 1:** `brief.md`/`design.md` add only `tailwindcss 4.3.3` and `@tailwindcss/typography 0.5.20` to `package.json` `devDependencies`, but Done-criterion 1 compiles with `@tailwindcss/node`. Verified in `tailwindcss@4.3.3/package.json`: `tailwindcss` has no `dependencies` and does not install `@tailwindcss/node` (`@tailwindcss/vite` pulls it). Either add `@tailwindcss/node` 4.3.3 to `devDependencies` or compile via `tailwindcss`'s `compile()` with a custom `loadModule` loader.
