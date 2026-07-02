# Position

Codex supports the planning brief as a single coherent issue, with one important execution discipline: implement this as a rename-and-bridge of existing framework surfaces, not as a new strategy runtime. The live framework already has named workspaces, blueprint phases, extension manifests, one-level `invokes_blueprint` excursions, and target-phase input contributions; this issue should compose those primitives instead of adding orchestration behavior (`.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`, `.claude/docs/extensions.md`, `.claude/workflow/orchestrator/extension-composition.md`, `.claude/workflow/orchestrator/blueprint-call.md`).

The plan's settled direction is sound: "Journey Strategy" should become the umbrella brand, while "7R" remains the accurate name for the R1-R7 journey slice. The existing methodology pack already treats `7r-methodology.md` as the pack spine, `7r-journey-canon.md` as the fixed sequence/canon owner, and `r1-r7-execution-method.md` as the per-stage execution method, so the rename must preserve those ownership seams rather than flattening the docs into a new monolith (`.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`).

The extension should be a registry extension named `journey-strategy-buildout`. That id is explicit enough for operators selecting a paid strategy add-on, but it does not overclaim that the extension owns the whole methodology. Its first phase should be a manual-shaped system phase with `invokes_blueprint: strategy/journey-strategy-audit`, mirroring the existing SEO audit call shape in the website blueprints; its second phase should run the renamed strategy skill with `scope: distill` and a dedicated strategy-owned subroutine, recommended as `finalize/distill-business-strategy` (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/schemas/extension.schema.yaml`, `.claude/skills/test-audit-7r/SKILL.md`).

The biggest planning risk is not whether the framework can insert the extension. It can. The risk is whether implementation accidentally makes the distilled strategy consumable a second source of raw business facts. The downstream rule should be crisp: `.spec/shared/business/strategy/` wins for positioning, messaging, audience, tone, journey prescriptions, and proof framing; raw `.spec/shared/business/` folders remain authoritative for addresses, hours, services offered, credentials, team facts, locations, and media. That wording belongs in `business-data-discovery.md` because that is the existing discovery surface for `business_data_path` consumers (`.claude/skills/_shared/business-data-discovery.md`).

The research-improvement lane should be planned as an evidence-led edit pass, not a content rewrite. Each R0/R1-R7/report method change should leave the artifact set, phase intent, and dispatch shape unchanged, while adding sharper criteria, ordering, quality bars, or wording where published research justifies it. The safest placement is inline citations inside the changed methodology docs and matching subroutine prose, with no new separate research artifact unless an existing doc already has a local citation pattern to extend (`.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`, `.claude/skills/test-audit-7r/SKILL.md`).

I would keep this as one issue, not split it. The rename, strategy skill update, extension manifest, blueprint attach points, distill subroutine, and discovery precedence rule are acceptance-coupled: the user-visible outcome only works when all of them land together. The implementation can still be staged internally, but separate issue approval would create awkward intermediate states where names or extension wiring are only half-true.

# Recommended Direction

Use this implementation order:

1. Rename spine first.
   - Rename the pack, canon, blueprint, skill, deliverable root, and client-facing label in one mechanical pass.
   - Preserve `7R` only for the R1-R7 journey slice, stage labels, journey-slice terminology, and the canonical prescription table where it remains semantically accurate.
   - Update `reference-index.md`, hooks/tests, manifests, blueprint references, skill references, and any path constants in the same pass so the repo does not carry parallel names.
   - Run targeted search for `7r`, `7R`, `seven-r`, `test-audit-7r`, `seven-r-audit`, and `audit/7r-audit` before and after the rename.

2. Improve the methodology and skill prose as a paired pass.
   - Build a phase-by-phase source ledger during implementation, then edit the methodology docs and the corresponding strategy skill subroutines together.
   - Keep every existing deliverable name, phase purpose, and artifact schema stable unless the rename itself changes the umbrella label.
   - For each R0/R1-R7/report method, classify every improvement as one of: sharper input criteria, sharper ordering, sharper quality bar, sharper evidence/citation expectation, or clearer non-goal.
   - Reject improvements that imply new artifacts, new phases, new gates, new external services, or downstream citation verification.

3. Add the strategy-owned distill lane.
   - Rename `test-audit-7r` to `test-audit-journey-strategy`.
   - Extend its required `scope` enum and dispatch map with `distill`.
   - Add `finalize/distill-business-strategy` as the dedicated subroutine that reads the completed Journey Strategy run and writes the nine locked files under `.spec/shared/business/strategy/`.
   - Make `SOURCE.md` the provenance map from each distilled file to the strategy run path and source artifacts.
   - Adapt `r0/record-intake` so extension-context intake can derive the client brief from `.spec/shared/business/` while still accepting the existing `client_brief_path` for standalone strategy runs.

4. Author the extension registry entry.
   - Create `.claude/extensions/journey-strategy-buildout/extension.yaml`.
   - Phase 1: `name: journey-strategy-audit-call`, `skill: manual`, `checkpoint: false`, `actor: system`, `invokes_blueprint: strategy/journey-strategy-audit`.
   - Phase 2: `name: journey-strategy-distill`, `skill: test-audit-journey-strategy`, `checkpoint: false`, `scope: distill`, with inputs for the strategy run path and output strategy path.
   - Add `extension.md` with Phase Contracts coverage for the call-to-distill boundary and distill-to-downstream contribution boundary.
   - Do not add extension conditionals, loops, nested extension behavior, or custom orchestration.

5. Add attach points and contribution wiring.
   - Add identical top-level `extension_points:` blocks to `local-business-website`, `national-brand-website`, and `ecommerce-website`, each with `after_phase: info-gathering` and `extension_ids: [journey-strategy-buildout]`.
   - Add contribution inputs to `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system` with `strategy_path: .spec/shared/business/strategy/`.
   - Keep the unselected-extension path byte-identical in effective sequence and ordinary phase handoffs.

6. Wire consumption through the existing discovery lane.
   - Add a `strategy/` row set to `business-data-discovery.md`.
   - Record the precedence rule there in consumer-readable language.
   - Do not require downstream skills to cite the strategy in their final artifacts; the operator explicitly declined that verification lane.

7. Verify by layers.
   - Rename verification: no stale umbrella paths or command names remain, except intentional R1-R7 slice references.
   - Extension verification: `bun .claude/hooks/tests/test-blueprint-extension-points.ts`, `bun .claude/hooks/tests/test-extension-verify-gates.ts`, and `bun run framework:verify`.
   - Strategy skill verification: scope dispatch map still covers every blueprint producer scope plus `distill`; standalone Journey Strategy runs still behave like the old 7R audit apart from names.
   - Consumption verification: selected extension inserts call plus distill after `info-gathering`; unselected extension leaves baseline composition unchanged; target phases receive `strategy_path`.

# Risks

High: rename drift. The repo has multiple live surfaces for this methodology: library filenames, blueprint name, skill name, deliverable path, subroutine prose, reference index rows, and tests. A partial rename would be worse than no rename because operators would see mixed vocabulary. The implementation should treat stale umbrella `7R` references as failing unless they are explicitly justified as R1-R7 slice references (`.claude/docs/reference-index.md`, `.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/SKILL.md`).

High: distill subroutine becomes an ad-hoc second strategy engine. The subroutine should only transform completed strategy run artifacts into the nine business consumable files. It should not rerun analysis, invent missing conclusions, or add new strategy deliverables.

Medium: `invokes_blueprint` context transfer is underspecified for the new strategy call. Existing call phases prove the call shape, but the implementation still must decide how the callee's `r0-intake-brief` receives `.spec/shared/business/` context after the website `info-gathering` phase. This should be solved by explicit extension phase inputs plus the adapted `r0/record-intake` behavior, not by hidden global lookup (`.claude/workflow/orchestrator/blueprint-call.md`, `.claude/skills/test-audit-7r/SKILL.md`).

Medium: contribution targets are stringly named. The five target phase names do exist across all three website blueprints, but the current plan already notes dangling-target verification as separately scoped. The implementation should still run the existing extension verification tests and avoid adding any new target beyond the five locked names (`.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workflow/orchestrator/extension-composition.md`).

Medium: research improvement can accidentally expand the methodology. Published research should sharpen how the existing phases work; it should not create new phase outputs, new runtime dependencies, or new gates.

Low: shared promotion confusion. The existing strategy blueprint promotes `audit/7r-audit` through shared-promotion ownership. This issue should leave that strategy-workspace promotion behavior intact and separately write `.spec/shared/business/strategy/` through the extension distill phase (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`, `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`, `.claude/hooks/infrastructure/shared-promotion.ts`).

