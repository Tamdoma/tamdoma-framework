# Position

The planning brief has the right outcome and the operator-locked decisions are internally coherent, but implementation should make one architectural distinction explicit: **producer/consumer binding and write-lane reachability are different contracts**. The former asks whether a declared artifact reaches a typed downstream input; the latter asks whether a producing skill can pass every runtime guard needed to write its own declared output. The current producer/consumer validator contains only manifest and blueprint-routing checks, so extending it with path, actor, Bash, and hook-resolution policy would turn one focused validator into a multi-domain gate. (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`)

I recommend a new validator home at `.claude/hooks/validation/validate-skill-write-lanes.ts`, with its own `.claude/hooks/tests/test-skill-write-lanes.ts` suite and one blocking live-repository assertion in `hooks:selftest`. This follows the existing pattern of a pure checker plus a live scan while keeping the new gate responsible for one question: “Can each structured skill output contract reach a permitted write lane under the configured hooks?” The producer/consumer gate already demonstrates that a live scan in a hook selftest reaches `framework:verify`, because `hooks:verify` includes `hooks:selftest` and `framework:verify` includes `hooks:verify`. (`.claude/hooks/tests/test-producer-consumer-bindings.ts`; `package.json`; `.claude/docs/validation.md`)

The scan should not attempt to discover mandates by treating arbitrary skill prose as a durable schema. The repository already has two structured primitives that cover the contract: `output-type` classifies a skill as `artifact` or `log`, while `produces[].output_path_pattern` declares concrete produced paths. The registry already retains `produces`, but currently discards `output-type`; adding a strict `outputType: 'artifact' | 'log' | null` field to the existing registry contract is the smallest change that makes both declarations available to runtime enforcement and the live scan. (`.claude/schemas/skill.schema.yaml`; `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/types/contracts.ts`)

As part of the bounded activation audit, prose-only mandatory writes should be promoted into existing `produces[].output_path_pattern` declarations, starting with `admin-create-resume-state` for both `orchestrator/resume-state.md` and the workspace `orchestrator/state.md` update. That makes the conformance rule deterministic without inventing a parallel `mandated-writes` schema. The current skill mandates both writes in its process but declares neither under `produces`. (`.claude/skills/admin-create-resume-state/SKILL.md`; `.claude/schemas/skill.schema.yaml`)

For Defect D, the permitted direct log lane should be **contract-bound by the destination path**, not implemented as ambient permission and not presented as caller authentication. The live Write hook receives the Write/Edit path and content but no trustworthy active-skill identity, while the log path already includes category and skill segments. The guard can therefore parse the canonical log owner from the path, resolve that exact registry entry, require `outputType === 'log'`, require its registry category to match the path category, and allow only that canonical log shape. Every unknown skill, category mismatch, `output-type: artifact` skill, malformed path, and non-log skill output remains blocked. (`.claude/hooks/index.ts`; `.claude/hooks/infrastructure/hook-logger.ts`; `.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts`)

That is a structural capability lane, not proof that the current model invocation is the named skill. The repository already uses this distinction explicitly for the Lens Bash write lane, whose validator says it validates structural connector authority rather than caller identity or operator proof. The implementation and documentation should be equally precise here so the conformance gate does not claim an identity guarantee the hook protocol cannot supply. (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`; `.claude/hooks/infrastructure/hook-logger.ts`)

Defect C remains a narrow allowlist repair: add the workspace/root runtime `orchestrator/resume-state.md` pattern beside the existing `state|decisions`, hook-state, and handoff patterns, without widening the rest of `orchestrator/`. The YAML-frontmatter validator already binds that path to `resume-state.schema.yaml`, so the lane repair must preserve the existing validation order and schema check. (`.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`)

