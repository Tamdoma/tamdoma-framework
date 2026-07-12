# Implementation Brief

Issue: `issues/open/motion-driver-coverage/`
Status: Synthesized — awaiting operator approval to become execution-ready.

## Inherited Intent Snapshot

- **Requested change:** Close the design→development reveal-visibility escape: any element shipped hidden-by-default via reveal-choreography CSS must have a runtime driver in shipped JavaScript, or the build HALTs at a named blocking gate.
- **Execution outcome sought:** Shared `motion-vocabulary/index.js` analyzer module, sibling blocking gates `motion-coverage` (astro, `development`) and `pitch-motion-coverage` (pitch, `assemble`), deterministic mockup-side per-variant consumer, Tier-1 doc reteach, two-layer drift guard, fixture corpus green before any gate registers, phase-contract rows updated — all with `framework:verify` green.
- **Why this implementation matters now:** The escape is silent, site-wide (~48 invisible elements per route across 38 routes on a real consumer build), ships past all blocking gates, and is only caught by human visual review.
- **Constraints and exclusions:** No consumer-app remediation; no mockup creative restriction (coverage proof, never vocabulary ban); Tier 2/3 analogues are follow-up; mockup-side validation must not weaken; kit files must not import `.claude/skills/_shared/` paths; Check 23 and `verify-pitch-motion-mount.js` byte-preserved; gates ship blocking immediately with the fixtures-first precondition.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Every deliverable copies a live host precedent (meta-slice module shape, h1-meta-content gate wrapper, rule-consistency drift runner, mockup-paragraph-coverage CLI-from-prose, existing Phase Contracts row idiom).
- **Execution trigger:** Operator approves this synthesis (`I-synth` → `I-ready`), then `implement-issue` runs.

## Implementation Scope

- New shared module `_shared/libraries/motion-vocabulary/index.js` + fixture corpus + combined fixture runner.
- New gate wrappers `dev-build-astro/scripts/verify-motion-coverage.js` and `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` with registry entries.
- New mockup CLI under `_shared/libraries/motion-vocabulary/scripts/`, invoked per variant from `variant-assembler.md` Step 6.
- Doc reteach in `design-create-mockup` libraries; `motion-vocabulary/README.md` update.
- Phase-contract row additions/reshape in five blueprints; `reference-index.md` updates; `package.json` wiring.

## Non-Goals

Inherited from `planning/plan.md ## Non-Goals` in full, plus two synthesis-settled exclusions:

- **No satellite blueprint row.** The satellite build receives the registered `dev-build-astro` gates mechanically; its blueprint has no mockups-refine producer boundary, and the approved planning decision says it "receives the gate mechanically without claiming a mockup-refine handoff it lacks." Do not add a reveal-coverage row there; contract-table symmetry for satellite is follow-up territory if ever wanted.
- **No second pitch motion row.** The existing `design-system-motion` row is reshaped, not duplicated.

## Deliverables

1. `_shared/libraries/motion-vocabulary/index.js` — CJS module (meta-slice shape): contract constants, `FAILURE_CODES`, typed input-error class with `.code`, pure analysis entrypoints, `extractObserverContract`, and a filesystem collection helper (see Execution Step 1 for the API boundary).
2. `_shared/libraries/motion-vocabulary/fixtures/` corpus + `_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` combined runner, registered as `validators:verify-motion-vocabulary-fixtures` in `framework:verify`.
3. `dev-build-astro/scripts/verify-motion-coverage.js` + `motion-coverage` registry entry (blocking, `development`, 30000ms) + `scripts/fixtures/motion-coverage/` self-test fixtures + `test:motion-coverage`.
4. `_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js` CLI + `variant-assembler.md` Step 6 integration + doc reteach (`animation-strategy.md`, `motion-patterns.md`, `gsap-patterns.md`, `pattern-mockup-template.html`, `motion-vocabulary/README.md`).
5. `dev-create-pitch/scripts/verify-pitch-motion-coverage.js` + `pitch-motion-coverage` registry entry (blocking, `assemble`, 30000ms) + self-test fixtures.
6. Phase-contract rows: four new website/landing rows (`MDC-LBW-001`, `MDC-NBW-001`, `MDC-ECOM-001`, `MDC-LAND-001`); pitch `design-system-motion` row reshaped; `reference-index.md` rows updated.

## Risks

