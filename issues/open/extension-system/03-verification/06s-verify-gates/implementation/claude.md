# Position

This is the first independent implementation position for `06s-verify-gates`, written from the approved `planning/plan.md` decision with live-code grounding. `implementation/plan.md` is still an unseeded scaffold, so the inherited contract is the approved planning decision: one extension-aware verifier on the hook-test lane running checks (a)/(b)/(c)/(d), all blocking, reusing the existing subroutine resolver and the existing Phase Contracts coverage engine.

The planning decision is sound and I do not reopen it. The implementation work is mostly settled by it; what the execution phase must still pin down are four host-codebase realities the planning brief left as "confirm during implementation," and one planning default that the live import-direction evidence actually *confirms* rather than overturns. My position resolves those five concretely.

1. Test registration is explicit, not auto-discovery. `hooks:selftest` is a literal `&&` chain of named `test-*.ts` invocations in `package.json`; `test-contracts-verify.ts` is already a member. The new verifier test must be appended to that chain by hand - there is no glob discovery to rely on (`package.json`). This closes the Workstream C open item ("confirm whether the lane auto-discovers or needs explicit registration") with a definite answer: explicit registration required.

2. Check (a) must not re-test what the schema boundary already owns, and the codebase already records the handoff. `validateYamlFrontmatter` enforces structural key-presence of `extension_points[].after_phase` and `extension_points[].extension_ids` but does not recurse into nested `items:` (`.claude/schemas/blueprint.schema.yaml`, lines 95-97). The existing boundary test states the division of labor in-code: "Bad id format, unknown after_phase, duplicate after_phase, and empty extension_ids are 06s framework:verify cases" (`.claude/hooks/tests/test-blueprint-extension-points.ts`, line 139). So check (a) owns exactly: id-pattern on each `extension_ids` item, registry resolution (directory name == manifest `id` == referenced id), `after_phase` existence in the declaring blueprint's `phases[]`, no duplicate `after_phase`, and non-empty `extension_ids` - and must not duplicate the presence checks already proven at the boundary. The planning brief's five sub-checks are correct and land cleanly on top of the existing test with zero overlap.

3. The reuse seam in `contracts-verify.ts` is the section/table primitive layer, and reusing "one parser" forces extension.md onto the blueprint Phase Contracts grammar. The genuinely generic, extractable functions are `findPhaseContractsSection(lines)`, `parseTable(root, filePath, section, heading, expectedHeaders)`, and `makeCoverageFinding` - all operate on any markdown (`.claude/workflow/scripts/contracts-verify.ts`, lines 480-543, 428-438). What is *not* reusable is the blueprint-specific layer above it: `readPhaseInfo` (reads blueprint frontmatter), `discoverBlueprints`, and the row-checks `checkUnknownPhases` / `checkUnclassifiedPhases` / `checkBlockingRows` / `checkDuplicateFailureCodes`, which are keyed to the blueprint's three sub-tables (`### Blocking` / `### Advisory` / `### No Blocking`) and their `produced_by` / `consumed_by` / `blocks_at_target` columns (`.claude/workflow/scripts/contracts-verify.ts`, lines 681-709). The consequence the planning brief implies but does not state outright: for check (c) to run the *same* parser with no second table dialect, `extension.md`'s `## Phase Contracts` section must adopt the blueprint sub-table grammar verbatim. That makes Workstream E a grammar ratification, not just a "machine-read" label - the docs must point authors at the blueprint `## Phase Contracts` discipline as the shared grammar, which `planning/plan.md` already anticipates.