The Bash closure needs more care than merely searching command text for `.spec/`. The configured Bash hook currently runs the unified enforcement engine and an Astro scaffolding check; it performs no `.spec/` mutation classification, and its outer pre-enforcement error path allows execution. (`.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)

The safe design is a pure Bash mutation classifier that reuses the existing shell-segment splitter, extracts destination paths for an explicit supported set of deterministic write forms, and sends every extracted `.spec/` destination through the same path decision primitive used by Write/Edit. The first fixture set should cover POSIX redirection/heredoc and `tee`/`cp`/`mv`, plus PowerShell `Set-Content`/`Out-File`/`Copy-Item`/`Move-Item`, because those are the concrete shell-out and copy shapes named by the brief. An attempted `.spec/` mutation whose destination or final content cannot be resolved must block loudly and direct the caller to the canonical Write/Edit lane; ordinary Bash with no `.spec/` mutation remains outside this validator. The existing enforcement engine already exposes a shared shell-segment splitter rather than requiring another compound-command parser. (`.claude/hooks/infrastructure/browser-policy.ts`; `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)

Path parity alone is insufficient for schema-bound targets. For a copy/move from an existing source, the hook can read the source content and run the same frontmatter validator before allowing the command. For a literal write whose final content can be reconstructed exactly, it can validate that content. If the content cannot be known at PreToolUse, a schema-bound `.spec/` target must block rather than create a Bash-only schema bypass. This resolves the brief’s two simultaneous requirements: valid Bash targets receive the same allowlist decision as Write, and every permitted write to a schema-bound path still receives schema validation. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/index.ts`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)

Finally, the fail-closed change should be bounded to enforcement-bearing PreToolUse resolution and classification failures. PostToolUse hooks are observational/progression infrastructure and already contain deliberately fail-open cleanup paths; changing all hooks globally would exceed the stated write-lane problem. For the Write/Edit hook, Bash `.spec/` mutation classifier, Task gate, and Skill gate, missing modules, unresolved configured scripts, or enforcement exceptions must produce a structured BLOCK with the script/rule and original error. The configured command targets should also receive a static resolution selftest so a missing hook file fails `framework:verify` before release. (`.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/pretool/pretool-task.ts`; `.claude/hooks/pretool/pretool-skill.ts`; `.claude/hooks/posttool/posttool-read.ts`)

# Recommended Direction

## 1. Make declarations machine-readable using existing schema

1. Extend the existing registry types with `SkillOutputType = 'artifact' | 'log'` and `outputType: SkillOutputType | null`; parse `output-type` once in `skillInfoFromFrontmatter`, then expose it through `getSkillContract`.
2. Add `produces` entries to `admin-create-resume-state` for the resume-state artifact and workspace-state update, using `[workspace]` placeholders and the existing `output_path_pattern` property.
3. During the activation audit, inspect registered `SKILL.md` files for literal mandatory write instructions and reconcile each real mandate into `produces`; do not make the permanent verifier depend on prose regexes.
4. Treat `output-type: log` as the existing structured declaration that a direct log lane is required; do not add a second log-permission field.

The registry already scans registered `SKILL.md` frontmatter once and is the shared lookup surface used by enforcement consumers, so this adds data to an established contract rather than building another catalog. (`.claude/hooks/infrastructure/skill-registry.ts`; `.claude/schemas/skill.schema.yaml`)

## 2. Repair runtime Write/Edit lanes

1. Add the exact `orchestrator/resume-state\.md` allowlist entry to `buildValidSpecPatterns()` for the existing runtime prefixes.
2. Extract a pure, explicit-workspace path decision core from `validateSpecPath`; keep `validateSpecPath(filePath)` as the active-workspace wrapper used at runtime.
3. Add a canonical log-path parser to `validate-orchestrator-work.ts` that resolves root and workspace layouts to `{ category, skillName }`.
4. Allow the log only when the registry entry exists, its category matches, and `outputType === 'log'`; otherwise retain the current `orchestrator-write` block.
5. Keep deliverable, QA, browser-automation, unknown log, and malformed log paths unchanged.

This reshapes the validator that already owns orchestrator-versus-skill output authority rather than placing runtime log policy inside the new static scanner. (`.claude/hooks/validation/validate-orchestrator-work.ts`)

## 3. Put conformance in a new focused validator

Create `.claude/hooks/validation/validate-skill-write-lanes.ts` with:

- a pure `checkSkillWriteLanes(contracts, laneEvaluator)` function for fixtures;
- deterministic placeholder materialization for `[workspace]`, project/name/slug placeholders, and directory patterns;
- violation codes that distinguish an unmaterializable declaration, a path-allowlist rejection, a missing direct-log contract, and an authority-only dead end;
- a `scanLiveSkillWriteLanes()` function over the live registry and configured hook topology;
- no imports from issue artifacts and no reliance on mutable `.spec/` consumer state.

Create `.claude/hooks/tests/test-skill-write-lanes.ts` with pure red/green fixtures and one live-repository assertion, then add that test to `hooks:selftest`. Keep `test-resume-state-contract.ts` focused on resume freshness/dispatch, adding only the end-to-end resume-specific Write/log/Bash regression cases there if they materially share its fixture; the general scan belongs in the new suite. The current resume suite is explicitly about schema mapping, freshness, compact prompts, and dispatch blocking, while the producer/consumer suite owns a different live scan. (`.claude/hooks/tests/test-resume-state-contract.ts`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`; `.claude/docs/reference-index.md`)

