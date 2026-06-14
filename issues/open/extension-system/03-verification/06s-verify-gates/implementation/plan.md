# Implementation Brief

Status: Synthesized. Awaiting operator approval to execute (`I-ready`).

Parent seed: `issues/open/extension-system.md`
Series: `issues/open/extension-system/`
Phase: `03-verification`
Issue root: `issues/open/extension-system/03-verification/06s-verify-gates/`

## Inherited Intent Snapshot

- **Requested change:** Implement the four blocking `framework:verify` checks - (a) attach-point id resolution, (b) extension schema validity, (c) Phase Contracts coverage for extension phases, (d) downstream subroutine existence - as one extension-aware verifier on the existing hook-test lane.
- **Execution outcome sought:** Broken extension wiring fails at verify time with a named finding (offending file, field, extension id), never mid-client-project. Each of the four failure modes is individually fixture-proven green and red.
- **Why this implementation matters now:** The contracts and runtime waves created surfaces that can silently rot (a renamed phase orphans an attach declaration; a refactored skill orphans a contributed subroutine). Until this leaf lands, the mechanism is unguarded and `07s-fixture-extension` cannot run its green/red proof.
- **Constraints and exclusions:** Blocking from day one per operator-locked decision 8 - no advisory mode, no grace period. No runtime hook or composition changes beyond what the checks need. Fixtures are dedicated, miniature, self-contained; live `issues/open/` data is never consumed as fixture input.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The single non-negotiable: one Phase Contracts table parser, not a second dialect.
- **Execution trigger:** Operator approval of this implementation synthesis (advance to `I-ready`).

## Implementation Scope

One extension-aware verifier that runs all four blocking checks, reached by `bun run framework:verify` through the existing `hooks:verify -> hooks:selftest` lane (the same lane the browser-pack reference checks already use). Check (c) reuses a Phase Contracts coverage engine extracted from `contracts-verify.ts`; it is never re-implemented. Concretely the change spans:

- A new extension-registry infrastructure helper that enumerates and schema-validates registry definitions under an injectable root, returning structured errors.
- A new shared Phase Contracts coverage engine extracted from `contracts-verify.ts`, with `contracts-verify.ts` refactored to consume it and its blueprint output byte-identical.
- A small enabling change to the subroutine resolver so check (d) can resolve fixture subroutines under a fixture root without writing into production skill folders.
- A new hook-test verifier hosting checks (a)/(b)/(c)/(d) over a fixture corpus and over live enumeration, registered into the explicit `hooks:selftest` chain.
- A self-contained miniature fixture corpus: one pass corpus plus one mutated fail fixture per check.
- A one-change docs ratification promoting `extension.md`'s `## Phase Contracts` from rationale-only to a machine-read contract surface.
- Regression coverage of the coverage-engine extraction in the existing `contracts-verify.ts` test, in the same change.

## Non-Goals

- No advisory mode and no grace period anywhere; every finding blocks.
- No second markdown-table dialect for `## Phase Contracts`; check (c) shares one parser.
- No new top-level `workflow/scripts` verify entry and no standalone CLI; the hook-test lane is the whole runner.
- No runtime composition-semantics change and no persisted composed-sequence state.
- No runtime mutation of skill folders.
- Runtime-merge checks the composition runbook lists - duplicate final `subroutines` after contribution merge, contributed `inputs` key collisions - are Decision-8 non-goals enforced at handoff drafting, not implemented as static manifest checks here.
- No re-test of `extension_points[]` key-presence that the blueprint schema boundary already owns; check (a) only encodes the semantic sub-checks the schema explicitly delegates to `framework:verify`.

## Deliverables

1. `.claude/hooks/infrastructure/phase-contracts-coverage.ts` (new) - the extracted coverage engine.
2. `.claude/workflow/scripts/contracts-verify.ts` (modify) - consume the engine; blueprint coverage output byte-identical.
3. `.claude/hooks/tests/test-contracts-verify.ts` (modify) - regression-pin the extraction in the same change.
4. `.claude/hooks/infrastructure/extension-registry.ts` (new) - registry enumeration, manifest/doc presence, YAML parse, schema validation, id/directory agreement, structured errors, injectable root.
5. `.claude/hooks/infrastructure/subroutine-registry.ts` (modify) - add an optional resolution-root parameter to `resolveSubroutinePath` / `subroutineFileExists`, defaulting to the live `.claude` tree so every existing caller is unchanged.
6. `.claude/hooks/tests/test-extension-verify-gates.ts` (new) - the four-check verifier over fixtures and live enumeration.
7. `package.json` (modify) - append the new test to the explicit `hooks:selftest` `&&` chain.
8. Fixture corpus under a dedicated fixtures directory (new) - one pass corpus plus one fail fixture per check.
9. `.claude/extensions/README.md` and `.claude/docs/extensions.md` (modify) - ratify `extension.md` `## Phase Contracts` as a required machine-read surface.

