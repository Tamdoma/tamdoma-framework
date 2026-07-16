# Implementation Brief

## Inherited Intent Snapshot

Requested change: Convert all four skill-local handoff schemas to input-only shape so the envelope has exactly one owner (the published definition surface plus its live hook), and admit `integer` into the manifest input-type vocabulary with true integer semantics — both enforced by new blocking `hooks:selftest` gates.
Execution outcome sought: A handoff valid under the published definition surface dispatches through every skill that declares a skill-local schema; an out-of-vocabulary manifest type fails at authoring time with a key-naming diagnostic; both properties are guarded by executable tests that were each observed failing against the pre-fix tree before turning green.
Why this implementation matters now: An operator's production cutover is stranded at its terminal checkpoint phase because three of four skill-local schemas reject every orchestrator-emittable handoff, and nothing in the framework detects this regression class.
Constraints and exclusions: Do not relax the orchestrator's handoff validator; do not weaken skill `inputs` strictness; do not touch `scan-skill-shape.ts` or consumer-side configuration; leave `dev-cf-workers-deploy/SKILL.md:107` as authored.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
Execution trigger: Implementation synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

Two contract-repair lanes, each executed test-red → change → test-green, then wired into `hooks:selftest`:

- **Vocabulary lane (planning Workstream D):** shared typed manifest vocabulary in `.claude/hooks/types/contracts.ts`, integer semantics at both validator check sites, new `test-input-manifest-vocabulary.ts`.
- **Schema-ownership lane (planning Workstreams B + C):** input-only conversion of the four skill-local handoff schemas, new `test-handoff-schema-conformance.ts`, targeted rewrites of skill-side regression fixtures.
- **Closing lane (planning Workstreams A + E):** ownership rule in the definition surface and skill-shape contract, vocabulary docs/templates, reference-index rows, aggregate verification.

The lanes touch disjoint files except `package.json` and `.claude/docs/reference-index.md`; the vocabulary lane runs first because deploy's live manifest already declares `type: integer` and `validateHandoffSchema` runs `validateManifestStructure` before typed input validation, so conformance fixtures cannot pass the live hook until the vocabulary repair lands.

## Non-Goals

- Harmonizing the published Core Fields tier with the live hook's unconditional required set (recorded tension; separate issue).
- Any change to the orchestrator validator's own requirements, `scan-skill-shape.ts`, skill parsers' returned domain types, or nested `inputs` strictness in any schema.
- The update-reconciliation detection gap (separate systemic issue).
- Consumer-side deployment configuration or credentials.

## Deliverables

