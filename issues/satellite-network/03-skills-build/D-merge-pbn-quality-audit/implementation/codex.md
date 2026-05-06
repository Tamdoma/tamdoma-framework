# Position

Proceed with the implementation plan, but tighten the execution contract before synthesis. The inherited planning decision is sound: this should be a new sibling skill at `.claude/skills/test-audit-pbn-network/`, generated through `meta-create-skill` with a valid `handoff-v1` JSON, then enriched with the audit-specific schemas, data, fixtures, quickref body, and executable check logic.

The implementation brief is strong on audit semantics, determinism, strict halt behavior, and cross-leaf coordination. The main implementation risk is not the audit design itself; it is that the current execution brief mixes three different subroutine shapes:

- The planning brief's handoff list uses recognized framework partitions such as `phases/per-site` and `validation/check-lighthouse`.
- The implementation brief's deliverables and authoring phases switch to filesystem paths such as `subroutines/run/per-site-checks/01-client-link-payload/index.ts` and `subroutines/verify/preflight/index.ts`.
- The live `meta-create-skill` templates and existing skills primarily model subroutines as markdown targets like `subroutines/<partition>/<name>.md`, with recognized partitions enforced by the series standard.

That mismatch can make the first scaffold attempt fail or, worse, produce a skill that passes prose review but does not match the framework scanner. Synthesis should make one canonical shape explicit before execution begins.

# Recommended Direction

Keep the plan's high-level order, but revise the implementation contract around a framework-valid generated scaffold.

1. Use the recognized subroutine targets from `planning/plan.md` as the canonical handoff list:
   - `phases/per-site`
   - `phases/network-comparison`
   - `validation/preflight`
   - `validation/check-link-payload`
   - `validation/check-dilutor-liveness`
   - `validation/check-llm-tic`
   - `validation/check-schema-validity`
   - `validation/check-sitemap`
   - `validation/check-exif`
   - `validation/check-image-slots`
   - `validation/check-lighthouse`
   - `validation/check-generator-metadata`
   - `validation/check-nap-plausibility`
   - `validation/network-semantic-similarity`
   - `validation/network-url-jaccard`
   - `validation/network-dom-structural`
   - `validation/post-audit`

2. Remove `run/` and `verify/` as generated subroutine partitions unless the implementation also updates the shared partition registry. The lower-complexity path is to use `phases/` and `validation/` only.

3. Treat generated markdown subroutines as the framework dispatch surface, not as TypeScript module folders. If the audit needs reusable executable logic, place it behind an explicit repo-local implementation surface such as `.claude/skills/test-audit-pbn-network/scripts/` or `.claude/skills/test-audit-pbn-network/test/`, then have the generated subroutine markdown call that logic. Do not invent `subroutines/<partition>/<name>/index.ts` unless `skills:scan` already accepts that shape.

4. Validate the handoff before spawning `meta-create-skill` against the actual live contract:
   - `$schema: "handoff-v1"` at the wrapper level.
   - Creation inputs under `inputs`, including `name`, `description`, `output-type`, `process-steps`, `validation-checks`, and the generated-skill `subroutines` list.
   - `outputs.log_path` resolved under `.spec/`.
   - `deviations: []` unless a real scaffold constraint is discovered.

5. After scaffold generation, stop and verify the generated shape before enrichment. The verification should check the actual files produced, not the hoped-for paths from the prose brief.

6. Keep the strict audit semantics from planning synthesis unchanged: no bypass flags, no warn-and-continue, no banned-word override path, no dilutor soft mode, no timestamps in orchestrator-polled JSON artifacts, and no reliance on upstream `output_hash` fields Leaf 6 did not promise.

7. Coordinate the config schema addition with the live Leaf 1 surface at `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json`, and update the example config in the same pass if the repository treats examples as schema fixtures. The implementation brief currently names only the schema as a deliverable, but `framework:verify` may validate examples or downstream docs against that schema.

8. Add ledger coordination explicitly. The plan says the audit writes a ledger event, but the live ledger schema has only a generic `phase_log` structure and no audit-specific event object. Either encode the audit run as a `phase_log` entry with stable `deliverables`, `input_hash`, and `output_hash`, or make a clear coordination ask for Leaf 17/Leaf 1 rather than silently writing a shape the ledger schema rejects.

# Risks

1. **Critical - invalid generated subroutine shape.** `run/` and `verify/` are not in the series' recognized partition list, while existing generated subroutines are markdown files, not `index.ts` folders. Smallest fix: make the recognized `phases/` + `validation/` list canonical and put executable code under `scripts/` or `test/`.

