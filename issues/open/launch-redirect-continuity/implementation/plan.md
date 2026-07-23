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

## Review Addendum

Implementation self-review found no missed issue surface or overscoped production change. The environment exposed no agent-spawn tool, so the mandatory second-agent QA step was performed as a degraded self-QA pass against the implementation contract, complete changed-file inventory, focused fixtures, extension seam tests, producer-consumer binding test, no-selection proof, and final diff. The pass added strict rejection for cross-origin crawl rows and emitted rules outside the approved map. It also confirmed the deliberate emitter/verifier implementation independence and the absence of a build invocation in `dev-build-redirects`.

The full worktree verification has two baseline-only limitations outside this issue's diff. The worktree checkout converts `.claude/workflow/orchestrator/parallel.md` to CRLF, while `test-subagentstart-libraries.ts` performs an LF-exact multiline assertion; `hooks:verify` passes when that unchanged file is temporarily normalized and restored byte-for-byte. `contracts:verify` then stops on the unchanged satellite-network Phase Contracts row whose `consumed_by` value is `per-site-build → per-site-audit`; the control checkout already carries an unrelated uncommitted correction to `per-site-audit`. Neither baseline surface was added to this issue.

### Quality Self-Check

Assessed inventory: 35 changed files after this report update — eight TypeScript files (the redirect authoring/inventory/verifier scripts, fixture runner, and focused prep-admission test), six JSON contracts/config files (five schemas plus `package.json`), two YAML files (the extension manifest and generated dependency graph), and nineteen Agent Markdown files (skill/subroutine/extension/docs/blueprint surfaces, generated context-loading coverage, plus this plan). Tier 2 was General Code for TypeScript and Agent Markdown for Markdown; JSON/YAML used Tier 1 contract, dead-state, duplication, and elegance checks because the sidecar defines no separate config band. CSS, HTML/accessibility, and Web Performance are not applicable to this diff because it changes no rendered consumer surface.

Measurement method: a one-off TypeScript Compiler AST walk counted McCabe decision constructs, lexical control-flow depth, physical function-body lines, and declared parameters across every changed/new `.ts` file; `wc -l` measured changed Markdown; `git diff --name-only` plus `git ls-files --others --exclude-standard` built the inventory; `grep -REn "npm run build|astro build" .claude/skills/dev-build-redirects` checked the build boundary; PowerShell `Measure-Command { bun run test:redirect-continuity }` measured the strict TypeScript plus fifteen-fixture workload at 0.889 seconds.

- AQ-COMPLEXITY-01 — high — Complexity — `verifyRedirectContinuity` measured cyclomatic complexity 40 versus the above-15 hard advisory band (McCabe/NIST), from its independent rule, map, inventory, target, and report checks; the smallest optional remedy is to extract pure rule-set, source-set, and target-terminal validators while preserving oracle independence.
- AQ-COMPLEXITY-02 — medium — Complexity — `parseCsv` and `buildInventory` each measured 15 and `normalizePath` measured 11 versus the 10 advisory threshold; the smallest optional remedies are a dedicated CSV state machine module, separated crawl-artifact loading/projection functions, and path/absolute-URL normalization branches.
- AQ-NESTING-01 — medium — Nesting — `parseCsv` and `verifyRedirectContinuity` each measured maximum lexical control-flow depth 5 versus the maximum 4 advisory threshold; the same extractions named in AQ-COMPLEXITY-01/02 are the smallest remedies.
- AQ-FUNCTION-SIZE-01 — medium — Function size — `verifyRedirectContinuity` measured 81 physical function-body lines versus the 50-line advisory threshold; extracting the three pure validators named in AQ-COMPLEXITY-01 is the smallest remedy.
- AQ-READABILITY-01 — low — Cognitive complexity — not measured because no Sonar-compatible analyzer is installed and cyclomatic complexity was not substituted; the smallest optional analyzer is `eslint-plugin-sonarjs` over the eight changed TypeScript files.
- AQ-DRY-01 — low — Duplication — changed-line density was not measured because `jscpd` is not installed; manual clone review found the plan-required independent path/variant logic families in `emit-map.ts` and `verify-redirect-continuity.ts`, plus small CLI/schema-boundary families, and confirmed they share no generation code; the smallest optional analyzer is `jscpd` scoped to the changed TypeScript inventory.
- AQ-MAINTAINABILITY-01 — low — Maintainability Index — not measured because Halstead Volume was not computed and a line-count proxy is prohibited; the smallest optional analyzer is a TypeScript-capable Halstead/MI reporter using the Visual Studio rebased formula.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget is declared; the measured strict-typecheck plus fifteen-fixture workload completed in 0.889 seconds, and the hot-loop scan found only bounded linear parsing plus the explicitly capped 2,000-rule graph walk, with no nested repeated I/O or pure recomputation to hoist.

Passing evidence: all new function signatures have at most two parameters; no new function other than the findings above exceeds complexity, size, or nesting thresholds; the changed skill bodies are 86, 297, and 150 lines and the modified always-loaded `llm-context.md` is 172 lines, within Agent Markdown limits; skill scanning and import/reference review found no unused new files, schemas, exports, dependencies, disposition states, or single-source constants; the changed config contracts reject unresolved approved entries, invalid targets, duplicate normalized sources, and unclassified crawl inventory rather than representing silent fallback states.

## Regression Checklist

