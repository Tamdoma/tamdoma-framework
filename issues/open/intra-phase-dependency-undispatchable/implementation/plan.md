# Implementation Brief

Seed: `issues/open/intra-phase-dependency-undispatchable.md`

Status: Blocked

Blocked by: `output-directory-preexistence` must establish a legal pre-dispatch contract for the `seo-analysis` `deliverable_dir`; the preceding crawl and framework bootstrap do not create `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`.

Unblocks when: a companion issue makes that directory available through a truthful framework-owned or prior-phase contract without weakening ordinary path verification, reclassifying `deliverable_dir`, or fabricating the directory in this issue's fixtures.

## Contents

- Inherited intent and scope
- Inputs and findings
- Judge synthesis and implementation decisions
- Dependencies and ordered execution
- Regression and quality constraints
- Verification, acceptance, and done criteria
- Grounding and addendum history

## Inherited Intent Snapshot

**Requested change** — Make a blueprint phase able to carry an ordered producer and consumer together when the consumer's required path will be written by a strictly earlier selected subroutine.

**Execution outcome sought** — Resolver drafting and validator admission derive the same provenance proof for `findings_path`, while every ordinary path with no qualifying producer keeps the current blocking existence check and `verified_inputs` requirement.

**Why this implementation matters now** — `technical-seo-audit` phase `seo-analysis` cannot legally encode its real producer-consumer chain. The current alternatives are to abandon blueprint execution or pre-create `findings.json`, which converts a loud missing-artifact failure into a silent empty-result success.

**Constraints and exclusions** — Preserve planning decisions D1-D10. Do not add provenance frontmatter, use output-key identity, relax path security, relax `verified_inputs`, weaken exact blueprint target continuity, change orchestrator write authority, create placeholder artifacts, reclassify `deliverable_dir`, edit any blueprint `phases:` block for this issue, or broaden directory-shaped outputs into provenance authority.

**Complexity posture** — Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger** — Begin only after the `output-directory-preexistence` blocker is resolved and the real `seo-analysis` filesystem state satisfies D8 without fixture fabrication.

## Scope

### Production code

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - Preserve manifest-entry attribution across the selected subroutine order.
  - Extract the existing declared-output candidate walk from `validateSubroutineOutputParity`.
  - Own and export the shared exact-file provenance predicate and attributed selection surface required by planning D3.
  - Thread provenance only into scalar `type: path` value validation.
- `.claude/hooks/infrastructure/handoff-resolver.ts`
  - Derive the full selected-subroutine manifest instead of loading only `selectedSubroutines[0]`.
  - Preserve attribution through active-entry and overlay-map deduplication.
  - Apply the shared predicate to missing overlay paths using a complete draft-plus-overlay substitution snapshot.
  - Reject simultaneous non-empty selected subroutines and a non-null injected manifest.
- `.claude/hooks/types/contracts.ts`
  - No change. `ManifestEntry`, `InputManifest`, and `ResolverSource` remain unchanged.

### Tests

- `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` — scalar provenance predicate and validator matrix.
- `.claude/hooks/tests/test-handoff-resolver.ts` — production selection derivation, resolver reporting, injection conflict, and resolver-then-validator behavior.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — candidate diagnostics, output-parity preservation, blueprint continuity, and the standing shipped-blueprint audit.
- `package.json` — unchanged when the three existing registered suites are extended; edit only if a genuinely new test file becomes necessary.

### Contract documentation

- `.claude/workflow/orchestrator/handoff-schema.md`
- `.claude/workflow/orchestrator/invoke-contract.md`
- `.claude/workflow/orchestrator/handoff-drafting.md`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/docs/reference-index.md`

### Generated registry

- `.claude/hooks/checksums.json` — regenerate after every final hook and hook-test edit.

## Non-Goals

- Making an absent cross-phase path advisory.
- Treating directory containment as proof that a concrete file will be written.
- Allowing same-index or later-index production.
- Extending provenance to `items_type: path` arrays without a separate planning decision.
- Adding a second shared helper module or moving planning D3's shared surface into `subroutine-registry.ts` without a planning amendment.
- Changing `validate-producer-consumer-bindings.ts` semantics.
- Editing `.claude/hooks/pretool/declared-output-window.ts`, `.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/types/contracts.ts`, or any blueprint `phases:` block.
- Solving the distinct output-directory-preexistence contract inside this issue.

## Inputs Reviewed

- `planning/plan.md` — approved decisions D1-D10 and their detailed checklist.
- `implementation/a.md` and `implementation/b.md` — both independent positions and rebuttal rounds 1 and 2.
- `pair.yaml` — fresh provenance check confirming slot B is the Pi implementer before synthesis write.
- `issues/open/unit-execution-mandate-overreach/planning/plan.md` — sibling dispatch-mandate decisions and shared documentation surfaces.
- `issues/open/output-declaration-unrepresentable/planning/plan.md` — sibling artifact-root extraction, output-policy, SEO blueprint, and shared hook surfaces.
- The live grounding surfaces listed under `## Grounding Anchors`.
- `C:/Users/ijura/.pi/agent/skills/consult-issue/advisory-quality-standards.md` — applicable TypeScript and Agent Markdown execution constraints.