1. **Critical — disconnected evidence falsely passing.** "A query exists somewhere + a mutation exists somewhere" is the original false assurance rebuilt. Mitigation: the finite query→element→mutation flow graph (elements variable → `observe(...)` → `entry.target` → literal `classList.add`/style write) plus a mandatory disconnected-literals regression fixture.
2. **High — analyzer false positives on benign hidden UI under blocking-immediately.** Mitigation: the corpus's benign-hidden-UI, unrelated-dynamic, reduced-motion, keyframe/native-state fixtures must be green before either gate registers (planning sequencing lock, structurally enforced by contract evidence-on-disk).
3. **High — selector implication becoming a vocabulary ban or false-negative factory.** Mitigation: sound-only parser-normalized implication (`.reveal` covers `.section .reveal`; the reverse does not prove coverage); everything unsupported is candidate-scoped `MOTION_DRIVER_UNVERIFIABLE`, never a silent pass and never a project-wide block.
4. **High — embedded-source diagnostics reporting fragment-local positions.** Findings from Astro frontmatter, `<script>`, `<style>`, and inline `style` must be rebased to host-file line/column; dedicated offset fixtures required.
5. **Medium — phase-contract rows failing framework verification.** Codes must be globally unique (`checkDuplicateFailureCodes`), evidence paths must exist on disk, pitch phase names differ from website names. Mitigation: rows land last; run `contracts:verify` after row edits.
6. **Medium — parser cost vs the 30s budget.** Mitigation: skip JS parsing only when the project has zero hide candidates; once any candidate exists, all shipped scripts parse (the driver normally lives in a different file than the hide CSS). Include a large-tree timing fixture.
7. **Medium — doc reteach accidentally narrowing Tier-2/3 CDN resilience.** The failsafe selector breadth (`[data-animate]`, `.reveal`, inline `opacity: 0`) and the "Reveal selector" guard row are preservation constraints.
8. **Low — CJS/Windows trapdoors.** `require('@babel/traverse')` needs `.default`; all walkers normalize `\` → `/` (meta-slice precedent). Hook-level gate/shape test inventories (`test-verification-gates.ts`, `skills:scan`, `sections:scan`) may need fixture updates when gates and subroutine steps are added — in scope, not creep.

## Ordered Execution Structure

Steps must run in order. No gate registers before Step 2 is green. Contract rows land only in Step 6, after both wrapper scripts exist on disk.

### Step 1 — Shared module

`_shared/libraries/motion-vocabulary/index.js`, CJS in the meta-slice shape (named error class with `.code`, single `module.exports`).

**API boundary (synthesis-settled):** analysis entrypoints are pure — they take normalized source records (`{ path, kind, content, baseLine, baseColumn }`) and return findings; they never touch the filesystem, print, or exit. The module additionally exports one collection helper, `collectAstroSourceRecords(projectSrcPath)`, that owns directory walking, Astro/HTML block extraction with base offsets, and Windows path normalization — exported once from the library so the astro and pitch wrappers do not duplicate the walker, but kept separate from the analyzer so the analysis stays pure per the approved planning decision. CLI output and exit status stay in the consumers.

- [x] Contract constants: `MOTION_SELECTOR = '[data-animate]'`, `VISIBLE_CLASS = 'motion-visible'`, `DELAY_ATTRIBUTE`, `REDUCED_MOTION_QUERY`, persistent-hide predicate set (exact `opacity: 0`, `visibility: hidden`, enumerated collapsing transforms `scale(0)`/`scaleX(0)`/`scaleY(0)`; arbitrary translations are NOT inferred hidden), frozen `FAILURE_CODES` (`MOTION_HIDE_WITHOUT_DRIVER`, `MOTION_TERMINAL_STATE_MISSING`, `MOTION_DRIVER_UNVERIFIABLE`, `MOTION_CONTRACT_DRIFT`). Literals must equal the shipped observer's (`pattern-motion-observer.js:1-4`).
- [x] `analyzeMockupHtml(sourceRecords, options)` and `analyzeAstroSource(sourceRecords, options)` returning findings `{ code, file, line, column, selector, declaration, context }`; typed errors only on unparseable input (parser failures block with file + parser context, never convert to success).
- [x] Candidate extraction (PostCSS + `postcss-selector-parser`): CSS files, Astro/HTML `<style>`, inline `style`; exclusions for `prefers-reduced-motion: reduce` ancestry, non-content pseudo-elements, keyframes with visible terminal frames, native self-driven states (`:hover`, `:focus-visible`, `:checked`, `[open]`, `:target`) with provable restoring declarations. Reduced-motion restores do not prove the normal-motion driver.
- [x] Terminal-state proof: paired visible-state CSS rule or literal style/class mutation; native CSS states satisfy without JS.
- [ ] Driver proof (Babel AST, finite shape set): direct `querySelector(All)` with literal or immutable-literal-binding selector followed by loop/`forEach` mutation of the queried elements; the canonical observer flow (query → `observe` → `entry.target` → literal `classList.add`/visible style write, through helper functions receiving the element). Selector coverage requires sound implication (query selects a superset of the hidden selector). Unforced `classList.toggle`, query and mutation in disconnected functions, or computed selectors/mutations inside a candidate's chain → candidate-scoped `MOTION_DRIVER_UNVERIFIABLE`. Computed JS outside any candidate's chain never blocks.
- [ ] `extractObserverContract(observerSource)` — parses an observer copy, returns its literal selector/terminal class; shared by both gates' per-run drift check and the kit parity runner.
- [ ] `collectAstroSourceRecords(projectSrcPath)`: inventories `src/**/*.astro`, CSS, shipped JS/TS; extracts frontmatter/`<script>`/`<style>` with base offsets (`node-html-parser` where applicable); excludes `dist`, dependencies, out-of-root fixtures; normalizes separators.
- [x] Performance rule: skip Babel parsing entirely only when zero hide candidates exist project-wide; never skip individual scripts once candidates exist.
- [x] CJS interop: `@babel/traverse` via `.default`.

### Step 2 — Fixture corpus, parity, drift, wiring (strictly before any gate)

One combined bun TS runner `_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (rule-consistency shape) doing three jobs; wrapper self-tests in Steps 3/5 stay thin integration coverage and do not duplicate the corpus.

