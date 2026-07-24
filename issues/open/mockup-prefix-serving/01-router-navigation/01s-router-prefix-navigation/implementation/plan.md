# Implementation Plan

Status: Independent re-check complete; merge-ready and awaiting operator approval (`C-ready`).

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
   - Frontmatter: `const mockupBuild = process.env.MOCKUP_BUILD === 'true';` (build-time server-side read of the per-command shell environment; never reaches the client).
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

### Quality Self-Check

Assessed changed-file inventory: `.claude/docs/reference-index.md`; `.claude/hooks/tests/fixtures/legacy-full-snapshots/dev-build-astro.txt`; `.claude/skills/dev-build-astro/SKILL.md`; `kit/pattern-layout-template.astro`; `libraries/motion-mount-guide.md`; `libraries/view-transitions-guide.md`; `subroutines/analytics/apply-config.md`, `ga4-direct.md`, and `gtm.md`; `subroutines/phases/verification-gates.md` and the new `build-mockup.md`; `verification-gates.json`; `scripts/lib/mockup-prefix/index.js`; `scripts/transform-mockup-prefix.js`; `scripts/verify-mockup-prefix.js`; every file in fixture cases `escaped-root-absolute`, `escaped-skipped`, `external-base`, `invalid-css`, `mockup-shim`, `ping-non-ascii-whitespace`, `production-router`, `root-absolute`, `router-emitted`, `transform-contract`, and `unresolved`; `package.json`; `package-lock.json`; and `bun.lock`. Direct relationships checked were both CLIs to the shared library, the registered gate and root test script to the hermetic verifier `--self-test`, the build-mockup subroutine to both CLIs and the explicit `--serve-check`, the verifier to all fixture cases, the layout doctrine to its updated injection snapshot, and the new `postcss-value-parser` dependency to CSS value parsing. JavaScript used the generic Tier-1 band; the Astro template and HTML fixtures used the HTML/accessibility band; changed prose used Agent Markdown; JSON and lockfiles used Tier 1 where applicable.

- AQ-COMPLEXITY-01 — resolved high — Complexity — after extracting srcset tokenization and per-node HTML inspection, the TypeScript-compiler AST decision-point scan measured `parseSrcset` at 4 and `inspectHtml` at 1 versus the above-15 hard band (McCabe/NIST).
- AQ-COMPLEXITY-02 — resolved medium — Complexity — after extracting attribute projection, per-file inspection, violation construction, request normalization, and CSS escape consumption, the TypeScript-compiler AST scan measured `transformHtml` at 2, `inspectDist` at 5, `requestTarget` at 6, `decodeLeadingCssSlash` at 6, `decodedCssCodePoint` at 5, `consumeCssHexEscape` at 4, and `decodeCssEscapes` at 3 versus the at-most-10 advisory threshold.
- AQ-NESTING-01 — resolved medium — Nesting — the post-repair AST lexical-control scan measured maximum depth 4 in `readSrcsetDescriptors` and depth 2 or less in every CSS decoder function, all within the maximum-4 threshold; a scan of all functions in the three changed JavaScript files found no depth above 4.
- AQ-SIGNATURE-01 — resolved medium — Signature width — a TypeScript-compiler AST enumeration over the shared library and both CLIs found no function above three declared parameters after `transformHtmlAttribute`, `scalarReferenceRecord`, and `attributeReferenceRecords` were reduced from four parameters to three by sharing one frozen HTML-reference context record; the threshold is at most 3.
- AQ-FUNCTION-SIZE-01 — low — Function size — a TypeScript-compiler AST physical-body scan measured `runPrefixedServeCheck` at 52 lines and verifier `runSelfTest` at 76 versus the 50-line advisory threshold; `decodeLeadingCssSlash` is 12 lines and the new exact-byte projection regression helper is 21 lines. The smallest optional remedy is extracting serve collection and fixture assertion phases.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed; the smallest optional analyzer is `eslint-plugin-sonarjs`, and cyclomatic values were not substituted.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed; the smallest optional analyzer is a JavaScript metrics tool that reports Halstead inputs and the Visual Studio rebased MI formula.
- AQ-DRY-01 — low — DRY — changed-line duplicate density was not measured because `jscpd` is not installed; SHA-256 comparison reproduced the exact 11-line `resolveDistPath` clone in `scripts/transform-mockup-prefix.js` and `scripts/verify-mockup-prefix.js`, below the 100-token reporting family but still a divergence risk. The intentionally similar srcset scanner in `integrations/lens/shared.ts` has a different output contract (candidate URLs only versus descriptors required for serialization). The smallest remedy for the clone is moving `resolveDistPath` into the shared library; the smallest optional density analyzer is `jscpd` scoped to the three changed scripts and the live Lens surface.
- AQ-MARKDOWN-01 — low — Agent Markdown — `wc -l` measured the modified default-loaded `view-transitions-guide.md` at 501 lines versus the under-200 context target, and modified references over about 100 lines still have no short contents list; this is pre-existing structure worsened only by the required doctrine lines. The smallest optional remedy is a separate context-consolidation pass, not expansion of this execution issue. The new `build-mockup.md` is 96 lines, has one H1, and does not skip heading levels.
- AQ-EXECUTION-01 — low — Execution speed — `TIMEFORMAT` measured `bun run test:mockup-prefix` at 0.190 seconds for the expanded fixture corpus, but no timing budget is declared; the decoder performs one bounded pass and consumes at most six hexadecimal digits per escape. The smallest remedy is declaring a fixture budget if this gate later grows.