## Implementation Findings

### D8 resolves negatively and blocks the real end-to-end criterion

The concrete analysis destination is `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/`. The preceding crawl writes `seo/<site-slug>/crawls/<timestamp>/`, and `ensure-spec-exists.ts` creates only the workspace-level `deliverables` directory. Both selected analysis subroutines require the concrete analysis destination as an ordinary `type: path`, and no strictly earlier selected subroutine produces it. The directory therefore keeps the unchanged missing-path error under D2 and D5.

The real SEO selection is still useful negative evidence: triage's raw `outputs_written: "[deliverable_dir]"` is file-shaped under the existing trailing-slash convention and matches the concrete value, but it belongs to index 1. Leaving the directory absent proves that the implementation does not accidentally weaken `producerIndex < consumerIndex` to `producerIndex <= consumerIndex`.

### The resolver and validator need one proof but retain different responsibilities

The validator already merges all selected manifests and discards ownership. The resolver currently loads only the first selected manifest, so a later-subroutine overlay key bypasses manifest-backed path handling entirely. Both gates must adopt the same attributed selection and predicate in one change. The resolver remains a drafting surface: it may report an intra-phase proof, but it does not author `verified_inputs` or spawn authority.

### Candidate substitution must not depend on entry resolution order

`findings_path` can be proven only after substituting `deliverable_dir` into `"[deliverable_dir]/findings.json"`. Resolver candidates must therefore be collected once from the complete existing-plus-phase-plus-overlay input snapshot before required-entry resolution starts. The validator already receives the complete `h.inputs` map.

### Attribution must survive duplicate keys

The validator evaluates duplicate manifest entries separately. The resolver deduplicates by first occurrence. Provenance is therefore entry-specific in the validator, while resolver deduplication must preserve the earliest declaring index before dropping later duplicates. A per-key exemption set would incorrectly let a producer at index 0 excuse the same key consumed at index 0.

### The scalar path dispatcher is the narrow integration seam

`MANIFEST_VALUE_VALIDATORS` fixes every validator to `(value, input)`. Passing provenance through all eight validators or attaching it to `ManifestEntry` would widen the change. `validateManifestInput` must route scalar `path` entries explicitly to a provenance-aware call while leaving the other seven validators and `validateArrayPathItem` unchanged.

### Existing resolver injection and selection are competing authorities

Four live resolver tests combine a selected subroutine with an injected manifest. Keeping silent injection precedence preserves the exact incomplete-manifest bypass D4 removes. The synthesized rule makes the exported API's legal states explicit: a non-empty selected-subroutine input derives its manifest; manifest injection is legal only with no selected subroutines. A non-null conflict is a specific error, while `manifest: null` follows normal selected derivation.

## Judge Synthesis

Both consultants agree on the mechanical core: preserve input ownership, collect outputs once, apply a strictly-earlier exact-file predicate in both gates, keep array paths outside the exemption, use the complete resolver substitution snapshot, extend the three existing suites, fix the test command forms, and regenerate checksums last.

### Fork I1: May the SEO fixture create the missing analysis directory?

**What this choice means:** A green full-flow fixture can be obtained now only by creating a directory the legal preceding phases do not produce.

**Slot A:** Initially proposed treating the directory as a materialized output root, then withdrew that proposal in round 2 after recognizing that filesystem existence would bypass the best live test of strict ordering.

**Slot B:** Required the real prior-phase filesystem state to remain intact and the full SEO criterion to stay blocked on a companion contract.

**Merged decision:** Do not materialize the directory. Preserve the real negative case, keep the plan blocked, and require `output-directory-preexistence` to establish the truthful prerequisite before this implementation executes. Do not narrow D7's all-shipped-phase property into an error-class-only assertion; that would change an approved planning decision.

### Fork I2: What happens when resolver selection and manifest injection are both supplied?

**What this choice means:** The API can either preserve silent injection precedence or refuse two competing sources of manifest truth.

**Slot A:** Preferred explicit injection precedence in round 2 to avoid disturbing four existing synthetic callers, with production behavior protected by an assertion that supplies no manifest.

**Slot B:** Preferred a discriminated input shape plus a specific runtime error, migrating the four callers instead of preserving an illegal state.

**Merged decision:** Choose the hard-error branch. It makes the production selection authoritative, prevents a caller from recreating the first-manifest bypass, and follows the repository's strict typed-boundary posture. Migrate the four tests to legal shapes rather than add an override flag.

### Placement and reporting resolutions

Both implementation consultants ultimately preferred moving shared helpers into `subroutine-registry.ts`. The live import graph supports their maintainability concern, but approved planning D3 explicitly keeps the attributed selected-manifest resolution in `validate-handoff-schema.ts` and has the resolver import it. Implementation synthesis cannot silently amend that decision. This brief therefore preserves D3 literally, records the dependency edge, and requires typecheck plus focused regression proof. A future planning amendment may change placement; this implementation may not.