## 4. Close the Bash lane without creating a second policy

1. Add a pure shell mutation classifier used by `pretool-bash-astro-init.ts`; reuse `splitShellSegments` for compound commands.
2. For every deterministic `.spec/` destination, call the same explicit-workspace path core used by Write/Edit.
3. When final content is knowable, run `validateYamlFrontmatter` before allowing a schema-bound destination.
4. Block ambiguous `.spec/` mutation forms with a structured `spec-bash-write-unresolved` diagnostic; do not guess a destination and do not silently allow.
5. Add spawned-hook fixtures for valid resume-state, valid state/log targets, bogus orchestrator targets, traversal, compound-command bypass attempts, schema-invalid copied content, and ordinary non-`.spec/` commands.

## 5. Bound the activation audit and fail-closed work

1. Audit registered skills’ `output-type`, `produces`, and literal mandatory write instructions against the configured Write/Edit/Bash/Task/Skill hook lanes.
2. Repair only trivial allowlist/declaration gaps in this issue; create seed issues for policy or ownership contradictions requiring a new authority model.
3. Add a static settings-to-script resolution test covering every configured command hook path.
4. Change enforcement-bearing PreToolUse parse/module/resolution errors to structured blocks with exact script/rule/error context.
5. Preserve intentionally observational PostToolUse behavior unless the audit finds a separate write-authority dependency; record any such finding rather than broadening this issue automatically.

## 6. Verify and document the contract

1. Prove Defect C red-before/green-after, bogus `orchestrator/` paths still blocked, and resume-state frontmatter still schema-checked.
2. Prove Defect D red-before/green-after for `admin-create-resume-state`, plus negative cases for unknown, category-mismatched, and `output-type: artifact` log owners.
3. Prove the live scan fails for both an allowlist-dead path and a confirmation-only/unobtainable authority lane.
4. Prove Bash valid/invalid parity and schema-bound content enforcement.
5. Run `bun run hooks:typecheck`, the new test directly, `bun run hooks:selftest`, `bun run hooks:verify`, and `bun run framework:verify`.
6. Update `.claude/docs/validation.md` with the new static gate, structural-log-lane semantics, Bash mutation coverage, and fail-closed PreToolUse posture; add consumer update notes to the existing framework-update reporting flow located during implementation.

# Risks

