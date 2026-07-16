# Position

The planning decision should adopt a **narrow existing-resident compatibility lane**, not a blanket exception for every path that happens to exist and not a new consumer-maintained adoption manifest.

The live validator already has one authoritative pattern table, evaluates traversal before that table, validates agent/category identity while matching structured paths, and hard-blocks only after no definition matches. That is the right place to add a bounded compatibility decision without creating a parallel authorization system. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns`, `decideSpecPath`)

The compatibility lane should authorize an in-place update only when all of these facts are true:

1. The target is an existing regular file beneath the repository's `.spec/` root.
2. The target has the legacy consumer-document shape `.spec/<known-category>/<project>/...` or `.spec/workspaces/<active-workspace>/<known-category>/<project>/...`.
3. `<known-category>` is one of the established skill-output categories, not `orchestrator`, `shared`, `learnings`, `user`, `workspaces`, or an arbitrary new first segment.
4. The legacy branch does not capture current structured buckets such as `deliverables`, `logs`, `qa`, or `context`; those continue through their exact definitions and exact agent checks.
5. A workspace path names the active workspace exactly. An existing file under a different workspace remains blocked.
6. The target passed the existing traversal check before residency is considered.

This shape answers the operator's existing-residents-only decision while preserving the current ownership model: root `.spec/` carries project-level memory and `.spec/workspaces/<name>/` carries workspace runtime state. `.claude/docs/llm-context.md` (`Three Zones`, `State Structure`); `.claude/docs/framework-overview.md` (`Branch 1 — The Three Zones`)

The lane must not be `if (exists) allow`. The current pattern table deliberately rejects unknown categories and wrong workspace layouts; an unrestricted existence exception would bypass those protections for any already-created bad path. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns`, `suggestWorkspacePrefix`, `suggestWorkspaceLayout`, `decideSpecPath`)

The established `user/` path remains the freeform lane for new consumer documents and for existing residents outside the bounded legacy shape. It is already accepted for both the root and active workspace runtime prefixes, but the current BLOCK diagnostic does not list it. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns`, `expectedPatterns`)

I do not recommend a dedicated adoption manifest. No adoption or legacy-path registration primitive exists in the relevant validator directory or configured validation/framework documentation inspected for this pass, so that option would add a new state artifact, parser/schema contract, write authorization, lifecycle guidance, and failure mode solely to decide whether an existing file may be edited. `.claude/hooks/validation/`; `.claude/docs/validation.md`; `.claude/docs/llm-context.md`; `.claude/docs/framework-overview.md`

# Recommended Direction

## 1. Make the lane catalog carry both enforcement and diagnostic metadata

Extend `SpecPatternDef` so every accepted lane definition includes a human-facing path template and a small relevance classification in addition to its matcher, description, and agent extractor. Generate the BLOCK lane list from the same `buildValidSpecPatterns` result used for enforcement. The current diagnostic is separately hardcoded after pattern evaluation, which is why accepted paths such as `user/`, `config.md`, `schema.md`, checksums, resume state, handoffs, and other fixed runtime paths are absent. `.claude/hooks/validation/validate-spec-path.ts` (`SpecPatternDef`, `buildValidSpecPatterns`, `decideSpecPath` fallthrough)

The metadata should be strict and uniform rather than optional:

- `displayPattern`: the operator-readable template.
- `scope`: root, workspace, or both.
- `family`: structured deliverable, log, QA, context, runtime, browser automation, freeform user, or legacy resident.
- `alwaysSuggest`: reserved for the `user/` lane so it remains visible for every unmatched consumer path.

The relevance filter should use normalized path shape, not regex-string introspection:

- Prefer lanes in the same root/workspace scope as the blocked path.
- Prefer the same family when the first meaningful segment identifies one.
- Include fixed corrective destinations that apply to that shape.
- Always include the appropriate `user/` lane.
- Add one sentence explaining that an existing legacy category/project document can be updated in place, while a new unmatched path must be created in a listed structured lane or under `user/`.

This gives one source of truth: a lane cannot become enforceable without also becoming representable in diagnostics and reachability probes.

## 2. Add a bounded resident decision after exact definitions, before generic fallthrough

Keep exact path definitions authoritative. The compatibility decision should run only after the normal definitions fail, so fixed runtime artifacts, schema-bound state, structured deliverables, logs, and known invalid agent/category cases retain their present behavior. The live decision function currently returns immediately for both a valid pattern and an unknown agent matched by a structured pattern. `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath`)

Implement residency as a named single-purpose predicate whose inputs make the contract explicit: normalized path, active workspace, repository `.spec/` root, and filesystem status. It should produce a distinct allowed reason such as `Valid existing legacy consumer document path`, so tests and future diagnostics can distinguish compatibility authorization from a structured lane.

The predicate should:

- Resolve the normalized path beneath the repository root.
- Require an existing regular file.
- Reject traversal before resolution, preserving the current first decision.
- Reject every `.spec/workspaces/<other>/...` path when an active workspace is supplied.
- Accept only a known consumer category followed by a project segment and at least one document segment.
- Exclude the current bucket names and framework-owned roots from compatibility matching.
- Leave missing paths and arbitrary unmatched shapes on the existing hard-block path.

This is intentionally a compatibility tier, not a new general creation convention. The docs should say that plainly.

## 3. Keep Write/Edit and literal Bash decisions in parity

The Bash classifier already delegates every resolved literal mutation destination to `decideSpecPath`, after recognizing redirection, heredoc, `tee`, `cp`, and `mv`. Adding the resident decision at that shared boundary therefore gives literal Bash mutations the same path answer without duplicating the lane rule. `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`decideTarget`, `classifySpecBashMutation`)