Planning D4 requires provenance-explicit resolver reporting while D1 and the preservation checklist keep `.claude/hooks/types/contracts.ts` unchanged. Resolve that internal tension without changing the union: use existing source `skill_manifest`, set a stable `reason: intra_phase_producer`, retain `verification_required: true`, and emit no filesystem `verification_action` for the absent target. Documentation must define that combination as a wiring proof rather than an on-disk proof.

## Implementation Decisions

1. **Preserve the approved ownership boundary.** The attributed selection resolver, candidate collector, and pure predicate live in and are exported from `validate-handoff-schema.ts`; `resolveEffectiveInputManifest` remains a compatibility wrapper for `declared-output-window.ts`. `Basis: D3, D4`.
2. **Use exactly the D2 predicate.** A scalar input is provenance-satisfied only when its attributed consumer is subroutine-owned, the producer index is strictly lower, the declared output shape is `file`, and normalized concrete paths are exactly equal. `outputPathSatisfiesDeclaredPath` is forbidden in this predicate because it grants directory containment. `Basis: D2, D10`.
3. **Keep security and existence precedence.** Path security runs first, `workspace-artifact-root` keeps its existing branch, an existing path passes normally, and only an absent scalar path may use provenance. `Basis: D2, D5`.
4. **Keep verification semantics.** `requiresVerification`, `validateVerifiedInputs`, `enforceEntry`, blueprint exact-selection continuity, and every existing missing-path diagnostic remain unchanged. A provenance-satisfied key still appears in `verified_inputs`. `Basis: D5`.
5. **Make selected resolver input authoritative.** Non-empty `subroutines` derive the attributed selection. A non-null injected manifest with a non-empty selection is illegal and throws a specific error. No selection retains the existing injection seam. `manifest: null` does not override derivation. `Basis: D3, D4`.
6. **Report wiring proof without inventing filesystem proof.** Resolver fields use `source: skill_manifest`, `reason: intra_phase_producer`, and `verification_required: true`, with no verification action for the absent intra-phase target. `Basis: D4, D5`.
7. **Keep the real SEO state honest.** `deliverable_dir` remains a blocking missing path until the companion issue resolves it; `findings_path` must be absent from the error set because index 0 proves it. `Basis: D2, D7, D8`.
8. **Reuse registered suites.** Predicate/validator cases go to verified-inputs, resolver and focused end-to-end cases go to resolver, and candidate/parity plus the catalog audit go to subroutine-contracts. `Basis: D7`.
9. **Apply advisory quality constraints to changed TypeScript and Agent Markdown.** The executor and reviewers measure only changed functions and relationships, do not install optional analyzers, and report unmeasured dimensions honestly. `Basis: D3, D4, D6, D7`.

## Dependencies and Landing Order

### Blocking companion

- `output-directory-preexistence` must be authored, planned, implemented, and verified first.
- Its accepted result must create or expose the analysis output directory through a real framework or prior-phase contract.
- It may not weaken ordinary `type: path` verification, add a provenance directory-containment rule, or rely on a test-only directory.
- After it lands, re-run the real D8 check before beginning W1. If the directory is still absent, this plan remains blocked.

### Sibling issue ordering

When the sibling branches are not already merged, use this integration order:

1. `output-declaration-unrepresentable` — lands the `validateWorkspaceArtifactRoot` extraction and output-policy edits before this issue adds the adjacent provenance branch.
2. `unit-execution-mandate-overreach` — lands its parallel-mandate and shared contract-document edits.
3. `intra-phase-dependency-undispatchable` — rebases on both, re-verifies the final `validatePathInput` order, and regenerates checksums from combined content.

Shared-surface statements:

- `validate-handoff-schema.ts` — output-declaration changes artifact-root/output handling; this issue changes input-manifest attribution and missing scalar path handling. Text may be adjacent; semantics are independent only if provenance stays after the artifact-root branch.
- `handoff-resolver.ts` — output-declaration changes output overlay policy; this issue changes input manifest derivation and input overlay handling. Different functions.
- `technical-seo-audit.md` — output-declaration may add the preflight target; unit-execution changes no blueprint under its D10; this issue reads the analysis phase and makes no blueprint edit.
- `handoff-schema.md` and `skill-shape-contract.md` — all three issues edit distinct contracts in the same files; serialize edits and re-read the combined prose for contradictions.
- `.claude/hooks/checksums.json` — never hand-merge. Regenerate after final combined TypeScript content.

## Ordered Execution Steps

### W0 — Unblock and re-ground