- [ ] Corpus under `fixtures/`: canonical `data-animate` pass; `.reveal` missing-driver fail (`MOTION_HIDE_WITHOUT_DRIVER` — the original escape); custom literal-driver pass; missing terminal state; candidate-scoped dynamic fail; unrelated-dynamic pass; **disconnected-literals fail** (query and mutation in disconnected functions); selector-implication direction cases (ancestor-qualified, grouped, attribute-value, pseudo-state); reduced-motion exclusion; keyframe/native-state self-driven passes; Astro `<style>`; inline style; benign hidden-by-default UI (dropdown/dialog) pass; **offset-rebasing fixtures** for frontmatter, `<script>`, `<style>`, inline `style` (assert host-file line/column in findings); malformed CSS/JS error contexts; large-tree timing fixture.
- [x] Kit parity: both kit templates' extracted literals (via `extractObserverContract`) equal module exports (`dev-build-astro/kit/pattern-motion-observer.js`, `dev-create-pitch/kit/pattern-motion-observer.js`).
- [ ] Drift fixtures with `expected-error.json` per fixture (rule-consistency precedent): modified-selector copy, modified-class copy, stale copy → `MOTION_CONTRACT_DRIFT`.
- [x] `package.json`: `validators:verify-motion-vocabulary-fixtures` registered and chained into `framework:verify`.
- [x] Existing consumer-shape fixtures triaged: canonical shapes green; genuinely uncovered choreography recorded as deliberate known-fail fixtures, not analyzer weakening.

### Step 3 — Astro gate

- [ ] `dev-build-astro/scripts/verify-motion-coverage.js` in the `verify-h1-meta-content.js` shape: relative `require` of the shared module, `collectAstroSourceRecords` + `analyzeAstroSource`, per-run drift check on `src/scripts/motion-observer.js` via `extractObserverContract` (copy target per `motion-mount-guide.md:8`), findings as `CODE:file:line:selector` on stderr, exit 1 on any finding, `--self-test` vs `scripts/fixtures/motion-coverage/` (thin integration fixtures only).
- [x] Register in `verification-gates.json`: id `motion-coverage`, `phases: ["development"]`, blocking, `args: ["${project_path}"]`, `timeout_ms: 30000`.
- [x] `package.json`: `test:motion-coverage` chained into `framework:verify`; update hook gate-inventory test fixtures if they assert the registry.
- [x] `motion-check.js` byte-untouched.

### Step 4 — Mockup consumer and doc reteach

