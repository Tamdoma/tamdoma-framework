# Implementation Brief

Seed: `issues/open/image-bootstrap-contract.md`
Issue root: `issues/open/image-bootstrap-contract/`
Status: Implemented — verification and degraded self-QA complete; ready for independent check.

## Inherited Intent Snapshot

- Requested change: Repair the contract seam between satellite-network upstream phases and `per-site-image-bootstrap` per the planning decision.
- Execution outcome sought: Fresh satellite-network runs clear image-bootstrap for all advertised site types with contract drift failing at validation surfaces.
- Why this implementation matters now: A live network is parked behind a run-local adapter that must not become permanent.
- Constraints and exclusions: No run-local adapter in the fix; image-bootstrap stays deterministic and offline; no silent slot-rules widening; contract-layer fix only.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved; this brief synthesized and approved to `I-ready`.

## Implementation Scope

- Consumer skill `design-bootstrap-image-slots`: `SKILL.md`, `kit/quickref.md`, `subroutines/targeted/regenerate-manifest-only.md`, `subroutines/targeted/regenerate-svg-only.md`, `scripts/run-bootstrap.mjs`, `scripts/load-model.mjs`, `libraries/build-image-model.mjs`, `data/page-kind-slot-rules.json`, `data/prompt-components.json`, `test/pipeline-contract.test.js` plus sibling test files touched by the seed respec and dead-field removal.
- Satellite workspace: new `schemas/satellite-tokens.schema.json` and new `lib/satellite-tokens.mjs`.
- Producer skill `design-create-design-system`: new `verification-gates.json` and new `scripts/verify-satellite-tokens.mjs`.
- Wiring: `phase-input-map.json`, `orchestrator-wrapper.ts` (new typed builder), `satellite-ledger.ts` (`SatelliteNetworkConfig` typed `sites` row), `satellite-network.md` blueprint contract rows.
- Test lanes: `.claude/hooks/tests/test-satellite-network-orchestrator-wrapper.ts`, `.claude/workflow/scripts/test-satellite-network-blueprint.ts`.

## Non-Goals

- Rewriting the skill's emitters (`emit-image-manifest.mjs`, `emit-helper-prompt.mjs`, SVG generators) or the output manifest schema — the projection preserves the internal model they consume.
- Any hook change: `posttool-skill.ts`, `resolveTemplateValue`, and `validate-handoff-schema.ts` stay untouched.
- Fallback behavior anywhere in the seam: no `${output_path}` gate fallback, no default color values, no tolerant loaders.
- A general CSS color parser; the token contract pins six-digit hex only.
- Everything excluded by the planning brief's Non-Goals (adapter, anatomy re-wiring, chosen-ds schema tightening, new page-kind artifact).

## Judge Synthesis

Both consultants converged from independent positions on every direction-level choice: `.mjs` helper, projection into the stable internal model instead of emitter rewrites, phase-scoped producer gate, seed respec `persona_id | site_id | meta.name | image-bootstrap:v2`, sorted keyed-page iteration, and Claude's five-step execution order (Codex adopted it in rebuttal). The rebuttals resolved the mechanics:

1. **Helper API (Codex's narrowing adopted).** One public composed function — parse, validate, project in fixed order, returning `{ name, colors }` — with the parse/validate/project stages kept private. Exposing the stages publicly would let a caller bypass the validation this issue exists to create.
2. **Gate argument (Codex's form, no fallback — adopted).** `resolveTemplateValue` interpolates variables inside larger strings (verified live), so the gate passes the exact file as `["--tokens-path", "${deliverable_dir}/tokens.yaml"]` (two array entries; args map one-to-one to argv with `shell: false`). No `${output_path}` fallback: `handoff-schema.md` requires `deliverable_path` or `deliverable_dir` in every handoff's outputs, and this multi-file producer takes `deliverable_dir` (a live shared-owned example exists in the doc). An absent directory is a malformed handoff that must fail; Step 1 verifies the satellite design-phase handoff actually carries `outputs.deliverable_dir` and fixes the handoff, not the gate, if it does not.
3. **Hex pinning (Codex adopted, with recorded caveat).** The four projected color values are constrained to `#RRGGBB` six-digit hex. Caveat recorded under Doc/Code Tensions: the HEX contract is documented in `design-system-template.md` only; the YAML template carries empty placeholders.
4. **Builder shape (merged — the rebuttals crossed).** Claude's rebuttal moved to a pure builder; Codex's rebuttal accepted Claude's async one. Judged on precedent and testability: the builder is pure and synchronous — `buildImageBootstrapHandoffInputs(config, siteId, siteRoot)` — taking the already-read `SatelliteNetworkConfig`, throwing a named error when `siteId` has no site row, and returning the five handoff keys. The caller awaits the existing `readSatelliteConfig(networkId)` at the orchestration surface. This matches the sync, fixture-tested `buildDevBuildAstroHandoffInputs` precedent and keeps exact-field tests free of disk fixtures. A typed `sites` row is added to `SatelliteNetworkConfig`; `target_city` is trusted as upstream-validated (no duplicate guard).
5. **Dual-lookup halt (Codex's addition adopted).** The model builder halts with a named error when a validated page kind lacks either a slot rule or a prompt subject.
6. **Comprehensive stale-contract removal (Claude's presses adopted by Codex).** `kit/quickref.md` moves with the manifests; `_compatible_anatomy_schema_version` and every `ANATOMY_SCHEMA_DRIFT` instruction or assertion are deleted with `assertAnatomyCompatible`; the golden-fixture re-baseline is isolated; `skills:scan` runs at Step 3, not only at the end.

## Deliverables

- Workspace token contract: `satellite-tokens.schema.json` (four pinned paths — `meta.name`, `primitive.colors.brand.{primary,secondary,accent}.500`, `semantic.colors.light.surface.base` — with `#RRGGBB` constraints) plus `lib/satellite-tokens.mjs` exposing one composed public load function with normalized `SATELLITE_TOKEN_SCHEMA_DRIFT` findings.
- Producer gate: `design-create-design-system/verification-gates.json` (scoped `per-site-design-system`, blocking, 15s timeout) plus `scripts/verify-satellite-tokens.mjs` importing the workspace helper.
- Adapted consumer contract (`persona_path`, `page_schema_path`, `design_tokens_path`, `geography` scalar, `output_path`) across SKILL.md, quickref, both targeted subroutines, `run-bootstrap.mjs`, `load-model.mjs`, `build-image-model.mjs`.
- Wiring: corrected `phase-input-map.json` entry; typed `sites` row in `SatelliteNetworkConfig`; pure `buildImageBootstrapHandoffInputs`; corrected blueprint contract rows.
- Taxonomy: three new slot-rule/prompt-subject entries; parity tests comparing the producer enum against every mirror; wired-shape consumer fixtures covering four site types and all 14 kinds.

## Risks

- **ajv CJS/ESM interop inside `.mjs`:** exactly one ajv import site per consumer, copying the working `Ajv2020`/`ajv-formats` shape from `test-satellite-network-blueprint.ts`; smoke-test under `bun test` in Step 1 before anything depends on it.
- **Malformed design-phase handoff:** if the satellite design handoff lacks `outputs.deliverable_dir`, the gate arg resolves to the bogus path `/tokens.yaml` and fails loudly. Intended: repair the handoff composition, never soften the gate.
- **Scalar/path confusion:** `assertRequiredInputsExist` currently path-checks every input value; `geography` must be validated as a non-empty string in a separate scalar lane, never passed to `existsSync`.
- **Rename ripple beyond the skill:** `anatomy_path` / `chosen_design_system_path` may survive in hook test fixtures, `test-producer-consumer-bindings.ts`, `contracts:verify` inputs, or generated `skill-dependencies.yaml`; bounded residue search in Step 3, `bun run generate:deps` if the registry embeds input keys, selftests as backstop in Step 5.
- **Golden-fixture churn:** the v2 seed respec re-baselines every golden fixture; isolate the re-baseline so its diff reads as "seed change only".
- **Emitter-facing drift:** downstream generators read `model.persona.brand_name` and flat `model.tokens.colors`; the projection boundary preserves those internal names so no emitter changes.
- **Scanner conformance:** `skills:scan` runs immediately after the Step 3 manifest edits.

## Ordered Execution Structure

Boundary-first invariant across all steps: no consumer import lands before the workspace token helper exists, and no rewritten 14-kind fixture lands before all slot-rule and prompt-subject keys exist.

**Step 1 — token contract (planning workstream C):**
- [x] Author `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json`: required four pinned paths; `#RRGGBB` pattern on the four projected values; draft matching the workspace's existing schemas.
- [x] Author `.claude/workspaces/seo/satellite-network/lib/satellite-tokens.mjs`: one public composed function (accepts YAML text plus a source-path label; parses with `js-yaml`, validates with one module-level Ajv 2020 instance, projects to `{ name, colors: { primary, secondary, accent, surface } }`); parse/validate/project stages private; normalized findings under `SATELLITE_TOKEN_SCHEMA_DRIFT`.
- [x] Author `design-create-design-system/scripts/verify-satellite-tokens.mjs` and `verification-gates.json`: `$schema: verification-gates-v1`; gate `id: satellite-tokens-schema`, `phase: "per-site-design-system"`, `blocking: true`, `type: "script"`, `timeout_ms: 15000`, args `["--tokens-path", "${deliverable_dir}/tokens.yaml"]`; script requires the argument, reads the file, calls the helper, exits non-zero printing `HALT: SATELLITE_TOKEN_SCHEMA_DRIFT: [...]` on any failure; no alternate argument path.
- [x] Verify the satellite design-phase output contract emits `outputs.deliverable_dir`: `finalize/brand-tokens` declares that output and the handoff schema requires one deliverable location; no fallback was added.
- [x] Fixtures: passing tokens.yaml; malformed YAML; missing pinned path; invalid hex value — gate exits non-zero on the last three; prove the gate inactive for non-satellite phases (`'direct-mode'` substitution).

**Step 2 — taxonomy data (planning workstream D):**
- [x] `page-kind-slot-rules.json`: add `question_detail: [hero, inline_1, og_card]`, `topic_cluster: [hero, og_card]`, `geo_cluster: [hero, og_card]`; remove `_compatible_anatomy_schema_version` after a bounded no-other-reader search (including `schema-and-data.test.js`).
- [x] `prompt-components.json`: add `page_kind_subjects` for the three kinds (expert answer; related-question topic hub; regional question hub).

**Step 3 — consumer adaptation (planning workstream A plus fixture rewrite from E):**
- [x] `SKILL.md` frontmatter and Input/Process sections: the five new inputs; real producer names; retire `anatomy_path`/`chosen_design_system_path`; remove every `ANATOMY_SCHEMA_DRIFT` instruction; update `kit/quickref.md` Runtime Inputs table and both `subroutines/targeted/*.md`.
- [x] `run-bootstrap.mjs`: new signatures and CLI positional order; `loadHandoff` required-key list updated; `geography` validated as a non-empty string in a scalar lane, excluded from path-existence assertions.
- [x] `load-model.mjs`: existence checks (paths only) → persona validated against `arch-define-entity/data/persona.schema.json` → page schema validated fully against `arch-discover-page-schema/schema.schema.json` (halt `PAGE_SCHEMA_DRIFT` carrying ajv error paths) → tokens via the workspace helper (YAML); project into the existing internal model shapes; delete `assertChosenDesignSystemShape`; one ajv setup block copying the blueprint-test import shape.
- [x] `build-image-model.mjs`: `persona_id` → internal `id`; `business_name` → internal `brand_name`; keep `brand_archetype`; drop all `niche` reads; geography slug-normalized once for `geo_descriptors` lookup with the original scalar retained for human-readable prompt context; `meta.name` as `design_system_slug`; seed `persona_id | site_id | meta.name | image-bootstrap:v2`; sorted `Object.entries(schema.pages)` with the object key as `slug`; named halt when a kind lacks a slot rule or a prompt subject; delete `leaf4PageKinds`, `assertLeaf4Coverage`, `assertAnatomyCompatible`.
- [x] Rewrite `pipeline-contract.test.js` fixtures to wired shapes (producer-shaped persona JSON, keyed page-schema JSON, satellite token YAML, geography scalar; four site types × 14 kinds); negative fixtures per planning workstream E each halting before any output write; determinism fixtures including reordered `pages` keys.
- [x] Verify golden fixtures after the seed respec; no fixture bytes required an update because the seed is not serialized into the existing golden SVG fixture, and deterministic output tests stayed green.
- [x] Bounded residue search for `anatomy_path` / `chosen_design_system_path` / `ANATOMY_SCHEMA_DRIFT`; run `bun run skills:scan` immediately after the manifest edits.

**Step 4 — wiring (planning workstream B):**
- [x] `phase-input-map.json`: `per-site-image-bootstrap` → `01-persona/persona.json`, `02-schema/schema.json`, `05-design-system/tokens.yaml`.
- [x] `satellite-ledger.ts`: add the typed `sites` row (`site_id`, `target_city`, plus fields the builder reads) to `SatelliteNetworkConfig`.
- [x] `orchestrator-wrapper.ts`: pure `buildImageBootstrapHandoffInputs(config, siteId, siteRoot)` beside `buildDevBuildAstroHandoffInputs`; named error when no site row matches `siteId`; returns the three canonical paths, `geography` = `target_city` verbatim, `output_path` = `siteRoot`; caller awaits `readSatelliteConfig(networkId)`.
- [x] Exact-field cases in `test-satellite-network-orchestrator-wrapper.ts` (literal config object; three paths, scalar, output path, missing-site error).
- [x] Blueprint doc: image phase dependency rows name the real artifacts (PCC-SAT-007); `PCC-SAT-022` stays sequencing-only.
- [x] Extend `test-satellite-network-blueprint.ts` parity assertions: producer enum ↔ `page-kind-anatomies.schema.json` ↔ cross-leaf fixture ↔ slot-rule keys ↔ prompt-subject keys.
- [x] Check whether `bun run generate:deps` is required; bounded registry/input-key search found no generated dependency entry carrying these keys, so no regeneration was needed.

**Step 5 — full verification (planning workstream E):**
- [x] Full quickref `bun test` suite; `bun run test:satellite-network-blueprint`; `bun run skills:scan`; `bun run hooks:typecheck`; `bun run hooks:verify`; `bun run framework:verify` — all green with no unrelated baseline drift.

## Review Addendum

- [x] Degraded self-QA completed because this environment exposes no agent-spawn tool; the review independently re-read the full diff after implementation.
- [x] Contract compliance checked against the implementation scope, all five execution steps, and the regression checklist.
- [x] New files and exports were reference-checked; the shared token helper has both producer-gate and consumer callers, the schema is compiled by the helper, the gate is registered, and the handoff builder has exact-field tests.
- [x] Overscope checked: hook runtime files, producer/pool skills, manifest schema, emitters' internal behavior, and unrelated design lanes remain unchanged.
- [x] Verification gaps checked: the first full framework run exposed invalid blueprint artifact-cell prose; the rows were corrected to resolvable repo paths and both `contracts:verify` and the full framework suite then passed.
- [x] Golden output reviewed: no golden fixture change was required; byte determinism and reordered-page-key determinism pass against the v2 seed contract.
- [x] Residue search found no `anatomy_path`, `chosen_design_system_path`, `ANATOMY_SCHEMA_DRIFT`, or `_compatible_anatomy_schema_version` under the bounded skill/hook/workflow/satellite surfaces.
- [x] No unresolved implementation or verification item remains for independent check.

### Quality Self-Check

- Assessed inventory — 28 changed/new files selected by `git diff --name-only` plus `git ls-files --others --exclude-standard`: six Agent Markdown surfaces (`reference-index.md`, the image-bootstrap skill/quickref/two targeted subroutines, and the satellite blueprint), five JSON/schema/config surfaces, eleven JavaScript/MJS runtime or test surfaces, and six TypeScript runtime/test surfaces. Direct dependency relationships checked were token schema → shared loader → producer gate and consumer loader; satellite config → handoff builder → wrapper test; producer page-kind enum → anatomy/slot/prompt mirrors → blueprint parity test.
- AQ-SIGNATURE-01 — medium — Signature width — `loadModel` and `runBootstrap` each measure 5 declared parameters versus the advisory maximum of 3 (manual declaration count); this is justified by the issue's exact five-field external CLI contract, while internal helpers use context objects or at most three parameters. The smallest optional remedy is an internal parameter object behind the unchanged five-argument CLI adapter.
- AQ-COMPLEXITY-01 — low — Cyclomatic complexity — manual McCabe counting of changed functions found a maximum of 7 in `loadHandoff` (baseline 1, three `if` branches, two `||` operators in the first guard, and one `&&` operator) versus the threshold of 10; no remedy is indicated.
- AQ-FUNCTION-SIZE-01 — low — Function size — brace-bounded physical-line counting found the largest changed function/test callback is 31 lines (`validateImageBootstrapContracts`) versus the 50-line threshold; no remedy is indicated.
- AQ-NESTING-01 — low — Nesting — manual lexical control-flow inspection found maximum depth 2 in changed functions and test callbacks versus the threshold of 4; no remedy is indicated.
- AQ-COGNITIVE-01 — low — Cognitive complexity — not measured because `eslint-plugin-sonarjs` is not installed in the project; the smallest optional analyzer is the SonarJS ESLint cognitive-complexity rule.
- AQ-DRY-01 — low — Duplication — duplicate-line density was not measured because `jscpd` is not installed. Manual clone review found no new 100-token/10-line clone family or re-inlined single-source constant; the existing direct-CLI tuple remains repeated across the emitter entry points and was extended by the required geography field. The smallest optional analyzer is `jscpd` scoped to the 28-file inventory.
- AQ-MAINTAINABILITY-01 — low — Maintainability — not measured because Halstead Volume was not computed, so the Visual Studio rebased Maintainability Index cannot be stated honestly; the smallest optional analyzer is a JavaScript/TypeScript Halstead/MI reporter over the changed runtime files.
- AQ-DEAD-CODE-01 — low — Dead code — reference search found zero unused new exports/files: `loadSatelliteTokens` has two live callers, its schema is compiled at module load, the gate config points to its script, and `buildImageBootstrapHandoffInputs` is imported by the exact-field wrapper test as the intended orchestration seam. No dependency was added.
- AQ-CHURN-01 — low — Churn and clones — `git diff --numstat` measured 436 tracked additions and 424 deletions, plus 162 lines across four new files; the concentrated rewrite is the producer-shaped pipeline fixture replacement, while runtime changes reshape existing seams rather than layer parallel adapters. No single-call abstraction lacks a named contract purpose.
- AQ-ELEGANCE-01 — low — Elegance — the Beck/Ousterhout qualitative scan found tests passing, intent-revealing named boundaries, one shared token parser, no fallback branch, no shadow model, and no information-free new comments; no red flag was observed.
- AQ-EXECUTION-01 — low — Execution speed — no timing budget is declared. Bash `time` measured the 11-case pipeline contract at 0.920 seconds wall time; qualitative hot-loop review found one bounded 14-kind parity loop and sorted page iteration, with schema compilation hoisted to module scope and no unbounded nested recomputation.
- AQ-MARKDOWN-01 — low — Agent Markdown — `wc -l` measured the changed skill at 176 lines (under 500), quickref at 75, and targeted subroutines at 60 and 59; no changed always-loaded context exceeds 200 lines, no new heading-level defect was introduced, and machine-parsed identifiers changed only where the contract required it.

## Regression Checklist

- [x] Existing 11 page kinds keep their exact slot topologies.
- [x] SVG portability, manifest/helper parity, targeted-subroutine write isolation, and library-version tests still pass.
- [x] Website and operator-tooling design runs never trigger the satellite token gate.
- [x] `design-pick-from-pool` and `arch-differentiate-satellite-anatomy` are untouched.
- [x] `validate-handoff-schema.ts` and `posttool-skill.ts` are untouched.
- [x] Identical inputs produce byte-identical outputs; reordered `pages` keys produce identical outputs.
- [x] Emitters and `image-manifest.schema.json` unchanged; internal `model.persona` / `model.tokens` shapes preserved.

## Rollout Notes

- Land as one coordinated branch honoring the boundary-first invariant; the final branch never exposes an importer of a contract file not yet present.
- The v2 seed respec is a deliberate one-time output change for every site; the golden-fixture re-baseline commit must be reviewable as "seed change only".
- The open item from planning stands: seed evidence paths (`04-design` numbering) are unverifiable locally; the canonical path is the phase-input map's `05-design-system/tokens.yaml`.

## Done Means

A fresh satellite-network run clears `per-site-image-bootstrap` for every advertised site type; contract drift anywhere in the seam fails loudly at the producer gate, handoff validation, or the consumer loader with its named error.

## Grounding Anchors

- `.claude/hooks/posttool/posttool-skill.ts` - `runVerificationGates` spawn/args/argv mapping, phase scoping with `'direct-mode'`, `resolveTemplateValue` substring interpolation.
- `.claude/workflow/orchestrator/handoff-schema.md` - `Outputs` contract: `deliverable_path` or `deliverable_dir` required; `deliverable_dir` for multi-file skills; live `design-create-design-system` example.
- `.claude/skills/arch-create-analytics-config/verification-gates.json` - phase-scoped blocking script-gate precedent.
- `.claude/skills/design-bootstrap-image-slots/scripts/load-model.mjs` - loader input keys, `assertRequiredInputsExist`, `assertChosenDesignSystemShape`, repo-root-relative reads.
- `.claude/skills/design-bootstrap-image-slots/scripts/run-bootstrap.mjs` - CLI/handoff entry surfaces.
- `.claude/skills/design-bootstrap-image-slots/libraries/build-image-model.mjs` - seed expression, `leaf4PageKinds`, `assertAnatomyCompatible`, descriptor `.default` fallbacks.
- `.claude/skills/design-bootstrap-image-slots/SKILL.md` and `kit/quickref.md` - stale input manifests; verification command list.
- `.claude/skills/design-create-design-system/kit/design-system-template.md` - `[HEX]` Brand Colors documentation.
- `.claude/skills/design-create-design-system/kit/pattern-tokens-template.yaml` - SLIM layout; empty-placeholder color values.
- `.claude/workspaces/seo/satellite-network/phase-input-map.json` - current wrong entry; sibling canonical paths.
- `.claude/workspaces/seo/satellite-network/scripts/orchestrator-wrapper.ts` - `buildDevBuildAstroHandoffInputs` pure/sync builder precedent.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` - `readSatelliteConfig` async boundary; untyped `sites` access.
- `.claude/workflow/scripts/test-satellite-network-blueprint.ts` - `Ajv2020`/`ajv-formats` import precedent; parity-test home.
- `package.json` - Bun-only engine, CommonJS root, ajv/js-yaml deps, selftest and verification script lanes.
- Consultant-cited anchors carried from the phase files (emitters, subroutine manifests, producer schemas, config schema `$defs.site.target_city`) trace to `implementation/claude.md` and `implementation/codex.md` inline citations.

## Doc/Code Tensions

- `kit/quickref.md` Runtime Inputs table documents the retired four-input contract; diverged from the decided contract, corrected in Step 3.
- `design-system-template.md` documents `[HEX]` brand colors while `pattern-tokens-template.yaml` carries empty-string placeholders with no format annotation — the six-digit-hex contract is documented in the doc template only; the new schema makes it enforced rather than implied.
- `_compatible_anatomy_schema_version` in `page-kind-slot-rules.json` becomes a dead advertised check once `assertAnatomyCompatible` is deleted; removed in Step 2 with its test pins.
- Planning-inherited open item: seed evidence's `04-design` deliverable numbering disagrees with the phase-input map's `05-design-system/`; unverifiable locally, canonical path chosen from the live map.

## Addendum Log

- Scaffolded at issue import; content pending planning approval.
- Implementation synthesis: merged both independent positions and both rebuttal addendums; adopted the composed single-entry helper, the exact-file no-fallback gate argument, six-digit-hex pinning, the dual-lookup halt, and comprehensive stale-contract removal; resolved the crossed builder fork to the pure sync builder over an injected typed config; five-step boundary-first execution order finalized.
- Implementation pass: completed all five steps, full verification, degraded self-QA, checklist bookkeeping, and the advisory Quality Self-Check; ready for independent check.