- `.claude/hooks/types/contracts.ts`: `export const MANIFEST_INPUT_TYPES = ['string', 'path', 'boolean', 'number', 'integer', 'array', 'enum', 'object'] as const;` plus `export type ManifestInputType = (typeof MANIFEST_INPUT_TYPES)[number];`; `ManifestEntry.type` retyped to `ManifestInputType`.
- `.claude/hooks/validation/validate-handoff-schema.ts`: local `ALLOWED_TYPES` deleted; validator consumes the shared tuple; `integer` branches at `isPresentValue` and the typed-input chain with semantics `typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value)`; diagnostics name the offending key and the full vocabulary.
- `.claude/hooks/tests/test-input-manifest-vocabulary.ts`: shared value-case table (`7` pass; `7.5`, `"7"`, `NaN`, infinity, boolean fail) exercised through the exported `validateOneOfGroups` (presence site) and `validateHandoffSchema` against the live deploy manifest (typed-input site); blocking live scan of every skill manifest via `getSkillRegistry`/`getSkillInputs` and every subroutine manifest via bounded discovery over each skill's `subroutines/**/*.md`, identity normalization to `<skill>/<partition/name>`, then `loadSubroutineInputs`, all validated through the exported `validateManifestStructure`; the scan reports every discovered identity it attempted.
- Four converted schemas (`dev-cf-workers-deploy/data/deploy-handoff.schema.json`, `cast-draft-changelog/data/handoff.schema.json`, `dev-lens-connector/data/lens-connector-handoff.schema.json`, `dev-anonymize-dom/schemas/handoff.schema.json`): root `required` exactly `["inputs"]`, root `properties` only `inputs`, no root closure, no envelope declarations, schema-document `$schema`/`$id` preserved, `inputs` subtrees byte-preserved; Lens's five `allOf` branches preserved byte-for-byte (verified live: every `then` already constrains only `inputs`).
- `.claude/hooks/tests/test-handoff-schema-conformance.ts`: dynamic discovery (`*handoff*.schema.json` under `.claude/skills/`); bidirectional discovery↔fixture completeness with discovered-path diagnostics; static input-only assertions incl. no root applicator on non-Lens schemas and the Lens applicator-tree walk (only `if`/`then`, every `if` selects through `subroutines`, every `then` constrains only `inputs`, no `else`); one canonical direct-mode fixture per skill from a shared envelope factory (Core Fields + live-hook unconditional set), validated live-hook-first then via one shared Ajv 2020 instance; one invalid-`inputs` mutation per skill; inline `LEGACY_STRICT_ROOT_SCHEMA` constant captured from the observed pre-fix shape with a canonical-fixture rejection assertion.
- Rewritten skill-side regressions: changelog `OUTPUT_PATH_REJECTED_BY_SCHEMA` case converted from envelope-output rejection to owned-closed-input rejection; any strict-root assertions in deploy/setup/Lens/anonymizer test lanes rewritten to the new contract, never deleted.
- `package.json`: both new tests appended to `hooks:selftest` adjacent to the existing `test-handoff-schema-*` family.
- Docs and index: ownership rule + input-only prohibition in `handoff-schema.md`; boundary statement in `skill-shape-contract.md`; `integer` semantics in `.claude/docs/input-manifests.md`, `.claude/workflow/orchestrator/input-manifest.md`, `_template/SKILL.md`, both meta-create-skill kit templates; CLI `manifest` wording corrected to inspection-only; Lens `SKILL.md` startup line reattributes `$schema` enforcement to canonical envelope validation; reference index: three schema-row updates, one new anonymizer-schema row, two new test rows.

## Risks

1. **Fixture double-validity.** Conformance fixtures must satisfy the published Core Fields tier and the live hook's unconditional set (`$schema`, `skill`, `outputs.log_path` + `deliverable_path` XOR `deliverable_dir`, `user_confirmation.proceed`) with real skill names and manifest-valid `inputs`. The live validator blocks missing `type: path` values, so deploy (three paths) and anonymizer (two paths) fixtures require existing files: the test creates them under one test-owned temporary `.spec` directory via the existing hook-test setup/cleanup pattern (`resolveInRepo`), and teardown must run on failure paths so no residue survives a red run.
2. **`contracts.ts` becomes a runtime value module.** The validator's import changes from type-only to value import. Do not pre-author an alternative placement; run `bun run hooks:typecheck` immediately after the change and treat any failure as a concrete diagnostic to resolve then, keeping the tuple and union together as the single source.
3. **Hidden strict-root assumptions in skill tests.** Deploy/setup/changelog/Lens/anonymizer lanes may assert envelope rejection; each conversion step reruns that skill's lane so a missed assertion fails locally, not in aggregate verification.
4. **Discovery over-matching.** `*handoff*.schema.json` may later match non-handoff artifacts; bidirectional completeness converts that to a named failure whose diagnostic must say "add a fixture or rename".
5. **False-complete subroutine scan.** `loadSubroutineInputs` loads one identified subroutine; enumeration is the test's job. The scan must assert its discovery pass found the known subroutine population shape (non-empty where `subroutines/` exists) and report each identity attempted.
6. **Selftest lane runtime.** One shared Ajv 2020 instance across all fixture compilations; two added processes in the flat `&&` chain are otherwise marginal.

