# Planning Brief

Imported seed: `issues/open/handoff-envelope-ownership.md`

## User Intent Snapshot

Requested change: Establish single ownership of the handoff envelope definition so that every framework skill declaring a skill-local handoff schema accepts a handoff valid under the published definition surface, and fix the manifest input-type vocabulary gap that blocks the same skill's dispatch.

Outcome sought: The set of handoffs the orchestrator can legally emit and the set each skill will accept always intersect. A blueprint walk never strands at a phase because two framework-owned validators demand mutually exclusive handoff shapes.

Why this matters now: An operator's production cutover is stranded at its terminal checkpoint phase. Three of four skills carrying skill-local handoff schemas are provably undispatchable through the canonical spawn lane, and nothing in the framework detects or reports this class of regression.

Constraints and exclusions: Do not relax the orchestrator's handoff validator; do not fix per-skill or per-field; do not weaken skill `inputs` validation strictness; consumer-side configuration is out of scope.

Decision trigger: Ownership is operator-locked — the published definition surface (`handoff-schema.md`) owns the envelope; skill-local schemas own `inputs` only. Planning settled the enforcement mechanism through the full consultant sequence (two independent positions, two rebuttal rounds); this brief records the merged decision.

## Observed Symptom

Dispatching a skill that carries a skill-local handoff JSON Schema fails in one of two mutually exclusive ways:

- A handoff carrying the canonical envelope is rejected by the skill's own schema (`additionalProperties: false` at the handoff root and inside `outputs`). The skill halts `INVALID_HANDOFF` in its handoff parser before any phase logic runs, so no execution log is written and the orchestrator's log-reading verification has nothing to read.
- A handoff omitting the envelope to satisfy the skill schema is blocked by the orchestrator's PreToolUse handoff validator before the skill is reached.

A single dispatch produced ten simultaneous schema violations: eight root-level envelope fields plus two `outputs` fields. The skill-owned `inputs` payload was fully valid throughout; only the envelope — the part the skill does not own — was contested.

Verified against live surfaces during planning:

- `dev-cf-workers-deploy/data/deploy-handoff.schema.json` — root permits only `$schema`, `objective`, `subroutines`, `outputs`, `inputs`; requires `$schema`, `outputs`, `inputs`; `additionalProperties: false` at root and inside `outputs`. Rejects `id`, `mode`, `skill`, `user_confirmation`, `blueprint`, `phase`, `scope`, `verified_inputs` at root and `deliverable_path`/`deliverable_dir`/`ownership` in `outputs`.
- `cast-draft-changelog/data/handoff.schema.json` — root permits only `$schema`, `objective`, `inputs`, `outputs`; requires `$schema`, `inputs`; strict at root and `outputs`.
- `dev-lens-connector/data/lens-connector-handoff.schema.json` — root additionally permits `mode` and `subroutines`; requires `$schema`, `outputs`, `inputs`; strict at root and `outputs`.
- `dev-anonymize-dom/schemas/handoff.schema.json` — `additionalProperties: true` at root and `outputs`, so it dispatches today, but it still requires handoff `$schema` at root and declares `outputs` in root `properties`. It is the in-tree target for root openness, not for input-only shape.

The orchestrator's validator (`.claude/hooks/validation/validate-handoff-schema.ts`) requires `outputs.log_path` and `outputs.deliverable_path` XOR `outputs.deliverable_dir` unconditionally (lines 1016–1025), so the intersection between what it emits and what the three strict schemas accept is empty.

## Expected Behavior

A handoff written to the framework's declared handoff schema (`.claude/workflow/orchestrator/handoff-schema.md`, Core Fields tier) is accepted by any framework skill that declares itself invocable through the canonical spawn lane. A skill-local schema constrains only the part of the handoff the skill owns and interprets — its `inputs` — and does not adjudicate envelope fields the orchestrator is required to supply. The set of handoffs the orchestrator can legally emit and the set a skill will accept always intersect.

## Scope

- Ownership of the handoff envelope definition, and what enforces it.
- Conversion of all four skill-local handoff schemas to input-only shape.
- Conformance coverage asserting that a handoff valid under the definition surface is accepted by each skill that declares a skill-local schema, guarded structurally and by fixture.
- The manifest input-type vocabulary gap: `dev-cf-workers-deploy/SKILL.md` declares `build_poll_budget_seconds` with `type: integer` (line 107), absent from the validator's `ALLOWED_TYPES` (`validate-handoff-schema.ts:74`) while legal in JSON Schema. Admit `integer` (operator-locked) and make out-of-vocabulary types an authoring-time error.
- Documentation and authoring-template alignment for both the ownership rule and the manifest vocabulary.

