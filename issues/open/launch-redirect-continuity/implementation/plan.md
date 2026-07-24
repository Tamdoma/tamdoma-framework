# Implementation Brief

## Inherited Intent Snapshot

- Requested change: Implement the approved planning decision — a late-attached, self-contained, six-phase `redirect-continuity` extension (`contributions: []`) offered by all four website-workspace blueprints, backed by a new `dev-build-redirects` skill that never builds, a `test-audit-technical-seo` inventory producer, a `dev-build-astro` rebuild phase, and a blocking `test-verify` continuity proof.
- Execution outcome sought: A rebuild walk that selects the extension ships a verified, byte-equal platform redirect file inside `dist/` and cannot pass `redirect-continuity-verify` with any crawled `200` URL unclassified; a walk that does not select it is byte-identical to baseline.
- Why this implementation matters now: A real `local-business-website` rebuild launched with every prior-site URL 404ing; the planning decision is approved and both implementation consultants have converged on an execution shape.
- Constraints and exclusions: All planning locks carry forward — extension delivery only, all four website-workspace blueprints, `test-audit-technical-seo` owns inventory, this issue owns the mapping-decisions contract, `dev-build-redirects` never executes builds, no globally registered gates, no meta-refresh stubs, no Bulk Redirects fallback.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved (`I-ready`).

## Implementation Scope

Seven ordered workstreams (W1–W7) over these surfaces:

| Surface | Change |
|---------|--------|
| Five colocated JSON Schemas | `existing-url-inventory` under `test-audit-technical-seo`; `mapping-decisions`, `proposed-redirect-map`, `approved-redirect-map` under `dev-build-redirects`; `coverage-report` under `test-verify` (producer owns its schema) |
| New `.claude/skills/dev-build-redirects/` | Three leaves: `phases/propose-map`, `phases/review-and-freeze`, `phases/emit-map`; deterministic Bun-TS scripts + fixtures; no build execution |
| `test-audit-technical-seo` | New `prep/redirect-inventory` leaf, added to the subroutine catalog and `unit_execution.allowed_prep` |
| `test-verify` | New `verify/redirect-continuity` leaf + independent-oracle script + full fixture matrix |
| New `.claude/extensions/redirect-continuity/` | `extension.yaml` (six phases, `contributions: []`) + `extension.md` (full `### Coverage` table, selection guidance) |
| Four blueprint frontmatters | `extension_points` offers: `after_phase: development-page-assembly` (three build blueprints), `after_phase: apply-approved-fixes` (`technical-seo-fix`, its first block) |
| `.claude/workflow/skill-dependencies.yaml` | Regenerated via `bun run generate:deps` only; producer declarations live in skill/phase frontmatter |
| `package.json` | New `test:redirect-continuity` script wired into `framework:verify:core` |
| Registry/docs | `.claude/extensions/README.md`, `.claude/docs/reference-index.md`, `.claude/docs/llm-context.md` skill inventory |

## Non-Goals

- No second build owner: `dev-build-redirects` contains no build invocation; rebuilds run only through `dev-build-astro` `phases/build-verify`.
- No global gate registration in `verification-gates.json`; the continuity proof lives entirely in the extension's inserted `test-verify` phase.
- No hand edits to `.claude/workflow/skill-dependencies.yaml` (generated file).
- No shared rule-generation code between the emitter and the verify oracle.
- No network verification of external targets; scheme and map-local chain validation only.
- No new crawler, no consumer-project remediation, no meta-refresh stubs, no Bulk Redirects fallback, no blueprints outside the website workspace.

## Deliverables

1. Five versioned JSON Schemas encoding the closed disposition set (`live-route`, `redirect`, `merged`, `external`, `excluded`, `unresolved`), required targets for `redirect`/`merged`/`external` (`external` requires an absolute `https:` target), the zero-`unresolved` approved-map invariant, and one exact path-normalization contract (case-preserving; rejects fragments, control characters, credentials, non-HTTP(S) schemes; rejects duplicate normalized sources instead of choosing a winner).
2. `dev-build-redirects` skill scaffolded via `meta-create-skill`, three single-purpose leaves:
   - `phases/propose-map`: normalize hand-authored `mapping-decisions.yaml` into canonical JSON exactly once (schema-validated, hard error, no fallback); derive the new-route set from the project's assembled `src/pages` file-based routes, recording dynamic-route patterns as patterns that require explicit decision targets; merge inventory + decisions + routes into `proposed-redirect-map.json` (`live-route` where unchanged, decisions applied, remainder `unresolved`).
   - `phases/review-and-freeze`: named-skill phase leaf backing the `redirect-map-review` extension phase (`checkpoint: true`, `actor` omitted so skill+checkpoint inference applies). Halts with an itemized unresolved/excluded decision list while any `unresolved` entry remains; on rerun re-validates and re-normalizes edited decisions; writes `approved-redirect-map.json` only at zero `unresolved`; the ordinary checkpoint gate then requests operator approval.
   - `phases/emit-map`: `approved-redirect-map.json` → `public/_redirects`: sorted by normalized source, exact-pair deduped, source collisions rejected, explicit `301` codes, slash/no-slash variants only for path-like sources (none for root or file-like paths), no emitted line for `live-route`/`excluded` (never identity redirects), fail-closed above 2,000 final emitted lines counted after slash-variant expansion, with counts and source-to-expanded-line attribution.