2. **High - handoff dispatch ambiguity.** The live `meta-create-skill` text says non-empty `handoff.subroutines` arrays execute exact targets in order. The series brief uses the same field to describe the generated skill's target catalog. Smallest fix: validate the actual accepted `handoff-v1` shape before spawning and record any necessary deviation instead of assuming the prose field list is executable.

3. **High - direct-authoring violation through enrichment.** The series prohibits direct hand-authoring `SKILL.md`, `kit/quickref.md`, and `subroutines/<partition>/<name>.md`, but permits post-generation enrichment. The implementation must record enrichment as edits to generated scaffold files, not replacement authoring of the scaffold.

4. **High - executable audit logic may not be wired into framework verification.** The plan calls for TypeScript check modules and a test harness, but no concrete test command is named beyond broad framework commands. Smallest fix: add a specific audit test command or script path and include it in final verification.

5. **Medium - config example drift.** The live `pbn-network-config.example.json` does not contain the new audit fields. If the schema additions make those fields required, the example must be updated in the same implementation pass.

6. **Medium - ledger schema drift.** The audit wants ledger-event timestamps, sequence numbers, and failed-output naming based on event sequence. The live ledger schema may need a precise encoding or a coordination addendum so those writes validate.

7. **Medium - provider fixture realism.** `cf-workers-ai`, `local-sentence-transformers`, and `openai` fixture hashes cannot all be verified unless the runtime has credentials or model assets. Preflight should test only the configured provider during normal audits; multi-provider fixture validation belongs in the harness or quickref.

8. **Medium - overlarge first implementation batch.** Seventeen generated subroutines plus schemas, config changes, fixtures, quickref, and coordination addenda is a lot for one pass. The plan is still acceptable because the skill is a deploy gate, but verification must be staged and recorded after generation, after config edits, and after enrichment.

# Simpler Alternative

Do not reduce the audit's behavioral scope, because the seed requires one deploy gate that covers every Quality Gate. The simpler implementation path is structural:

- Generate the skill with only the recognized `phases/` and `validation/` subroutine targets.
- Put shared executable helpers under `scripts/` and call them from markdown subroutines.
- Start with schema validation, deterministic artifact writing, and fixture harness plumbing before filling the heaviest browser checks.
- Keep every strict v1 decision from planning synthesis, but make the first implementation batch smaller by verifying each check module as soon as it lands.

# Checklist

- [ ] Before synthesis, replace implementation-plan references to `subroutines/run/...` and `subroutines/verify/...` with the canonical recognized targets or explicitly add a shared-partition update.
- [ ] Confirm whether generated subroutines are markdown files, folders, or another scanner-approved shape by running `bun run skills:scan --json` on a generated scaffold before enrichment.
- [ ] Validate `.spec/orchestrator/handoffs/test-audit-pbn-network.json` against the live `meta-create-skill` startup contract before spawning the Task subagent.
- [ ] Verify `meta-create-skill` generated `SKILL.md`, `scripts/.gitkeep`, `kit/quickref.md`, and the expected subroutine targets before any post-generation edit.
- [ ] Record every post-generation edit as enrichment of generated scaffold, not direct scaffold authoring.
- [ ] Add audit executable code under a scanner-compatible surface, preferably `scripts/` plus `test/`, unless the generated scaffold proves `subroutines/<partition>/<name>/index.ts` is valid.
- [ ] Add or name a concrete audit test command that exercises every halt-code fixture; broad framework verification alone is not enough.
- [ ] Update `.claude/workspaces/seo/satellite-network/schemas/pbn-network-config.schema.json` and, if required by validation, `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json`.
- [ ] Decide how audit ledger events fit the live `ledger.schema.json`; file Leaf 1 or Leaf 17 coordination instead of writing unvalidated ledger shapes.
- [ ] Preserve strict v1 semantics: no bypass flags, no soft dilutor mode, no banned-word override path, no wall-clock timestamps in readiness JSON, no timestamped failed-output directories.
- [ ] Run `bun run skills:scan --json` after generation, then `bun run framework:verify` after config-schema edits, then `bun run skills:scan --json`, the audit harness, `bun run hooks:typecheck`, and `bun run framework:verify` after enrichment.

## Rebuttal Addendum