## Non-Goals

- The orchestrator's handoff validator's own requirements. It enforces the published contract; it is the surface being contradicted, not the contradiction. The known gap between the published Core Fields tier and the hook's unconditional required-field set is recorded under `## Doc/Code Tensions` and is not harmonized in this issue.
- Per-skill `inputs` validation. The affected schemas validate their action branches with `unevaluatedProperties: false` and continue to.
- The update-reconciliation detection gap (reconciliation classifies a schema-deadlocked workspace as clean). Real, but a separate systemic issue to be seeded independently.
- Any consumer-side deployment configuration, credential, or infrastructure state.
- Extending `skills:scan` (`scan-skill-shape.ts`). Its file contract states it reads markdown and filesystem shape only and does not inspect handoff JSON or duplicate runtime validation; the manifest vocabulary gate lives in the hooks test lane instead.

## Deliverables

- All four skill-local handoff schemas converted to input-only: open handoff root, root `required` and `properties` reduced to `inputs`, envelope-field declarations removed, schema-document `$schema`/`$id` metadata preserved, `inputs` strictness untouched.
- One cross-skill conformance self-test (`.claude/hooks/tests/test-handoff-schema-conformance.ts`) wired into `hooks:selftest`, combining discovery, static input-only assertions, live-hook-plus-local-schema fixture validation, invalid-input mutation proofs, and a durable legacy strict-root regression fixture.
- One manifest-vocabulary self-test (`.claude/hooks/tests/test-input-manifest-vocabulary.ts`) wired into `hooks:selftest`, unit-testing integer semantics and scanning every live skill and subroutine manifest through `validateManifestStructure`.
- A shared typed manifest vocabulary in `.claude/hooks/types/contracts.ts` (literal union replacing `ManifestEntry.type: string`) consumed by the validator, with `integer` admitted and validated with true integer semantics.
- Documentation alignment across the definition surface, `skill-shape-contract.md`, both input-manifest references, all three authoring templates, and the reference index.

## Inputs Reviewed

- Imported seed report: `issues/open/handoff-envelope-ownership.md` (lifecycle `seed_path`).
- Both consultant files through two rebuttal rounds: `planning/claude.md`, `planning/codex.md`.
- `.claude/docs/reference-index.md` (partial reads scoped to skill and hooks rows).
- `.claude/workflow/orchestrator/handoff-schema.md` (full read), `.claude/workflow/skill-shape-contract.md` (targeted).
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/types/contracts.ts`, `.claude/hooks/scripts/scan-skill-shape.ts` (header contract).
- All four skill-local handoff schemas (roots parsed live), `dev-cf-workers-deploy/SKILL.md` frontmatter, `package.json` verify lanes.

## Findings

- The definition surface's Core Fields tier marks `$schema`, `id`, `mode`, `skill`, `inputs`, `outputs`, `user_confirmation` as required in every handoff (handoff-schema.md, Core Fields).
- Three of four skill-local schemas are strict at root and `outputs` and reject required Core Fields; their permitted root sets are mutually inconsistent (`subroutines` only / `mode`+`subroutines` / neither), evidencing independent per-field patching rather than one shared contract.
- All four schemas — including the permissive-root anonymizer — require handoff `$schema` at root and declare `outputs` in root `properties`, so every local schema currently restates part of the envelope; root openness alone does not satisfy the ownership rule.
- No skill schema anywhere under `.claude/skills/**/*.{ts,json}` uses a cross-file `$ref`; every `$ref` is an internal `#/$defs/...` pointer, and the three consumption sites each compile a single self-contained JSON document (JSON import in deploy and anonymizer, runtime read-and-compile in changelog). A shared `$ref` envelope fragment would be a new pattern requiring new resolver wiring at every consumption site plus test importers.
- `hooks:selftest` already carries a named family of handoff-schema invariant tests (`test-handoff-schema-when-mode.ts`, `-ownership.ts`, `-verified-inputs.ts`, `test-validate-handoff-schema-invariants.ts`) and blocks `hooks:verify` and `framework:verify` (`package.json`), so a hooks self-test is authoring-time enforcement.
- `ALLOWED_TYPES` has exactly one consumer (`validateManifestEntry`), `ManifestEntry.type` is an unconstrained `string` in `contracts.ts`, and `validateManifestStructure` is already exported from the validator — the pieces for a single shared vocabulary plus a live authoring-time scan all exist.
- The seven-type manifest vocabulary is hand-duplicated across five authoring surfaces: `.claude/docs/input-manifests.md`, `.claude/workflow/orchestrator/input-manifest.md`, `.claude/skills/_template/SKILL.md`, and both meta-create-skill kit templates.
- The CLI `manifest` command in `skill-registry.ts` serializes registry data only; it performs no structural vocabulary validation, so docs must not present it as a validation gate.
- The reference index has direct rows for the deploy, changelog, and Lens schema files but only a parent-skill row for anonymizer.