## Complexity Posture

Lowest net complexity that satisfies the four-check contract. Extract only the seam check (c) genuinely needs (parse + phase-coverage), leaving blueprint-dialect row semantics where they live. Add new files only where a real second/third consumer justifies them (the registry helper is consumed by checks (a) and (b) now and by `07s`/`08s` downstream). One parser, one table grammar.

## Settled Decision

Both consultants converged through their rebuttal rounds. The shape is settled and only one boundary question was a real fork.

**Agreed across both positions (no fork):**

- One extension-aware verifier on the hook-test lane hosting all four checks; no standalone `workflow/scripts` entry.
- The coverage engine lands in `.claude/hooks/infrastructure/phase-contracts-coverage.ts` - shared infrastructure - because both `contracts-verify.ts` and the new hook-test already import downward into `hooks/infrastructure`. Exporting the engine from `contracts-verify.ts` would force `hooks/tests -> workflow/scripts`, inverting the established layering, and is therefore an emergency escape hatch only, not the plan.
- `hooks:selftest` is a literal `&&` chain of named `test-*.ts` invocations, not glob auto-discovery; the new test is registered by hand. (This closes the planning Workstream-C open item with a definite answer: explicit registration required.)
- Check (a) owns exactly the five semantic sub-checks the blueprint schema delegates - id-pattern, registry/manifest-id/directory-name agreement, `after_phase` existence in the declaring blueprint, no duplicate `after_phase`, non-empty `extension_ids` - and does not re-test the key-presence the schema boundary already proves.
- Check (d) resolves `contributions[].subroutines` against each attaching blueprint's `target_phase` skill (a per-blueprint loop) and `phases[].subroutines` against that manifest phase's own skill.
- Check (c) excludes the runtime-composed extension-terminal-to-resumed-blueprint seam, which no authored document owns.
- Fixture-root injection is required so checks (a)/(b)/(d) prove against miniature fixtures without polluting production `.claude/extensions/` or `.claude/skills/`.
- `extension.md` is promoted to a machine-read contract surface, ratified by a one-line docs update in the same change.
- Extraction lands first and isolated, with byte-identical blueprint coverage as a hard gate before any new check is layered on it.

**The one resolved fork - extraction boundary width.** Codex's independent position extracted a wide set into the shared engine (unknown-phase, unclassified/overclassified, blocking-row validation, advisory/no-blocking, parallel barriers, duplicate failure codes). Claude pressed that most of that set is blueprint-dialect: the blocking-row, advisory/no-blocking, parallel-barrier, and duplicate-failure-code checks are keyed to the blueprint's three sub-tables (`### Blocking` / `### Advisory` / `### No Blocking`) and its `produced_by` / `consumed_by` / `blocks_at_target` / `blocks_at_kind` columns, so extracting them forces `extension.md` to commit to the full blueprint dialect verbatim - a heavier authoring burden than check (c) needs, and a larger byte-identical-preservation surface (the top risk both name). Codex's own rebuttal retreated from "export every private function as-is" toward "a small typed engine whose inputs make blueprint-only checks explicit and optional."

Resolution (Merged, on evidence): the extracted engine's contract is `(phaseNames: Set<string>, markdownBody, sourcePath) -> CoverageFinding[]`, covering exactly the coverage semantics check (c) requires - missing `## Phase Contracts` section, malformed table, a row naming a phase outside the set, and a phase in the set with no row. The blueprint-dialect row semantics (blocking-row `produced_by`/`consumed_by` validation, advisory/no-blocking classification, parallel-barrier checks, duplicate failure codes) stay owned by `contracts-verify.ts`, layered on the shared parse output. This keeps one parser and one table grammar at the table layer while leaving blueprint contract semantics home, minimizing the preservation surface. The exact function-level split is confirmed against live `contracts-verify.ts` during the extraction step, gated by byte-identical blueprint output; if any blueprint-only check turns out to be entangled with the coverage layer, the fallback is Codex's typed-optional-inputs shape (carry the check in the engine behind an explicit blueprint-only flag), never a second parser.