Dead-code and elegance review found every new file, CLI, gate, fixture family, package script, dependency, CSS decoder helper, and public CommonJS export reachable from a named consumer. HTML/accessibility field measurements and Web Vitals are not applicable to the scanner-only fixture corpus, while the changed layout retains its existing title and root-language surfaces and adds no visual content.

## Review Addendum

Degraded implementation self-QA completed because the implementation tool environment exposed no agent-spawn facility.

- [x] Contract compliance: layout mode, router gate, inline bridge, parser-backed transform, shared verifier, fixture-only registry entry, explicit artifact verification, subroutine, dependency, doctrine, snapshot, and reference-index rows are present.
- [x] URL coverage: scalar HTML attributes, `srcset`, `imagesrcset`, `ping`, inline and block CSS, stylesheet CSS, nested depths, suffix preservation, `<base href>` resolution, skipped URL classes, and script-text exclusion are fixture-covered.
- [x] Failure behavior: router, residual root-absolute, unresolved local reference, and external-base fixtures emit the specified failure classes; malformed CSS proves candidate computation finishes before any write.
- [x] Prefix serving: the transformed corpus passes the temporary-prefix HTTP check, including document-base-relative references; a second transform changes zero files.
- [x] Regression and scope review: production routing remains the default source branch, page-level override and consumer snippets are unchanged, no client slug is embedded, Lens code is untouched, and leaf-02 script rebasing is not implemented here.
- [x] Verification: mockup fixtures, JavaScript syntax, gate lifecycle tests, library-injection snapshot tests, motion coverage fixtures, skill scan, hook typecheck, reference-index audit, diff checks, and the full framework verification chain passed. The full chain required temporary LF normalization of pre-existing `.claude/workflow/orchestrator/parallel.md` because its exact-multiline test does not normalize a Windows CRLF checkout; no content change to that unrelated file was retained.
- [x] Review repairs: the registered self-test no longer starts a server; escaped CSS roots and ASCII-whitespace scalar URLs have transform/failure coverage; all operator-promoted high/medium quality items are below threshold after decomposition.
  - [x] AQ-COMPLEXITY-01 (high): split srcset tokenization and HTML node inspection; measured target complexity is now 4 and 1.
  - [x] AQ-COMPLEXITY-02 (medium): split attribute projection, dist-file inspection, violation construction, and request normalization; measured targets are now 2, 5, and 6.
  - [x] AQ-NESTING-01 (medium): decomposed both HTML visitors; measured target nesting is at most 2.