## Ordered Execution Structure

1. **Baseline.** `bun run hooks:verify` green before any edit.
2. **Vocabulary test red.** Author `test-input-manifest-vocabulary.ts` in full; run directly; observe it fail on `dev-cf-workers-deploy`'s `type: integer` (executed defect proof #1).
3. **Vocabulary implementation.** `contracts.ts` tuple + union + retype; validator consumes tuple; integer branches at both sites; `bun run hooks:typecheck`; rerun the vocabulary test green with `dev-cf-workers-deploy/SKILL.md:107` untouched and no other in-tree manifest failing.
4. **Conformance test red.** Author `test-handoff-schema-conformance.ts` in full (discovery, completeness, static assertions, envelope factory, fixtures, mutations, legacy constant); run directly against the unconverted schemas; observe static assertions fail for all four and local Ajv reject the three strict schemas (executed defect proof #2); capture `LEGACY_STRICT_ROOT_SCHEMA` from the smallest real observed strict-root shape. Do not wire yet.
5. **Schema conversion**, in order changelog → deploy → anonymizer → Lens, each as root-only subtraction; Lens `allOf` branches byte-preserved. After each conversion: rerun the conformance test directly plus that skill's own lane — `bun run test:cast-draft-changelog` (with the `OUTPUT_PATH_REJECTED_BY_SCHEMA` rewrite), `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` and `bun test .claude/skills/dev-cf-workers-setup/test/setup-core.test.ts`, `bun test .claude/skills/dev-anonymize-dom/test`, `bun run test:lens-connector`. Verify each skill's typed `INVALID_HANDOFF` halt still fires via the mutation fixtures. Conformance test fully green at the end.
6. **Wire the gates.** Append both tests to `hooks:selftest` beside the `test-handoff-schema-*` family.
7. **Docs, templates, index.** All Workstream A + E surfaces listed under Deliverables, including the Lens `SKILL.md` attribution line.
8. **Closing verification.** `bun run hooks:verify`, then `bun run framework:verify`; inspect the final non-interactive diff (`git --no-pager diff`) to confirm no orchestrator-validator, consumer-configuration, parser-behavior, or nested-`inputs` change.

## Review Addendum

None yet.

## Regression Checklist

- [ ] Baseline `hooks:verify` green (step 1) recorded before edits.
- [ ] Vocabulary test observed red on deploy's `integer`, then green after implementation; every skill and subroutine manifest scanned and reported.
- [ ] Conformance test observed red against unconverted schemas (static + local Ajv), then green after conversion; legacy constant captured from the observed shape and rejecting the canonical fixture.
- [ ] All four `inputs` subtrees byte-identical pre/post conversion except forced relocation; Lens branches byte-identical.
- [ ] Changelog: `OUTPUT_PATH_REJECTED_BY_SCHEMA` rewritten to owned-input rejection; `SCHEMA_REJECTS_UNKNOWN_PROOF_TYPE` unchanged.
- [ ] Deploy, setup, changelog, Lens, anonymizer test lanes green with assertions rewritten, never deleted; typed `INVALID_HANDOFF` halts still fire on malformed `inputs`.
- [ ] Temporary `.spec` fixture directory fully cleaned up including on test failure.
- [ ] All pre-existing `hooks:selftest` tests green; orchestrator validator, `scan-skill-shape.ts`, and skill parsers untouched.
- [ ] `hooks:verify` and `framework:verify` green at close.

## Rollout Notes

No runtime migration: schemas and validator ship together in one change, and the conversion only widens what local schemas accept, so no in-flight handoff can regress. The stranded cutover unblocks on merge with no operator action. If aggregate verification fails late, each stage is independently revertible (vocabulary lane and schema lane share only `package.json`/index edits).

## Done Means

Both new gates are wired and green in `hooks:selftest`, all four schemas are input-only with skill lanes green, the docs/index sweep is complete, and `framework:verify` passes — so a definition-surface-valid handoff dispatches through every skill-local boundary and an out-of-vocabulary manifest type fails at authoring time.

## Grounding Anchors

- `.claude/hooks/validation/validate-handoff-schema.ts` — `ALLOWED_TYPES` (line 74), `validateManifestEntry`, `isPresentValue`, typed-input chain, exported `validateOneOfGroups`/`validateManifestStructure`/`validateHandoffSchema` (export block, lines 1274–1284).
- `.claude/hooks/types/contracts.ts` — `ManifestEntry.type` currently unconstrained `string`; target of the shared vocabulary.
- `.claude/hooks/infrastructure/skill-registry.ts`, `.claude/hooks/infrastructure/subroutine-registry.ts` — `getSkillRegistry`/`getSkillInputs`; `loadSubroutineInputs(skillName, subroutineId)` (line 131) is a per-identity loader, grounding the explicit discovery step.
- `.claude/hooks/tests/test-validate-handoff-schema-invariants.ts`, `.claude/hooks/tests/test-handoff-schema-ownership.ts` — harness convention (`test`/`finish`, `assert`, `resolveInRepo`) and `.spec` fixture setup/cleanup pattern.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — parsed live at synthesis: strict root; five `allOf` branches, every `then` constraining only `inputs`, no `else`.
- `.claude/skills/cast-draft-changelog/test/run-fixtures.ts` — `OUTPUT_PATH_REJECTED_BY_SCHEMA` case (line 231).
- `.claude/skills/dev-lens-connector/SKILL.md` — line 111 attributes `$schema` enforcement to the local schema file.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — `type: integer` on `build_poll_budget_seconds` (line 107).
- `package.json` — `hooks:selftest`/`hooks:verify`/`framework:verify` lanes; `ajv ^8.20.0`.
- Remaining schema and doc surfaces inherited from `planning/plan.md` `## Grounding Anchors` (all four schema roots parsed live during planning).

## Doc/Code Tensions

- Inherited: the published Core Fields tier and the live hook's unconditional required set differ; fixtures must satisfy both; harmonization out of scope (`planning/plan.md`).
- Inherited: `.claude/docs/input-manifests.md` presents the CLI `manifest` query as validation; it is registry inspection only; corrected in step 7.
- Plan amendment recorded at synthesis: planning Workstream D's final item ("Extend `test-validate-handoff-schema-invariants.ts` with integer cases") is not carried into this execution brief. The invariants file's live responsibility is operator-invariant propagation, workspace boundaries, supersession, delta behavior, and validator caching; the complete integer case table reaches both public behavior paths through `validateOneOfGroups` and `validateHandoffSchema` inside `test-input-manifest-vocabulary.ts`, so duplicate dispatch cases would add no distinct boundary proof. Both consultants' rebuttals converged here; the amendment is explicit, not silent.
- Consultant-assertion divergence resolved by live parse: Claude's independent position instructed retargeting the Lens `then` blocks at `inputs`; the live schema already constrains only `inputs` in every `then`, so the conversion is root-only subtraction and the branches are byte-preserved.
- `dev-lens-connector/SKILL.md:111` attributes `$schema` enforcement to the local schema; false after conversion; rewritten in step 7 as an explicit scope addition to the planning doc sweep (sixth surface).

## Addendum Log

- 2026-07-16: Scaffold created during seed import.
- 2026-07-16: Implementation synthesis — merged both consultant positions plus one rebuttal round into this execution brief: Claude's staged red-first ordering with Codex's literal test-before-edit sequencing and dual-evidence rule (observed red runs as execution evidence, inline legacy schema as durable proof); Codex's root-only Lens subtraction (verified live), dedicated-test integer consolidation (planning Workstream D amended), explicit subroutine discovery, test-owned `.spec` path fixtures, and no pre-authored `contracts.ts` fallback; Claude's changelog-fixture and Lens-attribution adoptions carried forward. No fork remains; awaiting execution approval.