# Simpler Alternative

A smaller alternative would rename the methodology and add the extension call, but skip the explicit downstream `strategy_path` contributions and rely only on `business-data-discovery.md` structural discovery. I do not recommend that as the main path. It would make the strategy folder visible eventually, but it would not make the five chosen downstream phases unambiguously strategy-aware at handoff time.

The only acceptable fallback inside this issue is to keep the explicit `strategy_path` contributions and keep the discovery row. That dual lane matches the operator's settled choice and fits the existing extension composition contract.

# Checklist

- [ ] Lock the implementation vocabulary.
  - [ ] Use `Journey Strategy` for the umbrella methodology and client-facing brand.
  - [ ] Use `7R` only for the R1-R7 journey slice, stage labels, and slice-specific tables.
  - [ ] Use `journey-strategy-audit` for the renamed strategy blueprint.
  - [ ] Use `test-audit-journey-strategy` for the renamed skill.
  - [ ] Use `audit/journey-strategy/` for the renamed strategy workspace deliverable root.
  - [ ] Use `journey-strategy-buildout` for the website extension id.

- [ ] Rename codebase surfaces.
  - [ ] Rename methodology pack files and internal links.
  - [ ] Rename the strategy blueprint file and frontmatter.
  - [ ] Rename the strategy skill folder, frontmatter, descriptions, input descriptions, and dispatch references.
  - [ ] Rename deliverable path references from `audit/7r-audit/` to `audit/journey-strategy/` where they name the umbrella deliverable root.
  - [ ] Update `.claude/docs/reference-index.md`.
  - [ ] Update hook tests and fixtures that refer to the old umbrella names.
  - [ ] Search for stale umbrella references and classify each survivor as intentional R1-R7 slice terminology or a bug.