This resolves on evidence - check (c)'s actual need is coverage, the top shared risk is preservation surface, and both rebuttals converged toward the narrow seam - so no operator choice is required on this fork. The only operator gate is approval to execute, which also ratifies the `extension.md` role promotion.

## Risks

Severity-ordered.

1. **Blueprint coverage regression during extraction (high).** The extractable primitives co-depend on private helpers inside `contracts-verify.ts`; a careless lift can silently change blueprint findings. Mitigation: land the extraction alone, diff `bun run contracts:verify` and `bun .claude/hooks/tests/test-contracts-verify.ts` output before/after, and treat byte-identical blueprint findings as a hard gate before any check is added.
2. **Hidden second table dialect (high).** If `extension.md`'s `## Phase Contracts` is authored in any grammar the shared parser does not accept, check (c) either needs a second parser (violating the non-negotiable) or silently passes. Mitigation: ratify the shared table grammar in the docs change and make the pass fixture use that exact grammar so the corpus enforces it.
3. **Fixture leakage into production paths (medium).** Without an injectable root, proving checks (a)/(d) means writing fixture extensions/skills into real `.claude/extensions/` and `.claude/skills/`, polluting production enumeration and other tests. Mitigation: thread a resolution root through the registry helper and the (d) resolver, following the existing `discoverBlueprints(repoRoot)` convention, with the live `.claude` tree as the default so existing callers are untouched.
4. **Wrong-skill subroutine resolution (medium).** A contribution subroutine resolves against the receiving blueprint phase's skill after merge, while an extension phase subroutine resolves against the extension phase's own skill. Mitigation: encode the per-blueprint loop for contributions and the manifest-phase skill for phase-level subroutines explicitly.
5. **Composed-seam false demand (low).** Treating the runtime-composed extension-terminal-to-resumed-blueprint boundary as an authored Phase Contracts row would fail a well-formed manifest for omitting a row no file may author. Mitigation: scope check (c) to extension-internal boundaries and exclude the composed seam, with the fail fixture proving the internal demand only.
6. **Check (a) double-coverage drift (low).** If check (a) re-tests `after_phase` / `extension_ids` key-presence, it duplicates the schema boundary and the two can drift. Mitigation: scope check (a) to the five delegated semantic sub-checks.

## Ordered Execution Structure

Sequenced so the highest-regression-risk change lands green and isolated first.

### Step 1 - Extract the coverage engine, prove blueprint output unchanged (planning Workstream B)

- [x] Create `.claude/hooks/infrastructure/phase-contracts-coverage.ts` exporting the coverage engine `(phaseNames, markdownBody, sourcePath) -> CoverageFinding[]` plus the `findPhaseContractsSection` / `parseTable` / `makeCoverageFinding` primitives and the `NumberedLine` / `MarkdownTable` / `CoverageFinding` types it needs.
- [x] Keep blueprint-dialect row semantics (blocking-row `produced_by`/`consumed_by` validation, advisory/no-blocking classification, parallel barriers, duplicate failure codes) in `contracts-verify.ts`, layered on the shared parse output.
- [x] Refactor `.claude/workflow/scripts/contracts-verify.ts` to import the engine downward (matching its existing `frontmatter-utils` import direction); keep `verifyContracts()`, CLI rendering, script-evidence checks, blueprint discovery, and exit behavior owned there.
- [x] Run `bun run contracts:verify` and `bun .claude/hooks/tests/test-contracts-verify.ts` before and after; confirm blueprint findings are byte-identical. This is a hard gate before Step 4.
- [x] Extend `.claude/hooks/tests/test-contracts-verify.ts` so the refactor is regression-pinned.

### Step 2 - Registry helper with injectable root (planning Workstream A)

- [x] Create `.claude/hooks/infrastructure/extension-registry.ts` enumerating `.claude/extensions/<id>/` under an injectable root; tolerate an empty registry without error.
- [x] Require `extension.yaml` + `extension.md`; parse the manifest with the repo's existing `js-yaml`; schema-validate against `.claude/schemas/extension.schema.yaml` (required fields, enum values, nested `phases`/`contributions` item shapes including the `^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$` subroutine pattern).
- [x] Enforce directory name == manifest `id` and id-pattern `^[a-z][a-z0-9-]*$`.
- [x] Return structured findings (`extension_id`, `file`, `field`, reason); no string printing from helper code. Preserve `phases[]` and `contributions[]` arrays with their source context for downstream checks.

