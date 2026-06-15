# Implementation Brief

Status: Awaiting operator approval to execute (`I-synth` → `I-ready`).

## Inherited Intent Snapshot

- **Requested change:** Author the hand-built fixture extension and one fixture blueprint, prove the whole mechanism end to end (selection both ways, composition, contribution arrival, state recording, resume, all four verify checks), and sweep the docs so the framework's mental model gains exactly one new concept named **extension**.
- **Execution outcome sought:** A registry-resident `fixture-extension-proof` extension and a non-underscore `global` fixture blueprint that, together, make `bun run framework:verify` green via the live production-clean assertion, with the `06s` corpus as the referenced red half, and an `extension.md` that records the no/yes/resume effective-sequence derivation.
- **Why this implementation matters now:** Each prior leaf proved its own surface in isolation; nothing yet proves they compose. This leaf is the integration proof and the series' designated docs moment, and it is the acceptance target `08s-meta-create-extension` regenerates against.
- **Constraints and exclusions:** Fixture only — no production extension content, no WordPress content, no edit to any live blueprint, no runtime composition primitive, no persisted composed sequence, no second runtime lane. Docs add exactly one concept named `extension`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Mirror the one extension shape the repo already proves green (`quality-audit` pass fixture) rather than inventing a new shape.
- **Execution trigger:** Operator approval of this implementation synthesis (`I-ready`).

## Implementation Scope

Build one fixture pair and its proof, faithful to the only green precedent in the repo:

- One registry-resident extension definition at `.claude/extensions/fixture-extension-proof/` (`extension.yaml` manifest + `extension.md` doc).
- One new non-underscore fixture blueprint at `.claude/workspaces/global/blueprints/fixture-extension-proof.md` declaring one attach point that offers the extension and one downstream `test-verify` phase the contribution targets.
- The executable green proof (`framework:verify`) plus the documented no/yes/resume worked derivation in `extension.md`, with the `06s` corpus referenced as the red half.
- The one-concept docs sweep (`framework-overview.md`, `concepts.md`, `reference-index.md` rows for new files only) and the `.claude/extensions/README.md:31` empty-registry correction.

## Non-Goals

- No production extension content; the CMS/WordPress scenario stays a motivating example, never a deliverable.
- No edit to any live (non-fixture) blueprint.
- No runtime composition helper, shared composition API, persisted composed sequence, or second runtime lane. Any reusable derivation logic belongs to `08s-meta-create-extension`, not here.
- No duplication of the `06s` fail corpus into production.
- No second new concept term; no re-documentation of the mechanism already owned by `extensions.md`; no deeper docs restructuring.

## Deliverables

1. `.claude/extensions/fixture-extension-proof/extension.yaml` — schema-valid manifest.
2. `.claude/extensions/fixture-extension-proof/extension.md` — `## Phase Contracts` coverage table plus separate `##` sections for skill rationale and the worked derivation.
3. `.claude/workspaces/global/blueprints/fixture-extension-proof.md` — fixture blueprint with one attach point and one downstream `test-verify` target phase.
4. Docs sweep: one `extension` concept in `framework-overview.md` and `concepts.md`; `reference-index.md` rows for the three new files; `.claude/extensions/README.md:31` corrected.

## Resolved Implementation Decisions

The two implementation consultants converged after one rebuttal round; one execution-level refinement of the approved planning brief is recorded here and flagged for the operator at the approval gate.

