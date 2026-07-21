# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Make the DOM anonymizer structurally safe — every HTML-mutating pass serializes through a checked boundary that halts with pass attribution on structural loss, and `verify-post-anonymization` independently rejects corrupted or unstyled pages.
- Execution outcome sought: No anonymizer run can ship a page missing its stylesheet `<link>`, `</head>`, `<body>` open, or `<header>` open under `status: "ok"`; violations quarantine the dist and emit `anonymizer-failure.json` naming the producing pass.
- Why this implementation matters now: One site shipped every page structurally corrupted while the run reported `ok`; the planning phase locked a class-wide two-layer defense (per-pass checked serializer + standalone verifier checks) because exact-pass attribution of the incident is unprovable.
- Constraints and exclusions: No persisted baseline artifact, no policy registry, no new schema, no second failure mechanism, no general DOM-diff framework, no `HtmlNode` source-location extension; existing fingerprint/`_astro`/primitive-class checks unweakened; the affected site's dist patch stays out of scope.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved by the operator (issue advances `I-synth -> I-ready`).

## Implementation Scope

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — structural byte scanner, canonical tree-shape helper, `HtmlMutationPolicy` union, `serializeHtmlChecked`.
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts` — `haltStructuralIntegrity(failedPass, pagePath, context)`; optional structured context on `haltPipelineFailed`.
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts`, `hash-css-classes.ts`, `re-salt-inner-content-hashes.ts`, `permute-non-semantic-dom.ts` — HTML serialization routed through the checked boundary; `.svg` dispatch untouched.
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` — stylesheet-count baseline; aggregate shape gate removed last.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `html_structure_intact` and `stylesheets_resolvable` checks.
- `.claude/skills/dev-anonymize-dom/test/` — fixtures under the existing `_fixtures` tree; new/extended flat Bun test files.

## Non-Goals

- Guarding `.svg` serialization. A live probe showed `parseHtml`/`serializeHtml` wraps standalone `<svg>` sources in a synthesized `html/head/body` skeleton, so any structural-signature comparison (absolute or relative) would false-positive on every standalone SVG; SVG keeps its existing rewrite path and behavior unchanged.
- Restructuring the passes beyond the smallest path-aware split needed to reach the checked call with a page path.
- Everything excluded by planning: persisted artifacts, policy registry, new schemas, second failure path, DOM-diff framework, source-location extension, incident re-attribution.

## Deliverables

- `serializeHtmlChecked` in `dom-utils.ts` guarding all four HTML-mutating passes under three declared policies, halting via `AnonymizerHaltError` with `STRUCTURAL_INTEGRITY_VIOLATION`, the producing pass in `failedPass`, the dist-relative page path, and a concise expected/actual delta.
- Aggregate `shapePreRewrite`/`shapeBeforePermutation` gate removed (after full wiring); final `dom_shape_hash` retained.
- Exact-equality per-page stylesheet-count baseline in `run-pipeline.ts` (pre-strip vs post-permute).
- `html_structure_intact` and `stylesheets_resolvable` verifier checks failing through `haltPipelineFailed` with structured context.
- Fixture roles (observed-corrupt, deletion/reparenting, malformed-comment hypothesis probe, intact) plus scanner, guard, verifier, and full-pipeline quarantine tests.

## Judge Synthesis

Both independent positions described the same build in the same dependency order; the rebuttal round resolved every remaining seam, each on live-code evidence:

1. Permutation-target scope — Claude's shared pure predicate won over Codex's retained node references: the comparator's expected tree is a fresh `parseHtml(source)` with distinct node objects, so mutated-tree references cannot select corresponding expected-tree parents, while the pass's existing attribute predicate evaluates identically on both trees. Codex adopted in its rebuttal.
2. SVG guard scope — Codex's exclusion won over Claude's relative-signature guard: Codex's live probe showed `parseHtml` wraps `<svg ...>` into `<html><head></head><body>...</body></html>`, so even a relative input-vs-output signature would halt every standalone SVG rewrite. HTML/SVG branch at the class-hash and re-salt dispatch points; verifier absolutes are `.html`-only. Claude had already accepted the split; the probe result retires Claude's remaining probe checklist item by answering it.
3. Call-site reality — Codex's correction to Claude's "drop-in" claim stands: `rewriteHtmlClasses(source, mapping)` and `rewriteHtmlRefs(source, mapping)` carry no page path, and `rewriteTextRefs` reaches `rewriteHtmlRefs` for both HTML and SVG including during asset-dependency finalization; the smallest path-aware split threads `pagePath` to the checked HTML call while leaving CSS/JS/SVG dispatch unchanged.
4. Strip policy data — Codex's call-site injection won: the strip policy carries a `mayRemove(node)` predicate built from the pass's own `generator-fingerprint-patterns.json` import; `dom-utils.ts` never learns fingerprint configuration. Claude conceded.
5. Gate-removal sequencing — Codex's explicit constraint adopted: the aggregate shape gate is deleted only after all four call sites are wired, preventing a temporary enforcement gap. Claude conceded.
6. Halt context — Claude's structured route won: `haltPipelineFailed(reason, context?)` reuses the existing `errorContext` -> `error_context` failure-artifact field rather than folding page/reason into a prose string. Codex adopted.
7. Stylesheet baseline strictness — Codex's exact-equality contract adopted: identical page-key sets and identical per-page counts in both directions; an added active stylesheet is structural drift just as a lost one is, and equality is what the planning decision's "same page-key set and same per-page count" already states.

No fork remains open.

## Ordered Execution Structure

1. **`dom-utils.ts` primitives.**
   - `StructuralSignature` + `collectStructuralSignature(source: string)`: single-pass state-machine scanner counting literal `</head>` and `<body` tokens plus open/close counts for `html`, `head`, `body`, `header`, `main`, `footer`, skipping comment spans and raw-text/RCDATA contents (`script`, `style`, `title`, `textarea`). One validity result shared by guard and verifier.
   - Canonical tree-shape helper (internal, beside `collectDomShape`): elements-only nested tag structure preserving parentage; comments/text excluded by construction; policy-scoped filtering and child-order normalization.
   - `HtmlMutationPolicy` discriminated union: `{ kind: "strip-fingerprints", mayRemove(node) }` (predicate injected by the strip pass; comments/attributes free; only `mayRemove` matches may be absent from the mutated tree), `{ kind: "tree-identical" }` (attributes/text free), `{ kind: "permute", isTarget(node) }` (tree and parentage identical; child order normalized beneath predicate matches on both trees).
   - `serializeHtmlChecked(source, document, { passName, pagePath, policy })`: canonical-tree compare of `parseHtml(source)` vs `document` under the policy → serialize once → structural-signature compare of input vs output bytes → return output or `haltStructuralIntegrity(passName, pagePath, delta)`.
2. **`halt.ts`.** Add `haltStructuralIntegrity(failedPass: string, pagePath: string, context: ErrorContext): never` with code `STRUCTURAL_INTEGRITY_VIOLATION` (the one helper taking `failedPass` as a parameter — the guard fires from shared code on behalf of its caller). Extend `haltPipelineFailed(reason, context?)` with an optional structured context merged into `{ reason }`.
3. **Pass wiring (all four HTML call sites; `hash-asset-filenames.ts` untouched).**
   - `strip-generator-fingerprints.ts`: replace `serializeHtml(document)` with the checked call — `source` and `document` are already in scope; strip policy carries `mayRemove` built from `fingerprintPatterns` (generator `<meta>` matches; comment removal is tree-invisible by construction).
   - `permute-non-semantic-dom.ts`: extract the target predicate (`data-permutable="true"` or `data-role` in `service-grid`/`testimonial-deck`) as one shared export used by both the pass's walk and the permute policy's `isTarget`; route the per-file serialize through the checked call.
   - `hash-css-classes.ts`: split the `.html`/`.svg` file loop — `.html` routes through a path-aware checked variant of `rewriteHtmlClasses` (thread `pagePath`; tree-identical policy); `.svg` keeps the existing unchecked `rewriteHtmlClasses` path byte-for-byte.
   - `re-salt-inner-content-hashes.ts`: split `rewriteTextRefs` dispatch — `.html` routes through a path-aware checked variant of `rewriteHtmlRefs` (tree-identical policy); `.svg`, `.css`, `.js` dispatch unchanged, including inside `finalizeAsset` dependency finalization.
4. **`run-pipeline.ts` baseline, then gate removal (strict order).**
   - Add `stylesheetCounts(distPath)`: parse every `.html` page, count `<link>` elements whose `rel` token list contains `stylesheet`, return a sorted dist-relative page→count map. Capture before `stripGeneratorFingerprints`; re-collect after `permuteNonSemanticDom`; halt before `verifyPostAnonymization` unless page-key sets and per-page counts are exactly equal in both directions (page + both counts in structured context).
   - Only after all four checked call sites are wired: remove `shapePreRewrite`/`shapeBeforePermutation` and the `dom_shape_hash changed` halt; keep `shapeAfter` feeding the summary's `dom_shape_hash`.
5. **`verify-post-anonymization.ts`.**
   - `html_structure_intact` (`.html` pages only): read untouched bytes once; shared-scanner absolute assertions (`</head>` and `<body` exactly once; balanced structural open/close counts); then parse-based `html > head`/`html > body` ownership and rejection of structural page containers under `head`.
   - `stylesheets_resolvable`: at least one parsed `<link>` whose `rel` token set contains `stylesheet` and whose local `href` — query/fragment stripped, external and protocol-relative URLs excluded, root-relative resolved from `distPath`, page-relative from the page directory, normalized and containment-checked beneath `distPath` — resolves to an existing file.
   - Insert both after `primitive_classes_absent`, before `summary_schema_valid`; keep the boolean report shape; fail through `haltPipelineFailed(reason, { page, reason detail })`.
6. **Fixtures and tests.** Extend the existing `_fixtures` builder (no parallel fixture root): observed-corrupt page (missing `<link>`/`</head>`/`<body>`/`<header>` open with surviving closers), deliberate deletion/reparenting page, malformed-comment page (test name labels it a hypothesis probe — scanner behavior, not incident reproduction), intact multi-stylesheet page. Tests in the established flat Bun style: scanner unit test (`</head>` embedded in a script string and in a comment), checked-serializer guard test (delete + reparent → `STRUCTURAL_INTEGRITY_VIOLATION` with correct `failedPass` and page path), verifier coverage in `post-anonymization-validation.test.ts` (both new check keys, missing/unresolvable stylesheet cases), full `runPipeline` failure test (rejection, quarantine, `anonymizer-failure.json`, no success artifacts) plus one healthy full-pipeline fixture. Migrate any test asserting the old `dom_shape_hash changed` halt to the guard's error code — shape-loss halt coverage must not shrink.

## Risks

- **Scanner correctness:** token counting that fails to skip comments and raw-text/RCDATA contents false-positives on legitimate pages; the embedded-token unit test is non-optional.
- **Predicate drift:** if the permute pass's walk and the policy's `isTarget` were separate copies, a future edit desynchronizes pass and guard; the single shared export is the mitigation.
- **SVG split correctness:** `rewriteTextRefs` serves both the asset-finalization path and the dist-wide loop; the split must leave every `.svg` byte path unchanged or two existing mixed-markup rewrite lanes regress.
- **Failure attribution drift:** guard failures must never route through `haltPipelineFailed` (hardcoded pass `"validation"`); only final verifier failures report `validation`.
- **Premature gate removal:** deleting the aggregate shape gate before all four call sites are wired opens an enforcement gap; removal is the last pipeline-wiring step by constraint.
- **Determinism/idempotency:** the guard and baseline add no persisted state and must not mutate report inputs; second-run `ALREADY_ANONYMIZED` and `DIST_DRIFT_DETECTED` behavior must hold unchanged.
- **Test migration:** existing tests asserting the removed halt must be migrated, not deleted.

## Review Addendum

The environment exposes no reviewer-agent spawn tool, so the mandatory reviewer pass was performed as a degraded, independent self-QA review. It found no blocking contract gap, missed target file, regression, overscoped edit, or new redundant implementation; it reproduced the advisory `AQ-COMPLEXITY-01` count and confirmed that the complexity finding remains advisory rather than plan-required repair.

- [x] Checked every deliverable and ordered execution step against the changed file inventory.
- [x] Confirmed all direct HTML serializers use `serializeHtmlChecked` and the remaining raw serializers are SVG-only wrappers.
- [x] Confirmed the aggregate pre-permutation shape gate is absent while final `dom_shape_hash` remains.
- [x] Confirmed verifier failure context, stylesheet containment, quarantine, and no-success-artifact behavior through automated tests.
- [x] Confirmed existing idempotency, drift, permutation safety, failure separation, fingerprint, `_astro`, and primitive-class behavior through the full anonymizer suite.
- [x] Reproduced Quality Self-Check inventory, reference, line-count, nesting, and manual complexity evidence; unsupported analyzer disclosures remain honest.

### Quality Self-Check

Assessed inventory and bands: TypeScript/Tier 1 applies to `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts`, `libraries/halt.ts`, the six modified scripts, `_fixtures/build-dist-fixture.ts`, the two modified tests, and new `structural-integrity.test.ts`; Agent Markdown applies to this implementation plan. The change creates no package dependency, and its direct dependency graph is `serializeHtmlChecked` -> parse5 plus `haltStructuralIntegrity`, four HTML pass callers -> `serializeHtmlChecked`, verifier -> `collectStructuralSignature`, and pipeline -> parser-backed stylesheet counts. Measurement used `git diff --numstat`, `wc -l`, numbered source inspection, reference grep for every new export, manual McCabe decision counting, and the 36-test anonymizer run.

- AQ-COMPLEXITY-01 — high — Complexity — `collectStructuralSignature` measured 16 by manual McCabe count (base 1; one loop; eight `if` statements; four short-circuit conditions; two conditional expressions) versus the above-15 hard band (McCabe/NIST); the smallest optional remedy is extracting one scanner-state transition helper if the operator promotes this advisory.
- AQ-FUNCTION-SIZE-01 — low — Function size — `collectStructuralSignature` spans 54 physical lines (110-163) versus the 50-line advisory threshold; the smallest optional remedy is the same scanner-state extraction, while all other newly added production functions remain at or below 42 lines.
- AQ-SIGNATURE-01 — low — Signature width — internal `rewriteTextRefs` declares four parameters versus the three-parameter advisory threshold; the fourth value is the dist root required to derive a stable page path without changing CSS/JS/SVG dispatch, and the smallest optional remedy is a typed context object.
- AQ-NESTING-01 — none — Nesting — numbered source inspection measured maximum control-flow nesting depth 3 in the scanner and verifier versus the threshold of 4.
- AQ-COGNITIVE-01 — not measured — Readability — no Sonar-compatible cognitive-complexity analyzer is installed and intuition was not substituted; the smallest optional analyzer is `eslint-plugin-sonarjs`.
- AQ-DRY-01 — none/not measured — DRY — manual diff inspection found no clone family meeting 100 tokens and 10 lines and reference grep confirmed the permutation predicate is single-source; changed-line duplicate density was not measured because `jscpd` is not installed, and `jscpd` is the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — not measured — Maintainability — Halstead Volume was not computed, so Maintainability Index was not fabricated; the smallest optional analyzer is a TypeScript-capable Halstead/MI tool.
- AQ-DEAD-CODE-01 — none — Dead code — reference grep found consumers for every new export, fixture, policy member, and test file; no dependency, schema value, or unused file was added.
- AQ-CHURN-01 — none — Churn and clones — no existing block was copied at qualifying size; the single-call SVG and checked wrappers deliberately preserve the plan's separate unchecked-SVG and checked-HTML paths rather than introduce a second mutation implementation.
- AQ-ELEGANCE-01 — none — Elegance — the anonymizer suite passes, the shared predicate/scanner remove duplication, and no information-free comments or parallel failure mechanism were added.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget exists; the full 36-test anonymizer workload completed in 2.71 seconds, and qualitative hot-loop inspection found linear byte scanning plus per-page parsing with no I/O or parser work nested inside DOM-node loops.
- AQ-AGENT-MARKDOWN-01 — not applicable to this diff — Agent Markdown — this issue plan is lifecycle work product rather than always-loaded agent context; its required headings, machine paths, task syntax, and lifecycle semantics were preserved.

## Regression Checklist

- [x] Determinism suite green (same seed → identical output).
- [x] `ALREADY_ANONYMIZED` second-run behavior unchanged.
- [x] `DIST_DRIFT_DETECTED` behavior unchanged.
- [x] Permutation-safety suite green (`:first-child`/`:last-child` halt intact; legal shuffles pass the guard).
- [x] Failure-artifact separation suite green (quarantine + `anonymizer-failure.json` shape).
- [x] Existing fingerprint/`_astro`/primitive-class verifier checks unweakened.
- [x] `.svg` outputs byte-identical to pre-change behavior on the healthy fixture.
- [x] Tests previously asserting `dom_shape_hash changed` migrated to `STRUCTURAL_INTEGRITY_VIOLATION`.
- [x] `bun test ./.claude/skills/dev-anonymize-dom/test/*.test.ts` green.
- [x] `bun run hooks:typecheck` green.

## Rollout Notes

No persisted format or schema changes; the failure artifact reuses existing `failed_pass`/`error_code`/`error_context` fields with one new code. New halts are strictly additive failure modes on outputs that previously shipped corrupt — no healthy-run behavior change is expected, and the healthy full-pipeline fixture is the proof.

## Done Means

Every HTML serialization in the four mutating passes goes through `serializeHtmlChecked`; structural loss halts as the producing pass into quarantine with `STRUCTURAL_INTEGRITY_VIOLATION`; the verifier independently fails corrupted or unstyled pages; the stylesheet baseline enforces exact equality; SVG behavior is byte-identical; all suites and typecheck are green.

## Grounding Anchors

- `.claude/skills/dev-anonymize-dom/libraries/dom-utils.ts` — `parseHtml`/`serializeHtml` boundary the checked serializer wraps; `collectDomShape` primitive.
- `.claude/skills/dev-anonymize-dom/libraries/halt.ts` — `AnonymizerHaltError` fields; helper-per-error-code convention; `haltPipelineFailed` hardcoded `"validation"` pass.
- `.claude/skills/dev-anonymize-dom/scripts/strip-generator-fingerprints.ts` — `source`/`document` in scope at the serialize call; `fingerprintPatterns` owned by the pass.
- `.claude/skills/dev-anonymize-dom/scripts/permute-non-semantic-dom.ts` — `allowed` attribute predicate; per-file serialize loop.
- `.claude/skills/dev-anonymize-dom/scripts/hash-css-classes.ts` — `rewriteHtmlClasses(source, mapping)` signature; shared `.html`/`.svg` file loop.
- `.claude/skills/dev-anonymize-dom/scripts/re-salt-inner-content-hashes.ts` — `rewriteTextRefs` dispatch; `finalizeAsset` dependency lane; dist-wide rewrite loop.
- `.claude/skills/dev-anonymize-dom/scripts/run-pipeline.ts` — pass order; aggregate shape gate; catch-lane quarantine and `AnonymizerFailure` construction.
- `.claude/skills/dev-anonymize-dom/scripts/verify-post-anonymization.ts` — `checks` object and first-failure halt lane.
- `.claude/skills/dev-anonymize-dom/test/_fixtures/build-dist-fixture.ts` — fixture convention the new fixtures extend.
- `issues/.scripts/lifecycle.ts` — lifecycle state authority for this issue.

## Doc/Code Tensions

- SVG probe (Codex rebuttal, confirmed decision input): `parseHtml` wraps standalone `<svg ...>` sources in a synthesized `html/head/body` skeleton, so any structural-signature comparison would false-positive on standalone SVG; this retires Claude's relative-signature proposal and the step-1 probe item, and fixes the checked boundary as `.html`-only. Whether current `.svg` outputs already carry skeleton-wrapped round-trip artifacts is pre-existing behavior explicitly out of scope.
- Claude's independent position claimed all four call sites were literal drop-ins; live signatures diverge — `rewriteHtmlClasses`/`rewriteHtmlRefs` carry no page path and serve mixed file types — so the plan records the minimal path-aware split instead.
- Claude's independent baseline ("missing page key or reduced count") was weaker than the planning decision's equality wording; corrected to exact equality in both directions.
- Synthesis re-confirmation this pass: `permute-non-semantic-dom.ts` `allowed` predicate, `strip-generator-fingerprints.ts` `fingerprintPatterns`, `halt.ts` `haltPipelineFailed`/`AnonymizerHaltError`, `run-pipeline.ts` `AnonymizerFailure` `error_context`, and both rewrite-helper call shapes were read live and match the consultant assertions.

## Addendum Log

- Scaffold created at seed import.
- Implementation synthesis: both independent positions plus both rebuttal addendums judged; seven seams resolved on live-code evidence (shared permute predicate, HTML-only checked boundary per SVG probe, path-aware call-site split, call-site strip predicate, gate-removal sequencing, structured halt context, exact-equality stylesheet baseline); brief rewritten as the execution contract; awaiting operator approval to become execution-ready.
- Implementation quality self-check: inventoried all changed files and dependencies, measured the available Tier-1 dimensions, recorded one advisory complexity exceedance plus proportional unavailable-analyzer disclosures, and confirmed the 36-test anonymizer suite in 2.71 seconds.
- Degraded QA reviewer pass: no agent-spawn tool was available; independent self-review found no blocking implementation defect, checked every regression item, reproduced the quality evidence, and left the unpromoted complexity advisory unchanged.