- [x] CSS decoder repair: quoted LF continuations and CRLF-terminated hexadecimal escapes classify as external without mutation, while zero, surrogate, and out-of-range escapes map to U+FFFD and fail deterministically instead of crashing.
- [x] Decoded-root projection repair: the projector now consumes the same CSS escape tokens as classification, including zero-width line continuations and CRLF hexadecimal terminators; exact-byte regressions, static inspection, and the explicit prefixed-serve check pass.
- [x] Consumer validation: a generated Astro 5.18.2 project passed production-unset, production-false, and mockup builds; production-unset and production-false output trees were byte-identical, the page override emitted neither router nor shim, `checkMotionMount` passed, and the transformed mockup passed static and prefixed-serve checks.
- [x] Browser smoke: native full-document navigation under `/review-prefix/` reached `/review-prefix/about/` with no HTTP failures; motion reveal, typed navigation, analytics initialization, and page-view tracking each ran exactly once on both documents.

### Review - Claude

- Last review date: 2026-07-24
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of repair commit effa713f confirms the decoded-root projection defect is repaired — `decodeLeadingCssSlash` now consumes the shared `consumeCssEscape` scanner (line continuations skipped, CRLF taken as one hex terminator) and the new `verifyEscapedRootProjection` regression pins both failing cases — with `bun run test:mockup-prefix` and the 31-case gate lifecycle suite passing in the worktree; all required items across both reviewer subsections are verified-and-checked.

#### Fix Checklist
- [x] Keep the registered gate lane hermetic: `runSelfTest` in `scripts/verify-mockup-prefix.js` asserts `runPrefixedServeCheck(distPath)` on the transform-contract fixture, so every posttool hook run of the registered `mockup-prefix` gate (and `test:mockup-prefix` inside `framework:verify:core`) binds a loopback HTTP server and performs fetches. The plan's Non-Goals ("no server or browser launched by the registered hook gate") and Risk 7 ("it lives only in the subroutine, never in the registry") forbid this, and the change's own doctrine contradicts the behavior (`subroutines/phases/verification-gates.md`: "runs only the hermetic `--self-test` corpus"; `subroutines/phases/build-mockup.md` Step 4: "It never runs from the registered development hook gate"; `reference-index.md`: "hermetic `mockup-prefix` fixture lane"). Smallest safe fix: remove the `runPrefixedServeCheck` assertion from `runSelfTest`; the serve check keeps its planned execution point in `phases/build-mockup` Step 4 (`--serve-check`).
  - [x] Re-run `bun run test:mockup-prefix` and `bun .claude/hooks/tests/test-verification-gates.ts` after the removal.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01 — resolved on re-check — Complexity — the repair decomposed the library into single-purpose functions; a fresh physical scan of the repaired `scripts/lib/mockup-prefix/index.js` shows `parseSrcset` at 18 physical lines and no visitor body near the prior 18-19 decision-point band; no complexity threshold is exceeded on the repaired surface.