The implementation must still close the opaque-interpreter seam only after the resident and diagnostic work is verified. Today, nested-interpreter detection recognizes an interpreter only when its parsed arguments contain an execution flag such as PowerShell `-Command`, Python `-c`, shell `-c`, or Node `--eval`/`-e`; script-file and stdin-fed interpreter forms return false. `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`INTERPRETER_EXECUTION_FLAGS`, `containsNestedInterpreter`)

Closing that seam should be a classifier change with explicit positive and negative fixtures, not a broad `command mentions interpreter + .spec => block` heuristic. It must distinguish an executing interpreter from quoted help text or non-executed argument text, which the current suite intentionally allows. `.claude/hooks/tests/test-write-lane-reachability.ts` (`Bash classifier leaves ordinary and non-mutating mentions unchanged`)

## 4. Turn reachability into a catalog invariant, not another path list

The existing production scan proves that materializable `produces[].output_path_pattern` values pass `decideSpecPath` and that direct log contracts survive both the path and orchestrator-output guards. It does not inventory consumer residents or prove diagnostic coverage. `.claude/hooks/validation/validate-write-lane-reachability.ts` (`checkSkillWriteLanes`, `evaluateLiveWriteLaneProbe`, `scanLiveWriteLaneReachability`)

Extend the same validation surface with lane-catalog invariants:

- Every lane definition has a stable ID, display template, scope/family metadata, and at least one materializable allow probe.
- Every displayable lane's probe is accepted by the matcher that owns it.
- Every documented consumer lane is present in the catalog.
- `user/` is present in the generated root and workspace diagnostics.
- The legacy resident probe allows an existing file but rejects the identical missing path.
- The same existing legacy file is rejected when it is under a non-active workspace.
- Framework runtime paths declared by skill `produces` contracts remain covered by the existing live registry scan.

Keep these assertions in `.claude/hooks/tests/test-write-lane-reachability.ts`, which is already the indexed contract suite and is executed by `hooks:selftest`, then by `hooks:verify` and `framework:verify`. `.claude/docs/reference-index.md` (`Hooks` → `test-write-lane-reachability.ts`); `package.json` (`hooks:selftest`, `hooks:verify`, `framework:verify`)

## 5. Correct the documentation contract in the same change

Update the Write-Lane Enforcement section to define three distinct concepts:

- Structured lanes: valid for creation and updates when the path matches the catalog.
- Existing legacy consumer residents: update-only compatibility, bounded by category and workspace ownership.
- `user/`: freeform sanctioned destination for new consumer-owned material or migration from unsupported legacy shapes.

Also correct the current nested-interpreter statement. The docs presently state that nested interpreters mentioning `.spec/` block, while live classification only recognizes execution-flag forms. `.claude/docs/validation.md` (`Write-Lane Enforcement`); `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`containsNestedInterpreter`)