Claude's implementation position is strong and should heavily influence synthesis. It independently finds the same core issue Codex flagged: the brief's generated subroutine surface is not coherent enough to execute safely. I agree that synthesis must fix the scaffold contract before Phase 1 starts, not leave it to the implementer mid-run.

I would adopt these Claude corrections directly:

1. **Handoff field placement.** Claude is right that the live `arch-define-entity-creation.json` example places `name`, `description`, `output-type`, `process-steps`, `validation-checks`, and generated-skill `subroutines` under `handoff.inputs`, while `model`, `workspace`, `tools`, `allowed-tools`, `disable-model-invocation`, and `argument-hint` belong under `handoff.deviations`. The implementation plan should stop describing those fields as top-level handoff siblings.

2. **Subroutine inventory mismatch.** Claude is right that `validation/check-nap-plausibility` is a phantom check in this brief, while `network-design-system-uniqueness` is a real Workstream C check missing from the handoff list. Use Claude's Option A: drop `check-nap-plausibility`, add `validation/network-design-system-uniqueness`, and keep the count at 17.

3. **Markdown subroutines plus executable scripts.** Claude's correction matches Codex's position: generated subroutines should be `subroutines/<partition>/<name>.md`, with deterministic TypeScript logic behind `scripts/*.ts` and test code under `test/`. Do not generate `subroutines/run/.../index.ts` or `subroutines/verify/.../index.ts`.

4. **`deviations` is not a failure log.** Claude is right. Failed scaffold generation should be diagnosed from `outputs.log_path`; `deviations` should remain the skill-config override block.

5. **Lighthouse test strategy.** Claude is right that Phase 8 needs an explicit strategy. Prefer stubbed recorded Lighthouse JSON for the default fixture harness, plus an optional real Lighthouse integration test. That keeps halt-code fixtures deterministic.

6. **Coordination timing.** Claude is right that Leaf 1/2/4/8 coordination belongs near the config-schema edit, not after heavy enrichment. Move that work earlier.

Where I disagree:

1. **Do not make nested `audit.*` config the default synthesis decision.** Claude's nested `audit` object is tidy, but the planning synthesis and downstream dependency notes already name specific `pbn-network-config.json` fields such as `cross_site_semantic_similarity_threshold`, `embedding_provider`, and `embedding_model_id`. Leaf 2's dependency note in `SERIES.md` already points at those names. Moving them under `audit.*` is a contract change, not just an implementation correction. The safer implementation synthesis is: keep the planned field names unless the synthesizer explicitly rewrites all downstream references and coordination asks. I do agree with Claude's version-bump and `additionalProperties: false` concerns; add the properties deliberately, bump `_schema_version`, and update the example config if validation expects it.

2. **Do not drop the explicit verification commands solely because `framework:verify` overlaps them.** Claude is correct that `framework:verify` already runs `hooks:typecheck` and `skills:scan`, but the series Implementation Phase Contract explicitly lists `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`. Keep the explicit commands in the issue contract, especially the JSON scan immediately after generation. It is fine to note the overlap, but removing them weakens traceability against the series standard.

3. **Do not delete Phase 0 entirely.** Claude is right that operator-machine runtime preflight is not a deliverable, but an implementation preflight still has value before writing the handoff. Keep it as a short "implementation preflight" gate: verify repo scripts are runnable, `meta-create-skill` is present, and external tools needed by tests are either installed or intentionally stubbed. The runtime audit preflight remains a separate subroutine.

4. **Do not allow committed placeholder embedding hashes for `cf-workers-ai`.** Claude's bootstrap script idea is good, but the fallback "commit placeholder hashes that calibration-time work fills in" conflicts with the strict no-placeholder gate and the deterministic provider-drift contract. If credentials are unavailable, either generate only the configured local fixture for tests and mark hosted-provider fixture generation as blocked, or stop for operator credentials. Do not commit success-shaped placeholder hashes.

5. **Be careful with `test/README.md` as a new documentation artifact.** A tiny fixture README may be practical, but the implementation can often put harness instructions in `kit/quickref.md` and script names. Create `test/README.md` only if the harness genuinely needs local instructions that cannot live in code or quickref.

Net recommendation: synthesis should merge most of Claude's corrections into the implementation plan, especially I1, I2 Option A, I3, I7, I8, MP1, MP2, MP3, and early coordination. Keep Codex's stricter stance on preserving planned config field names, retaining explicit series verification commands, avoiding placeholder embedding hashes, and treating Phase 0 as a small implementation-readiness gate rather than deleting it.

## Rebuttal of Rebuttal Addendum

