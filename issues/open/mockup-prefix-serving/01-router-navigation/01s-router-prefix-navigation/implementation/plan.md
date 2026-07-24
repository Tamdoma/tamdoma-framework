# Implementation Plan

Status: Synthesized; awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

Requested change: Gate the kit's client-side router out of mockup builds, bridge router-lifecycle consumers with one layout-owned synthetic-event shim, rewrite root-absolute references to per-file-relative in the mockup dist, and verify all of it — owned end-to-end by `dev-build-astro`.
Execution outcome sought: A reviewer clicks any internal nav link on a prefix-served mockup and lands on a fully styled subpage via a native full-document load, with motion, typed navigation, and analytics initializing exactly once per document.
Why this implementation matters now: Every mockup served under `/<client_slug>/` breaks on the first reviewer interaction; planning is approved, and the sequential series barrier holds leaf 02 (`script-url-rebase`) until this leaf's router decision is executed.
Constraints and exclusions: Production keeps its router, its `enableViewTransitions` page-level override, and all existing gates unchanged; script-text URL rebasing is leaf 02; HTML caching is tamdoma-lens `mockup-html-cache`; no client slug in any code or output; Lens never rewrites artifacts.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Operator approves this synthesis (`I-synth -> I-ready`), then `implement-issue` executes it.

## Implementation Scope

Five surfaces, all inside `dev-build-astro` plus root package wiring:

1. `kit/pattern-layout-template.astro` — mode derivation, router-emission invariant, bridge shim, comment repair.
2. A shared prefix library under `scripts/lib/` plus a transformer CLI and a verifier CLI under `scripts/`, with fixtures under `scripts/fixtures/`.
3. `verification-gates.json` — fixture/self-test gate registration only.
4. `subroutines/phases/build-mockup.md` — new advertised subroutine complementing `phases/build-verify.md`.
5. Doctrine and registry updates: `libraries/view-transitions-guide.md`, `libraries/motion-mount-guide.md`, analytics subroutines, `subroutines/phases/verification-gates.md`, `SKILL.md` subroutine table, root `package.json`/lockfile, `.claude/docs/reference-index.md`.

## Non-Goals

Carried from `planning/plan.md` verbatim: JS-emitted asset URLs (leaf 02 `script-url-rebase`); HTML caching/freshness (tamdoma-lens `mockup-html-cache`); missing content assets; removing or altering the router for production root serving; the observed client project's local fixes; moving any rewriting into the Lens upload boundary.

Additionally settled during implementation consulting: no DOM-runtime (browser/jsdom) dependency in any fixture lane; no server or browser launched by the registered hook gate; `phases/build-verify.md` is complemented, never turned into a flag-switched multi-mode subroutine.

## Deliverables

1. **Layout invariant + shim** in `kit/pattern-layout-template.astro`:
   - Frontmatter: `const mockupBuild = import.meta.env.MOCKUP_BUILD === 'true';` (build-time server-side read; no `PUBLIC_` prefix; never reaches the client).
   - Head: `{!mockupBuild && enableViewTransitions && <ViewTransitions />}` — prop default `true` and page-level override untouched.
   - End of `<body>`, after the existing processed init script: `{mockupBuild && <script is:inline>document.addEventListener('DOMContentLoaded', () => document.dispatchEvent(new Event('astro:page-load')), { once: true });</script>}`. `is:inline` is mandatory (a processed script would join the deferred module graph and lose the ordering guarantee); deferred module scripts execute before `DOMContentLoaded`, so every shipped consumer has registered before the shim dispatches.
   - Repair the "Safe for both View Transitions enabled and disabled" comment to name the shim as the routerless branch.