3. `prep/redirect-inventory` in `test-audit-technical-seo`: converts SEO Spider crawl exports into schema-valid `existing-url-inventory.json`; reuses the existing crawl path; fails loudly on unreachable origin or missing latest/manifest/raw artifacts; listed in `unit_execution.allowed_prep` and the catalog; named verbatim in the extension phase's `subroutines` array.
4. `verify/redirect-continuity` in `test-verify`: independent oracle (parses approved map and emitted rules itself; imports schemas and vocabulary only, never emitter generation code). Blocks on: unclassified crawled-`200` URL, missing or non-byte-equal `dist/_redirects`, invalid or non-terminal target, chain, loop, duplicate source, non-`301` rule, rule-budget overflow, or Worker-code-served covered path (validates the static-assets Wrangler shape and fails closed on a custom Worker routing covered paths). Reports excluded-`200` URLs as a visible non-blocking list; writes `coverage-report.json` to the declared report path and returns the ordinary PASS/FAIL log.
5. Extension `.claude/extensions/redirect-continuity/` generated via `meta-create-extension`: `activation_mode: insert-or-skip`, `nesting: forbidden`, `contributions: []`, six ordered phases (`redirect-inventory-crawl` → `redirect-map-proposal` → `redirect-map-review` → `redirect-map-emission` → `redirect-rebuild` → `redirect-continuity-verify`) with explicit skill/scope/inputs/`subroutines` arrays; `extension.md` with the full `### Coverage` table (all five internal boundaries plus the verification boundary) and selection guidance naming when selection is pointless in `technical-seo-fix`.
6. Blueprint offers in all four blueprints (existing `journey-strategy-buildout` offers preserved byte-for-byte), regenerated dependency graph, `test:redirect-continuity` package script wired into `framework:verify:core`, and updated registry/docs surfaces.

## Risks