## Judge Synthesis

Both consultants independently rejected a shared `$ref` fragment and chose hooks-selftest conformance, so the brief's central fork closed by convergence. The rebuttal rounds then strengthened the merged plan in both directions: Codex's input-only subtraction replaced Claude's weaker strictness-relaxation (adopted by Claude in round 1 and verified live — even the anonymizer restates envelope fields); Codex's `validateManifestStructure`-based vocabulary gate replaced Claude's `skills:scan` extension, decisively grounded by the scanner's own static-vs-runtime non-overlap contract; Claude's dynamic-inventory objection removed Codex's frozen four-path assertion (accepted by Codex in round 2); and Claude's demand for a mechanical Lens rule produced Codex's concrete predicate shape (round 2), which this brief locks. Codex's round-2 narrowing of the anonymizer preservation boundary is correct and adopted: envelope rejection is the behavior this issue removes, so only the `inputs` contract and canonical acceptance are preserved. Neither position survived unmodified; the merge is strictly stronger than either.

## Decision

All planning forks are resolved. Operator-locked (grill round): the definition surface owns the envelope; skill-local schemas own `inputs` only; admit `integer`; one issue, no series split. Consultant-settled:

1. **Mechanism — input-only local schemas, no shared `$ref`.** Every skill-local handoff schema: open handoff root (`additionalProperties` absent or `true`; never `false`, and no `unevaluatedProperties: false`, at root or for envelope `outputs`); root `required` is exactly `["inputs"]`; root `properties` contains only `inputs`; no declaration or requirement of handoff `$schema`, `objective`, `mode`, `subroutines`, or `outputs`; schema-document `$schema`/`$id` metadata preserved; existing `inputs` subschemas byte-preserved except where root restructuring forces relocation.
2. **Lens discriminator rule (mechanical).** In the Lens schema, `subroutines` may appear only inside an `allOf[*].if` predicate used to select an input branch; the corresponding `then` may constrain only `inputs`; no `else`, root declaration, or branch consequence may constrain an envelope field. The conformance test asserts this tree shape structurally.
3. **Conformance gate.** New `.claude/hooks/tests/test-handoff-schema-conformance.ts` (named within the existing `test-handoff-schema-*` family), appended to `hooks:selftest`. It (a) discovers skill-local schemas by basename `*handoff*.schema.json` under `.claude/skills/`; (b) asserts bidirectional discovery↔fixture completeness with discovered paths in failure diagnostics — no frozen path inventory; (c) statically asserts the input-only rule and the Lens predicate shape for every discovered schema; (d) validates one canonical direct-mode fixture per skill through the live `validateHandoffSchema` boundary first, then through the local Ajv 2020 schema; (e) mutates each fixture's `inputs` into a representative invalid state and asserts local rejection; (f) keeps a minimal legacy strict-root schema fixture and asserts the canonical fixture fails against it, as the durable pre-fix regression proof. Fixtures must be valid under both the published Core Fields tier and the live hook's required-field set (which differ; see tensions).
4. **Manifest vocabulary.** Define one literal union for manifest input types in `.claude/hooks/types/contracts.ts` (replacing `ManifestEntry.type: string`), including `integer`; `validate-handoff-schema.ts` consumes it instead of a free-standing list. Integer value semantics at both check sites (typeHint check ~line 488 and typed-input branch ~lines 653–658): `typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value)`; reject fractional, infinite, `NaN`, string, boolean. Unknown-type diagnostics name the offending key and the full permitted vocabulary. New `.claude/hooks/tests/test-input-manifest-vocabulary.ts`, appended to `hooks:selftest`: unit cases (`7`, `7.5`, `"7"`, `NaN`, infinity, boolean) plus a blocking live scan of every skill and subroutine manifest through the existing loaders (`frontmatter-utils`, `skill-registry`, `subroutine-registry`) and the exported `validateManifestStructure`. Do not touch `scan-skill-shape.ts`. Leave `dev-cf-workers-deploy/SKILL.md:107` as authored.
5. **Anonymizer preservation boundary.** `dev-anonymize-dom` is normalized to input-only like the others. Preserved behavior: its `inputs` contract and acceptance of a canonical handoff, proven by fixture. Not preserved: rejection of envelope shapes (requiring `$schema`), which this issue intentionally removes at every local boundary.
6. **Documentation and index.** `handoff-schema.md` records the ownership rule and the input-only prohibition; `skill-shape-contract.md` states the same boundary where it delegates handoff definition ownership; both input-manifest references add `integer` with exact semantics and stop presenting the CLI registry query as a validation gate; all three authoring templates (`_template/SKILL.md`, both meta-create-skill kit templates) add `integer`; the reference index updates the three existing schema rows, adds a direct anonymizer-schema row, and adds rows for the two new tests.