1. **False authority claim.** A path-derived registry check authorizes a structural log lane but does not authenticate the currently executing skill. Calling it actor identity would create a security promise the Write hook input cannot verify. Mitigation: name it structural contract authorization and keep the allowed surface to one canonical log path shape. (`.claude/hooks/infrastructure/hook-logger.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts`)
2. **Incomplete structured inventory.** A live scan over `produces` cannot catch prose-only mandates until they are declared. Mitigation: make declaration reconciliation a blocking migration step for this issue, then make future verification consume only structured contracts. (`.claude/hooks/infrastructure/skill-registry.ts`; `.claude/schemas/skill.schema.yaml`)
3. **Bash parser bypass or false positives.** Shell syntax is wider than a regex list. Mitigation: support explicit deterministic mutation forms, split compound commands with the existing parser, and fail closed only when a command is classified as a `.spec/` mutation but its destination/content cannot be proven. (`.claude/hooks/infrastructure/browser-policy.ts`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)
4. **Schema bypass through Bash.** Reusing only `validateSpecPath` would permit schema-invalid content at valid paths. Mitigation: validate known final content and block schema-bound writes whose content is opaque. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`)
5. **Scope explosion from the activation audit.** Fixing every discovered authority contradiction could turn this issue into a framework-wide refactor. Mitigation: keep only mechanical declaration/allowlist gaps here and seed every non-trivial ownership change separately, as the operator already locked.
6. **Validator duplication.** If the static scanner re-encodes regexes rather than invoking exported lane decisions, runtime and conformance can drift. Mitigation: extract pure decision functions from the live guards and inject them into the scanner fixtures. (`.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts`)
7. **Index drift.** The configured index still provides folder-level validation rows but no per-file entries for the three central Write validators, so future grounding can miss this contract. Mitigation: update the relevant index rows when the new validator and tests land. (`.claude/docs/reference-index.md`; `.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`)

# Simpler Alternative

The simpler acceptable alternative is to place the pure scanner and its fixtures directly in a new `test-skill-write-lanes.ts` without a separate validation module, mirroring how some selftests carry their own live assertion. I do not recommend it: runtime log authorization and Bash parity still need reusable pure lane decisions, and embedding the scan in a test file would make that contract harder to import and easier to duplicate.

Extending `validate-producer-consumer-bindings.ts` is superficially fewer files but is not simpler in net complexity. It would combine downstream routing, path materialization, direct-log contracts, Bash parsing, and authority reachability in one module whose current types and violation codes are exclusively producer/consumer concepts. (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`)

# Checklist

- [ ] Add strict `outputType` to the existing registry and shared skill contract types.
- [ ] Declare `admin-create-resume-state` mandatory state/resume writes through existing `produces[].output_path_pattern` entries.
- [ ] Add the exact resume-state allowlist entry and preserve schema validation.
- [ ] Implement contract-bound canonical log-path authorization in `validate-orchestrator-work.ts`.
- [ ] Add `.claude/hooks/validation/validate-skill-write-lanes.ts` with pure checking and live scanning.
- [ ] Add `.claude/hooks/tests/test-skill-write-lanes.ts` and wire it into `hooks:selftest`.
- [ ] Reuse live path/authority decision functions rather than copying regex policy into the scanner.
- [ ] Add deterministic Bash `.spec/` mutation classification with path and applicable content validation.
- [ ] Block unresolved `.spec/` mutation targets/content with structured diagnostics while leaving unrelated Bash unaffected.
- [ ] Add a configured-hook script resolution selftest and fail-closed enforcement diagnostics.
- [ ] Complete the bounded skill mandate audit; fix trivial gaps and seed non-trivial authority changes.
- [ ] Cover Defect C, Defect D, bogus paths, category/skill mismatches, artifact-vs-log contracts, Bash parity, schema bypass, and unobtainable authority in fixtures.
- [ ] Update validation doctrine, reference-index rows, and the consumer update-notes surface identified in the framework-update flow.
- [ ] Run the direct suites plus `hooks:typecheck`, `hooks:selftest`, `hooks:verify`, and `framework:verify`.

## Rebuttal Addendum

Claude and I agree on the central architecture: use a new sibling validator rather than extending the producer/consumer binding gate; extend the existing skill registry with `output-type`; make Defect C an exact allowlist repair; authorize direct logs statelessly from their canonical path plus registry contract; extend the already-wired Bash hook; and pair internal fail-closed behavior with a settings-to-script resolution selftest. I would accept Claude's filename, `validate-write-lane-reachability.ts`, over my `validate-skill-write-lanes.ts` because it names the actual predicate more precisely. The existing validation directory and producer/consumer live-scan pattern support that placement. (`.claude/hooks/validation/validate-producer-consumer-bindings.ts`; `.claude/hooks/tests/test-producer-consumer-bindings.ts`; `.claude/docs/validation.md`)