4. The shared engine belongs in `hooks/infrastructure/`, and the import direction is the decisive reason - it confirms the planning default over the fallback. `contracts-verify.ts` lives in `.claude/workflow/scripts/` and already imports downward into `.claude/hooks/infrastructure/` (it pulls `frontmatter-utils`). The new verifier test lives in `.claude/hooks/tests/`. If the engine were exported from `contracts-verify.ts` (the planning fallback), the hook-test would import `hooks/tests -> workflow/scripts`, inverting the established layering. Placing the engine in `.claude/hooks/infrastructure/phase-contracts-coverage.ts` keeps both consumers importing downward: `workflow/scripts -> hooks/infrastructure` (existing direction) and `hooks/tests -> hooks/infrastructure` (existing direction). So the planning *default* (new infra module) is the architecturally correct one and the *fallback* (export-from-`contracts-verify.ts`) should be treated as a last resort because it inverts layering, not merely because it is less tidy.

5. Fixtures need an injectable root because the subroutine resolver is hardcoded to real `.claude`. `resolveSubroutinePath` / `subroutineFileExists` build `.claude/skills/<skill>/subroutines/<id>.md` through `resolveInClaude`, with no root parameter (`.claude/hooks/infrastructure/subroutine-registry.ts`, lines 12-18). To prove check (d) against miniature fixtures without writing fixture skills into production `.claude/skills/`, the registry enumeration and the subroutine-existence check must accept a repo root - which is exactly the convention `contracts-verify.ts` already uses (`discoverBlueprints(repoRoot)`, `parseBlueprintCoverage(blueprintPath, repoRoot)`; `.claude/workflow/scripts/contracts-verify.ts`, lines 462, 616). Follow that convention so the unit-fixture corpus lives under a dedicated fixtures directory, never under production skill or registry paths.

# Recommended Direction

Build in five ordered steps, sequenced so the highest-regression-risk change lands green and isolated before any new check is layered on it.

1. Extract first, prove unchanged (Workstream B). Lift `findPhaseContractsSection`, `parseTable`, `makeCoverageFinding`, and the supporting `NumberedLine` / `MarkdownTable` / `CoverageFinding` types into `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, plus a thin coverage predicate "every phase in this set appears in the parsed Phase Contracts rows." Refactor `contracts-verify.ts` to import them back (same downward direction it already uses for `frontmatter-utils`). Land this as a behavior-preserving refactor with its blueprint findings byte-identical, regression-proven by `test-contracts-verify.ts` before anything else is added (`.claude/workflow/scripts/contracts-verify.ts`).

2. Registry helper (Workstream A). Add `.claude/hooks/infrastructure/extension-registry.ts`: enumerate `.claude/extensions/<id>/` under an injectable root, require `extension.yaml` + `extension.md`, parse the manifest with `js-yaml`, schema-validate it against `.claude/schemas/extension.schema.yaml`, and return structured errors (`extension_id`, `file`, `field`, reason) with no string printing in helper code (`.claude/schemas/extension.schema.yaml`).

3. The four checks + wiring (Workstream C). Add `.claude/hooks/tests/test-extension-verify-gates.ts` running (a)/(b)/(c)/(d) over the fixture corpus and over live enumeration, then append it to the `hooks:selftest` `&&` chain in `package.json`. Check (a) uses the registry helper plus the declaring blueprint's `phases[]`; check (b) is the helper's schema validation; check (c) builds the phase-name set from `extension.yaml phases[]`, reads `extension.md`'s `## Phase Contracts`, and runs the extracted engine, scoping the coverage demand to extension-internal boundaries and excluding the runtime-composed extension-terminal-to-resumed-blueprint seam (`.claude/workflow/orchestrator/extension-composition.md`); check (d) reuses `resolveSubroutinePath` / `subroutineFileExists` for `contributions[].subroutines` against each attaching blueprint's `target_phase` skill and `phases[].subroutines` against that manifest phase's own skill (`.claude/hooks/infrastructure/subroutine-registry.ts`).

4. Fixtures (Workstream D, interleaved with step 3). One well-formed pass corpus plus one mutated fail fixture per check, self-contained and miniature under a dedicated fixtures directory using the browser-pack reference-test convention, with no live `issues/open/` data read by any check or fixture.