1. **Spawn-time dead end.** An inventory leaf outside `prep/` or missing from `allowed_prep` produces a valid-looking extension that dies at spawn with `PARALLEL_EXECUTION_MANDATE_VIOLATION`. Mitigation: `prep/redirect-inventory` exactly, plus a focused validator regression fixture proving admission (modeled on `test-batch-prep-enforcement.ts`), not skill-shape scanning alone.
2. **Proposal route evidence under-reporting.** `src/pages` derivation cannot enumerate concrete routes for dynamic patterns. Mitigation: dynamic patterns are recorded as patterns; any decision targeting one requires an explicit target (mirroring `verify/remediation-coverage`'s explicit-target rule); the final verify against the rebuilt `dist/` is the blocking authority, so a proposal-time gap costs a review iteration, never a false launch certification. Fixture matrix includes a dynamic-route case.
3. **Manual canonical-artifact mutation.** Resolved by design: `review-and-freeze` owns canonicalization and freeze; the operator owns only decisions (`mapping-decisions.yaml` edits) and checkpoint approval.
4. **Common-mode verification.** A shared emitter/oracle defect would self-certify. Mitigation: independence is a stated constraint verified in review; fixtures include cases where a naive shared implementation would agree wrongly (slash, dedupe, chain).
5. **Rule-count underestimation.** Counting approved-map entries instead of post-expansion emitted lines can pass a map Cloudflare rejects. Mitigation: count rendered non-comment lines; fixtures at 2,000/2,001.
6. **Generated-file and registry drift.** Hand-editing `skill-dependencies.yaml` is overwritten at next regeneration; skipping README/index updates leaves the grounding map stale. Both are explicit checklist items.
7. **Blueprint frontmatter edits.** Appending offers must not disturb existing `extension_points`; preservation is proven by the no-selection effective-sequence diff.
8. **Unexecuted fixtures.** A runner not reachable from `framework:verify:core` protects nothing; the verification graph runs only named package scripts.

## Ordered Execution Structure

- **W1 — Artifact contracts.** Author the five schemas with their producers (`existing-url-inventory` → `test-audit-technical-seo`; `mapping-decisions`, `proposed-redirect-map`, `approved-redirect-map` → `dev-build-redirects`; `coverage-report` → `test-verify`). Define path normalization, dispositions, target requirements, version fields, failure codes, and the report shape before any consumer exists.
- **W2 — `dev-build-redirects`.** Scaffold via `meta-create-skill`; implement the three leaves and their deterministic scripts + fixtures per Deliverable 2. Scaffold defaults yield to this brief wherever they diverge.
- **W3 — Inventory producer.** Add `prep/redirect-inventory` (catalog + `allowed_prep` + procedure + `produces` declaration + fixtures over representative SEO Spider exports) and the focused parallel-spawn validator regression test.
- **W4 — Independent verifier.** Add `verify/redirect-continuity` + typed deterministic runner + full fixture matrix: pass, unclassified `200`, excluded-`200` listing (non-blocking), missing `dist/_redirects`, non-byte-equal `dist/_redirects`, missing target, external target, duplicate normalized source, chain, loop, non-`301`, slash-variant correctness, file-like paths, dynamic-route case, stale-dist case, rule-budget 2,000/2,001, Worker-code-served covered path.
- **W5 — Extension.** Generate via `meta-create-extension`; six phases with exact `subroutines` arrays; `checkpoint: true` on `redirect-map-review` bound to `dev-build-redirects` `phases/review-and-freeze`; complete `### Coverage`; selection guidance.
- **W6 — Blueprint offers + regeneration + wiring.** Add the four `extension_points` offers; declare producer contracts in frontmatter; run `bun run generate:deps` and review the diff; add `test:redirect-continuity` + strict TypeScript check to `package.json` and wire into `framework:verify:core`; update `.claude/extensions/README.md`, `.claude/docs/reference-index.md`, and the `llm-context.md` skill inventory.
- **W7 — Verification battery + preservation proof.** `bun run skills:scan`, `bun run sections:scan`, `bun run contracts:verify`, `bun run hooks:typecheck`, the extension-seam selftests (`test-blueprint-extension-points.ts`, `test-extension-verify-gates.ts`, `test-extension-selection-flow.ts`, `test-verify-script-graph.ts`), the parallel-spawn regression, `test:redirect-continuity`, then full `bun run hooks:verify` and `bun run framework:verify`. Preservation proof: derive the effective sequence for each of the four blueprints with no `selected_extension_ids` and diff against baseline `phases[]` — must be identical, with no new inputs, gates, or artifacts.

Each workstream consumes only surfaces earlier workstreams created; verification can run green after every workstream.

### Resolved Fork: `technical-seo-fix` attach point and proposal route evidence

Both consultants agreed the stale-`dist/` defect is real: `targeted/apply-change` does not build, so `dist/` at `after_phase: apply-approved-fixes` may be stale. The remedies were alternatives — Codex: move the attach point to `after_phase: verify-applied-fixes` (whose `verify/remediation-coverage` runs `npm run build`, giving fresh `dist/`); Claude: keep the planning-locked attach point and derive proposal route evidence from assembled `src/pages`. **Resolution: Claude's remedy, sharpened by Codex's objection.** Decisive evidence: at the three build blueprints' attach point (`development-page-assembly`, before `development-render-verify`) no fresh `dist/` exists either, so a dist-derived proposal input cannot work at three of the four attach points regardless — `src/pages` derivation is required there and fixes the defect class uniformly at the fourth. Moving the attach point would fix one blueprint, reopen a synthesis-locked planning decision, and contradict planning's recorded resolution that the `technical-seo-fix` continuity proof completes before `verify-applied-fixes`. Codex's objection that file-to-route inference is incomplete is adopted as the dynamic-route rule (Risk 2): ambiguous routes require explicit decision targets, and the dist-backed final verify remains the blocking authority.

### Planning-decision refinement: `redirect-map-review` execution shape

Planning specified `redirect-map-review` as `skill: manual`, `checkpoint: true`. Live contracts show `skill: manual` phases are non-dispatchable and explicit `actor: user` wins actor resolution (`phase-actor.ts` `isDispatchableSnapshotPhase`, `resolvePhaseActor`), so a purely manual phase has no deterministic producer for `approved-redirect-map.json`. Both consultants converged on the correction: the phase binds to `dev-build-redirects` `phases/review-and-freeze` with `checkpoint: true` and `actor` omitted; the operator decision boundary is preserved by the ordinary checkpoint gate that the flag sets on inserted extension phases (`extension-composition.md` Checkpoint And Verification Phases). The planning intent — operator reviews every crawled `200` URL, confirms each `excluded` item-by-item, freeze at zero `unresolved` — is unchanged; only the freeze's producer becomes deterministic.

### Quality Self-Check

Changed-file inventory assessed for this repair: `.claude/docs/reference-index.md`; `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts`; `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts`; `.claude/skills/test-verify/subroutines/verify/redirect-continuity.md`; and this implementation plan. No file or dependency was added. The repair tightens the existing independent verifier before normalization and still imports no emitter generation logic.

Tier-2 bands selected: TypeScript for the verifier and fixture scripts, and Agent Markdown for the verifier leaf, reference index, and plan. CSS, HTML/accessibility, web performance, Python, and JSON Schema are not applicable to this diff. Manual decision-point and physical-line counts over `git diff HEAD` measured the two changed TypeScript function bodies: maximum cyclomatic complexity 4, maximum lexical control-flow depth 1, maximum function size 16 physical lines, and maximum signature width 2 parameters. `bun run test:redirect-continuity` exercised strict typing and all 25 fixtures; hook type checking plus skill, section, documentation, and reference-index scans covered the non-TypeScript contracts.

AQ-COMPLEXITY-01 — resolved high — Complexity — the changed-function maximum is cyclomatic complexity 4 versus the hard threshold of 15 (McCabe/NIST); the earlier verifier excess remains repaired.

AQ-COMPLEXITY-02 — resolved medium — Complexity — the changed-function maximum is 4 versus the threshold of 10 (McCabe/NIST); canonical syntax validation remains declarative and the rule parser's error branch is single-purpose.

AQ-NESTING-01 — resolved medium — Nesting — all measured changed TypeScript functions have maximum lexical control-flow depth 1 versus the threshold of 4.

AQ-FUNCTION-SIZE-01 — resolved medium — Function size — all measured changed TypeScript functions are at or below 16 physical lines versus the threshold of 50.

AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity remains not measured because no compatible analyzer is configured; the smallest optional analyzer is `eslint-plugin-sonarjs`. The promoted structural complexity findings were mechanically measured and repaired.

AQ-DRY-01 — low — DRY — clone density remains not measured because no clone analyzer is configured; the smallest optional analyzer is `jscpd`. Manual dependency review confirms proposal and review share canonicalization while the plan-required emitter/oracle independence remains intact.

AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased Maintainability Index remains not measured because Halstead Volume is unavailable; the smallest optional analyzer is one that reports Halstead Volume, cyclomatic complexity, and physical LOC per function.

AQ-EXECUTION-01 — low — Execution speed — the plan declares no timing budget, so no threshold comparison is available; the strict redirect-continuity typecheck and 25-fixture suite completed successfully, and qualitative review found only a bounded three-case fixture loop with no production hot-loop change.

## Review Addendum

### Review - Claude

- Last review date: 2026-07-24
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Second re-check verified the remaining Codex High path-only source repair against live code and green fixtures on top of the previously verified fixes: inventory sources and normalized paths are canonicalized path-only while `original_url` retains the full query-bearing URL, query variants collapsing to one normalized source fail loudly, proposed/approved schemas reject query-bearing sources (`^/[^?#]*$`), redirect targets keep valid query strings, and the independent verifier rejects `?` in every emitted rule source. Residual risk: the full battery cannot be certified in this worktree because of two pre-existing, unrelated blockers recorded under `## Regression Checklist`; confirm `hooks:verify` and `contracts:verify` on `main` after merge.

#### Fix Checklist

- [x] Medium — Cover the stale-dist blocking conditions the W4 fixture matrix names but no fixture exercises: `Redirect target is not terminal in rebuilt dist` and `Live-route source is not present in rebuilt dist` (`verify-redirect-continuity.ts` checks both; `verify-redirect-continuity-fixtures.ts` covers only `_redirects` byte-inequality).
  - [x] Add a fixture that removes `dist/new/index.html` so the internal redirect target is non-terminal and the verifier fails.
  - [x] Add a fixture with a `live-route` source absent from the rebuilt `dist/` and assert the verifier fails.
- [x] Medium — Make `validateWrangler` fail closed when the declared `wrangler_config_path` file is absent; it currently returns silently, so a mistyped path skips the Worker-code-served proof Deliverable 4 requires to fail closed (independently confirmed; same repair satisfies the wrangler sub-item of the Codex High finding).
  - [x] Push an error when a supplied config path does not exist, and add the missing-config fixture.
- [x] Medium — Emit the itemized excluded-source list (source, reason, confirmation) on the freeze success path; `review-and-freeze.ts` prints only an entry count on success, while Deliverable 2 requires an itemized unresolved/excluded decision list at the operator checkpoint (independently confirms the Codex checkpoint finding).
  - [x] Include the exclusion itemization in the freeze CLI output and add an output-shape fixture.
- [x] Medium — Reconcile the inventory contract with the planning lock: `planning/plan.md` Detailed Checklist locks source origin, crawl timestamp, original URL, normalized path, final status, and final canonical URL, while `existing-url-inventory.schema.json` and `build-redirect-inventory.ts` retain only origin/source/status (independently confirms the Codex provenance finding).
  - [x] Extend the schema and producer with the locked fields plus fixtures, or record an operator-approved narrowing as a resolved Doc/Code Tension.
- [x] Medium — Complete the post-execution plan bookkeeping this brief requires: every `## Regression Checklist` item is still unchecked, no implement-issue Quality Self-Check block exists, and `## Addendum Log` has no execution entry.
  - [x] Verify and check each regression item (or record why one cannot be checked) and add the execution log entry with the quality self-check results.

Verification evidence from the 2026-07-24 second re-check pass (commit `8c5bede2`): the checked Codex High item was re-verified against live code — `normalizedSource` in `build-redirect-inventory.ts` drops `url.search` while `original_url` retains the full crawled URL, `buildInventory` throws on duplicate normalized 200 sources when query variants collapse, `parseRedirectPath`/`normalizeRedirectPath` in `redirect-contract.ts` canonicalize sources path-only while `normalizeRedirectTargetPath` preserves target queries, both map schemas constrain `source` with `^/[^?#]*$`, the emitter's `sourceVariants` no longer carries query strings, and the verifier's `parseRules` pushes an unsupported-query error for any `?`-bearing emitted source; fixtures "query parameters in an emitted source fail closed" and "query-bearing crawl URLs retain provenance and emit path-only rules" cover both directions. Battery this pass: `test:redirect-continuity` (strict typecheck + 25 fixtures), `hooks:typecheck`, `skills:scan` (68 compliant), `sections:scan` (0 violations), `test-batch-prep-enforcement.ts` (25/25), and the three extension-seam selftests (4/14/6) green; `bun run generate:deps` content-stable (date stamp only).

Verification evidence from the 2026-07-24 first re-check pass (commits `91ae1c59` and `e0a6e95e`): every checked Fix Checklist item in this subsection and in the Codex subsection was re-verified against live code — the two stale-dist fixtures and the missing-wrangler fixture exist and pass, `validateWrangler` pushes an error on a missing declared config and resolves `assets.directory` against `dist_root`, `buildReviewDecisionList` itemizes exclusions on the freeze success path with an output-shape fixture, `existing-url-inventory.schema.json` and the verifier now carry `crawl_timestamp`/`original_url`/`normalized_path`/`final_status`/`final_canonical_url`, `materializeMappingDecisions` writes canonical `mapping-decisions.json` from the authoring YAML exactly once and both CLI entrypoints consume only the JSON artifact, `createRedirectInventory` invokes `bun run integration seo-spider pull --url <target_url>` and derives the crawl root via `siteSlugFromUrl`/`getSeoSiteArtifactRoot` with loud failure fixtures, and the prep leaf plus extension manifest wire `target_url` and the authoring/canonical decision paths. Battery this pass: `test:redirect-continuity` (strict typecheck + 23 fixtures), `hooks:typecheck`, `skills:scan`, `sections:scan`, `test-batch-prep-enforcement.ts` (25/25), and all four extension-seam selftests green; `bun run generate:deps` byte-stable. The two environmental blockers persist unchanged and are recorded with reasons under `## Regression Checklist`: `contracts:verify` fails on the pre-existing committed `satellite-network.md:158` arrow-cell row (main passes only via an uncommitted local fix that must land separately), and the `hooks:selftest` parallel-worker prompt-parity failure is CRLF from the worktree checkout (`core.autocrlf=true`); neither surface is touched by this branch.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

- AQ-COMPLEXITY-01, AQ-COMPLEXITY-02, and AQ-FUNCTION-SIZE-01 from the previous cycle are resolved: `verifyRedirectContinuity` was decomposed into per-check pure validators and now spans ~23 lines with a manual decision-point count of 4, and `buildInventory` is a thin composition over extracted artifact-resolution and projection helpers; both remeasure below every advisory band.
- AQ-DRY-01 — low — DRY — `parseArgs`/`requireArg` CLI helpers remain near-identical clones in `verify-redirect-continuity.ts` and `build-redirect-inventory.ts` beside `redirect-contract.ts`'s `parseCliArgs`/`requiredArg`; oracle independence justifies duplicating normalization, not CLI parsing — extract a shared CLI helper outside emitter code or record the isolation justification.
- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity not measured; no compatible analyzer is configured (smallest optional analyzer: `eslint-plugin-sonarjs`).
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio MI not measured; Halstead Volume was not computed (a Halstead-reporting analyzer is the smallest producer).
- AQ-EXECUTION-01 — low — Execution speed — no declared timing budget; `test:redirect-continuity` (typecheck + 25 fixtures) completed in ~1 s wall and the qualitative hot-loop scan found no unbounded nested-loop recomputation in the changed scripts.

CSS, HTML/accessibility, web-performance, and Python Tier-2 bands are not applicable to this diff (TypeScript, JSON Schema, and agent Markdown only); the new agent-Markdown surfaces stay within the 200/500-line bands with single-H1 heading discipline.

### Review - Codex

- Last review date: 2026-07-24
- Checked by agent: Codex
- Checker LLM: OpenAI API assistant (model identifier unavailable)
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verified the final fail-closed repair: raw emitted sources must already use canonical path-only syntax before normalization, and fixtures prove bare, absolute/domain-level, and query-bearing sources fail while `/old` passes. No required finding remains; the unrelated full-battery blockers remain recorded under `## Regression Checklist`.

#### Fix Checklist

- [x] High — Reject every emitted `_redirects` source that is not already canonical path-only syntax before normalization. `parseRules` currently passes raw sources through `normalizePath`, so both `old /new 301` and `https://other.example/old /new 301` become `/old` and receive a false PASS even though the map schemas require `^/[^?#]*$` and Cloudflare defines the source as a file path rather than a domain-level redirect.
  - [x] Validate each raw emitted source against the canonical path-only source contract before normalization and add a report error instead of coercing invalid syntax into a valid source.
  - [x] Add fixtures proving bare relative and absolute/domain-level emitted sources fail while `/old` remains valid.

Verification evidence from the 2026-07-24 re-check pass (commit `60d507ef`): `parseRules` validates each raw source with the canonical path-only contract before calling `normalizePath` and emits a report error without constructing a rule when validation fails. The updated fixture independently exercises `old`, `https://other.example/old`, `/old?campaign=spring`, and canonical `/old`. `bun run test:redirect-continuity` passed strict TypeScript plus 25/25 fixtures; `bun run hooks:typecheck`, `test-verify-script-graph.ts` (6/6), `skills:scan`, `sections:scan`, `docs:audit-drift`, the configured reference-index audit, and `git diff --check` also passed. The reference-index rows match the live verifier, fixture, and leaf surfaces.

#### Advisory (non-blocking)

These items have no bearing on merge readiness unless the operator explicitly promotes a named item.

No high- or medium-severity advisory threshold remains. Manual diff-bounded measurement over the latest four-file repair found two changed TypeScript callbacks with maximum cyclomatic complexity 4 (threshold 10), maximum nesting depth 1 (threshold 4), maximum function-body size 16 physical lines (threshold 50), and maximum signature width 2 (threshold 3). The two Agent Markdown edits are narrow contract updates with no heading or machine-parsed-shape drift; no file, export, dependency, or single-call abstraction was added.

- AQ-READABILITY-01 — low — Readability — Sonar cognitive complexity was not measured because no compatible analyzer is configured; the smallest optional analyzer is `eslint-plugin-sonarjs` over the changed TypeScript files.
- AQ-DRY-01 — low — DRY — duplicate-line density was not measured because no clone analyzer is configured; manual review found only the previously recorded small CLI-helper resemblance and no qualifying 100-token/10-line clone family, with `jscpd` as the smallest optional analyzer.
- AQ-MAINTAINABILITY-01 — low — Maintainability — Visual Studio rebased Maintainability Index was not measured because Halstead Volume is unavailable; the smallest optional analyzer must report Halstead Volume, cyclomatic complexity, and physical LOC per changed function.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget is declared; `bun run test:redirect-continuity` completed strict typechecking and 25 fixtures, and the qualitative hot-loop scan found no unbounded nested-loop recomputation.

## Regression Checklist

- [x] No-selection effective sequence byte-identical to baseline in all four blueprints; no new inputs, phases, gates, or artifacts on non-selecting walks.
- [x] Existing `journey-strategy-buildout` offers, allowlist order, and both current extension registry residents untouched.
- [x] `verify-404` (including the meta-refresh ban), sitemap, and deploy gates unchanged; `dev-cf-workers-deploy` keeps owning only the canonical-host redirect.
- [x] `test-audit-technical-seo` batch spawning unaffected: existing `prep/compute-audit-batches` admission still passes; new validator fixture proves `prep/redirect-inventory` admission.
- [x] `skill-dependencies.yaml` regeneration is byte-identical and its reviewed diff contains only the new producer/consumer edges; header intact; no manual edits.
- [x] `dev-build-redirects` contains no build invocation (greppable check: no `npm run build`, no `astro build`).
- [x] Emitter emits no identity lines; `live-route` and `excluded` produce no `_redirects` line.
- [ ] Full battery green: `skills:scan`, `sections:scan`, `contracts:verify`, `hooks:typecheck`, extension-seam selftests, `test:redirect-continuity`, `hooks:verify`, `framework:verify`.
  - Verification note: issue-scoped checks are green, but the full battery cannot be certified in this worktree. `hooks:verify`/`framework:verify` stop on the pre-existing SubagentStart parallel-worker prompt-parity failure caused by checkout CRLF normalization; `contracts:verify` also has a pre-existing unrelated `satellite-network.md:158` unknown-phase failure. Neither surface is changed by this issue.

## Rollout Notes

- Land W1–W4 before W5–W6 so verification gates only ever see referenced surfaces that already exist; the extension manifest and blueprint offers are the last consumer-visible change.
- The extension is opt-in; no existing walk changes behavior until an operator selects `redirect-continuity`, so no migration or rollback machinery is needed beyond reverting the commits.
- If `framework:verify` fails after W6, the offers can be reverted independently of the skill surfaces (skills without offers are inert).

## Done Means

All seven workstreams complete, the full verification battery green, the no-selection preservation proof identical in all four blueprints, and a selected walk demonstrably producing inventory → proposal → frozen approved map → emitted `public/_redirects` → rebuilt `dist/` → passing `redirect-continuity-verify` on the fixture corpus.

## Grounding Anchors

- `.claude/docs/reference-index.md` - configured grounding index; redirect rows were spot-checked against the live changed surfaces.
- `.claude/docs/llm-context.md` - canonical vocabulary for workspace, blueprint, phase, skill, extension, and Workers issue-root roles.
- `.claude/docs/framework-overview.md` - workspace-deliverables and verification vocabulary.
- `.claude/skills/test-audit-technical-seo/SKILL.md` - `parallelizable: true`, `unit_execution.batching`, `allowed_prep` list the inventory leaf must join.
- `.claude/skills/test-audit-technical-seo/scripts/build-redirect-inventory.ts` - live old-origin crawl invocation, URL-slugged artifact resolution, projection, and inventory provenance behavior.
- `.claude/workflow/skill-shape-contract.md` - exact selected-subroutine execution contract proving the inventory leaf cannot fall back to the broad crawl phase.
- `.claude/hooks/infrastructure/handoff-resolver.ts` - selected-leaf input loading and authoritative `target_url` handoff resolution behavior.
- `.claude/hooks/infrastructure/subroutine-registry.ts` - selected leaf frontmatter input-manifest loader used by handoff drafting.
- `.claude/hooks/validation/validate-parallel-execution.ts` - `isAllowedPrepSubroutine` admits only listed `prep/*` targets for batching skills.
- `.claude/hooks/infrastructure/phase-actor.ts` - `resolvePhaseActor` (explicit actor wins) and `isDispatchableSnapshotPhase` (`skill: manual` non-dispatchable) grounding the review-and-freeze shape.
- `.claude/schemas/extension.schema.yaml` - phase fields `skill`/`checkpoint`/`actor` (actor inferred when omitted), `scope` disambiguation.
- `.claude/workflow/orchestrator/extension-composition.md` - contiguous splice, effective-sequence derivation, Checkpoint And Verification Phases ordinary-gate contract.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` - apply leaf runs no build pipeline (stale-dist evidence).
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` - runs `npm run build`; explicit-target rule for ambiguous file-to-route inference.
- `.claude/skills/test-verify/SKILL.md` and `scripts/` - deterministic verification owner; `verify-*-fixtures.ts` script convention.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity.ts` - live independent-oracle behavior for origins, redirect bytes, targets, and Wrangler routing.
- `.claude/skills/test-verify/scripts/verify-redirect-continuity-fixtures.ts` - redirect fixture coverage including old-origin crawl invocation/failure, missing artifacts, and project/host slug mismatch.
- `.claude/skills/dev-build-redirects/scripts/propose-map.ts` - live canonical decisions materialization and decisions-to-proposal path.
- `.claude/skills/dev-build-redirects/scripts/review-and-freeze.ts` - live unresolved/exclusion checkpoint reporting behavior.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` - live manifest model.
- `.claude/extensions/README.md` - registry inventory including `redirect-continuity` alongside the existing extension residents.
- `.claude/workflow/skill-dependencies.yaml` - generated file; regenerate via `bun run generate:deps`.
- `package.json` - `framework:verify` chains only through named scripts to `framework:verify:core`.
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website,technical-seo-fix}.md` - attach points and existing `extension_points`.
- `.claude/skills/meta-create-skill/SKILL.md`, `.claude/docs/extensions.md` - mandated scaffolding routes.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - static-assets Wrangler shape the verifier validates.
- `integrations/seo-spider/shared.ts` - live URL-derived site slug, SEO workspace artifact root, crawl execution, and manifest contract including `crawl_end`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` - canonical SEO Spider column vocabulary including `Canonical Link Element 1`.

