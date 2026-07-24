# Position

The approved planning decision is implementable without changing production navigation, but the pending implementation scaffold must be replaced by an execution brief that pins the build-mode signal, bridge timing, transformer parsing boundary, and verifier invocation boundary before work can become `I-ready`.

Use Astro's build mode as the single mode carrier: the new mockup-build subroutine should run the existing project build script as `npm run build -- --mode mockup`, and the layout template should derive `const mockupBuild = import.meta.env.MODE === 'mockup'`. This stays build-scoped and slug-independent, while the existing production subroutine remains the unchanged `npm run build` path. `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` (Step 1: Run Production Build); `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

Compute router emission as `!mockupBuild && enableViewTransitions`, not by changing the prop default. The live template defaults `enableViewTransitions` to `true` and renders `<ViewTransitions />` directly from that prop, so composing the mode into the render condition is the smallest change that makes router absence a mockup invariant while preserving production page overrides. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

Implement the bridge once in the layout rather than branching every consumer. Render a mockup-only inline script at the end of `<body>` that registers one `{ once: true }` `DOMContentLoaded` handler and dispatches one synthetic `astro:page-load`; production must not render this script. Existing motion, typed-navigation, GTM, and direct-GA4 consumers can then keep their current `astro:page-load` listeners unchanged, including the literal motion-listener shape enforced by `checkMotionMount`. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/kit/typed-header-template.astro`; `.claude/skills/dev-build-astro/subroutines/analytics/gtm.md`; `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md`; `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`

Build the URL transform as one pure library plus two thin CLIs: a transformer and a verifier. Parse HTML with `parse5`; parse stylesheets, `<style>` content, and style attributes with PostCSS plus a CSS-value parser; centralize the URL classification and relative-path projection so transformation and verification cannot drift. The root already carries `parse5` and `postcss`, but no CSS-value parser dependency is declared, so implementation should add `postcss-value-parser` rather than reintroducing regex-only `url()` parsing. `package.json`; `integrations/lens/README.md` (Publishing Mockups)

The shared rewriter should transform only references beginning with exactly one `/`, preserve query strings and fragments, skip protocol-relative/external/data/fragment/query/relative values, and compute each replacement relative to the containing HTML or CSS file's directory under `dist/`. It should cover the Lens HTML attribute inventory plus `srcset`, `imagesrcset`, `ping`, CSS files, style blocks, and style attributes; script text remains explicitly deferred to leaf 02. `integrations/lens/README.md` (Publishing Mockups)

Do not make the registered hook gate inspect whichever `dist/` happens to exist. The hook runs every blocking `development` gate after `dev-build-astro`, and the repository test requires every gate in this registry to include `development`; normal completion produces a production build whose router must remain present. Register the new command in self-test/fixture mode, then have the new mockup-build subroutine invoke the same command explicitly against the transformed mockup artifact. `.claude/hooks/posttool/posttool-skill.ts` (`runVerificationGates`); `.claude/hooks/tests/test-verification-gates.ts` (`verification-gates.json uses phases array`); `.claude/skills/dev-build-astro/verification-gates.json`

# Recommended Direction

Implement in this order:

1. **Mode and layout contract**
   - Add `mockupBuild` from `import.meta.env.MODE` to `pattern-layout-template.astro`.
   - Change router emission to `!mockupBuild && enableViewTransitions`.
   - Add the mockup-only, once-per-document bridge after all shipped consumer markup.
   - Add focused source/fixture assertions for production router presence, mockup router absence, bridge absence in production, and one bridge in mockup output.

2. **Shared prefix transformation**
   - Add a library under `.claude/skills/dev-build-astro/scripts/lib/` that owns URL classification, per-file relative projection, HTML mutation, and CSS-value mutation.
   - Add `postcss-value-parser` to `package.json` and the lockfile so CSS `url()` handling is parser-backed.
   - Add a thin transformer CLI that reads and parses the complete candidate set before writing, preventing a parse failure from leaving a partially transformed `dist/`.
   - Reuse `walkFilesCached` for one traversal per extension set rather than introducing another walker. `.claude/skills/dev-build-astro/scripts/lib/walk-files.js`

3. **Mockup build subroutine**
   - Add `subroutines/phases/mockup-build.md` and advertise it in the `dev-build-astro` subroutine table.
   - Pin the order: validate `scripts.build` -> `npm run build -- --mode mockup` -> transform `dist/` -> verify the transformed artifact.
   - Keep `phases/build-verify` as the production path; do not turn it into a flag-switched multi-mode subroutine. `.claude/skills/dev-build-astro/SKILL.md` (Subroutines); `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`

4. **One verifier, two invocation contexts**
   - The project invocation should fail with distinct leaf-01 codes for router emission, covered root-absolute references, malformed input, bridge count/timing, and broken prefixed asset resolution.
   - The fixture invocation should exercise pass/fail HTML and CSS inventories, nested-route relative depths, query/fragment preservation, inline styles, style blocks, stylesheet URLs, production-router preservation, and the synthetic event firing once when DOM readiness is signaled.
   - Register only the fixture/self-test invocation in `verification-gates.json`; run the project invocation from `phases/mockup-build`.
   - Use a temporary local prefix server to fetch representative destination documents and every covered local asset reference. Add one browser smoke during implementation QA for click-through plus motion, typed navigation, and selected analytics-provider exactly-once behavior; do not make the framework hook depend on an installed interactive browser.

5. **Doctrine and registration**
   - Add the mockup exception and bridge semantics to `view-transitions-guide.md` and `motion-mount-guide.md`.
   - Add short bridge notes to the analytics and verification subroutines without changing consumer snippets.
   - Update the `dev-build-astro` subroutine registry, verification registry, package test wiring, and reference index rows for every new indexed surface. `.claude/skills/dev-build-astro/SKILL.md` (Subroutines); `.claude/docs/reference-index.md`

6. **Verification closure**
   - Run the new transformer/verifier fixture lane first.
   - Run `bun run skills:scan --json`, `bun run hooks:typecheck`, and focused verification-gate tests.
   - Run `bun run framework:verify` last, as required for framework changes. `.claude/skills/dev-build-astro/SKILL.md` (Final Verification)

# Risks

1. **Gate/artifact mismatch:** registering a project-output check as an ordinary `development` gate would inspect production `dist/` and contradict the required production-router regression. Keep registry enforcement fixture-only and artifact enforcement inside the mockup-build subroutine. `.claude/hooks/posttool/posttool-skill.ts` (`runVerificationGates`); `.claude/hooks/tests/test-verification-gates.ts` (`verification-gates.json uses phases array`)
2. **Bridge ordering:** dispatching inline immediately during HTML parsing can beat deferred/module consumer registration. Dispatch from the one-time DOM-ready callback and prove the ordering with a rendered fixture plus browser smoke.
3. **CSS corruption:** PostCSS alone parses declarations but does not provide a declared project dependency for structured declaration-value rewriting. Add the focused value-parser dependency and test quoted, unquoted, escaped, data, external, fragment, and query cases. `package.json`
4. **Partial output mutation:** writing files as they are parsed can leave a half-rebased artifact after a later malformed file. Compute all transformed outputs before the write phase.
5. **False confidence from static checks:** zero root-absolute references does not alone prove multi-page behavior or exactly-once initialization. Pair static inventory checks with prefixed HTTP resolution, event-harness fixtures, and one real browser smoke.
6. **Leaf boundary drift:** the shared verifier must expose an extension point for leaf 02 without scanning script text in this leaf; leaf-specific failure codes and fixtures preserve independent acceptance.

# Simpler Alternative

The only acceptable simplification is to keep runtime consumers unchanged and concentrate behavior in the layout bridge plus one shared URL library. Adding `data-astro-reload` to generated links, changing every consumer to dual listeners, using string/regex replacement over complete HTML/CSS files, or moving rewrites into Lens would either duplicate logic, miss generated surfaces, or violate the approved ownership boundary. `integrations/lens/README.md` (Publishing Mockups); `.claude/skills/dev-build-astro/libraries/view-transitions-guide.md`

# Checklist

- [ ] Replace the pending implementation plan with the approved intent, concrete file inventory, ordered steps, regression checks, rollout notes, grounding anchors, and doc/code tensions.
- [ ] Pin mockup mode to `import.meta.env.MODE === 'mockup'` and invocation to `npm run build -- --mode mockup`.
- [ ] Preserve production `enableViewTransitions` defaults and page-level overrides.
- [ ] Render no router and exactly one DOM-ready bridge in mockup mode.
- [ ] Leave all `astro:page-load` consumers and `checkMotionMount` listener expectations unchanged.
- [ ] Add shared parser-backed HTML/CSS URL transformation with all-or-nothing writes.
- [ ] Add fixture coverage for every accepted/skipped URL class and nested output depth.
- [ ] Add the advertised mockup-build subroutine and SKILL registry row.
- [ ] Add one verifier with separate transformer, static, prefixed-serve, and event-timing failure codes.
- [ ] Register verifier self-tests in `verification-gates.json`; invoke artifact verification from the mockup-build subroutine.
- [ ] Verify production build/router behavior independently from mockup behavior.
- [ ] Update doctrine, package wiring, lockfile, and reference-index rows.
- [ ] Run focused fixtures, skill scan, hook typecheck, and full framework verification.

## Rebuttal Addendum

Claude and I agree on the implementation center: keep the router invariant and bridge in the layout, keep consumers unchanged, put executable work under the skill's existing `scripts/` and fixture conventions, advertise a dedicated build subroutine, and preserve the current production build path. I adopt two useful tightenings from Claude: the bridge script must be `is:inline`, and the advertised file should be `phases/build-mockup.md` to match the existing verb-first `phases/build-verify.md` naming. `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`; `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`; `.claude/skills/dev-build-astro/SKILL.md` (Subroutines)

I do not adopt `MOCKUP_BUILD=true` as the mode carrier. It introduces shell-specific environment injection and a second custom mode concept when Astro's built-in build mode already gives the layout a server-side discriminator. The execution brief should pin `npm run build -- --mode mockup` and `import.meta.env.MODE === 'mockup'`; the unchanged production path remains `npm run build`. This is simpler to invoke from the existing build-script boundary and cannot leak a client slug or runtime branch. `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` (Step 1: Run Production Build); `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro`

Claude's static-resolution argument is strong enough to simplify the registered gate, but not strong enough to replace the planning acceptance demonstration. A shared offline resolver should own the deterministic fixture suite and prove that covered references remain inside `dist/`; the registered hook should not launch a browser or server. The dedicated mockup-build subroutine should still perform a non-interactive temporary-prefix HTTP check against the transformed artifact, because the approved plan explicitly requires prefixed serving across representative destination documents, while the live Lens contract distinguishes reference-shape validation from actual `/<client_slug>/` serving and says its pre-validation does not prove relative paths remain inside the published set. `integrations/lens/README.md` (Publishing Mockups; Serving contract)

I reject making the development gate "pass trivially" whenever output appears non-mockup. The hook runs every blocking gate whose phase includes `development`, and repository tests require every dev-build-astro registry entry to include that phase; normal skill completion ends with the production build path. A conditional artifact gate would therefore either inspect the wrong artifact or silently skip the only artifact it was meant to enforce. The consent precedent is materially different: absence of analytics is itself a valid, output-observable project state, whereas absence of a mockup marker can also mean the mockup mode failed to activate. Register the verifier's fixture/self-test lane in `verification-gates.json`, and have `phases/build-mockup.md` invoke the same verifier against its transformed `dist/`. `.claude/hooks/posttool/posttool-skill.ts` (`runVerificationGates`); `.claude/hooks/tests/test-verification-gates.ts` (`verification-gates.json uses phases array`); `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (`verifyConsentLifecycle`); `.claude/skills/dev-build-astro/verification-gates.json`