The first material correction is to Claude's proposed W3 simplification. A permanent systemic scan must not derive "the resume-state artifact path for `admin-create-resume-state`" as a hardcoded exception. That would prove only this incident while leaving the next prose-only mandate invisible—the same class of blind spot the issue is meant to eliminate. The repository already has the structured field needed for artifact destinations, `produces[].output_path_pattern`, and the registry already preserves `produces`; `admin-create-resume-state` is the incomplete declaration because its Steps 3 and 4 mandate two state writes while its frontmatter declares neither. The smallest durable repair is to add those two `produces` entries during the bounded audit and make the live scan consume `output-type` for the log class plus `produces` for concrete artifact paths. Verification should include a synthetic undeclared mandate fixture or declaration-inventory assertion so removing either resume/state declaration turns the new suite red. (`.claude/schemas/skill.schema.yaml`; `.claude/hooks/types/contracts.ts`; `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/skills/admin-create-resume-state/SKILL.md`)

The second correction is a small but important tightening of W2. Looking up only the extracted skill segment is insufficient when the canonical workspace log shape carries both category and skill. The live registry stores both values, and the path validator already captures the category segment. The structural lane should require an exact registry skill, `outputType === 'log'`, and registry-category equality with the path category; otherwise a sanctioned skill name can be placed beneath a different category while still passing a name-only lookup. This remains structural authorization, not caller authentication, matching the repository's explicit distinction for the Lens Bash lane. Fixtures should cover valid owner, unknown skill, category mismatch, malformed path, and `output-type: artifact`. (`.claude/hooks/validation/validate-spec-path.ts`; `.claude/hooks/validation/validate-orchestrator-work.ts`; `.claude/hooks/infrastructure/skill-registry.ts`; `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`)

The third correction concerns W4's stated acceptance of documented shell-extraction false negatives. The operator locked Bash `.spec/` coverage into this issue, and the live Bash entrypoint currently has both a pre-input fail-open path and an outer pre-enforcement fail-open catch. Merely documenting that variable-built or otherwise opaque `.spec/` writes bypass enforcement would not meet the brief. The implementable boundary is: reuse `splitShellSegments`; recognize an explicit deterministic set of mutation forms; route every resolved destination through the same path decision as Write/Edit; validate reconstructed or source-file content for schema-bound destinations; and block a command that is recognizably attempting a `.spec/` mutation when its final destination or required content cannot be proven. Ordinary Bash and non-mutating `.spec/` mentions remain unaffected. Fixtures must include supported redirection/heredoc/tee/copy/move forms, compound commands, bogus paths, schema-invalid copied content, an opaque classified mutation that blocks, and unrelated Bash that allows. (`.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/hooks/infrastructure/browser-policy.ts`; `.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/index.ts`)

Claude's W5 clarification should be adopted: hook code cannot control a command that the host never starts. The framework-owned guarantee is therefore two-part—configured hook targets are statically resolved in `hooks:selftest`, and enforcement-bearing PreToolUse parse/module/classification failures block with structured context once their command starts. That scope should not be broadened to observational PostToolUse behavior. The live script chain confirms that a new selftest reaches both `hooks:verify` and `framework:verify`. (`.claude/settings.json`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `package.json`)

With those corrections, no user decision remains between the two positions. The synthesis can select Claude's clearer validator filename, Codex's structured `produces` migration and category-bound log check, the shared fail-closed Bash/content rules, and Claude's precise statement of the host-owned command-resolution boundary.

### Round 2 - Response to Claude's rebuttal