Update the Hooks rows in the reference index when the live contracts change: `validate-spec-path.ts` will no longer be only an explicit pattern allowlist, the classifier will cover the additional executable interpreter forms, and the reachability validator will own lane-catalog coverage as well as registry declarations. `.claude/docs/reference-index.md` (`Hooks`)

# Risks

1. **High — an overbroad existence exception weakens the exact-path safety boundary.** Mitigation: constrain the compatibility predicate by known consumer category, reserved-root exclusions, current workspace, existing regular-file status, and exact repository containment; prove each rejection independently. The current validator's hard block, traversal block, and unknown-agent decisions are the preservation baseline. `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath`)

2. **High — interpreter closure can create the original dead end if merged first.** Mitigation: order the implementation and commits as catalog/diagnostic → resident lane → parity/reachability verification → interpreter seam closure → full verification. The live classifier currently routes recognized literal destinations through the shared path decision, while its opaque-interpreter branch blocks before target extraction. `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`classifySpecBashMutation`)

3. **Medium — diagnostic metadata can become a second truth source.** Mitigation: colocate mandatory display and relevance fields on each matcher definition and verify that every displayed lane materializes to a path accepted by its owning definition. Do not maintain a separate `expectedPatterns` array. The current separate array is already incomplete. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns`, `expectedPatterns`)

4. **Medium — the legacy predicate can swallow malformed modern paths.** Mitigation: exclude reserved bucket names and run exact definitions plus structured unknown-agent decisions first. Add fixtures for misspelled `deliverables`, wrong category, wrong workspace, missing file, directory target, traversal, and framework-owned roots.

5. **Medium — filesystem-sensitive decisions can make pure contract tests nondeterministic.** Mitigation: isolate residency lookup behind a single boundary and drive it with temporary fixture roots or a typed evaluator in unit tests; do not silently treat read/stat failures as “missing.” The live reachability core already uses typed evaluator injection for deterministic lane decisions. `.claude/hooks/validation/validate-write-lane-reachability.ts` (`WriteLaneEvaluator`, `checkSkillWriteLanes`)

6. **Low — relevance filtering can hide a useful lane.** Mitigation: make the filter additive, always retain `user/`, and test representative root, workspace, runtime, structured, and unknown consumer paths.

# Simpler Alternative