## Detailed Checklist

### Workstream A — Contract surfaces
- [ ] Amend `handoff-schema.md`: definition surface owns envelope fields; skill-local schemas validate `inputs` only; prohibition on local envelope declaration/requirement and on closed handoff roots.
- [ ] Amend `skill-shape-contract.md` where it delegates handoff definition ownership to state the same boundary.

### Workstream B — Schema conversion (input-only)
- [ ] Convert `dev-cf-workers-deploy/data/deploy-handoff.schema.json`: root `required` → `["inputs"]`; remove `$schema`/`objective`/`subroutines`/`outputs` from root `properties`; open root; keep `inputs.allOf` action-branch strictness byte-identical.
- [ ] Convert `cast-draft-changelog/data/handoff.schema.json` likewise; keep proof-source union strictness.
- [ ] Convert `dev-lens-connector/data/lens-connector-handoff.schema.json` to the locked discriminator shape: root exposes/requires only `inputs`; `subroutines` only in `allOf[*].if`; `then` constrains only `inputs`; remove root enum/envelope allowlist; prove route-specific input requirements are behaviorally unchanged via fixtures and `verify-connector-fixtures.ts`.
- [ ] Convert `dev-anonymize-dom/schemas/handoff.schema.json`: remove root `$schema` requirement and `outputs` declaration; add fixture proving its `inputs` acceptance decisions are unchanged.
- [ ] Verify each skill's typed `INVALID_HANDOFF` halt still fires on genuinely malformed `inputs`.
- [ ] Update schema-importing regression tests to the new contract (assertions rewritten, not deleted): `dev-cf-workers-deploy/test/deploy-core.test.ts`, `dev-cf-workers-setup/test/setup-core.test.ts`, `cast-draft-changelog` fixtures, `dev-lens-connector` fixture verifier.

### Workstream C — Conformance gate
- [ ] Add `.claude/hooks/tests/test-handoff-schema-conformance.ts` with discovery (`*handoff*.schema.json` under `.claude/skills/`), bidirectional discovery↔fixture completeness, and discovered-path diagnostics; no frozen path list.
- [ ] Static assertions per discovered schema: open root; root `required` exactly `["inputs"]`; root `properties` only `inputs`; no envelope `outputs` definition; no required handoff `$schema`; Lens predicate tree shape.
- [ ] One canonical direct-mode fixture per skill, valid under both the published Core Fields tier and the live `validateHandoffSchema` required set; validate live-hook-first, then local Ajv 2020 compile.
- [ ] One invalid-`inputs` mutation per skill; assert local rejection.
- [ ] Minimal legacy strict-root fixture; assert the canonical fixture fails against it.
- [ ] Append the test to `hooks:selftest` (`package.json`), inheriting `hooks:verify` / `framework:verify`.