- [ ] Confirm a portable `output-directory-preexistence` issue exists and records the D8 contract, then resolve that issue before touching this implementation. `Basis: D8` `Verify: inspect the companion issue plan and merged diff; neither may pre-create findings.json, reclassify deliverable_dir, or weaken ordinary path verification.`
- [ ] Re-run the real filesystem proof for `.spec/workspaces/seo/deliverables/seo/technical-seo-audit/<site-slug>/` after the legal crawl predecessor. `Basis: D8` `Verify: the resolver-then-validator fixture reaches findings_path provenance with the directory supplied by the companion contract rather than fixture setup.`
- [ ] Rebase on the sibling landing order and re-read each shared function and documentation section. `Basis: D6, D9` `Verify: git --no-pager diff shows no overwritten sibling behavior and the implementation notes record the final commit order.`

### W1 — Shared attributed selection and output candidates

- [ ] Add typed attributed manifest structures in `validate-handoff-schema.ts` that preserve required, optional, variant-required, and `one_of` entries with `{ subroutine, subroutineIndex }`, while retaining a flattened `InputManifest` compatibility view. `Basis: D3` `Verify: bun run hooks:typecheck`.
- [ ] Preserve the existing fallback from a selected subroutine with no input manifest to the parent skill manifest, attributing fallback entries to the selected index that caused the fallback. `Basis: D3` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
- [ ] Keep `resolveEffectiveInputManifest` exported as the existing flattened compatibility wrapper used by `declared-output-window.ts`; export the attributed resolver separately for `handoff-resolver.ts`. `Basis: D3, D5` `Verify: bun run hooks:typecheck`.
- [ ] Extract the existing `validateSubroutineOutputParity` candidate walk into one exported collector returning producer subroutine id, producer index, raw path, substituted path, normalized path, shape, and diagnostics. `Basis: D3` `Verify: bun run hooks:typecheck`.
- [ ] Return malformed-frontmatter, invalid-entry, and unresolved-placeholder diagnostics as data; append them exactly once in the validator parity path. The resolver consumes candidates but emits no validator diagnostic. `Basis: D3, D5` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
- [ ] Implement the pure provenance predicate with strictly-earlier index, file shape, and exact normalized equality. Do not call `outputPathSatisfiesDeclaredPath`. `Basis: D2, D10` `Verify: the W4 predicate matrix fails each condition independently.`

### W2 — Validator integration

- [ ] Resolve attributed selection and collect output candidates once after canonical subroutine validation, using complete `h.inputs` for substitution. `Basis: D2, D3` `Verify: bun run hooks:typecheck`.
- [ ] Keep flattened manifest structure, one-of, and `verified_inputs` validation on existing paths; carry attributed active entries only into value validation. `Basis: D3, D5` `Verify: existing structure and verified-input tests pass unchanged.`
- [ ] Add an explicit scalar `path` branch in `validateManifestInput` and leave the signatures of the other seven value validators unchanged. `Basis: D2, D5` `Verify: git --no-pager diff .claude/hooks/validation/validate-handoff-schema.ts shows no signature change to non-path validators.`
- [ ] Apply path checks in this order: path security; existing `workspace-artifact-root` handling; filesystem existence; absent-path provenance; unchanged missing-path error. `Basis: D2, D5` `Verify: W4 traversal, workspace-root, existing-file, provenance, and missing-file cases pin the order.`
- [ ] Evaluate provenance against each attributed entry's own consumer index. Do not build a per-key exemption set. `Basis: D2` `Verify: a duplicate-key case blocks the index-0 entry and permits the index-1 entry when index 0 produces the path.`
- [ ] Keep `validateArrayPathItem` on unconditional existence validation. `Basis: D2, D5` `Verify: an items_type: path array with a matching earlier producer still receives the existing missing-path error.`
- [ ] Keep `requiresVerification`, `enforceEntry`, blueprint count/index continuity, and the literal `Input path "<key>" references non-existent file: <value>` diagnostic unchanged. `Basis: D5` `Verify: focused literal assertions plus bun run hooks:verify`.

### W3 — Resolver integration