5. Docs ratification (Workstream E). Update `.claude/extensions/README.md` (currently line 15: `extension.md    # rationale doc (required)`) and `.claude/docs/extensions.md` (currently line 13: "human rationale for the definition") to describe `extension.md` as carrying a required machine-read `## Phase Contracts` section authored in the blueprint Phase Contracts grammar. The operator already ratified this promotion at planning approval.

# Risks

Severity-ordered.

1. Blueprint coverage regression during extraction (high). The extractable primitives co-depend on private helpers (`normalizePathForReport`, the `NumberedLine` shape) inside `contracts-verify.ts`; a careless lift can silently change blueprint findings. Mitigation: land step 1 alone, diff `bun run contracts:verify` and `bun .claude/hooks/tests/test-contracts-verify.ts` output before/after, and treat byte-identical blueprint findings as a hard gate before step 3 begins (`.claude/workflow/scripts/contracts-verify.ts`).

2. Hidden second table dialect (high). If `extension.md`'s `## Phase Contracts` is authored in any grammar other than the blueprint sub-table grammar, check (c) either needs a second parser (violating the "one parser" non-negotiable) or silently passes everything. Mitigation: ratify the blueprint grammar explicitly in Workstream E and make the pass fixture use that exact grammar so the corpus enforces it (`.claude/workflow/scripts/contracts-verify.ts`).

3. Fixture leakage into production paths (medium). Without an injectable root, proving check (a)/(d) means writing fixture extensions/skills into real `.claude/extensions/` and `.claude/skills/`, which would pollute production enumeration and other tests. Mitigation: thread `repoRoot` through the registry helper and the (d) resolution, following the existing `discoverBlueprints(repoRoot)` convention (`.claude/hooks/infrastructure/subroutine-registry.ts`).

4. Check (a) double-coverage drift (low). If check (a) re-tests `after_phase` / `extension_ids` key-presence, it duplicates the schema boundary and the two can drift. Mitigation: scope check (a) to the five semantic sub-checks the boundary explicitly defers (`.claude/hooks/tests/test-blueprint-extension-points.ts`, line 139).

# Simpler Alternative

The lowest-complexity variant that still satisfies the issue: skip a standalone `extension-registry.ts` module and fold enumeration + schema validation directly into `test-extension-verify-gates.ts`, keeping only `phase-contracts-coverage.ts` as shared infrastructure. This drops one new file. I do not recommend it: check (a) (registry resolution) and check (b) (schema validity) both need the same enumerate-and-validate primitive, and `07s-fixture-extension` plus `08s-meta-create-extension` will both consume registry validation downstream (`planning/plan.md`, Cross-Leaf Dependencies). A reusable helper is justified by real second and third consumers, not hypothetical ones, so the absence-of-primitive test the host-codebase rule requires is met. The genuinely removable complexity is elsewhere: do not build a CLI entry or a `workflow/scripts/verify-extensions.ts` - the hook-test lane is the whole runner.

# Checklist

### Step 1 - Coverage engine extraction (regression-isolated)

- [ ] Create `.claude/hooks/infrastructure/phase-contracts-coverage.ts` exporting `findPhaseContractsSection`, `parseTable`, `makeCoverageFinding`, the `NumberedLine` / `MarkdownTable` / `CoverageFinding` types, and a `phaseCoverageFindings(phaseNames, markdown, sourcePath)` predicate.
- [ ] Refactor `.claude/workflow/scripts/contracts-verify.ts` to import these from the new module (downward direction, matching its existing `frontmatter-utils` import).
- [ ] Run `bun run contracts:verify` and `bun .claude/hooks/tests/test-contracts-verify.ts` before and after; confirm blueprint findings are byte-identical.
- [ ] Extend `test-contracts-verify.ts` so the refactor is regression-pinned.

### Step 2 - Registry helper