The transformer also needs two safeguards missing from Claude's position. First, PostCSS parses stylesheet structure but the repository has no declared or installed declaration-value parser; add `postcss-value-parser` so `url()` rewriting is structured rather than regex-based. Second, parse every candidate and compute every output before writing any file, so malformed late input cannot leave a half-transformed artifact. The framework currently declares `parse5` and `postcss`, and `walkFilesCached` is the existing traversal primitive to reuse. `package.json`; `.claude/skills/dev-build-astro/scripts/lib/walk-files.js`

The merged execution recommendation is therefore: adopt Claude's `is:inline`, existing script/fixture homes, verb-first `build-mockup` filename, and static resolver as the deterministic core; retain Codex's built-in Astro mode, parser-backed CSS-value dependency, all-or-nothing writes, fixture-only registered hook lane, and explicit artifact verification from the mockup-build subroutine. This satisfies the approved layout, transformer, verification, and production-regression decisions without adding a bypass-shaped gate.

## Addendum Log

- 2026-07-24: Scaffold created at series materialization; independent position and rebuttal remain pending until their pass is run.
- 2026-07-24: Added Codex's independent implementation position from the approved planning synthesis and live framework surfaces; rebuttal remains pending.
- 2026-07-24: Added Codex's implementation rebuttal; adopted Claude's inline-shim, placement, naming, and static-resolution tightenings while retaining built-in Astro mode and explicit mockup-artifact verification.