- [ ] Represent resolver input as legal selected and unselected variants: non-empty selection with no non-null injected manifest, or no selection with optional injected manifest. Retain a specific runtime error for untyped callers that provide both authorities. `Basis: D4` `Verify: bun run hooks:typecheck and a focused throw assertion naming the conflicting fields.`
- [ ] Treat `manifest: null` with a non-empty selection as normal selected derivation, not an injection. `Basis: D4` `Verify: a focused draft() case derives the second subroutine's findings_path entry.`
- [ ] Remove `parseCliArgs` loading of `selectedSubroutines[0]`; CLI selection passes subroutines into `draft()` and derives the full attributed result there. `Basis: D4` `Verify: the production-shaped SEO resolver case supplies no manifest and reports findings_path.`
- [ ] Migrate the four existing combined selection/manifest tests to legal shapes. The real subroutine-manifest test omits its redundant manifest; the three phase-identity tests supply real manifest inputs or separate phase identity from manifest injection. `Basis: D4` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-resolver.ts`.
- [ ] Build active required entries and the remaining-overlay lookup from attributed entries, retaining attribution before first-occurrence deduplication and keeping the earliest index. `Basis: D3, D4` `Verify: duplicate-key resolver coverage asserts the retained index.`
- [ ] Collect candidates once before `resolveRequiredEntries` from the complete phase/existing/draft-plus-overlay input snapshot. `Basis: D3, D4` `Verify: a case with deliverable_dir supplied only by overlay proves findings_path without order dependence.`
- [ ] Apply the shared predicate in `resolveOverlayEntry` and `validateRemainingOverlayEntry` after path security and failed filesystem existence. `Basis: D2, D4` `Verify: proven missing paths resolve and unproven missing paths remain AMBIGUOUS/MISSING.`
- [ ] Report a proven missing path as `source: skill_manifest`, `reason: intra_phase_producer`, `verification_required: true`, with no filesystem verification action. `Basis: D4, D5` `Verify: resolver report assertions pin all four properties and .claude/hooks/types/contracts.ts remains unchanged.`
- [ ] Land W2 and W3 together. A commit or reviewable state that merges all selected manifests without the provenance predicate is forbidden. `Basis: D4` `Verify: reverting the predicate makes the focused SEO derivation case fail rather than silently pass.`

### W4 — Focused regression matrix

Extend existing suites; do not add a new test framework.

Validator/predicate cases in `test-handoff-schema-verified-inputs.ts`:

- [ ] Strictly earlier, file-shaped, exact normalized path succeeds for an absent scalar path. `Basis: D2` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-verified-inputs.ts`.
- [ ] No producer, same-index producer, later producer, different path, and directory-shaped producer each fail independently. `Basis: D2` `Verify: same command; each case pins its failed predicate condition.`
- [ ] Duplicate key at consumer indices 0 and 1 with producer index 0 blocks the first and admits the second. `Basis: D2` `Verify: same command.`
- [ ] Unresolved placeholder proves nothing and retains the existing validator diagnostic. `Basis: D5` `Verify: same command plus the subroutine-contract suite for the literal parity diagnostic.`
- [ ] Traversal fails before provenance; omitted `verified_inputs` fails; optional supplied path with no producer fails; partial blueprint selection fails; path arrays receive no provenance. `Basis: D5` `Verify: same command and the subroutine-contract suite.`
- [ ] Existing ordinary and cross-phase path assertions keep their literal error text. `Basis: D5` `Verify: same command.`

Resolver cases in `test-handoff-resolver.ts`:

- [ ] Production selected-subroutine derivation sees required entries from the second selected subroutine without an injected manifest. `Basis: D3, D4` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-resolver.ts`.
- [ ] Non-null injection plus non-empty selection throws; null injection plus selection derives; no-selection injection still works. `Basis: D4` `Verify: same command.`
- [ ] Missing proven overlay path resolves with the provenance report shape; no producer remains ambiguous; complete snapshot substitution works. `Basis: D2, D4` `Verify: same command.`
- [ ] Before the companion fix, the real SEO selection reports findings_path as provenance-satisfied while deliverable_dir retains the unchanged missing-path error. Keep this case as the strict-order negative after unblocking. `Basis: D2, D5, D8` `Verify: same command.`
- [ ] After the companion fix, the real resolver-then-validator SEO path admits both selected subroutines with real prior-phase artifacts and no findings.json. The test supplies no injected manifest and creates neither the analysis directory nor findings.json. `Basis: D2, D4, D8` `Verify: same command.`

Candidate and catalog cases in `test-handoff-schema-subroutine-contracts.ts`:

- [ ] Existing output-parity positives and literal malformed/unresolved diagnostics pass unchanged and are not duplicated. `Basis: D3, D5` `Verify: bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts`.
- [ ] Inventory remains a separate expectation: 13 blueprint files, 216 phases, and 39 multi-subroutine phases across the six named blueprints. `Basis: D7` `Verify: the inventory row fails independently when a blueprint is added.`
- [ ] Reuse `parseBlueprintPhases`; pin the inline-array form by asserting four `client-pitch-presentation` multi-subroutine phases. `Basis: D7` `Verify: same command.`
- [ ] Standing property: every shipped multi-subroutine phase admits a canonical validator-valid handoff with only truthful external prerequisites present and no fabricated consumer artifact. Do not narrow this to provenance-error membership. `Basis: D7, D8` `Verify: the property fails when the provenance branch is reverted and passes only after the companion directory contract is real.`
- [ ] Enumerate attempted proofs from directory-shaped producers and assert the list is empty, naming the empty list in output. `Basis: D2, D7` `Verify: same command.`
- [ ] Do not change `validate-producer-consumer-bindings.ts`. `Basis: D7` `Verify: git --no-pager diff -- .claude/hooks/validation/validate-producer-consumer-bindings.ts is empty.`

### W5 — Contract documentation

- [ ] In `handoff-schema.md`, remove the false warning that an absent ordinary input path is a non-blocking forward reference. Document two blocking-table cases: absent without a qualifying earlier file producer blocks; absent with a derived earlier file producer may remain in `verified_inputs` without pre-creation. `Basis: D5, D6` `Verify: targeted prose read plus bun run contracts:verify`.
- [ ] In `invoke-contract.md` Steps 2-3 and `handoff-drafting.md`, state that resolver drafting and validator admission consume the same attributed selection and proof; ordinary external paths still require disk verification. Record that the resolver is a CLI drafting surface whose report status the orchestrator must honor: `AMBIGUOUS` and `MISSING` stop drafting through orchestrator control rather than acting as a PreToolUse hook denial. `Basis: D4, D6` `Verify: targeted prose read confirms both documents name the shared proof, the orchestrator obligation, and the not-a-hook-denial boundary; bun run contracts:verify`.
- [ ] In `handoff-drafting.md`, define `source: skill_manifest` plus `reason: intra_phase_producer` as provenance resolution, retain `verification_required: true`, forbid a filesystem verification action for that absent target, and preserve the rule that the resolver does not author `verified_inputs`. `Basis: D4, D6` `Verify: targeted prose read plus bun run contracts:verify`.
- [ ] In `skill-shape-contract.md`, state that a trailing slash makes `outputs_written.path` directory-shaped, omission makes it file-shaped, and directory-shaped declarations grant no intra-phase input proof under this contract. `Basis: D2, D6` `Verify: targeted prose read plus bun run contracts:verify`.
- [ ] Re-read the combined sibling edits in `handoff-schema.md` and `skill-shape-contract.md`; remove contradictions without deleting either sibling's settled contract. `Basis: D6, D9` `Verify: bun run contracts:verify`.

### W6 — Advisory quality execution constraints

Apply these to new and modified TypeScript functions only; unchanged pre-existing debt is context unless worsened.

- [ ] Keep cyclomatic complexity at 10 or below per changed function; 11-15 requires written justification and above 15 is reported. `Basis: D3, D4` `Verify: manual decision-point count recorded for every changed function.`
- [ ] Measure Sonar cognitive complexity only if a compatible installed analyzer exists; otherwise record `not measured` rather than substituting intuition. Keep measured values at 15 or below. `Basis: D3, D4` `Verify: Quality Self-Check records the analyzer/command or not-measured basis.`
- [ ] Keep maximum control-flow nesting at 4, function bodies at 50 physical lines, and declared parameters at 3 unless a specific written justification is recorded. `Basis: D3, D4` `Verify: manual changed-function inventory.`
- [ ] Keep changed-line duplicate density below 3%, report every clone family of at least 100 tokens and 10 lines, and do not re-inline a single-source constant. `Basis: D3, D4` `Verify: installed project tooling when available, otherwise a named manual comparison across the two gates.`
- [ ] Add no unused export, file, dependency, dead representable state, single-call-site abstraction without a named future consumer, or information-free comment. `Basis: D3, D4` `Verify: reference search for every new export and review of each new abstraction/comment.`
- [ ] Apply Beck's simple-design rules and an Ousterhout red-flag scan to each changed TypeScript surface; retain zero elegance red flags or record each qualitative-by-kind finding and its smallest remedy. `Basis: D3, D4` `Verify: the Quality Self-Check names the surfaces scanned, records the pass or each red-flag kind, and confirms tests pass, intent is revealed, duplication is absent, and the fewest elements were used.`
- [ ] Record Maintainability Index only when Halstead Volume, complexity, and LOC were actually computed; otherwise record `not measured`. `Basis: D3, D4` `Verify: Quality Self-Check includes inputs or the not-measured basis.`
- [ ] Declare no synthetic timing budget. Record the absence of a timing budget and scan the selected-subroutine loops for repeated parsing or substitution that should be hoisted; candidate collection must occur once per draft/validation. `Basis: D3, D4` `Verify: focused test wall times are recorded and the hot-loop review names the collection sites.`
- [ ] Keep edited Agent Markdown to one H1, unskipped heading levels, stable identifiers and paths, and one authoritative statement per contract. Preserve machine-parsed text and literal diagnostics byte-for-byte unless D6 explicitly changes them. `Basis: D5, D6` `Verify: targeted markdown review and bun run contracts:verify`.

### W7 — Closeout

- [ ] Confirm no diff in `validate-orchestrator-work.ts`, `declared-output-window.ts`, `contracts.ts`, blueprint `phases:` blocks, or the manifest/frontmatter vocabulary. `Basis: D1, D5, D9` `Verify: git --no-pager diff -- <each preserved path>`.
- [ ] Confirm no code compares producer output keys to consumer input keys and no fixture creates findings.json before dispatch. `Basis: D5, D10` `Verify: targeted repository search and diff review.`
- [ ] Add or update `.claude/docs/reference-index.md` rows for every new or materially re-described production, test, and contract surface. `Basis: D6` `Verify: spot-check each edited row against the final live file.`
- [ ] Regenerate checksums after the final TypeScript and test changes. `Basis: D3, D4` `Verify: bun .claude/hooks/scripts/generate-checksums.ts`.
- [ ] Run the complete command set in `## Verification Commands` and retain exact command/result evidence. `Basis: D2-D7` `Verify: every command exits 0.`