- [x] `_shared/libraries/motion-vocabulary/scripts/run-mockup-coverage.js`: thin node CLI over `analyzeMockupHtml`, takes variant HTML path(s), prints findings, exit 0/1. Library-local placement per the `mockup-paragraph-coverage/scripts/run-coverage.ts` CLI-from-prose precedent.
- [ ] `variant-assembler.md` Step 6: add the executable driver-coverage check per variant — the CLI is invoked with each variant file path and its pass/fail recorded per variant in the execution log (Step 7). Narrow the "targeted Grep only" rule so it governs the legacy Grep checklist while the new wrapper receives the file path (it parses full HTML outside agent context). Add the matching `## Validation` checklist line. The existing "Animations" Grep row stays as a cheap pre-signal.
- [x] `visual-validation.md` Step 4 gains a one-line pointer that deterministic driver coverage is proven by the assembler-lane CLI; browser validation remains supplemental.
- [ ] `animation-strategy.md`: rewrite the Tier-1 "IntersectionObserver + Class Toggle" block (lines 95–112) as `data-animate` + `data-delay` + `motion-visible`, with the mockup-local inline observer presented as preview driver for the same vocabulary. Preserve the Tier-2/3 CDN failsafe selector (line 282) and "Reveal selector" guard row (line 346) in full breadth.
- [x] Sweep `motion-patterns.md` (widen attribute-only prohibition to all undriven reveal namespaces), `gsap-patterns.md`, `pattern-mockup-template.html` for contradicting `.reveal` teaching.
- [x] `motion-vocabulary/README.md`: constraints closed over alternate reveal namespaces; prose points at `index.js` without restating executable values.
- [x] Subroutine shape scans (`skills:scan`, `sections:scan`) stay green after the step addition.

### Step 5 — Pitch gate (mechanical copy of Step 3)

- [ ] `dev-create-pitch/scripts/verify-pitch-motion-coverage.js`: same wrapper over the same entrypoints and the same `src/scripts/motion-observer.js` drift target (`assemble-pitch-page.md:12`); `--self-test` fixtures.
- [x] Register `pitch-motion-coverage`, `phases: ["assemble"]`, blocking, `timeout_ms: 30000`, beside `pitch-motion-mount`.
- [x] `verify-pitch-motion-mount.js` byte-untouched.

### Step 6 — Phase contracts and reference index (last: evidence must exist on disk)

- [ ] Four rows, one per mockup-to-Astro blueprint (local-business, national-brand, ecommerce websites; advertising landing page), in each blueprint's live 10-column Blocking table shape (`consent-lifecycle` skill-gate-script row idiom): `produced_by: mockups-refine`, `consumed_by: development-page-assembly`, `enforced_by`/`blocks_at_kind`: `skill-gate-script`, `blocks_at_target: motion-coverage`, `evidence: .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js`, frozen codes `MDC-LBW-001`, `MDC-NBW-001`, `MDC-ECOM-001`, `MDC-LAND-001` (binding codes, distinct from the shared `MOTION_*` analyzer diagnostics — the checker rejects duplicate codes globally). Verify each blueprint's actual table shape in-pass before writing.
- [ ] Pitch: reshape the existing `design-system-motion` row — keep its id and `DSM-PITCH-001`, repoint `blocks_at_target` to `pitch-motion-coverage` and `evidence` to the new verifier, wording states runtime + driver coverage assemble→publish. No second row. `pitch-motion-mount` stays registered and blocking; row-less is acceptable because gate registration, not the row, is the enforcement.
- [x] Satellite: no row (see Non-Goals).
- [x] `reference-index.md`: dev-build-astro gate inventory row, verification-gates row, motion-vocabulary library linkage rows updated; `docs:audit-drift` green.
- [x] `bun run contracts:verify` green after row edits.
- [x] Full `bun run framework:verify` green.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-12
- Checked by agent: Codex
- Checker LLM: GPT-5
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: not yet merge-ready
- Summary: Both analyzer review findings remain resolved and covered by focused regressions. The Windows-only `test:mockup-refine` failure was traced to raw CRLF checkout bytes being compared with an LF-derived digest; hashing UTF-8 fixture text after CRLF-to-LF normalization preserves source-identity detection while making checkout newline representation irrelevant. The focused fixture suite and full `framework:verify` are green, with no remaining QA findings.

#### Fix Checklist
- [x] Keep terminal-state classes scoped to the selector branch that actually covers the candidate; a grouped terminal rule must not lend an unrelated branch's class to the candidate.
  - [x] Add a regression where `.reveal.shown, .other.active { opacity: 1 }` plus a `.reveal` driver adding `active` still fails.