### Workstream D — Manifest vocabulary
- [ ] Define the literal manifest-type union (including `integer`) in `.claude/hooks/types/contracts.ts`; retype `ManifestEntry.type`; consume it in `validate-handoff-schema.ts` in place of the free-standing `ALLOWED_TYPES` list.
- [ ] Implement finite-integer presence and value validation at both check sites; keep all existing type behaviors identical.
- [ ] Unknown-type diagnostic includes the offending key and the complete permitted vocabulary.
- [ ] Add `.claude/hooks/tests/test-input-manifest-vocabulary.ts`: unit cases (`7`, `7.5`, `"7"`, `NaN`, infinity, boolean) plus the live scan of all skill and subroutine manifests via existing loaders and `validateManifestStructure`; append to `hooks:selftest`.
- [ ] Confirm the live scan passes with `dev-cf-workers-deploy` unchanged at `type: integer` and no other in-tree manifest fails.
- [ ] Extend `test-validate-handoff-schema-invariants.ts` with integer cases.

### Workstream E — Documentation, index, and verification
- [ ] Add `integer` with exact semantics to `.claude/docs/input-manifests.md` and `.claude/workflow/orchestrator/input-manifest.md`; correct the CLI wording (registry output is inspection; the self-test lane is the authoring gate).
- [ ] Add `integer` to `.claude/skills/_template/SKILL.md` and both meta-create-skill kit templates.
- [ ] Reference index: update the deploy/changelog/Lens schema rows to "validates skill-owned inputs", add a direct anonymizer-schema row, add rows for both new tests.
- [ ] Run: both new tests directly; `bun test .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`; `bun run test:cast-draft-changelog`; `bun run test:lens-connector`; `bun test .claude/skills/dev-anonymize-dom/test`; `bun run hooks:verify`; `bun run framework:verify`.
- [ ] Preserve: orchestrator validator requirements unchanged; `inputs` strictness unchanged; all pre-existing `hooks:selftest` tests green; no consumer configuration touched.

## Acceptance Criteria

- [ ] A handoff valid under the published definition surface is accepted by every skill that declares a skill-local handoff schema.
- [ ] No skill-local handoff schema declares, requires, or rejects any envelope field; root `required`/`properties` reduce to `inputs` across all four, with the Lens discriminator confined to the locked `if`-predicate shape.
- [ ] Skill-owned `inputs` validation remains strict; a genuinely malformed `inputs` payload still halts with the skill's typed halt code.
- [ ] The envelope's permitted field set is defined in exactly one place (the definition surface plus its live hook enforcement); no skill-local schema restates it.
- [ ] The conformance self-test fails on any rejection of a definition-surface-conformant fixture, on any structural input-only violation, and carries the executable legacy strict-root regression proof.
- [ ] A skill manifest declaring an input type outside the vocabulary fails `hooks:selftest` with a diagnostic naming the key and the permitted vocabulary — not at dispatch time; in-framework code cannot express an out-of-vocabulary type without a compile error.
- [ ] A blueprint phase whose skill carries a skill-local handoff schema dispatches through the canonical spawn lane with no hand-editing of any framework-owned file.

## Constraints And Exclusions

- Do not resolve this by relaxing the orchestrator's handoff validator; it enforces the published envelope contract the rest of the framework depends on.
- Do not resolve this per-skill or per-field; permitting one more envelope field in one schema is the patch pattern that produced the current inconsistent state.
- Do not weaken `inputs` validation; the action-branch strictness in the affected schemas is correct and load-bearing.
- Do not treat the previously-working dispatch as evidence the contract held; it predated the strictness by one day and would fail identically today.
- Do not extend `scan-skill-shape.ts` beyond its stated markdown/filesystem contract.
- Consumer-side configuration and credentials are not framework scope and must not appear in the fix.

## Done Means

Every framework skill with a skill-local handoff schema accepts a definition-surface-valid handoff, the input-only ownership rule is enforced structurally and by fixture in `hooks:selftest`, and an out-of-vocabulary manifest input type fails at authoring time — so no blueprint walk can strand again on a contested envelope.

## Grounding Anchors