- [ ] Sharpen the methodology without expanding it.
  - [ ] Build a source ledger during implementation for R0, each R1-R7 stage, and report craft.
  - [ ] Apply research-backed edits to method, criteria, ordering, or quality bars only.
  - [ ] Mirror any changed method language into the matching strategy skill subroutine.
  - [ ] Verify no phase, artifact, schema member, gate, or deliverable count changed because of research edits.

- [ ] Add the distill subroutine.
  - [ ] Add `scope: distill` to the renamed strategy skill inputs and dispatch map.
  - [ ] Add `finalize/distill-business-strategy`.
  - [ ] Read the completed strategy run path and write only `.spec/shared/business/strategy/`.
  - [ ] Produce `positioning.md`, `audience-substrate.md`, `voice-and-narrative.md`, `content-pillars.md`, `journey-prescriptions.md`, `keywords-and-reach.md`, `conversion-and-nurture.md`, `proof-and-trust.md`, and `SOURCE.md`.
  - [ ] Preserve standalone Journey Strategy behavior outside extension context.

- [ ] Add extension registry files.
  - [ ] Create `.claude/extensions/journey-strategy-buildout/extension.yaml`.
  - [ ] Create `.claude/extensions/journey-strategy-buildout/extension.md`.
  - [ ] Use a manual-shaped `journey-strategy-audit-call` phase with `invokes_blueprint: strategy/journey-strategy-audit`.
  - [ ] Use a `journey-strategy-distill` phase owned by `test-audit-journey-strategy`.
  - [ ] Add contributions for exactly the five locked target phases.
  - [ ] Avoid extension nesting, custom runtime state, wildcard targets, or orchestration changes.