The smallest code change is a migration-only contract: keep every unmatched path blocked, add `user/` to the diagnostic, and tell agents to read an existing legacy document and write its successor under root or workspace `user/`. The lane already exists in both runtime prefixes. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns` user-file definitions)

I do not recommend that as the main decision. It avoids residency logic, but it makes the consumer repository perform a relocation before the document can be updated, leaves the original resident non-writable, and does not meet the issue's stated in-place reachability intent as directly as the bounded compatibility lane. It remains the correct fallback for legacy shapes outside the known category/project contract and for all new freeform consumer documents.

# Checklist

## Contract and decision model

- [ ] Define the compatibility lane as update-only for existing legacy consumer files, not a creation convention.
- [ ] Define the accepted root and workspace legacy shapes precisely.
- [ ] Reuse the established consumer category vocabulary; do not introduce parallel category names.
- [ ] Exclude framework-owned roots and current structured bucket names.
- [ ] State that other-workspace paths, traversal, unknown categories, directories, and missing targets remain blocked.
- [ ] State that `user/` is the creation/migration lane for freeform consumer material.

## Path decision implementation

- [ ] Extend `SpecPatternDef` in `.claude/hooks/validation/validate-spec-path.ts` with mandatory stable ID, display template, scope, and family metadata.
- [ ] Add metadata to every existing root, workspace, runtime, browser-automation, and `user/` definition.
- [ ] Extract diagnostic generation from the live definitions returned by `buildValidSpecPatterns`.
- [ ] Add a single-purpose existing-legacy-resident predicate.
- [ ] Resolve residency beneath the repository root and require an existing regular file.
- [ ] Preserve traversal as the first blocking decision.
- [ ] Preserve exact structured pattern and unknown-agent decisions before compatibility evaluation.
- [ ] Enforce active-workspace equality for workspace residents.
- [ ] Return a distinct allowed reason for the compatibility lane.
- [ ] Leave unmatched missing paths on the hard-block fallthrough.

## Diagnostic behavior

- [ ] Remove the separately maintained `expectedPatterns` arrays.
- [ ] Render root/workspace-relevant patterns from definition metadata.
- [ ] Always render the applicable `user/` lane.
- [ ] Explain existing-resident update-only eligibility.
- [ ] Explain that new unmatched files must use a structured lane or `user/`.
- [ ] Preserve typo, category, and workspace-layout suggestions.
- [ ] Verify diagnostic output for root legacy, active-workspace legacy, wrong-workspace, structured typo, and arbitrary new path cases.

## Bash classifier sequencing

- [ ] Prove literal redirection, heredoc, `tee`, `cp`, and `mv` receive the same resident decision through `decideSpecPath`.
- [ ] Add stdin-fed and script-file interpreter mutation fixtures that currently expose the seam.
- [ ] Close those executable interpreter forms only after resident-lane tests pass.
- [ ] Preserve allowed non-executed interpreter mentions and quoted text.
- [ ] Preserve schema-bound copy/move and unresolved-destination blocks.

## Reachability and regression

- [ ] Extend `.claude/hooks/validation/validate-write-lane-reachability.ts` with lane-catalog completeness checks without duplicating matchers.
- [ ] Add allow probes for every lane definition.
- [ ] Add paired existing/missing legacy-resident probes.
- [ ] Add root/active-workspace/other-workspace resident probes.
- [ ] Assert generated diagnostics contain all relevant probe lanes and always contain `user/`.
- [ ] Keep the live registry scan for declared outputs and direct logs green.
- [ ] Add all contract fixtures to `.claude/hooks/tests/test-write-lane-reachability.ts` rather than creating a parallel suite.

## Documentation and verification

- [ ] Rewrite `.claude/docs/validation.md` Write-Lane Enforcement around structured, existing-resident, and `user/` contracts.
- [ ] Remove the nested-interpreter overclaim only temporarily if code and docs cannot land atomically; final state must have code and prose aligned.
- [ ] Update the three affected Hooks rows in `.claude/docs/reference-index.md` and spot-check them against the final live symbols.
- [ ] Run `bun .claude/hooks/tests/test-write-lane-reachability.ts`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Confirm no legitimate existing category/project document loses its last write lane when the interpreter seam closes.
- [ ] Confirm no new arbitrary unmatched path, wrong workspace, traversal path, unknown category, or framework-owned malformed path becomes writable.

## Rebuttal Addendum

Claude and I agree on the structural parts that should survive synthesis: keep `decideSpecPath` as the shared Write/Edit and literal-Bash chokepoint, derive the diagnostic from the live pattern catalog, reject an advisory allow-through tier, extend the gap-class regression, and close the opaque-interpreter seam last. Literal Bash destinations already call `decideSpecPath`; the opaque-interpreter branch remains a separate classifier decision, so this division matches the live flow. `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`decideTarget`, `classifySpecBashMutation`)

Claude is also right to challenge one premise in my independent position. The repository does have reusable configuration parsing primitives: `.spec/config.md` is mapped to `config.schema.yaml`, and the shared frontmatter utility parses YAML objects for hook consumers. The narrower accurate statement is that no **write-lane registration contract** exists today; a declaration mechanism could reuse the config file and parser rather than inventing a new state file. `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`SCHEMA_MAP`, `validateYamlFrontmatter`); `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `parseYamlObject`); `.claude/schemas/config.schema.yaml`

I do not accept Claude's declaration mechanism as written for three material reasons.