### Step 3 - Subroutine resolver root seam (enabling change)

- [x] Add an optional resolution-root parameter to `resolveSubroutinePath` / `subroutineFileExists` in `.claude/hooks/infrastructure/subroutine-registry.ts`, defaulting to the live `.claude` tree so every existing caller behaves identically.
- [x] Confirm via `bun run hooks:typecheck` and the existing selftest lane that no current caller changes behavior.

### Step 4 - Extension verifier test + four checks + wiring (planning Workstream C)

- [x] Create `.claude/hooks/tests/test-extension-verify-gates.ts` running checks (a)/(b)/(c)/(d) over the fixture corpus and over live enumeration.
- [x] Check (a): id-pattern; registry directory + manifest-id + directory-name agreement; `after_phase` exists in the declaring blueprint's `phases[]`; no duplicate `after_phase`; non-empty `extension_ids`. No re-test of key presence.
- [x] Check (b): schema validity via the Step 2 helper.
- [x] Check (c): build the phase-name set from `extension.yaml phases[]`, read `extension.md`'s `## Phase Contracts` body, run the Step 1 engine; scope coverage to extension-internal boundaries; exclude the runtime-composed extension-terminal-to-resumed-blueprint seam.
- [x] Check (d): resolve `contributions[].subroutines` against each attaching blueprint's `target_phase` skill (per-blueprint loop) and `phases[].subroutines` against that manifest phase's own skill, via `resolveSubroutinePath` / `subroutineFileExists` under the fixture root.
- [x] Findings honor the four-part contract: attach-point (blueprint, `extension_points[index]`, `after_phase`/`extension_ids[index]`, extension id); schema (`extension.yaml`, field, extension/dir id); Phase Contracts (`extension.md`, row or missing section, extension id, referenced phase); subroutine (blueprint, target phase, target skill, extension id, `subroutines[index]`, resolved missing path).
- [x] Append `bun .claude/hooks/tests/test-extension-verify-gates.ts` to the explicit `hooks:selftest` `&&` chain in `package.json`.
- [x] Keep production enumeration empty-safe (vacuous on day one) while still failing on any real malformed registry entry.

### Step 5 - Fixtures (planning Workstream D, interleaved with Step 4)

- [x] Pass corpus: a miniature blueprint + extension all four checks accept, with `## Phase Contracts` authored in the ratified shared grammar.
- [x] Fail fixture (a): unresolvable / duplicate / empty-list attach id.
- [x] Fail fixture (b): schema-invalid manifest.
- [x] Fail fixture (c): an extension-internal phase boundary with no `## Phase Contracts` row.
- [x] Fail fixture (d): a contribution subroutine and a phase-level subroutine missing on disk under the resolved skill.
- [x] Fixtures self-contained and miniature under a dedicated fixtures directory; no live `issues/open/` data read by any check or fixture.

### Step 6 - Docs ratification (planning Workstream E)

- [x] `.claude/extensions/README.md`: describe `extension.md` as carrying a required machine-read `## Phase Contracts` section, not rationale only (currently line 15: `extension.md    # rationale doc (required)`).
- [x] `.claude/docs/extensions.md`: match, pointing at the shared `## Phase Contracts` authoring grammar (currently line 13: "human rationale for the definition").

## Review Addendum

### Review - Codex

- Last review date: 2026-06-14
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: I-ready (control-root still reports `I-ready`; review finding targets `C-fix` once the lifecycle is advanced into checking)
- Merge readiness: not yet merge-ready
- Summary: Implementation reaches the verifier lane and focused tests pass, but live production failure output does not yet satisfy the required finding-detail contract for extension verification failures.

#### Fix Checklist
- [x] Live extension verification findings include the required named context in the blocking output.
  - [x] Render `extension_id` for all production findings emitted by `test-extension-verify-gates.ts`.
  - [x] Render blueprint, target phase, target skill, subroutine id, and resolved missing path for subroutine findings.
  - [x] Add fixture assertions that fail if the subroutine finding payload/output omits the required resolved path and target context.

## Regression Checklist