## Verification Commands

Run focused commands during implementation:

```bash
bun run hooks:typecheck
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-verified-inputs.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-resolver.ts
bun --preload ./.claude/hooks/tests/harness/spec-sandbox-preload.ts .claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts
```

Run closeout commands after checksum generation:

```bash
bun .claude/hooks/scripts/generate-checksums.ts
bun run hooks:typecheck
bun run hooks:verify
bun run contracts:verify
```

Do not use `bun test <file>` for these suites; the repository contract requires the spec-sandbox preload and its custom harness.

## Acceptance Criteria

1. After `output-directory-preexistence` is resolved, `technical-seo-audit` `seo-analysis` passes the production resolver-then-validator sequence with both declared subroutines, real prior-phase artifacts, a truthfully available analysis directory, and no pre-created `findings.json`.
2. Before and after that companion fix, the real SEO negative proves `findings_path` is provenance-satisfied while an absent `deliverable_dir` is not excused by triage's same-index declaration.
3. A required scalar path produced by a strictly earlier file-shaped declared output in the same phase satisfies value verification while remaining mandatory in `verified_inputs`.
4. No producer, same-index producer, later producer, different concrete path, directory-shaped producer, unresolved placeholder, path traversal, omitted verification key, path array, optional unproven path, or partial blueprint selection gains the exemption.
5. Cross-phase and ordinary absent paths retain the existing blocking text and severity.
6. Resolver CLI and programmatic selected-subroutine drafting derive every selected manifest. Non-null manifest injection plus a non-empty selection is refused; no-selection injection remains legal.
7. Resolver reporting distinguishes an intra-phase wiring proof from filesystem verification without changing `.claude/hooks/types/contracts.ts` or emitting a fake verification action.
8. Every shipped multi-subroutine phase admits a legal handoff with only truthful external prerequisites; the 13/216/39 inventory is asserted separately.
9. `validate-orchestrator-work.ts`, `declared-output-window.ts`, blueprint exact-selection checks, manifest vocabulary, and output-key semantics are unchanged.
10. All focused and full verification commands pass under the repository's sandboxed test invocation.
11. The implementation Quality Self-Check records all applicable advisory dimensions, honest `not measured` entries, and any threshold exceedance without treating advisory findings as automatic blockers.

## Rollout and Cleanup

- Ship validator and resolver behavior atomically; there is no compatibility rollout in which only one gate understands provenance.
- No data migration or artifact backfill is required.
- Do not create cleanup scripts for fabricated files because no placeholder or consumer artifact may be created.
- Keep audit-driven repairs bounded to truthful `outputs_written` or input-key corrections. Any structural blueprint change becomes a separate issue under D9.
- Regenerate checksums only after sibling conflict resolution and final code content.

## Done Means