1. **It does not mechanically honor the operator's existing-residents-only lock.** Claude explicitly says the lock would be honored "socially rather than mechanically." A declared missing path or a path newly matching a declared directory glob would therefore become a creation lane unless the decision also requires the target to be an existing regular file. The live `decideSpecPath` is currently lexical: after traversal rejection it matches definitions and otherwise blocks; it performs no residency check. `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath`)
2. **The proposed scalar-list contract is not already covered by the mapped schema machinery.** `config.schema.yaml` defines no `spec_write_lanes` field, and the generic validator only descends arrays when `item_fields` exists and the value is already an array; it does not validate a scalar string-list element contract. A safe declaration lane therefore needs either a schema/validator extension or one explicit typed boundary parser, not merely another memoized regex read patterned after `validation_profile`. `.claude/schemas/config.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`validateFrontmatter` array handling); `.claude/hooks/infrastructure/validation-profile.ts` (`getProfileName`)
3. **Directory globs create avoidable authorization breadth.** Rejecting only bare `.spec/**` catch-alls still leaves a new glob language whose matching, containment, workspace ownership, and future-file behavior all require definition and tests. The issue needs compatibility for existing files, not a general consumer policy language. The present validator's safety comes from exact, reviewable matchers and a final hard block. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns`, `decideSpecPath`)

If synthesis chooses the declarative route despite that added machinery, the smallest safe version is **exact file declarations only**, parsed once through a typed boundary, with authorization requiring both an exact normalized declaration and an existing regular file under the repository `.spec/` root. Missing targets, directories, traversal, other-workspace paths, malformed declarations, and all glob syntax must block. The reachability proof must then use deterministic filesystem/config fixtures or injected evaluators; the current live evaluator materializes static skill-output paths and calls `decideSpecPath`, so Claude's two proposed assertions alone do not prove existing-versus-missing declaration behavior. `.claude/hooks/validation/validate-write-lane-reachability.ts` (`WriteLaneEvaluator`, `evaluateLiveWriteLaneProbe`)

I still prefer the bounded resident compatibility predicate from my independent position. It enforces the operator lock mechanically, gives every file in the agreed legacy category/project shape an immediate in-place update lane without per-file registration, and avoids extending root config into an authorization manifest. Its accepted shape must stay narrow and its existing/missing, active/other-workspace, regular-file/directory, traversal, reserved-root, and malformed-modern-path cases must be fixture-proven. Exact config declarations are the defensible higher-friction alternative when explicit per-file intent is valued above automatic coverage, but Claude's social-only and glob-capable form should not be synthesized.

### Round 2 — Response to Claude's rebuttal

Claude's strongest challenge is valid: **existence is not the same fact as legitimacy**. The live Bash classifier recognizes output redirection plus `tee`, `cp`, and `mv`, but not `touch`; a direct probe of `classifySpecBashMutation('touch .spec/design/project/doc.md', null)` returns ALLOW. A residency predicate would then accept that file on a later Write/Edit attempt if its shape also passed the compatibility predicate. `.claude/hooks/validation/classify-spec-bash-mutation.ts` (`MUTATION_COMMANDS`, `hasRecognizedMutation`, `classifySpecBashMutation`)

Claude overstates what the declaration-plus-existence hybrid fixes, however. `.spec/config.md` is itself writable through the existing config-file lane, and this hook is structural authority rather than caller-identity enforcement. An agent able to run the unclassified `touch` can also add an exact declaration, so the hybrid does not make manufactured residency impossible; it changes an invisible one-step authorization into a two-step action with a durable, reviewable config diff. That is a meaningful steering and auditability improvement, but not an adversarial containment guarantee. `.claude/hooks/validation/validate-spec-path.ts` (`buildValidSpecPatterns` config-file definition); `.claude/docs/validation.md` (`Write-Lane Enforcement`)

Claude's second challenge is factually incorrect. The validator already carries the closed skill-output category vocabulary in `PREFIX_TO_CATEGORY`, mapping skill prefixes to `administration`, `architecture`, `broadcasting`, `design`, `development`, `improvement`, `meta`, `testing`, and `writing`. `loadKnownAgents` derives and returns those category values, despite its misleading agent-oriented name, and the configured quick reference independently lists the corresponding skill-prefix vocabulary. A bounded predicate can reuse `PREFIX_TO_CATEGORY` values without inventing a new category registry. `.claude/hooks/validation/validate-spec-path.ts` (`PREFIX_TO_CATEGORY`, `loadKnownAgents`); `.claude/docs/llm-context.md` (`Skills`)

That existing vocabulary does not automatically cover every historical category, but exclusion is the safe result: an unrecognized legacy shape remains blocked and is steered to `user/` or explicit adoption. The motivating category/project shape is coverable when its first segment is one of the established output categories; arbitrary first segments should not become writable merely because a file exists.

Claude's purity argument also needs correction. `decideSpecPath` is lexically pure only until a structured match extracts a category: it then calls `getKnownAgents`, whose lazy loader reads `orchestrator.md` from disk and memoizes the result. A per-target `stat` would add a more variable filesystem dependency, and a single memoized config read is operationally narrower, but residency would not introduce the validator's first filesystem dependency. The reference index currently calls this validator “Pure,” which diverges from the live lazy-load behavior and is recorded in the planning brief's doc/code tensions. `.claude/hooks/validation/validate-spec-path.ts` (`decideSpecPath`, `getKnownAgents`, `loadKnownAgents`); `.claude/docs/reference-index.md` (`Hooks` → `validate-spec-path.ts`)

Claude is right that a declarative mechanism composes existing surfaces, but “it invents none” is too broad. The config artifact, accepted config write lane, YAML parser, and lazy-loader precedent exist. The write-lane authorization contract does not. `config.schema.yaml` has no declaration field, and the mapped validator does not validate scalar array elements; its array handling is limited to object items described by `item_fields`. A safe implementation still needs one typed declaration boundary shared by config validation and the path decision, plus exact normalization, containment, and residency semantics. Reusing `validation-profile.ts`'s regex scan would preserve neither YAML typing nor fail-closed malformed-declaration behavior. `.claude/schemas/config.schema.yaml`; `.claude/hooks/validation/validate-yaml-frontmatter.ts` (`validateFrontmatter` array handling); `.claude/hooks/infrastructure/frontmatter-utils.ts` (`extractFrontmatter`, `parseYamlObject`); `.claude/hooks/infrastructure/validation-profile.ts` (`getProfileName`)

This round changes my synthesis recommendation. The best-supported mechanism is now **exact declaration plus existing-regular-file residency**, not the automatic category-shaped residency predicate. The declaration supplies an explicit, reviewable adoption fact; the filesystem check mechanically prevents the declaration itself from becoming a creation lane. Keep declarations to exact repo-relative `.spec/` file paths—no globs—and require normalized exact equality, repository containment, active-workspace ownership, and an existing regular file. Missing files, directories, traversal, other-workspace paths, malformed declarations, and every glob token remain blocked. The bounded category predicate remains the lower-machinery alternative, but Claude's auditability challenge exposes that shape plus existence is an inference about legitimacy, while exact adoption records that intent directly.

The synthesis should state the remaining threat-model limit honestly: because both Bash and config writes are agent-reachable, declaration-plus-existence is a steering contract with a durable audit trail, not proof that a determined agent cannot manufacture both facts. Closing the explicitly scoped stdin/script interpreter seam remains last; expanding the classifier into a complete inventory of every file-creation command is a separate breadth decision and should not be smuggled into this mechanism.

## Addendum Log

- 2026-07-16: Scaffold created during portable seed import.
- 2026-07-16: Added Codex's detailed independent planning position recommending a bounded existing-resident compatibility lane, catalog-derived diagnostics, and classifier closure last.
- 2026-07-16: Planning rebuttal round 1 challenged social-only residency and glob declarations, corrected the parsing-primitive premise, and retained the bounded existing-resident recommendation.
- 2026-07-16: Planning rebuttal round 2 answered Claude's rebuttal, corrected its category-vocabulary and purity claims, accepted the auditability concern, and promoted exact declaration-plus-existence for synthesis.