- [x] `contracts-verify.ts` blueprint coverage output is byte-identical before and after the extraction (hard gate after Step 1).
- [x] `bun .claude/hooks/tests/test-contracts-verify.ts` passes with the new regression cases.
- [x] Every existing `resolveSubroutinePath` / `subroutineFileExists` caller is unchanged (root defaults to live `.claude`).
- [x] `bun run hooks:typecheck` clean.
- [x] `bun .claude/hooks/tests/test-extension-verify-gates.ts` passes (green corpus) and fails on each red fixture.
- [x] `bun run contracts:verify` passes.
- [x] `bun run framework:verify` passes and now reaches the new check through `hooks:verify -> hooks:selftest`.
- [x] Production registry enumeration passes vacuously (empty registry) without masking a malformed entry.
- [x] No advisory mode anywhere; every finding blocks.
- [x] No runtime composition change; no persisted composed-sequence state; no runtime mutation of skill folders.
- [x] Runtime-merge checks (duplicate merged `subroutines`, contributed `inputs` collisions) remain unimplemented Decision-8 non-goals.

## Rollout Notes

Production enumeration is vacuous on day one - the registry is intentionally empty and no blueprint declares `extension_points[]` yet - so the unit-fixture corpus is the day-one acceptance proof. Production enumeration becomes load-bearing only after `07s-fixture-extension` lands a real fixture. Land Step 1 as an isolated, separately verifiable commit so a blueprint-coverage regression can be caught and reverted without unwinding the new checks. The docs ratification (Step 6) is part of the same change set so `extension.md`'s contract role and the verifier that reads it ship together.

## Done Means

`framework:verify` blocks on any broken extension wiring - unresolvable attach id, schema-invalid manifest, uncovered extension-internal phase boundary, or missing on-disk subroutine - each with a named finding, proven by a self-contained fixture corpus, with blueprint coverage byte-identical and `extension.md`'s contract role ratified in the docs, all reached through the existing `hooks:verify -> hooks:selftest` lane.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/infrastructure/subroutine-registry.ts`
- `.claude/hooks/infrastructure/paths.ts`
- `.claude/schemas/extension.schema.yaml`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/hooks/tests/test-blueprint-extension-points.ts`
- `.claude/hooks/tests/test-contracts-verify.ts`
- `.claude/hooks/tests/test-browser-pack-schema.ts`
- `.claude/hooks/tests/test-blueprint-pack-refs.ts`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/extensions/README.md`
- `.claude/docs/extensions.md`
- `package.json`

## Doc/Code Tensions

1. `extension.md` role promotion. `.claude/extensions/README.md` (line 15) and `.claude/docs/extensions.md` (line 13) document `extension.md` as a rationale doc only, but check (c) reads its `## Phase Contracts` section as a machine-read contract surface. Resolution: ratify the promotion with a one-line docs update in both files in the same change; the operator confirms this framework-shape consequence at execution approval.
2. Composed-seam ownership. The extension-terminal-to-resumed-blueprint phase boundary exists only in the runtime-derived sequence (`extension-composition.md`, Effective Sequence Derivation) and is authored by no single document. Resolution: check (c) scopes coverage to extension-internal boundaries and explicitly excludes this seam.
3. Subroutine resolver root. `resolveSubroutinePath` / `subroutineFileExists` resolve through `resolveInClaude` against the fixed project `.claude` with no root parameter (`subroutine-registry.ts`), while `contracts-verify.ts` already establishes `repoRoot` injection (`discoverBlueprints(repoRoot)`). Resolution: add an optional resolution-root parameter defaulting to the live `.claude` tree, so check (d) reaches fixtures without polluting production and every existing caller is unchanged.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-14: Implementation synthesis - both consultant independent positions plus both rebuttal addendums merged into this execution brief. Resolved the one real fork (extraction boundary width) to the narrow parse+coverage seam with blueprint-dialect row semantics retained in `contracts-verify.ts`; recorded all agreed items (hook-test lane, infrastructure engine placement, explicit `hooks:selftest` registration, check (a) five sub-checks, check (d) per-blueprint vs manifest-phase resolution, composed-seam exclusion, fixture-root injection, docs ratification, extraction-first ordering). Rewrote this brief from scaffold to merged decision.
- 2026-06-14: Review - Codex (GPT-5 Codex) found one required fix: live extension verification failure output must include the finding-detail contract fields, especially extension id and subroutine resolved missing path/target context. Focused verification run during review passed for `bun .claude/hooks/tests/test-extension-verify-gates.ts`, `bun .claude/hooks/tests/test-contracts-verify.ts`, and `bun run hooks:typecheck`.