- [x] Make computed query/mutation evidence candidate-scoped instead of using one project-wide `hasComputedCandidateChain` flag.
  - [x] Add a regression with an uncovered reveal candidate plus an unrelated literal-class mutation, and assert the candidate remains `MOTION_HIDE_WITHOUT_DRIVER`.
  - [x] Add regressions proving a fully computed selector/mutation chain remains `MOTION_HIDE_WITHOUT_DRIVER`, while a literal covering selector with a computed mutation remains `MOTION_DRIVER_UNVERIFIABLE`.
- [x] Normalize CRLF to LF before hashing mockup-refine variant source text and assert LF/CRLF digest invariance without weakening detection of other content changes.

## Regression Checklist

- [x] Regression fixture reproducing the original escape (carried `.reveal` hide-by-default CSS, no driver) fails `motion-coverage` with `MOTION_HIDE_WITHOUT_DRIVER`.
- [x] Canonical `data-animate` consumer shapes pass both new gates unchanged; unrelated computed JavaScript never blocks; benign hidden UI never blocks.
- [x] Disconnected-literals fixture fails (no project-wide correlation false pass).
- [x] Findings from embedded blocks report host-file line/column.
- [x] Check 23 assertions and `verify-pitch-motion-mount.js` byte-identical to pre-change; all existing gates unaffected.
- [x] Mockup-side Tier-2/3 CDN-resilience coverage intact (failsafe selector + guard row breadth).
- [x] Both kit observer templates byte-unchanged; parity fixture green.
- [x] Existing `validators:*`, `test:*`, hook selftest, `skills:scan`/`sections:scan` suites green.

## Rollout Notes

Both gates ship blocking immediately (operator lock). The launch-risk control is sequencing, not an advisory phase: Step 2's corpus (including benign/unrelated-dynamic passes and triaged consumer shapes) must be green before Step 3 registers, and Step 5 registers only after Step 3 is proven. Contract rows land last so `contracts:verify` evidence-on-disk never fails mid-flight. If a real consumer build blocks falsely post-launch, the finding's candidate-scoped context identifies the fixture to add; the fix is a corpus extension plus analyzer correction, never a gate deregistration.

## Cleanup / Follow-Up

- Tier 2/3 (GSAP/Motion.js) analogues — follow-up issue; the module's named hide-property set is the extension point.
- Rendered computed-visibility smoke — operator-deferred follow-up.
- Mount-logic duplication between `motion-check.js` and `verify-pitch-motion-mount.js` — pre-existing DRY debt, untouched.
- Satellite contract-table symmetry for motion rows — only if a future issue establishes the distinct producer promise.

## Done Means

Implementation is done when the shared module, combined fixture runner, both blocking gates, the assembler-lane mockup CLI, the doc reteach, and the phase-contract rows are shipped; the original-escape regression fixture fails `motion-coverage`; and `bun run framework:verify` (including `contracts:verify`, both parity/drift layers, and both gate self-tests) is green with Check 23 and the pitch mount verifier byte-preserved.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface (partial: motion-pipeline and gate rows).
- `.claude/skills/_shared/libraries/meta-slice/index.js` — CJS module shape and Windows path normalization precedent.
- `.claude/skills/_shared/libraries/humanizer-validator/scripts/verify-rule-consistency.ts` — combined consistency + drift-fixture runner precedent.
- `.claude/skills/_shared/libraries/mockup-paragraph-coverage/INDEX.md` and `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md` — library-local CLI invoked from prose precedent.
- `.claude/skills/dev-build-astro/kit/pattern-motion-observer.js` and `.claude/skills/dev-create-pitch/kit/pattern-motion-observer.js` — contract literals; parity targets.
- `.claude/skills/dev-build-astro/scripts/verify-h1-meta-content.js` — gate wrapper + `--self-test` shape.
- `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-create-pitch/verification-gates.json` — registration schema, phases, 30000ms budget precedent.
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` (line 8) and `.claude/skills/dev-create-pitch/subroutines/finalize/assemble-pitch-page.md` (line 12) — shared `src/scripts/motion-observer.js` drift target.
- `.claude/skills/design-create-mockup/subroutines/finalize/variant-assembler.md` — Step 6 per-variant validation lane; the "Animations" mechanism-only row this replaces as proof.
- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md` — supplemental browser lane.
- `.claude/skills/design-create-mockup/libraries/animation-strategy.md` — Tier-1 block, CDN failsafe, guard row (preservation constraints).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, `.claude/workspaces/seo/blueprints/satellite-network.md` — live Phase Contracts row shapes; `DSM-PITCH-001`; satellite per-site vocabulary.
- `.claude/workflow/scripts/contracts-verify.ts` (`checkDuplicateFailureCodes`) and `.claude/hooks/infrastructure/phase-contracts-coverage.ts` — global code uniqueness, evidence-on-disk, phase-name/vocabulary enforcement.
- `package.json` — `"type": "commonjs"`, parser dependencies, `validators:*`/`test:*`/`framework:verify`/`contracts:verify`/`docs:audit-drift` wiring.