- [ ] Create `.claude/hooks/infrastructure/extension-registry.ts` enumerating `.claude/extensions/<id>/` under an injectable repo root; tolerate an empty registry.
- [ ] Require `extension.yaml` + `extension.md`; parse with `js-yaml`; schema-validate against `.claude/schemas/extension.schema.yaml`.
- [ ] Enforce directory name == manifest `id` and id-pattern `^[a-z][a-z0-9-]*$`.
- [ ] Return structured errors (`extension_id`, `file`, `field`, reason); no string printing in helper code.

### Step 3 - Extension verifier test + wiring

- [ ] Create `.claude/hooks/tests/test-extension-verify-gates.ts` running checks (a)/(b)/(c)/(d) over fixtures and live enumeration.
- [ ] Check (a): id-pattern, registry/manifest-id/dir-name agreement, `after_phase` existence in declaring blueprint `phases[]`, no duplicate `after_phase`, non-empty `extension_ids`; no re-test of key presence.
- [ ] Check (b): schema validity via the Workstream A helper.
- [ ] Check (c): phase-name set from `extension.yaml phases[]`, `## Phase Contracts` body from `extension.md`, extracted engine; scope to extension-internal boundaries, exclude the composed seam.
- [ ] Check (d): `contributions[].subroutines` per attaching blueprint `target_phase` skill (per-blueprint loop), `phases[].subroutines` per manifest phase skill, via `resolveSubroutinePath` / `subroutineFileExists`.
- [ ] Findings honor the four-part contract (file, field, extension id; subroutine findings add blueprint, target phase, target skill, resolved missing path).
- [ ] Append `bun .claude/hooks/tests/test-extension-verify-gates.ts` to the `hooks:selftest` chain in `package.json`.

### Step 4 - Fixtures

- [ ] Pass corpus: miniature blueprint + extension all four checks accept, Phase Contracts authored in the blueprint grammar.
- [ ] Fail fixture per check: (a) unresolvable/duplicate/empty-list id, (b) schema-invalid manifest, (c) uncovered extension-internal boundary, (d) missing contribution and phase-level subroutine.
- [ ] Fixtures self-contained under a dedicated fixtures directory; no live `issues/open/` data.

### Step 5 - Docs ratification

- [ ] `.claude/extensions/README.md`: `extension.md` carries a required machine-read `## Phase Contracts` section.
- [ ] `.claude/docs/extensions.md`: same, pointing at the blueprint `## Phase Contracts` grammar as the shared authoring discipline.

### Verification