- `.claude/docs/reference-index.md` — first lookup surface; skill-schema and hooks-tests rows (partial reads scoped to cited rows).
- `.claude/workflow/orchestrator/handoff-schema.md` — the declared handoff definition surface; Core Fields tier and `outputs` contract.
- `.claude/workflow/skill-shape-contract.md` — names `handoff-schema.md` the handoff definition surface; bounds the static scanner's ownership.
- `.claude/hooks/validation/validate-handoff-schema.ts` — `ALLOWED_TYPES`, `validateManifestEntry`, `isPresentValue`, `validateInputsAgainstManifest`, `validateManifestStructure` (exported), outputs XOR requirement.
- `.claude/hooks/types/contracts.ts` — `ManifestEntry.type` currently unconstrained `string`; home of the shared vocabulary union.
- `.claude/hooks/scripts/scan-skill-shape.ts` — header contract: markdown/filesystem shape only; grounds the non-goal.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-handoff.schema.json`, `.claude/skills/cast-draft-changelog/data/handoff.schema.json`, `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json`, `.claude/skills/dev-anonymize-dom/schemas/handoff.schema.json` — all four roots parsed live during the rebuttal rounds.
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` — manifest declaring `type: integer` (line 107).
- `package.json` — `hooks:selftest`, `hooks:verify`, `framework:verify`, `skills:scan` lane wiring; ajv dependency.
- `.claude/docs/input-manifests.md`, `.claude/workflow/orchestrator/input-manifest.md`, `.claude/skills/_template/SKILL.md`, `.claude/skills/meta-create-skill/kit/skill-template.md`, `.claude/skills/meta-create-skill/kit/partitioned-skill-template.md` — the five authoring surfaces duplicating the manifest vocabulary.

## Doc/Code Tensions

- `handoff-schema.md` marks `$schema`, `id`, `mode`, `skill`, `inputs`, `outputs`, and `user_confirmation` as required in every handoff, while `validateHandoffSchema` unconditionally checks `$schema`, `skill`, the output-path contract, and `user_confirmation.proceed` but does not independently require `id`, `mode`, or `inputs` absent a manifest or mode-specific branch. This issue keeps the hook unchanged; conformance fixtures must be valid under both surfaces. Harmonization is a separate issue.
- `skill-shape-contract.md:136` names `handoff-schema.md` the single handoff definition surface, but live skill-local schemas contradict it by forbidding fields it marks required. The doc names one owner; the code permits four with no precedence rule. This is the defect, stated as a tension; the input-only conversion resolves it.
- The definition surface's Core Fields tier is introduced as "required in every handoff." Confirmed false as written for any skill carrying a strict skill-local schema. Resolved by the same conversion.
- The reference index describes skill-local handoff schemas as defining the handoff "accepted by" their skill; in practice the strict schemas define handoffs the framework cannot produce. Index rows are corrected in Workstream E.
- Reference-index coverage is asymmetric: deploy, changelog, and Lens have direct schema rows; anonymizer has only a parent-skill row. Workstream E updates three rows and adds one.
- `.claude/docs/input-manifests.md` presents the CLI registry `manifest` query as a way to test a manifest, but the CLI branch serializes registry data without structural vocabulary validation. Corrected in Workstream E.
- Seed divergence resolved during import: the out-of-vocabulary keyword is `integer` on `build_poll_budget_seconds`, not `enum` on `deploy_action`; live `ALLOWED_TYPES` includes `enum`.
- Vocabulary resolution carried from the seed: this is not a "malformed handoff" — the handoff is well-formed under the published schema and its `inputs` are valid. The precise framing is a contested envelope with no declared owner.

## Addendum Log

- 2026-07-16: Issue imported from portable seed `issues/open/handoff-envelope-ownership.md`; all seed contracts re-verified against live surfaces; manifest-vocabulary example sharpened from `enum` to `integer`.
- 2026-07-16: Planning grill round 1 — operator locked envelope ownership to the definition surface, `integer` admission into `ALLOWED_TYPES`, and single-issue shape; enforcement mechanism left as the consultant fork.
- 2026-07-16: Codex position grounding corrected the brief's claim that the live hook enforces every published Core Field; validator harmonization remains out of scope.
- 2026-07-16: Round-2 rebuttal grounding corrected the reference-index work item from four existing schema rows to three updates plus one new anonymizer-schema row.
- 2026-07-16: Planning synthesis — merged both positions plus two rebuttal rounds into one decision brief: input-only local schemas (no `$ref`), mechanical Lens discriminator rule, hooks-selftest conformance gate with dynamic discovery and legacy regression fixture, shared typed vocabulary in `contracts.ts` with integer semantics, `validateManifestStructure` live scan, five-surface doc sweep plus reference-index corrections. No fork remains; awaiting approval.