## Doc/Code Tensions

- Planning's `redirect-map-review` as `skill: manual` conflicts with live dispatch contracts (`phase-actor.ts`: manual phases non-dispatchable, no deterministic freeze producer). Resolved in this brief: named-skill `dev-build-redirects` `phases/review-and-freeze` with `checkpoint: true`; operator decision boundary preserved by the ordinary checkpoint gate.
- Planning's proposal input "final built route set" is not satisfiable at any of the four attach points (no guaranteed-fresh `dist/` exists there). Resolved: proposal derives routes from assembled `src/pages` with the dynamic-route explicit-target rule; the extension's final verify against the rebuilt `dist/` remains the binding built-output proof, preserving planning's intent.
- Claude's independent position colocated the `coverage-report` schema under `dev-build-redirects`; the report's producer is `test-verify`. Resolved: producer owns schema; `coverage-report` schema lives with `test-verify`.
- The implementation brief requires `mapping-decisions.yaml` to be normalized into canonical `mapping-decisions.json` exactly once. Resolved in live code: proposal/review materialize schema-valid, sorted canonical JSON atomically and all downstream proposal consumption rejects non-JSON decisions paths.
- The implementation brief requires itemized unresolved and excluded checkpoint evidence. Resolved in live code: review output carries both unresolved sources and excluded source/reason/confirmation records, with fixture coverage for the success and halt shapes.
- The implementation brief's fail-closed routing proof previously diverged from `validateWrangler`, and inventory/map origins were not bound. Resolved in live code: a supplied missing Wrangler path fails, static-assets `assets.directory` must resolve to the verified `dist`, custom Worker routing remains blocked, and origins must match.
- Planning locked crawl timestamp, original URL, normalized path, final status, and final canonical URL provenance. Resolved in the producer/schema with representative quoted-CSV and canonical fallback fixtures.
- The configured index previously used `Cloudflare Pages` for redirect rows while the live deployment primitive uses Wrangler `Cloudflare Workers Static Assets`. Resolved: redirect rows now use the live canonical vocabulary; the index rows were spot-checked against the skill, extension, verifier, and deployment primitive.