The plan is unblocked, D1-D10 are implemented without a planning amendment, and both canonical gates derive the same narrow provenance proof. The real SEO phase dispatches from truthful prior state with no fabricated `findings.json`. Every negative boundary remains blocking, every shipped multi-subroutine phase has a legal encoding, documentation matches code, advisory quality evidence is recorded, and all verification commands pass.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured lookup map; targeted workflow, workspace, hook infrastructure, validator, and test-harness rows were consulted and spot-checked.
- `.claude/docs/llm-context.md` — vocabulary for ordered blueprint phases and selected subroutines.
- `.claude/docs/framework-overview.md` — runtime flow from blueprint phase through canonical Agent dispatch and subroutine use.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live validator merge, value dispatch, path existence rule, output candidate walk, and exported compatibility surface.
- `.claude/hooks/infrastructure/handoff-resolver.ts` — live resolver input shape, first-selected-manifest CLI behavior, deduplication, overlay handling, and report construction.
- `.claude/hooks/infrastructure/subroutine-registry.ts` — live manifest/output loaders, substitution, normalization, shape classification, and directory-containment helper.
- `.claude/hooks/types/contracts.ts` — live `ResolverSource`, `ManifestEntry`, and `InputManifest` contract preserved by this plan.
- `.claude/hooks/pretool/declared-output-window.ts` — live caller importing `resolveEffectiveInputManifest`, requiring the compatibility wrapper to remain.
- `.claude/hooks/infrastructure/phase-actor.ts` — live blueprint parser reused by the standing inventory, including array-valued subroutine normalization.
- `.claude/hooks/infrastructure/ensure-spec-exists.ts` — live bootstrap depth; creates the workspace `deliverables` root but not the SEO analysis destination.
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — live phase order, crawl destination, analysis destination, and selected producer-consumer order.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — live index-0 producer and `findings.json` declaration.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — live index-1 consumer, required `deliverable_dir`, and no-trailing-slash declaration.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-crawl.md` and `integrations/seo-spider/shared.ts` — live prior-phase crawl contract and `crawls`/`latest.json` artifact placement.
- `.claude/hooks/tests/test-handoff-schema-verified-inputs.ts` — current verified-input unit surface.
- `.claude/hooks/tests/test-handoff-resolver.ts` — current resolver-then-validator harness and four combined selection/manifest callers.
- `.claude/hooks/tests/test-handoff-schema-subroutine-contracts.ts` — current selected-subroutine parity harness and reusable temporary project root.
- `.claude/workflow/orchestrator/handoff-schema.md` — current false warning row, blocking verification contract, and output authority vocabulary.
- `.claude/workflow/orchestrator/invoke-contract.md` and `.claude/workflow/orchestrator/handoff-drafting.md` — current Step 2 drafting and Step 3 disk-verification split.
- `.claude/workflow/skill-shape-contract.md` — target contract surface for the declared-output trailing-slash convention.
- `package.json` — registered sandboxed hook-suite commands and full verification scripts.
- `issues/open/unit-execution-mandate-overreach/planning/plan.md` — sibling shared-surface and no-blueprint-edit decision.
- `issues/open/output-declaration-unrepresentable/planning/plan.md` — sibling artifact-root extraction, SEO blueprint edit, and shared-surface ordering.

## Doc/Code Tensions

- `handoff-schema.md` describes an absent input path as a non-blocking forward-reference warning, while `validatePathInput` returns a blocking error and contains no warning branch. D6 repairs the documentation.
- `invoke-contract.md` Step 3 requires every ordinary path on disk, while the approved D2 rule permits only a strictly earlier exact-file intra-phase producer to replace that proof. D6 records the narrow exception without weakening external paths.
- `handoff-resolver.ts` `parseCliArgs` loads only `selectedSubroutines[0]`, while the validator merges every selected manifest. D4 makes both stages consume the same selection.
- Planning D3 explicitly places attributed resolution in `validate-handoff-schema.ts`, while both implementation consultants ultimately preferred `subroutine-registry.ts` after inspecting the import graph. This synthesis preserves the approved planning decision and records the dependency edge; no silent placement amendment is made.
- Planning D4 asks for provenance-explicit resolver reporting, while the preservation checklist requires `.claude/hooks/types/contracts.ts` to remain unchanged. Existing `ResolverField.reason` can express `intra_phase_producer` with `source: skill_manifest`, so no union change is required.
- Both analysis subroutines require `deliverable_dir`, but neither the prior crawl nor bootstrap creates the concrete analysis directory. D8 resolves negatively; the plan remains blocked on `output-directory-preexistence`.
- `spider-findings-triage.md` describes `"[deliverable_dir]"` as a directory, but `declaredOutputShape` classifies it as a file because it lacks a trailing slash. D6 documents the convention; D2 still refuses the candidate because it is not strictly earlier.
- `.claude/docs/reference-index.md` correctly describes the resolver as a drafting surface and the validator as the external handoff boundary, but its `subroutine-registry.ts` row does not enumerate all currently exported manifest/output helpers. Index coverage this pass is partial: targeted relevant rows were consulted; unrelated skill and integration sections were omitted.

## Addendum Log

- 2026-08-07 — Scaffolded during portable seed import.
- 2026-08-07 — Implementation synthesis completed from both independent positions and rebuttal rounds 1 and 2. D8 was confirmed negative and the brief marked blocked on `output-directory-preexistence`.
- 2026-08-07 — Frozen fork `implementation-round2-01/I1` preserved. Quoted claims: slot A, `"an output root is a true external prerequisite, a consumer read path is never one"`; slot B, `"It must not pre-create the directory and restate the criterion as passing"`. Consequence: whether a fixture may manufacture the absent analysis directory and claim a positive SEO flow. Disposition: do not materialize it; preserve strict-order negative evidence and block the full criterion until the companion contract lands.
- 2026-08-07 — Frozen fork `implementation-round2-01/I2` preserved. Quoted claims: slot A round 2, `"explicit manifest injection overrides"`; slot B round 2, `"Reject a non-null injected manifest combined with selected subroutines"`. Consequence: whether callers may bypass selected-subroutine derivation through a competing injected manifest. Disposition: hard error with typed legal variants; migrate the four current combined callers.
- 2026-08-07 — Implementation placement disagreement resolved without changing planning D3. The registry placement is not adopted because it requires a planning amendment; the implementation keeps the exported shared surface in `validate-handoff-schema.ts` and verifies the intentional dependency edge.
- 2026-08-07 — Resolver reporting tension resolved without editing `ResolverSource`: `source: skill_manifest`, `reason: intra_phase_producer`, `verification_required: true`, and no filesystem verification action.
- 2026-08-07 — Fidelity repair attempt 1 incorporated the missing Elegance quality constraint and restored D4's requirement that resolver status is orchestrator-honored drafting output rather than a PreToolUse denial. No implementation decision changed.
- 2026-08-07 — Implementation synthesis refreshed after fidelity repair attempt 1. Both audited mismatches are integrated into W5 and W6, the D1-D10 execution join is otherwise unchanged, and the plan remains blocked on `output-directory-preexistence` pending a fresh fidelity audit.