- **Inserted-phase count — refined from the planning brief (the one operator-visible change).** The approved `planning/plan.md` says "one inserted phase" / "one `phases[]` entry." Implementation grounding shows that the coverage gate (`parseCoverageOnlyPhaseContracts` → `checkUnclassifiedPhases`/`checkUnknownPhases`) requires every inserted phase to appear in the `### Coverage` table, and the only green precedent in the repo classifies **two** inserted phases as one honest `produced_by → consumed_by` row (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.md`). A literal single inserted phase still passes — but only via a degenerate self-referential `| p | p |` row that this fixture would then teach `08s-meta-create-extension` to imitate. Both consultants landed on **two inserted `test-verify` phases forming one internal boundary** (e.g. `fixture-evidence-capture` → `fixture-evidence-review`). This preserves the planning intent exactly — still one attach point, still one contribution, still minimal, still fixture-only — and changes only the internal phase count so the coverage row states a real boundary. The operator may hold the literal one-phase shape at the `I-ready` gate; absent that instruction, execute the two-phase boundary.
- **Skill.** `test-verify` for both inserted phases and the downstream target, citing on-disk `verify/render-coverage` and `verify/invariant-adherence` (`.claude/skills/test-verify/subroutines/verify/`). Uncontested.
- **Worked-derivation placement.** The `test-verify` skill rationale and the no/yes/resume derivation live under their own `##` sections (e.g. `## Skill Choice`, `## Worked Derivation`), never inside `## Phase Contracts`. `findPhaseContractsSection` slices `## Phase Contracts` to the next `## ` and the Coverage row-scan stops at the first blank or non-`|` line, so prose under that heading is the one corruption risk; separate `##` sections remove it (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`). Uncontested.
- **Proof gate breadth.** Gate on full `bun run framework:verify`, not just the verify-gates test: a real registry extension and a real `global` blueprint are also scanned by `test-blueprint-extension-points.ts` and `test-extension-selection-flow.ts`, and `framework:verify` also runs `docs:audit-drift` (`package.json`). The single verify-gates test is the fast inner loop, not the acceptance gate. Uncontested.
- **Optional fixture-scoped assertion.** Deferred non-blocking gate; default **not authored**. The production-clean assertion already supplies the executable green proof and a bespoke splice/merge assertion would re-encode the seven-step derivation for marginal confidence. If authored, it must be non-exported, fixture-scoped, and must not introduce a runtime composition primitive. Both sides bound this identically.

## Risks

Severity-ordered, each with the smallest safe fix and explicit verification.

1. **Coverage classification (highest).** Any inserted phase absent from the `### Coverage` table yields an `unclassified-phase` finding and fails the production-clean assertion (`checkUnclassifiedPhases`, `.claude/hooks/infrastructure/phase-contracts-coverage.ts`). Fix: both inserted phases classified by one `produced_by → consumed_by` row whose cells are exactly the two inserted phase names. Verify: `bun .claude/hooks/tests/test-extension-verify-gates.ts` green on the production assertion.
2. **Worked-derivation placement (medium).** Derivation prose or skill rationale placed inside `## Phase Contracts` can corrupt the coverage parse when it carries contiguous `|` lines or a stray `###` heading (`findPhaseContractsSection`). Fix: keep them under their own `##` sections. Verify: same test green.
3. **Contribution target binding (medium).** `contributionSubroutineFindings` checks the contribution only against blueprints that attach the extension, requires `target_phase` to exist in the attaching blueprint, and requires the contributed subroutine to resolve under that phase's skill (`.claude/hooks/tests/test-extension-verify-gates.ts`). Fix: blueprint downstream phase `name` == contribution `target_phase`, skill `test-verify`, `verify/invariant-adherence.md` present. Verify: same test.
4. **Wider regression surface (medium).** Green on the single verify-gates test is necessary but not sufficient; other selftest scanners and `docs:audit-drift` also see the live fixture (`package.json`). Fix: gate on full `framework:verify`. Verify: `bun run framework:verify` green end to end.
5. **Operator-visible fixture blueprint (low-medium).** A non-underscore blueprint in `global/blueprints/` may surface in blueprint selection; an underscore prefix would instead void verification (skipped by `listBlueprints`). Fix: an unambiguous `fixture-`-prefixed, non-underscore name plus a doc note. Verify: blueprint appears in gate discovery and the attach-point check is clean.
6. **Schema literals (low).** `version` must be quoted semver, `activation_mode`/`nesting` are single-value enums, manifest `id` must equal the directory name (`validateExtensionManifest`, `readExtensionRegistry`; `.claude/schemas/extension.schema.yaml`). Fix: copy the `quality-audit` literal field forms. Verify: `extension-schema` check clean.

## Ordered Execution Structure

Mirror the `quality-audit` pass fixture at every gate; validate green at each step before moving on.

### Step 1 — Manifest

- [ ] Create `.claude/extensions/fixture-extension-proof/extension.yaml` mirroring the `quality-audit` field shape: `id: fixture-extension-proof` (== directory name, matches `^[a-z][a-z0-9-]*$`), quoted semver `version`, single-line `description` (≤ 200 chars), `activation_mode: insert-or-skip`, `nesting: forbidden`.
- [ ] Two inserted `test-verify` phases forming one internal boundary (`fixture-evidence-capture` → `fixture-evidence-review`); the first may carry a real on-disk subroutine (`verify/render-coverage`) to exercise `phaseSubroutineFindings`.
- [ ] One `contributions[]` entry: `target_phase` == the blueprint downstream phase name, `subroutines: [verify/invariant-adherence]`, `inputs: { fixture_evidence_path: <neutral path> }`.

### Step 2 — Extension doc

- [ ] Create `.claude/extensions/fixture-extension-proof/extension.md` with `## Phase Contracts` → `### Coverage` table (`produced_by`/`consumed_by`) classifying both inserted phases as one boundary row.
- [ ] Put the `test-verify` skill-choice rationale and the worked no/yes/resume derivation under separate `##` sections, never inside `## Phase Contracts`.

### Step 3 — Fixture blueprint

- [ ] Create `.claude/workspaces/global/blueprints/fixture-extension-proof.md` (non-underscore) following `_template.md` frontmatter: a tiny baseline `phases[]` with one attach-point baseline phase and one downstream `test-verify` phase owning `subroutines: [verify/render-coverage]` named exactly the contribution `target_phase`.
- [ ] One `extension_points[]` entry: `after_phase` a real unique baseline phase; `extension_ids: [fixture-extension-proof]`. The merged target handoff then carries `[verify/render-coverage, verify/invariant-adherence]` with no duplicate and no input-key collision.

### Step 4 — Green proof

- [ ] Fast inner loop: `bun .claude/hooks/tests/test-extension-verify-gates.ts` green on both `pass fixture produces no findings` and `production extension registry and blueprint attach points verify cleanly`.
- [ ] Full gate: `bun run framework:verify` green end to end (covers `test-blueprint-extension-points`, `test-extension-selection-flow`, `docs:audit-drift`).

### Step 5 — Red proof (referenced, not authored)

- [ ] Confirm the existing `06s` corpus (`.claude/hooks/tests/fixtures/extension-verify-gates/{fail-attach,fail-schema,fail-missing-doc,fail-contracts,fail-subroutine}`) still proves one red per check; never copy a fail variant into production.

### Step 6 — Worked derivation in `extension.md`

- [ ] Record: exact baseline phase list ("no" = baseline unchanged); the `selected_extension_ids: [fixture-extension-proof]` state; the derived "yes" phase list (both inserted phases after `after_phase`); the target handoff (own subroutines then the contributed subroutine); the contributed input key; and the resume re-derivation from blueprint + state alone across a simulated session boundary yielding the identical sequence.

### Step 7 — Docs sweep

- [ ] One `extension` concept row in `framework-overview.md` (currently zero mentions), linking `extensions.md`.
- [ ] One `extension` glossary entry in `concepts.md` (currently zero mentions), linking `extensions.md`.
- [ ] `reference-index.md` rows for the three genuinely new files only (manifest, doc, blueprint); existing rows touched only on stale descriptions (`reference-index.md` already indexes the schema, registry, runbook, `extensions.md`, the verify-gates test, and the corpus at `:191,210,318,346,368,377`).
- [ ] Correct `.claude/extensions/README.md:31` empty-registry line once the definition exists.

## Review Addendum

None yet — to be populated if checking (`C-fix`) surfaces repairs.

## Regression Checklist

- [ ] No live (non-fixture) blueprint edited.
- [ ] No runtime composition primitive, shared composition API, persisted composed sequence, or second runtime lane created.
- [ ] `06s` corpus left intact and self-contained in the tmp test tree.
- [ ] Exactly one new concept name ("extension") across all docs; `extensions.md` not re-documented.
- [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts` and `bun run framework:verify` both pass.

## Rollout Notes

Single-commit fixture addition; no migration. The one behavior-visible side effect is a new selectable blueprint in `global/blueprints/`, mitigated by the `fixture-`-prefixed name and a doc note. The `.claude/extensions/README.md:31` correction must land in the same change as the definition so the registry doc never contradicts the tree.

## Done Means

A real `fixture-extension-proof` extension and a `global/` fixture blueprint exist, `framework:verify` is green with the fixture and the `06s` corpus proves red per check, `extension.md` records the worked no/yes/resume derivation under sections that do not corrupt coverage parsing, and the docs carry exactly one new `extension` concept with the registry README corrected and index rows for the new files.

## Grounding Anchors

- `.claude/schemas/extension.schema.yaml`
- `.claude/hooks/infrastructure/extension-registry.ts`
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.yaml`
- `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.md`
- `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/workspaces/fixture/blueprints/site.md`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md`
- `.claude/skills/test-verify/subroutines/verify/invariant-adherence.md`
- `.claude/docs/extensions.md`
- `.claude/extensions/README.md`
- `package.json`

## Doc/Code Tensions

- The approved `planning/plan.md` specifies "one inserted phase" / "one `phases[]` entry"; the live coverage gate cannot express an honest `produced_by → consumed_by` boundary with a single phase, so this implementation synthesis refines it to two inserted phases forming one boundary (`.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/hooks/tests/fixtures/extension-verify-gates/pass/.claude/extensions/quality-audit/extension.md`). Tracked as the one operator-visible refinement; the operator may revert to the literal one-phase shape at the `I-ready` gate.
- `.claude/extensions/README.md:31` ("intentionally contains no registry-resident definitions") is true now but becomes false the moment this leaf lands the fixture; correcting it in the same pass is a checklist item (diverged-on-completion).
- No other tension observed during the implementation synthesis grounding pass.

## Addendum Log

- 2026-06-10: Scaffold created during series materialization.
- 2026-06-15: Both implementation consultant positions written and one rebuttal round completed on both files; leaf advanced `I-draft` → `I-synth`.
- 2026-06-15: Implementation synthesis. Merged both converged positions into this execution brief: a real `fixture-extension-proof` definition under `.claude/extensions/` plus a non-underscore `global` fixture blueprint, both mirroring the `quality-audit` pass fixture; `framework:verify` as the green gate with the `06s` corpus as the referenced red half; documented no/yes/resume derivation under sections separate from `## Phase Contracts`; one-concept docs sweep with index rows for new files only and the README empty-registry correction. One refinement of the approved planning brief recorded and flagged for the operator: "one inserted phase" → two inserted `test-verify` phases forming one honest coverage boundary (the only proven-green precedent), preserving the single attach point and single contribution. One non-blocking gate left default-off (optional fixture-scoped assertion). Phase stays `I-synth` pending operator approval to execute.