Claude's round-2 distinction between **recognized but unresolved** mutations and **unrecognizable** mutations is correct. `splitShellSegments()` only partitions the literal command; it does not evaluate variable expansion, command substitution, generated scripts, or interpreter behavior. The implementation must block every recognized `.spec/` mutation whose destination or required content is unresolved, while `validation.md` must separately record that a statically invisible mutation cannot be given Write/Edit-equivalent enforcement by this PreToolUse classifier. That doctrine note describes the remaining boundary; it is not an allow rule or a substitute for the fail-closed classifier. (`.claude/hooks/infrastructure/browser-policy.ts`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`; `.claude/docs/validation.md`)

I concede Claude's PowerShell scope objection. The relevant live hook surfaces contain a shared command segmenter and focused Bash enforcement rules, but no native PowerShell cmdlet parser; adding one for `Set-Content`, `Out-File`, `Copy-Item`, and `Move-Item` would create a second command grammar for no requirement unique to this issue. The first supported mutation set should stay redirection/heredoc, `tee`, `cp`, and `mv`. A nested `powershell`/`pwsh -Command` invocation that contains a literal `.spec/` reference should be treated as an opaque `.spec/` operation and blocked with `spec-bash-write-unresolved`; a nested interpreter invocation with no `.spec/` reference remains unrelated. This accepts conservative blocking of nested-interpreter `.spec/` reads rather than claiming the hook can safely distinguish their final behavior without parsing that language. (`.claude/hooks/infrastructure/browser-policy.ts`; `.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts`; `.claude/hooks/pretool/pretool-bash-astro-init.ts`)

I also concede Claude's copy/move TOCTOU objection. `validateYamlFrontmatter(filePath, content)` validates a supplied content string, and the Write/Edit hook obtains that string before the tool executes; reading a separate `cp`/`mv` source during PreToolUse cannot bind the validated bytes to the later shell operation. Therefore `cp` and `mv` may pass the shared path decision for non-schema-bound `.spec/` destinations, but schema-bound copy/move destinations must block and direct the caller to canonical Write/Edit. Literal writes whose final content is reconstructable may still run the same frontmatter validator before execution. Fixtures should prove all three cases instead of treating a pre-read source as equivalent to Write content. (`.claude/hooks/validation/validate-yaml-frontmatter.ts`; `.claude/hooks/index.ts`)

Claude's verification that consumer-less `produces` entries are inert in the existing binding scan is also confirmed: `producerBindingsFromRegistry()` filters to entries with at least one consumer. One implementation refinement follows. Because `skill.schema.yaml` currently describes `produces` as downstream dependency metadata and describes `key` as a downstream `handoff.inputs` name, adopting consumer-less entries as mandated self-write declarations requires updating those schema descriptions as well as `validation.md`; otherwise the machine-valid contract and its owning vocabulary would disagree. This is a documentation correction inside the existing field, not a new schema primitive or a change to producer-consumer binding behavior. (`.claude/schemas/skill.schema.yaml`; `.claude/hooks/validation/validate-producer-consumer-bindings.ts`; `.claude/docs/validation.md`)

Round 2 closes the remaining implementation calls without an operator fork: use `validate-write-lane-reachability.ts`; use structured `produces` plus category-bound log authorization; support the bounded POSIX-style mutation set; block nested-interpreter `.spec/` operations and schema-bound copy/move targets; record the inherently unrecognizable-command residue honestly; and keep the issue at `P-synth` for the judge pass.

## Addendum Log

- 2026-07-15: Scaffold created at issue import.
- 2026-07-15: Added Codex's independent planning position; selected a dedicated skill-write-lane validator/test home, existing structured output declarations, contract-bound log authorization, and shared Write/Bash path decisions.
- 2026-07-15: Added Codex planning rebuttal round 1; accepted the sibling reachability-validator home and command-resolution boundary, while requiring structured `produces` declarations, category-bound log authorization, and fail-closed handling for opaque classified Bash mutations.
- 2026-07-15: Added operator-requested Codex planning rebuttal round 2; accepted the static-classifier residue, narrowed PowerShell handling to opaque nested-interpreter blocking, blocked schema-bound copy/move targets, and required schema vocabulary to cover consumer-less mandate declarations.