## Doc/Code Tensions

1. **Resolved in synthesis** — planning's "pure analysis entrypoints" vs `meta-slice`'s filesystem-performing precedent: the analyzer entrypoints stay pure (source records in, findings out); filesystem collection is a separate exported helper (`collectAstroSourceRecords`) so the walker exists once without contaminating the analysis boundary. `meta-slice` grounds CJS placement, not impurity.
2. **Resolved in synthesis** — planning Workstream C named the mockup lane loosely ("variant assembler / visual validation"); the deterministic per-variant checklist lives in `variant-assembler.md` Step 6, whose "Animations" row proves only that a mechanism exists. The assembler is the primary invocation site; visual validation is supplemental. The assembler's "targeted Grep only" rule is narrowed, not violated: the CLI parses files outside agent context.
3. **Resolved in synthesis** — planning's "reshape the pitch blueprint's motion row" is implemented literally: `DSM-PITCH-001` repointed to `pitch-motion-coverage`; `pitch-motion-mount` remains registered-but-row-less (gate registration is the enforcement).
4. **Carried forward** — `contracts-verify.ts` (workflow script) and `phase-contracts-coverage.ts` (hook infrastructure) both police Phase Contracts rows; row edits must satisfy both.
5. **Carried forward from planning** — planning tensions 1–6 (vocabulary loophole, Tier-1 failsafe gap, mandatory escape via honored contracts, terminology, animation-strategy self-contradiction, pitch/astro phase vocabulary split) remain the defect model this implementation repairs.

6. **Resolved during implementation** — the plan's protected-file locator `dev-build-astro/scripts/motion-check.js` was stale; the live Check 23 implementation is `.claude/skills/dev-build-astro/scripts/lib/architecture/motion-check.js`, which remains byte-identical.

7. **Resolved during verification follow-up** — `verify-refine-fixtures.ts` compared an LF-derived expected digest with raw checkout bytes, while Windows Git materialized the HTML fixture with CRLF. Variant-source identity is now hashed after CRLF-to-LF normalization, preserving strict content checks across checkout platforms.

## Addendum Log

- 2026-07-12 — Verification follow-up: normalized mockup-refine variant text before SHA-256 hashing, added an LF/CRLF invariance assertion, and completed `framework:verify` successfully.
- 2026-07-11 — Implementation verification: `framework:verify` reached `test:mockup-refine` and failed on the pre-existing `two-round-baseline` expected SHA mismatch; the fixture input is byte-identical to HEAD, so the unrelated baseline was not changed and full verification remains open.
- 2026-07-11 - Final focused re-review by Codex (GPT-5), addendum authored by Codex: candidate-scoped computed-chain classification verified by fully computed and literal-covering regressions; all Codex review findings resolved; focused suites green.
- 2026-07-11 - Focused re-review by Codex (GPT-5), addendum authored by Codex: grouped-terminal branch isolation verified fixed; literal unrelated-mutation regression verified, but project-wide computed mutation evidence remains open; focused suites, contracts, and diff check passed.
- 2026-07-11 - QA review by Codex (GPT-5), addendum authored by Codex: prescribed fixture, wrapper, contract, and diff checks passed; recorded grouped-terminal false-pass and project-wide computed-chain findings; issue held at I-ready for implementation repair.

- 2026-07-11 — Scaffold created at issue import; awaiting planning approval.
- 2026-07-11 — Implementation synthesis: brief rewritten as the merged execution contract from both independent positions and both round-1 rebuttals (pure analyzer + shared collection helper, assembler-lane mockup CLI, frozen MDC-* binding codes, pitch row reshape, no satellite row, contracts-last ordering). Awaiting operator approval to become execution-ready.