- [ ] Add website attach points.
  - [ ] Add `extension_points:` after `info-gathering` in all three website blueprints.
  - [ ] Allow only `journey-strategy-buildout` at that attach point.
  - [ ] Confirm all five target phase names still exist in each blueprint.
  - [ ] Confirm unselected extension composition stays baseline.

- [ ] Wire consumer discovery and precedence.
  - [ ] Add strategy rows to `.claude/skills/_shared/business-data-discovery.md`.
  - [ ] State that strategy wins for positioning, messaging, audience, tone, journey prescriptions, and proof framing.
  - [ ] State that raw business folders remain authoritative for hard facts.
  - [ ] Do not add a downstream citation verify gate.

- [ ] Verify.
  - [ ] Run targeted stale-name searches before final verification.
  - [ ] Run extension point and extension registry tests.
  - [ ] Run strategy skill dispatch-focused tests or scans.
  - [ ] Run `bun run framework:verify`.
  - [ ] Manually inspect the final diff for accidental new runtime behavior.

## Rebuttal Addendum

Claude's independent position largely converges with Codex's recommendation. I would adopt its strongest refinements: use `journey-strategy-buildout` as the extension id, mirror the existing fixture-extension manifest shape, extend the existing `## Precedence Rule` section in `business-data-discovery.md` instead of inventing a new precedence location, and treat full per-file strategy discovery rows as the clearer downstream routing shape (`.claude/extensions/fixture-extension-proof/extension.yaml`, `.claude/docs/extensions.md`, `.claude/skills/_shared/business-data-discovery.md`).

Claude also corrected an important live-surface assumption from the planning brief. The brief says dangling extension contribution targets are not currently verified, but `test-extension-verify-gates.ts` already checks `contributions[].target_phase` against every attaching blueprint and reports when the target phase does not exist. That means implementation should rely on the existing extension verification gate for target-phase drift rather than carrying this as an uncovered verifier gap (`.claude/hooks/tests/test-extension-verify-gates.ts`).

The one recommendation I would keep from Codex's position is the distill subroutine name: `finalize/distill-business-strategy`, not `finalize/distill-buildout-consumable`. Claude is right that the `finalize/` partition is the correct home because the existing promotion subroutine is terminal and cross-artifact, but the output's durable identity is business strategy under `.spec/shared/business/strategy/`, not a generic buildout consumable. The name should describe the domain contract downstream skills will trust, while the extension phase can still name the buildout context (`.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`, `.claude/skills/test-audit-7r/SKILL.md`).

I would also tune Claude's execution sequencing. Its "author manifest and attach points before the distill subroutine" is useful as a conceptual composition pass, but the live verifier resolves phase-level subroutines on disk, so the implementation checkpoint should create the real distill subroutine before, or in the same atomic patch as, any manifest that references it. There should be no intentionally red intermediate state where `extension.yaml` points at a missing strategy subroutine (`.claude/hooks/tests/test-extension-verify-gates.ts`, `.claude/schemas/extension.schema.yaml`).

Claude's proposed research corpus is a good implementation seed, but I would not lock every named source as mandatory in synthesis. The planning contract should lock the research behavior instead: two or three reputable sources per phase where useful, each mapped to sharper criteria, ordering, or quality bars, with a hard rejection rule for any source that implies new artifacts, new gates, or new strategy capabilities. That keeps the operator's sharpen-only constraint intact while leaving implementation room to choose better or more current sources (`.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`).