2. **Shared prefix library** under `scripts/lib/mockup-prefix/`: URL classification (transform only references starting with exactly one `/`; skip external, protocol-relative, `data:`, fragment-only, query-only, and already-relative values; preserve query strings and fragments), per-file relative projection from the containing file's dist depth, HTML mutation via `parse5`, CSS declaration-value mutation via `postcss` + `postcss-value-parser`, and static resolution including the explicit directory/trailing-slash → `index.html` rule. Transformer and verifier both consume this library so the two contracts cannot drift.
3. **Transformer CLI** `scripts/transform-mockup-prefix.js`: walks dist via `walkFilesCached` (`scripts/lib/walk-files.js`); covers the Lens HTML attribute inventory plus `srcset`, `imagesrcset`, `ping`, stylesheet files, `<style>` blocks, and inline `style` attributes; never touches `<script>` text (leaf 02); all-or-nothing writes — parse and compute the complete candidate set before writing any file.
4. **Verifier CLI** `scripts/verify-mockup-prefix.js` with separately attributable failure codes — `MOCKUP_ROUTER_EMISSION:<file>`, `MOCKUP_ROOT_ABSOLUTE_REF:<file>:<ref>`, `MOCKUP_UNRESOLVED_REF:<file>:<ref>` — structured so leaf 02 adds `MOCKUP_SCRIPT_*` codes to the same command. `--self-test` mode runs the fixture suite; project mode runs against a given dist.
5. **Gate registration split**: register only the `--self-test` fixture invocation in `verification-gates.json` (blocking, `development` phase — the hook runs every blocking matching gate against the normal production build, so a project-artifact mockup gate must not live in the registry). The project-artifact invocation runs explicitly from the build-mockup subroutine.
6. **Fixtures** under `scripts/fixtures/mockup-prefix/<case>/dist/`: accepted/skipped URL classes (relative, root-absolute, external, protocol-relative, fragment, query, `data:`), nested-route relative depths, query/fragment preservation, inline styles, style blocks, stylesheet `url()` (quoted/unquoted/escaped), trailing-slash resolution, production-router preservation, exactly-one-inline-shim in mockup HTML and zero in production HTML. Wire a `test:mockup-prefix` root `package.json` entry into the `framework:verify:core` chain.
7. **Subroutine** `subroutines/phases/build-mockup.md`, advertised in the `SKILL.md` subroutine table, pinning the order: mockup-mode Astro build with `MOCKUP_BUILD=true` (documented per-shell invocation: POSIX inline prefix, PowerShell `$env:` form) → `transform-mockup-prefix` → `verify-mockup-prefix` against the transformed dist → non-interactive prefixed-serve check (temporary local static server under an arbitrary prefix; scripted fetches of representative destination documents and every covered local asset reference; teardown) → manual browser smoke in the Validation prose (click-through; motion, typed navigation, and the selected analytics provider initialize exactly once per document). Carries the "identical build except router gating + bridge shim + post-build transform" pin.
8. **Dependency**: add `postcss-value-parser` to root `package.json` dependencies and the lockfile.
9. **Doctrine**: mockup-mode section in `view-transitions-guide.md` (mode contract; shim timing semantics "native document DOM ready, not router-swap completion"; shim as the sole sanctioned `DOMContentLoaded` use); one-line bridge notes in `gtm.md`, `ga4-direct.md`, `apply-config.md`, `subroutines/phases/verification-gates.md`, `motion-mount-guide.md`; restated "prefix-safe references" contract naming `dev-build-astro` as owner and covering in-page navigation; reference-index rows for every new indexed surface.

## Risks