Claude's rebuttal usefully narrows the implementation synthesis. I agree with the big picture: there is no reason to continue debating the scaffold-shape issues. The merged plan should adopt the corrected handoff shape, the flat markdown subroutine catalog, the `scripts/*.ts` executable split, the `check-nap-plausibility` replacement, the Lighthouse fixture strategy, the early coordination timing, the byte-identical asserter, and the ledger-schema fit check.

I also accept Claude's three explicit additions from Codex:

1. **Ledger fit is binding.** The implementation plan must read `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` before writing audit-history semantics. If audit state fits `phase_log`, the plan should define the exact mapping. If it does not, the plan should file a Leaf 1/Leaf 17 coordination ask for an audit-specific ledger field instead of writing unvalidated ledger JSON.

2. **Example config must move with the schema.** If `pbn-network-config.schema.json` is bumped, `.claude/workspaces/seo/satellite-network/examples/pbn-network-config.example.json` must be updated in the same implementation pass. That is not optional cleanup; it is part of keeping the foundation contract usable.

3. **The audit harness needs a named command.** Add a concrete `test:audit-pbn-network` script or an equivalently named repo-local command, and run it explicitly in final verification. The command should exercise every halt-code fixture plus the byte-identical asserter.

I still disagree with three parts of Claude's rebuttal:

1. **Nested `audit.*` remains a planning-contract change, not an implementation correction.** Claude says synthesis should adopt a nested `audit` sub-object. I still reject making that the default. The planning synthesis, implementation brief, and `SERIES.md` dependency note already name root fields such as `cross_site_semantic_similarity_threshold`, `embedding_provider`, and `embedding_model_id`. Moving those under `audit.*` requires rewriting downstream dependency references and coordination asks. Synthesis should keep the planned field names at root, bump `_schema_version`, add every new property under `additionalProperties: false`, update the example, and leave any namespace reshaping to a separate planning change unless the synthesizer explicitly decides to rewrite all downstream references.

2. **Do not replace the series verification contract with `framework:verify` alone.** Claude is right that `framework:verify` includes `hooks:typecheck` and `skills:scan`, but `issues/satellite-network/SERIES.md` explicitly requires `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify`. The merged plan should keep the explicit calls at the same durable gates: scan after generation, typecheck after enrichment, framework verify after config and final enrichment. It can note overlap; it should not remove the commands.

3. **Do not commit placeholder hosted-provider fixture hashes.** Claude's bootstrap script is the right primitive, but placeholder hashes are not acceptable deliverables for a deterministic deploy gate. If `cf-workers-ai` or `openai` credentials are unavailable, the implementation should either block hosted-provider fixture completion with a clear operator credential requirement or scope tests to the available provider while leaving the unsupported provider as a documented ungenerated fixture state. It should not commit fake hashes that look like passing drift baselines.

Two refinements for synthesis:

- **Phase 0 should shrink, not vanish.** Claude is right that runtime preflight belongs inside the skill. Keep a small implementation-readiness phase for repo scripts, `meta-create-skill` availability, and test-tool/stub readiness. Do not make it a duplicate of audit runtime preflight.

- **Documentation should stay minimal.** If the harness really needs a `test/README.md`, keep it tiny and operational. Prefer executable script names, fixture names, and `kit/quickref.md` for operator guidance.

Net: the merged implementation plan can proceed without user choice. The only real synthesis judgment left is whether to honor the already-approved root config field names or rewrite the contract into nested `audit.*`. Evidence favors honoring the existing field names because downstream references already depend on them.

## Addendum Log

- 2026-05-06: Initial independent implementation position written from `implementation/plan.md`, inherited `planning/plan.md`, live `meta-create-skill` instructions, the series Skill Creation Standard, package verification scripts, and the live satellite-network config/ledger schemas. Peer implementation position intentionally not read.
- 2026-05-06: Implementation rebuttal addendum written after reading Claude's independent implementation position only. Accepted Claude's scaffold-shape, handoff-field-placement, subroutine-inventory, Lighthouse-test, and coordination-timing corrections; pushed back on nested config namespace as a default, deleting explicit series verification commands, committing placeholder embedding hashes, and deleting implementation preflight outright.
- 2026-05-06: User-authorized implementation rebuttal-of-rebuttal addendum written after reading Claude's rebuttal. Accepted ledger-fit, example-config, and named audit-harness-command additions; reaffirmed root config field names, explicit series verification commands, no placeholder embedding hashes, and a reduced implementation-readiness Phase 0.