- [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts`
- [ ] `bun .claude/hooks/tests/test-contracts-verify.ts`
- [ ] `bun run contracts:verify`
- [ ] `bun run framework:verify`

### Preservation

- [ ] `contracts-verify.ts` blueprint coverage output byte-identical pre/post refactor.
- [ ] No advisory mode; every finding blocks.
- [ ] No runtime composition change; no persisted composed sequence.
- [ ] No runtime mutation of skill folders.
- [ ] Runtime-merge checks (duplicate merged `subroutines`, contributed `inputs` collisions) documented as Decision-8 non-goals, not implemented.

## Rebuttal Addendum

Measured against Codex's independent implementation position. We converge on nearly everything that matters: don't execute from the stale `implementation/plan.md` scaffold until synthesis rewrites it; one extension-aware verifier on the existing hook-test lane wired through `hooks:selftest`; the engine lands in `.claude/hooks/infrastructure/phase-contracts-coverage.ts`; the same four-check scope with the schema boundary owning only key-presence (both of us cite `.claude/hooks/tests/test-blueprint-extension-points.ts` line 139 and `.claude/schemas/blueprint.schema.yaml`); check (d) resolving `contributions[].subroutines` against each attaching blueprint target-phase skill and `phases[].subroutines` against the manifest phase's own skill (`.claude/hooks/infrastructure/subroutine-registry.ts`); the composed extension-terminal-to-resumed-blueprint seam excluded from check (c) (`.claude/workflow/orchestrator/extension-composition.md`); a separate structured `extension-registry.ts` helper; docs ratification of `extension.md`; and extraction-first ordering with blueprint coverage preserved. That convergence is real and I do not manufacture disagreement against it.

Two grounded points where I press Codex's position.

1. The extraction boundary is wider in Codex's plan than the live code justifies, and the gap is a real fork. Codex's step 1 moves the full blueprint row-check suite into the shared module - "unknown-phase checks, unclassified/overclassified checks, blocking-row validation, advisory/no-blocking checks, parallel barrier checks ..., duplicate failure-code support." Those checks are not generic: `checkUnknownPhases`, `checkUnclassifiedPhases`, and the blocking-row checks are keyed to the blueprint's three sub-tables (`### Blocking` / `### Advisory` / `### No Blocking`) and the `produced_by` / `consumed_by` / `blocks_at_target` / `blocks_at_kind` columns (`.claude/workflow/scripts/contracts-verify.ts`, lines 681-709). They are only reusable for extensions if `extension.md`'s `## Phase Contracts` commits to that entire blueprint dialect verbatim. That is a heavier authoring burden than check (c) needs - check (c) is a coverage demand ("every extension-internal phase boundary has a row"), not a `produced_by`/`consumed_by` cross-reference among what are typically one or two inserted phases. My narrower seam - `findPhaseContractsSection` + `parseTable` + a phase-coverage predicate (`.claude/workflow/scripts/contracts-verify.ts`, lines 480-543) - is still "one parser, no second dialect" at the table layer while leaving the blueprint's row-contract semantics in `contracts-verify.ts`. It also minimizes the byte-identical-preservation surface, which is the top risk both of us name. The fork for synthesis: extract the minimal parse+coverage seam (my default, lower regression and lighter `extension.md`), or extract the full row-check suite (Codex) and deliberately bind `extension.md` and the `08s-meta-create-extension` generator to the complete blueprint Phase Contracts dialect. I favor the minimal seam unless the operator wants extensions to carry full blueprint-grade contract tables; either way the choice must be made explicitly, not absorbed silently into "extract the coverage engine."

2. Codex's fixture plan has an unresolved tension between temp-tree fixtures and resolver reuse. Codex wants check (d) fixtures "in the test file's temp tree" (step 4) while also reusing `resolveSubroutinePath` / `subroutineFileExists` for check (d) (step 3). Those two cannot both hold as written: `resolveSubroutinePath(skillName, subroutineId)` takes no root parameter and resolves through `resolveInClaude` against the fixed project `.claude` (`.claude/hooks/infrastructure/subroutine-registry.ts`, lines 12-18), so it cannot be pointed at a temp tree. Check (d) over fixtures must therefore pick one of: thread a `repoRoot` through the resolution path (the convention `contracts-verify.ts` already uses via `discoverBlueprints(repoRoot)` / `parseBlueprintCoverage(blueprintPath, repoRoot)`), place check (d)'s fixture skills under the real `.claude/skills/` tree, or construct the fixture subroutine path inline without reusing the hardcoded resolver. This is the same injectable-root point from my independent position, and Codex's "temp tree + resolver reuse" framing leaves it unreconciled. Synthesis should pick the root-parameter path for host-codebase consistency.

Net: Codex's position is sound and our plans are substantially the same. The only decision synthesis must actually make is the extraction-boundary fork in point 1; point 2 is a concrete reconciliation, not a disagreement.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Independent Claude implementation position written from approved `planning/plan.md`; grounded against `package.json` (explicit `hooks:selftest` chain), `blueprint.schema.yaml` + `test-blueprint-extension-points.ts:139` (schema-boundary vs 06s handoff), `contracts-verify.ts` (reuse seam + import direction), `subroutine-registry.ts` (resolver root-hardcoding), and the two docs ratification targets.
- 2026-06-14: Claude rebuttal addendum against Codex's independent implementation position - convergence recorded; pressed the extraction-boundary fork (minimal parse+coverage seam vs full blueprint row-check suite) and the temp-tree-fixtures vs root-less `resolveSubroutinePath` reuse tension.