1. **Bridge ordering**: a processed shim script would lose the registered-before-dispatch guarantee. Mitigated by mandatory `is:inline`, a fixture asserting the emitted shim is a plain inline script, and the manual browser smoke.
2. **Env-flag propagation**: `MOCKUP_BUILD` unset due to per-shell syntax fails safe — the build ships the router and `MOCKUP_ROUTER_EMISSION` rejects it. The subroutine documents both shell forms. (The rejected `--mode mockup` alternative's failure mode — a silently different Vite env-file cascade — would not have been caught by any gate.)
3. **parse5 re-serialization drift**: attribute-quoting/entity normalization beyond the rewritten URLs. Production gates run on the production dist only; fixtures pin transformer output so normalization is visible in review.
4. **CSS value edge cases**: quoted, unquoted, escaped, `data:`, external, fragment, and query `url()` forms are fixture-covered via `postcss-value-parser` rather than regex.
5. **Partial output mutation**: prevented by the all-or-nothing write phase.
6. **Over-reading the static pass**: runtime-constructed references are invisible to the static check by design — the verifier's coverage statement names script text as leaf 02 scope so a green run is not misread.
7. **Prefixed-serve check portability**: the temporary server must be dependency-free (Node `http` + the shared resolution library), bind an ephemeral port, and tear down non-interactively; it lives only in the subroutine, never in the registry.

## Ordered Execution Structure

1. **Layout template** — mode derivation, router invariant, `is:inline` shim, comment repair; assert production output unchanged when the flag is unset.
2. **Shared library + transformer** — `scripts/lib/mockup-prefix/`, `transform-mockup-prefix.js`, `postcss-value-parser` dependency, fixtures for every URL class and depth, all-or-nothing writes.
3. **Verifier + registration** — `verify-mockup-prefix.js` with the three leaf-01 failure codes and the leaf-02 extension point; fixture `--self-test`; register the self-test invocation in `verification-gates.json`; wire `test:mockup-prefix` into `framework:verify:core`.
4. **Subroutine** — `subroutines/phases/build-mockup.md` with the pinned build → transform → verify → prefixed-serve order and the manual browser smoke in Validation; advertise in the `SKILL.md` subroutine table.
5. **Doctrine + registries** — view-transitions/motion-mount guides, analytics one-liners, prefix-safe-references contract, reference-index rows.
6. **Verification closure** — fixture lane first, then `bun run skills:scan --json`, `bun run hooks:typecheck`, focused verification-gate tests, and `bun run framework:verify` last.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Production build with `MOCKUP_BUILD` unset is byte-identical to today's output (router emitted; no shim).
- [ ] All twelve existing registered gates pass unchanged on a production dist.
- [ ] `checkMotionMount` passes with zero consumer changes (`scripts/lib/architecture/motion-check.js`).
- [ ] Page-level `enableViewTransitions={false}` override behavior unchanged in production.
- [ ] No client slug appears in any new code, fixture, or build output.
- [ ] `astro:page-load` consumer snippets in `gtm.md`, `ga4-direct.md`, `typed-header-template.astro`, and the layout init script are untouched.
- [ ] The registered gate suite still satisfies `test-verification-gates.ts` (every gate blocking-compatible, `phases` includes `development`, and the new entry is fixture-only).
- [ ] `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all pass.

## Rollout Notes

Framework-side only; no client project changes. The new dependency (`postcss-value-parser`) and the new `test:mockup-prefix` entry land in root `package.json` and the lockfile in the same change. The `SKILL.md` subroutine table gains one row; reference-index rows are added for the subroutine, both CLIs, and the shared library. No migration residue: nothing is removed or renamed.

## Done Means

`phases/build-mockup` produces a routerless, shim-bridged, fully relative-referenced dist that passes its own verifier and the prefixed-serve check, while the production path and all existing gates are provably unchanged.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - live `enableViewTransitions = true` prop, direct `{enableViewTransitions && <ViewTransitions />}` emission, processed init script at body end; re-confirmed at synthesis.
- `.claude/skills/dev-build-astro/verification-gates.json` - all twelve registered gates are blocking static dist scanners; registration point; re-confirmed at synthesis.
- `.claude/hooks/posttool/posttool-skill.ts` - `runVerificationGates` runs every blocking gate whose `phases` includes the current phase after skill completion; re-confirmed at synthesis.
- `.claude/hooks/tests/test-verification-gates.ts` - `verification-gates.json uses phases array` test requires every registered gate to include `development`; re-confirmed at synthesis.
- `package.json` - `parse5` and `postcss` present; no CSS declaration-value parser declared (grounded absence justifying `postcss-value-parser`); `test:*` and `framework:verify:core` wiring conventions; re-confirmed at synthesis.
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` - `walkFilesCached` shared traversal primitive (consultant passes).
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` - production build subroutine the new subroutine complements; verb-first naming precedent (consultant passes).
- `.claude/skills/dev-build-astro/SKILL.md` - subroutine table registration and Final Verification commands (consultant passes).
- `.claude/skills/dev-build-astro/scripts/fixtures/` - fixture layout convention `<check>/<case>/dist/` (consultant passes).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` - `checkMotionMount` literal-listener enforcement the shim design preserves (consultant passes).
- `integrations/lens/README.md` - upload-gate attribute inventory and `/<client_slug>/` serving contract; pre-validation does not prove relative paths stay inside the published set (consultant passes).
- `issues/config.yaml` - configured grounding entry points for this pass.

## Doc/Code Tensions

- The layout template's "Safe for both View Transitions enabled and disabled" comment claims routerless safety the live script does not have (only `astro:page-load`/`astro:before-swap` registrations) — execution step 1 repairs the comment alongside the shim.
- `package.json` declares `parse5` and `postcss` but no CSS declaration-value parser — `postcss-value-parser` is net-new, justified by grounded absence.
- No registered gate spawns a server or browser (grounded absence across all twelve `verification-gates.json` entries) — the prefixed-serve check therefore lives in the subroutine, not the registry, and the registered lane stays hermetic.
- The `consent-lifecycle` gate's conditionality comes from a declared input (`analytics_config_path`), not artifact sniffing — the analogy that briefly justified a trivially-passing project-artifact mockup gate does not hold, which is why the registry entry is fixture-only.
- Carried from planning: the `integrations/lens/README.md` reference-index row omits its mockup publishing/serving contracts; the live README remains authoritative.

## Addendum Log

- 2026-07-24: Scaffold created at series materialization; awaits planning approval.
- 2026-07-24: Implementation synthesis — merged both consultant positions and rebuttals. Adopted from Claude: `is:inline` shim with deferred-module ordering proof, `MOCKUP_BUILD` env-flag mode carrier (fail-safe asymmetry), hermetic static resolver with the trailing-slash rule, no DOM-runtime fixture harness, `phases/build-mockup` naming, scripts/fixtures placement. Adopted from Codex: fixture-only gate registration with subroutine-invoked artifact verification, `postcss-value-parser` dependency, all-or-nothing writes, widened `srcset`/`imagesrcset`/`ping` inventory, `{ once: true }` handler, non-interactive prefixed-serve check in the subroutine. No unresolved fork remains.