I agree with Claude that stale strategy consumables deserve attention, but I would keep the mitigation inside `SOURCE.md` provenance and the precedence wording rather than adding a new verification gate. The operator explicitly declined downstream citation or verification gates, and the existing business-data discovery contract already permits sparse data and explicit handoff overrides; the new strategy rows should make stale provenance visible to consumers without changing baseline website behavior (`.claude/skills/_shared/business-data-discovery.md`).

Net: accept Claude's fixture-backed manifest details, existing precedence-section placement, target-phase verifier correction, intake placement in `r0/record-intake`, and per-file discovery rows. Preserve Codex's strategy-owned subroutine name, no-new-gates posture, and atomic verifier-green implementation order.

## Deeper-Debate Addendum

Claude's deeper-debate round closes most of the remaining surface. Codex agrees that `finalize/distill-business-strategy` should be the locked distill subroutine name, with the extension phase carrying the buildout context. That keeps the subroutine named for the durable downstream domain contract while preserving the operator-facing add-on meaning in `journey-strategy-buildout` (`.claude/skills/test-audit-7r/SKILL.md`, `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`).

Codex also accepts Claude's research compromise: lock the research behavior, not the exact bibliography, but carry Claude's corpus as an advisory implementation seed. The synthesized plan should require two or three reputable sources per phase where useful, each mapped to sharper criteria, ordering, or quality bars, and reject any source-driven change that adds artifacts, gates, phases, or capabilities. The live methodology docs already separate the pack spine, R1-R7 artifact schemas, and stripped runtime machinery, so that behavior-level constraint is the safer contract (`.claude/skills/_shared/libraries/7r-methodology.md`, `.claude/skills/_shared/libraries/r1-r7-execution-method.md`).

On sequencing, there is no real disagreement left. The extension manifest, website attach points, `scope: distill` dispatch entry, and real distill subroutine should land in one verifier-green patch. The live extension verifier resolves phase-level subroutines and contribution target phases against disk, so synthesis should ban any intentional intermediate state where `extension.yaml` points at a missing subroutine or missing target phase (`.claude/hooks/tests/test-extension-verify-gates.ts`, `.claude/schemas/extension.schema.yaml`).

Claude's stale-plan concern was valid against an earlier brief snapshot but is already resolved in the current `plan.md`: the Findings section now says the live verifier checks `contributions[].target_phase`, and Doc/Code Tensions records the original planning-brief assumption as diverged. Synthesis should preserve that corrected wording rather than re-correct it (`issues/open/improve-strategy-pipeline/planning/plan.md`, `.claude/hooks/tests/test-extension-verify-gates.ts`).

Codex concedes the precedence-list width fork. The `## Precedence Rule` wording should stay at the operator-locked four dimensions: positioning, messaging, audience, and tone. Journey prescriptions and proof/trust framing should still get full discovery rows and downstream `strategy_path` availability because they are purpose-named strategy consumables, but they do not need to be named as precedence conflicts against raw business folders. That keeps precedence reserved for real conflicts while still making the strategy files consumable (`issues/open/improve-strategy-pipeline/planning/plan.md`, `.claude/skills/_shared/business-data-discovery.md`).

Net after the deeper round: no Codex-held fork remains for synthesis. Codex would synthesize Claude's narrowed precedence wording, advisory research corpus, write-surface/staleness/multi-gate risk notes, and the already-corrected target-phase verifier finding into the final planning brief.

## Addendum Log

- 2026-07-02: Scaffold created.
- 2026-07-02: Codex wrote the independent planning position from the sharpened planning brief and grounded framework surfaces.
- 2026-07-02: Codex wrote the rebuttal addendum against Claude's independent planning position.
- 2026-07-02: Codex wrote the operator-requested deeper-debate addendum against Claude's rebuttal addendum.