- AQ-DRY-01 — low — DRY — `resolveDistPath` remains an 11-line verbatim inter-file clone in `scripts/transform-mockup-prefix.js` and `scripts/verify-mockup-prefix.js` (below the 100-token family threshold but a real divergence risk between the two CLIs' path contracts); move it into `scripts/lib/mockup-prefix/`.
- AQ-FUNCTION-SIZE-01 — low — Function size — after the repair only `runPrefixedServeCheck` at 52 physical lines exceeds the 50-line guidance, and it runs solely behind `--serve-check`, outside the registered gate lane; all other library bodies measure at most 28 lines.
- Cognitive complexity and Maintainability Index: not measured — no Sonar-compatible analyzer or Halstead computation available in the host toolchain; `eslint-plugin-sonarjs` or a Halstead-reporting metrics tool would produce them. Cyclomatic values were not substituted.
- Execution speed — the registered gate declares `timeout_ms: 15000` and `bun run test:mockup-prefix` completes in roughly one second, within that budget; no repeated file I/O inside a nested hot loop was observed (`walkFilesCached` reused).

### Review - Codex

- Last review date: 2026-07-24
- Checked by agent: Codex
- Checker LLM: Codex session (model identifier not exposed)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check of repair commit `effa713f` found no required findings. The shared CSS escape scanner now drives leading-root projection, exact CRLF and line-continuation reproductions transform to valid relative references, and fixture, static, prefixed-serve, gate-lifecycle, syntax, typecheck, skill-shape, and reference-index checks pass.

#### Fix Checklist

- [x] Project root-absolute CSS references from the same fully decoded leading sequence used for classification in `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js`. `projectCssReference` correctly classifies the decoded value, but then calls the regex-based `decodeLeadingCssSlash`; `url("\2f<CRLF>assets/logo.svg")` is rewritten to `url("../<LF>assets/logo.svg")` and becomes unresolved, while `url("\<LF>/assets/logo.svg")` is left root-absolute. This violates Deliverable 2 and `phases/build-mockup` Steps 2-3. Smallest safe fix: make leading-root projection consume CSS escapes with the scanner, including zero-width line continuations and CRLF as one hex terminator, while preserving the untouched raw spelling only for skipped references.
  - [x] Add transform regressions for a CRLF-terminated hexadecimal slash and a line-continuation followed by a literal root slash; assert both become valid relative references and pass static plus `--serve-check` verification.
  - [x] Re-run `bun run test:mockup-prefix`, the temporary two-case reproduction, static verification, and `--serve-check` after the projection repair.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-FUNCTION-SIZE-01 — low — Function size — a fresh TypeScript-compiler AST physical-body scan measured `runPrefixedServeCheck` at 52 lines and `runSelfTest` at 76 versus the 50-line guidance; extract serve collection and fixture assertion phases.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed; `eslint-plugin-sonarjs` is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed; use a JavaScript metrics tool that exposes Halstead inputs and the Visual Studio rebased formula.
- AQ-DRY-01 — low — DRY — SHA-256 comparison reproduced the exact 11-line `resolveDistPath` inter-file clone in the transformer and verifier CLIs (`374dd21509bde47bee3b80ec16c2841b00f70deba50267dc49b4402b04266748`); duplicate-line density remains not measured because `jscpd` is not installed, and the smallest remedy is moving the helper into the shared mockup-prefix library.
- AQ-MARKDOWN-01 — low — Agent Markdown — `view-transitions-guide.md` measured 501 lines versus the under-200 always-loaded target and has no short contents list; address only in a separate context-consolidation pass.
- AQ-EXECUTION-01 — low — Execution speed — shell timing measured `bun run test:mockup-prefix` at 163 ms for the fixture corpus, but no timing budget is declared; the decoder is bounded to six hex digits and no repeated file I/O inside a nested hot loop was observed. The smallest remedy is declaring a fixture budget if the gate grows.

The TypeScript-compiler AST scan measured maximum cyclomatic complexity 10 (`readSrcsetDescriptors`), nesting depth 4, and signature width 3 across the shared library and both CLIs. The repaired `decodeLeadingCssSlash` measures complexity 6, depth 2, one parameter, and 12 lines; `verifyEscapedRootProjection` measures complexity 1, depth 0, zero parameters, and 21 lines. No high- or medium-severity advisory threshold is currently exceeded. No new unused export, dependency, or file was found. HTML/accessibility and Web Vitals measurements are not applicable to the scanner fixture corpus.

## Regression Checklist

- [x] Production builds with `MOCKUP_BUILD` unset and explicitly `false` are byte-identical (router emitted; no shim).
- [x] All thirteen pre-existing registered gates remain unchanged on the production dist: a generated Astro 5.18.2 production build using the pre-repair `import.meta.env` layout was byte-identical to the repaired unset-flag build, and the full framework gate/test chain passed.
- [x] `checkMotionMount` passes with zero consumer changes (`scripts/lib/architecture/motion-check.js`).
- [x] Page-level `enableViewTransitions={false}` override behavior is unchanged in production and emits neither router nor mockup shim.
- [x] No client slug appears in any new code, fixture, or build output.
- [x] `astro:page-load` consumer snippets in `gtm.md`, `ga4-direct.md`, `typed-header-template.astro`, and the layout init script are untouched.
- [x] The registered gate suite still satisfies `test-verification-gates.ts` (every gate blocking-compatible, `phases` includes `development`, and the new entry is fixture-only).
- [x] `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all pass.

## Rollout Notes

Framework-side only; no client project changes. The new dependency (`postcss-value-parser`) and the new `test:mockup-prefix` entry land in root `package.json` and the lockfile in the same change. The `SKILL.md` subroutine table gains one row; reference-index rows are added for the subroutine, both CLIs, and the shared library. No migration residue: nothing is removed or renamed.

## Done Means

`phases/build-mockup` produces a routerless, shim-bridged, fully relative-referenced dist that passes its own verifier and the prefixed-serve check, while the production path and all existing gates are provably unchanged.

## Grounding Anchors

- `.claude/skills/dev-build-astro/kit/pattern-layout-template.astro` - live `enableViewTransitions = true` prop, mockup-composed router emission, processed init script, and mockup-only inline bridge; re-confirmed during review.
- `.claude/skills/dev-build-astro/verification-gates.json` - fourteen blocking gates, including the fixture-only `mockup-prefix` registration; re-confirmed during review.
- `.claude/hooks/posttool/posttool-skill.ts` - `runVerificationGates` runs every blocking gate whose `phases` includes the current phase after skill completion; re-confirmed at synthesis.
- `.claude/hooks/tests/test-verification-gates.ts` - `verification-gates.json uses phases array` test requires every registered gate to include `development`; re-confirmed at synthesis.
- `package.json` - `parse5`, `postcss`, and the implemented `postcss-value-parser` dependency plus `test:mockup-prefix`/`framework:verify:core` wiring; re-confirmed during review.
- `.claude/skills/dev-build-astro/scripts/lib/walk-files.js` - `walkFilesCached` shared traversal primitive (consultant passes).
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` - production build subroutine the new subroutine complements; verb-first naming precedent (consultant passes).
- `.claude/skills/dev-build-astro/SKILL.md` - subroutine table registration and Final Verification commands (consultant passes).
- `.claude/skills/dev-build-astro/scripts/fixtures/` - fixture layout convention `<check>/<case>/dist/` (consultant passes).
- `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js` - `checkMotionMount` literal-listener enforcement the shim design preserves (consultant passes).
- `integrations/lens/README.md` - upload-gate attribute inventory and `/<client_slug>/` serving contract; pre-validation does not prove relative paths stay inside the published set (consultant passes).
- `.claude/docs/reference-index.md` - configured lookup surface; changed mockup-prefix rows were spot-checked against the live library, CLIs, fixture corpus, gate, and subroutine during review.
- `.claude/docs/llm-context.md` - configured issue-lifecycle and implementation-root vocabulary source used during review.
- `.claude/docs/framework-overview.md` - configured skill/subroutine ownership vocabulary source used during review.
- `.claude/skills/dev-build-astro/scripts/lib/mockup-prefix/index.js` - live transform, inspection, static-resolution, and temporary-prefix server behavior reviewed and edge-tested.
- `.claude/skills/dev-build-astro/scripts/verify-mockup-prefix.js` - live fixture and project verifier behavior reviewed and rerun.
- `.claude/skills/dev-build-astro/subroutines/phases/build-mockup.md` - live consumer build and rollout-verification contract checked during review.
- `integrations/lens/shared.ts` - live ASCII-whitespace and `<base href>` URL-classification behavior checked against the new verifier.
- `issues/config.yaml` - configured grounding entry points for this pass.

## Doc/Code Tensions

- The approved plan says the production registry has twelve existing gates, but live `.claude/skills/dev-build-astro/verification-gates.json` had thirteen before this implementation; execution preserves all thirteen and adds the fixture-only mockup-prefix gate as the fourteenth.
- The brief inherited Lens's scalar `href` inventory but did not spell out its stricter live `<base href>` contract; execution resolves transformed references against the effective relative base and rejects scheme-qualified or protocol-relative bases so the shared verifier matches `integrations/lens/shared.ts` rather than treating base URLs as ordinary links.
- Review divergence resolved: `build-mockup.md` promises that remaining root-absolute CSS references are blocked, but the reviewed `index.js` classified raw CSS values before escape decoding; transformation and verification now decode a leading simple or hexadecimal slash escape, and fixtures pin both forms.
- Review divergence resolved: Lens trims ASCII whitespace before classifying scalar HTML URL attributes, but the reviewed `resolveLocalReference` resolved the untrimmed value; the shared classifier and resolver now use the same ASCII-only trimming contract, with a whitespace-surrounded relative `href` fixture.
- Re-check divergence resolved: CSS classification now removes quoted newline continuations, consumes CRLF as one hexadecimal terminator, and maps zero, surrogate, and out-of-range escaped code points to U+FFFD; external raw spellings remain byte-equivalent, and invalid scalars produce deterministic unresolved-reference violations instead of process crashes.
- Re-check divergence resolved: `.claude/docs/reference-index.md` and `phases/build-mockup` require root-absolute CSS projection; `decodeLeadingCssSlash` now consumes the shared CSS escape scanner's tokens, so CRLF-terminated hexadecimal slashes and line-continuation-prefixed literal slashes project to valid relative references without changing skipped raw values.
- Re-check divergence resolved: transformation and inspection now share ASCII-whitespace-only `ping` tokenization with the Lens/browser contract, and the U+00A0 false-pass fixture emits `MOCKUP_UNRESOLVED_REF`.
- Quality-evidence divergence resolved: the three HTML-reference helpers now accept one shared frozen context record and declare at most three parameters; the refreshed Quality Self-Check truthfully retains the exact low-severity `resolveDistPath` clone.
- Consumer-build divergence resolved: the approved brief assumed Astro frontmatter could read per-command `MOCKUP_BUILD=true` through `import.meta.env.MOCKUP_BUILD`, but a generated Astro 5.18.2 build did not expose that unprefixed shell variable there and incorrectly emitted the router. The server-only frontmatter now reads `process.env.MOCKUP_BUILD`, which honors the documented shell invocation without exposing the flag to client code.
- The layout template's former "Safe for both View Transitions enabled and disabled" comment claimed routerless safety the live script did not have; execution repaired the comment alongside the shim.
- `package.json` declares `parse5` and `postcss` but no CSS declaration-value parser — `postcss-value-parser` is net-new, justified by grounded absence.
- No pre-existing registered gate spawns a server or browser (grounded absence across all thirteen prior `verification-gates.json` entries) — the prefixed-serve check therefore lives in the subroutine, not the registry, and the registered lane stays hermetic.
- The `consent-lifecycle` gate's conditionality comes from a declared input (`analytics_config_path`), not artifact sniffing — the analogy that briefly justified a trivially-passing project-artifact mockup gate does not hold, which is why the registry entry is fixture-only.
- Carried from planning: the `integrations/lens/README.md` reference-index row omits its mockup publishing/serving contracts; the live README remains authoritative.

## Addendum Log

- 2026-07-24: Scaffold created at series materialization; awaits planning approval.
- 2026-07-24: Implementation synthesis — merged both consultant positions and rebuttals. Adopted from Claude: `is:inline` shim with deferred-module ordering proof, `MOCKUP_BUILD` env-flag mode carrier (fail-safe asymmetry), hermetic static resolver with the trailing-slash rule, no DOM-runtime fixture harness, `phases/build-mockup` naming, scripts/fixtures placement. Adopted from Codex: fixture-only gate registration with subroutine-invoked artifact verification, `postcss-value-parser` dependency, all-or-nothing writes, widened `srcset`/`imagesrcset`/`ping` inventory, `{ once: true }` handler, non-interactive prefixed-serve check in the subroutine. No unresolved fork remains.
- 2026-07-24: Operator approved the implementation synthesis; leaf transitioned `I-synth -> I-ready`.
- 2026-07-24: Implementation quality self-check recorded the changed-file inventory, measured JavaScript structure, Agent Markdown size, dependency reachability, and fixture timing before QA.
- 2026-07-24: Degraded implementation self-QA found and fixed effective `<base href>` projection, PowerShell build failure propagation, and the changed default-library injection snapshot; all framework-side automated checks then passed, with consumer build/browser smoke left explicit for rollout.
- 2026-07-24: Codex contract review found three required repair/verification items, persisted nine advisory quality items with cognitive complexity, maintainability index, and duplicate-density measurement gaps, and targeted `C-ready -> C-fix`.
- 2026-07-24: Claude (Claude Fable 5) contract review found one required fix (registered `mockup-prefix` self-test launches the prefixed-serve HTTP server, breaking the plan's hermetic-gate non-goal), persisted five advisory bullets (cognitive complexity and maintainability index remain not measured), verified the framework-side chain green in the worktree, and composed `C-fix`; the control root had already reached `C-fix` when the write was attempted, so the phase was held without a transition.
- 2026-07-24: Repair pass fixed every Claude and Codex required finding, promoted and reduced all high/medium quality findings below threshold, completed generated Astro 5.18.2 production/mockup and prefixed-browser acceptance, and used degraded self-QA because no agent-spawn tool was available.
- 2026-07-24: Repair verification completed and the series leaf transitioned `C-fix -> C-ready` for independent re-check.
- 2026-07-24: Claude (Claude Fable 5, claude-fable-5) re-check verified all required fixes live in repair commit 80133476 — hermetic self-test confirmed by code read and by re-running `test:mockup-prefix` plus the 31-case gate lifecycle suite in the worktree, escaped-slash decoding and ASCII-whitespace trimming confirmed in `lib/mockup-prefix/index.js`, consumer/browser evidence recorded in the self-QA checklist — refreshed the Claude advisory block (2 open low items, cognitive-complexity/MI still not measured), and recorded merge-ready; composed target `C-ready` equals the control-root phase, so the state was held without a transition.
- 2026-07-24: Codex (Codex session, model identifier not exposed) re-check reproduced two required URL-semantics defects and one operator-promoted medium signature/evidence defect, refreshed seven advisory items (one medium promoted, six low; cognitive complexity, Maintainability Index, and duplicate density remain measurement gaps), and targeted `C-ready -> C-fix`.
- 2026-07-24: Codex checklist repair fully decoded CSS escapes for classification while preserving skipped raw values, aligned `ping` with ASCII-whitespace tokenization, reduced all declared signatures to three parameters or fewer, expanded regression fixtures, refreshed quality evidence, and completed degraded self-QA because no agent-spawn facility was available.
- 2026-07-24: Codex (Codex session, model identifier not exposed) re-check verified the prior checklist repairs and all focused suites, reproduced one remaining required CSS-decoder defect across LF continuation, CRLF hex termination, and invalid Unicode scalar cases, refreshed six open low advisory items with cognitive-complexity, Maintainability Index, and duplicate-density gaps, and held the composed lifecycle target at `C-fix`.
- 2026-07-24: Implementation repair completed the Codex CSS decoder checklist, added LF-continuation, CRLF-terminator, zero, surrogate, and out-of-range fixtures, reran static and prefixed-serve verification plus the three-case reproduction, refreshed quality evidence with no high/medium exceedance, and performed degraded self-QA because no agent-spawn facility was available.
- 2026-07-24: Codex (Codex session, model identifier not exposed) re-check of `b89e8e61` verified the invalid-scalar and escaped-external repairs, found one remaining decoded-root projection defect, retained six low advisory items with cognitive-complexity, Maintainability Index, and duplicate-density measurement gaps, and held `C-fix`.
- 2026-07-24: Decoded-root projection repair commit `effa713f` replaced the partial leading-slash regex with shared scanner consumption, added exact CRLF and line-continuation transform regressions, passed static and prefixed-serve verification plus the focused and framework checks, refreshed quality evidence with no high/medium exceedance, and completed degraded self-QA because no agent-spawn facility was available.
- 2026-07-24: Claude (Claude Fable 5, claude-fable-5) re-check verified the `effa713f` decoded-root projection repair live — `decodeLeadingCssSlash` consumes `consumeCssEscape` tokens with CRLF as one hex terminator, `verifyEscapedRootProjection` pins both prior failing cases, and `test:mockup-prefix` plus the 31-case gate lifecycle suite pass in the worktree — kept 2 open low advisory items (cognitive complexity and Maintainability Index still not measured), composed merge-ready over both fully checked reviewer subsections, and transitioned `C-fix -> C-ready`.
- 2026-07-24: Codex (Codex session, model identifier not exposed) re-check verified `effa713f` with no required findings, refreshed six low advisory items with three measurement gaps (cognitive complexity, Maintainability Index, and duplicate density), composed merge-ready over both fully checked reviewer subsections, and held the already-current `C-ready` phase without a transition.