- The selected `redirect-inventory-crawl` phase previously promised an old-origin crawl while its exact leaf accepted only a hard-coded project-derived crawl root. Resolved in live code: the selected leaf now requires `target_url`, handoff drafting blocks until that authoritative URL is supplied, the inventory command invokes the existing `seo-spider pull` integration, and the producer resolves artifacts with the integration's URL-derived site slug rather than `[project]`.
- Planning requires the shipped Cloudflare Static Assets `_redirects` artifact to preserve crawled URLs and the independent verifier to fail closed. Resolved in live code: the inventory retains the full original URL while canonicalizing sources and normalized paths to path-only, duplicate query variants fail after normalization, redirect targets retain valid query strings, approved/proposed schemas require path-only sources, and the independent verifier rejects query-bearing emitted sources with fixture coverage.
- The configured path-only source contract previously diverged from the independent verifier because `parseRules` normalized bare and absolute/domain-level emitted sources into valid paths. Resolved in live code: raw emitted sources must already be canonical path-only syntax before normalization, invalid syntax produces report errors, and fixtures cover bare, absolute/domain-level, query-bearing, and valid `/old` sources.

## Addendum Log

- 2026-07-23: Scaffold created at issue import; content pended planning approval.
- 2026-07-23: Implementation synthesis — merged both independent positions and rebuttal addendums; adopted the spawn-safe `prep/redirect-inventory` contract, the three-leaf `dev-build-redirects` with skill-run review-and-freeze checkpoint, producer-owned schemas, independent verify oracle, post-expansion rule counting, and registry/docs/test wiring; resolved the attach-point fork by keeping `after_phase: apply-approved-fixes` with `src/pages`-derived proposal route evidence; awaiting approval in `I-synth`.
- 2026-07-23: Review cycle by Codex (OpenAI API assistant, model identifier unavailable) — five required findings, eight advisory items, and three measurement gaps (cognitive complexity, clone density, Maintainability Index); verdict not yet merge-ready.
- 2026-07-24: Review cycle by Claude (Claude Fable 5, claude-fable-5) — five required findings (two independently confirming Codex items), seven advisory items, and two measurement gaps (cognitive complexity, Maintainability Index); battery green except two environmental failures recorded in the subsection; verdict not yet merge-ready.
- 2026-07-24: Repair implementation — resolved every Claude and Codex required finding, promoted and repaired all high/medium quality-audit items, expanded the strict fixture suite from 15 to 20 passing cases, refreshed provenance/canonical-decision/index wiring, and completed a degraded self-QA because no reviewer-agent tool was available; issue-scoped verification is green while the two unrelated full-battery blockers remain recorded under `## Regression Checklist`.
- 2026-07-24: Review cycle by Codex (OpenAI API assistant, model identifier unavailable) — two required findings remain; four low advisory items and three measurement gaps (cognitive complexity, clone density, Maintainability Index); promoted high/medium audit thresholds remeasured below limits; verdict not yet merge-ready.
- 2026-07-24: Repair implementation — resolved the remaining Codex crawl-execution and grounding findings, expanded the redirect suite from 20 to 23 passing fixtures, remeasured all high/medium quality thresholds below their limits, and completed degraded self-QA because no reviewer-agent tool was available; the unrelated full-battery blockers remain recorded under `## Regression Checklist`.
- 2026-07-24: Re-check cycle by Claude (Claude Fable 5, claude-fable-5) — verified all checked required fixes from both reviewer subsections against live code; issue-scoped battery green (23/23 fixtures); four low advisory items remain and two measurement gaps persist (cognitive complexity, Maintainability Index); verdict merge-ready, awaiting operator approval; state advanced C-fix -> C-ready.
- 2026-07-24: Review cycle by Codex (OpenAI API assistant, model identifier unavailable) — one high required finding, four low advisory items, and three measurement gaps (cognitive complexity, clone density, Maintainability Index); prior repairs and high/medium audit thresholds verified; verdict not yet merge-ready.
- 2026-07-24: Repair implementation — resolved the Codex path-only source finding, expanded the redirect suite from 23 to 25 passing fixtures, refreshed indexed contracts, remeasured all changed TypeScript functions below high/medium quality thresholds, and completed degraded self-QA because no reviewer-agent tool was available; the issue remains in C-fix pending independent re-check.
- 2026-07-24: Second re-check cycle by Claude (Claude Fable 5, claude-fable-5) — verified the checked Codex High path-only source repair against live code; issue-scoped battery green (25/25 fixtures); four low advisory items remain and two measurement gaps persist (cognitive complexity, Maintainability Index); verdict merge-ready, awaiting operator approval; state advanced C-fix -> C-ready.
- 2026-07-24: Re-check cycle by Codex (OpenAI API assistant, model identifier unavailable) — one high required finding remains after reproducing false PASS for bare and domain-level emitted sources; latest-repair structural metrics remain below all high/medium advisory thresholds, with four low advisory items and three measurement gaps; verdict not yet merge-ready.
- 2026-07-24: Repair implementation — rejected noncanonical emitted sources before normalization, added bare/absolute/query/valid-path fixture coverage, refreshed the indexed verifier contract, remeasured all changed TypeScript functions below high/medium quality thresholds, and completed degraded self-QA because no reviewer-agent tool was available; issue-scoped verification is green and the issue remains in C-fix pending independent re-check.
- 2026-07-24: Operator-authorized degraded self-QA — re-reviewed commit `60d507ef` against the open Codex contract, confirmed no open reviewer checklist items, reproduced 25/25 redirect fixtures plus hook typecheck and 6/6 verification-script graph checks, and found no additional defects or high/medium quality findings; issue remains in C-fix pending independent re-check.
- 2026-07-24: Re-check cycle by Codex (OpenAI API assistant, model identifier unavailable) — verified the final fail-closed source-syntax repair, found no required findings, recorded four low advisory items and three measurement gaps (cognitive complexity, clone density, Maintainability Index), and marked the issue merge-ready awaiting operator approval.