- [x] No-selection effective sequence byte-identical to baseline in all four blueprints; no new inputs, phases, gates, or artifacts on non-selecting walks.
- [x] Existing `journey-strategy-buildout` offers, allowlist order, and both current extension registry residents untouched.
- [x] `verify-404` (including the meta-refresh ban), sitemap, and deploy gates unchanged; `dev-cf-workers-deploy` keeps owning only the canonical-host redirect.
- [x] `test-audit-technical-seo` batch spawning unaffected: existing `prep/compute-audit-batches` admission still passes; new validator fixture proves `prep/redirect-inventory` admission.
- [x] `skill-dependencies.yaml` diff contains only the new producer declarations; header intact; generated via `bun run generate:deps` with no manual edits.
- [x] `dev-build-redirects` contains no build invocation (greppable check: no `npm run build`, no `astro build`).
- [x] Emitter emits no identity lines; `live-route` and `excluded` produce no `_redirects` line.
- [ ] Full battery green: `skills:scan`, `sections:scan`, `contracts:verify`, `hooks:typecheck`, extension-seam selftests, `test:redirect-continuity`, `hooks:verify`, `framework:verify`.

## Rollout Notes

- Land W1–W4 before W5–W6 so verification gates only ever see referenced surfaces that already exist; the extension manifest and blueprint offers are the last consumer-visible change.
- The extension is opt-in; no existing walk changes behavior until an operator selects `redirect-continuity`, so no migration or rollback machinery is needed beyond reverting the commits.
- If `framework:verify` fails after W6, the offers can be reverted independently of the skill surfaces (skills without offers are inert).

## Done Means

All seven workstreams complete, the full verification battery green, the no-selection preservation proof identical in all four blueprints, and a selected walk demonstrably producing inventory → proposal → frozen approved map → emitted `public/_redirects` → rebuilt `dist/` → passing `redirect-continuity-verify` on the fixture corpus.

## Grounding Anchors

- `.claude/skills/test-audit-technical-seo/SKILL.md` - `parallelizable: true`, `unit_execution.batching`, `allowed_prep` list the inventory leaf must join.
- `.claude/hooks/validation/validate-parallel-execution.ts` - `isAllowedPrepSubroutine` admits only listed `prep/*` targets for batching skills.
- `.claude/hooks/infrastructure/phase-actor.ts` - `resolvePhaseActor` (explicit actor wins) and `isDispatchableSnapshotPhase` (`skill: manual` non-dispatchable) grounding the review-and-freeze shape.
- `.claude/schemas/extension.schema.yaml` - phase fields `skill`/`checkpoint`/`actor` (actor inferred when omitted), `scope` disambiguation.
- `.claude/workflow/orchestrator/extension-composition.md` - contiguous splice, effective-sequence derivation, Checkpoint And Verification Phases ordinary-gate contract.
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` - apply leaf runs no build pipeline (stale-dist evidence).
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md` - runs `npm run build`; explicit-target rule for ambiguous file-to-route inference.
- `.claude/skills/test-verify/SKILL.md` and `scripts/` - deterministic verification owner; `verify-*-fixtures.ts` script convention.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` - live manifest model.
- `.claude/extensions/README.md` - registry inventory currently naming only two residents; must be updated.
- `.claude/workflow/skill-dependencies.yaml` - generated file; regenerate via `bun run generate:deps`.
- `package.json` - `framework:verify` chains only through named scripts to `framework:verify:core`.
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website,technical-seo-fix}.md` - attach points and existing `extension_points`.
- `.claude/skills/meta-create-skill/SKILL.md`, `.claude/docs/extensions.md` - mandated scaffolding routes.
- `.claude/skills/_shared/libraries/cf-workers-deploy/index.ts` - static-assets Wrangler shape the verifier validates.

## Doc/Code Tensions

- Planning's `redirect-map-review` as `skill: manual` conflicts with live dispatch contracts (`phase-actor.ts`: manual phases non-dispatchable, no deterministic freeze producer). Resolved in this brief: named-skill `dev-build-redirects` `phases/review-and-freeze` with `checkpoint: true`; operator decision boundary preserved by the ordinary checkpoint gate.
- Planning's proposal input "final built route set" is not satisfiable at any of the four attach points (no guaranteed-fresh `dist/` exists there). Resolved: proposal derives routes from assembled `src/pages` with the dynamic-route explicit-target rule; the extension's final verify against the rebuilt `dist/` remains the binding built-output proof, preserving planning's intent.
- Claude's independent position colocated the `coverage-report` schema under `dev-build-redirects`; the report's producer is `test-verify`. Resolved: producer owns schema; `coverage-report` schema lives with `test-verify`.
- Producer `consumers` bindings are skill-wide in the live producer-consumer validator rather than phase-scoped. The initially declared phase-specific redirect edges therefore required future-output inputs on every `dev-build-redirects` phase and redirect-only inputs on every existing `test-verify` phase. Resolved against the live contract: retain producer declarations without unsupported skill-wide consumer claims, carry the existing schema/meta producer inputs through the inserted `dev-build-astro` rebuild phase, and rely on the extension manifest's explicit phase inputs plus extension verification for the redirect flow.
- No other tensions observed during the implementation grounding pass.

## Addendum Log

- 2026-07-23: Scaffold created at issue import; content pended planning approval.
- 2026-07-23: Implementation synthesis — merged both independent positions and rebuttal addendums; adopted the spawn-safe `prep/redirect-inventory` contract, the three-leaf `dev-build-redirects` with skill-run review-and-freeze checkpoint, producer-owned schemas, independent verify oracle, post-expansion rule counting, and registry/docs/test wiring; resolved the attach-point fork by keeping `after_phase: apply-approved-fixes` with `src/pages`-derived proposal route evidence; awaiting approval in `I-synth`.
- 2026-07-23: Implementation and degraded QA pass completed; refreshed checklist and Quality Self-Check, with unrelated worktree baseline verification limitations recorded in the Review Addendum.
