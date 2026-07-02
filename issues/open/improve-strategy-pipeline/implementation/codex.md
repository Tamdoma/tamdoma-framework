# Position

Codex's implementation position is: do not execute directly from the current `implementation/plan.md` scaffold. The issue is correctly in `I-draft`, but the execution brief still says "Pending planning approval"; implementation planning should inherit the synthesized planning decision and turn it into an execution-grade contract before any code patch begins.

The implementation should be staged, but not split into partial verifier-red commits. Rename and method sharpening can proceed before extension wiring, while the extension patch itself must land atomically because the live verifier checks attach points, contribution `target_phase` names, and extension phase/contribution subroutine files on disk (`.claude/hooks/tests/test-extension-verify-gates.ts`). The extension should use the existing declarative extension system: `phases[]` insertion, `contributions[]` handoff merges, `activation_mode: insert-or-skip`, and `nesting: forbidden`, with no new orchestrator mode or persisted composed sequence (`.claude/docs/extensions.md`; `.claude/workflow/orchestrator/extension-composition.md`; `.claude/schemas/extension.schema.yaml`).

The strategy run should be invoked as a one-level blueprint excursion from a manual-shaped call phase, because `invokes_blueprint` is already the framework contract for pausing the caller, activating a callee blueprint, and returning to the caller after completion (`.claude/workflow/orchestrator/blueprint-call.md`). The existing strategy blueprint is still `seven-r-audit` and the strategy skill is still `test-audit-7r`, so the rename must preserve dispatch behavior while moving names and paths to Journey Strategy (`.claude/workspaces/strategy/blueprints/seven-r-audit.md`; `.claude/skills/test-audit-7r/SKILL.md`).

The distill lane belongs inside the strategy skill as a new `scope: distill` dispatch entry targeting `finalize/distill-business-strategy`, not as extension-local logic. The live skill already dispatches scope tokens to one leaf subroutine and keeps `finalize/` for terminal promotion behavior, so this is the smallest host-conformant addition (`.claude/skills/test-audit-7r/SKILL.md`; `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`).

The website-consumption lane should be explicit in both places the planning decision names: add `strategy_path` contributions to the five downstream website phases and add per-file strategy rows plus the four-dimension precedence paragraph to `business-data-discovery.md`. All three website blueprints currently share the needed phase names, including `info-gathering`, `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system`, so one extension manifest can serve all three attach targets (`.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`). Business-data discovery already has an explicit-path-first precedence section and proceeds without HALT on sparse folders, so the strategy rows should extend that table instead of creating a second discovery mechanism (`.claude/skills/_shared/business-data-discovery.md`).

# Recommended Direction

Use a four-workstream implementation plan:

1. Implementation-plan migration: rewrite `implementation/plan.md` from the synthesized planning plan before execution approval. The migrated plan should preserve the inherited intent, name concrete target surfaces, carry the rename-first order, and include the verification commands from the planning decision.
2. Rename workstream: perform the Journey Strategy rename across docs, blueprint, skill folder, deliverable paths, reference-index rows, and tests/fixtures in one atomic rename patch. Surviving `7R` text must be intentional R1-R7 slice terminology.
3. Method-sharpening workstream: update the methodology pack and mirrored strategy subroutine prose with research-backed sharpening only. Keep artifact members, phases, gates, and deliverable set unchanged.
4. Extension and consumption workstream: add the `journey-strategy-buildout` extension, attach it after `info-gathering` in the three website blueprints, add `scope: distill` plus `finalize/distill-business-strategy`, adapt `r0/record-intake` for extension-context brief derivation, add strategy discovery rows and precedence text, and run the extension-specific verifier tests before the broader framework verification.

I would make the implementation plan explicitly call out one sequencing rule: the extension manifest, website `extension_points`, `scope: distill` dispatch row, and actual distill subroutine must be committed together. The verifier already catches missing target phases and missing subroutine files, so a split patch would manufacture avoidable red state (`.claude/hooks/tests/test-extension-verify-gates.ts`).

# Risks

- The current implementation brief is stale scaffold text. If someone executes from it, they will miss the planning synthesis entirely.
- The rename can easily overreach by replacing every `7R` mention. Some references must stay because they name the R1-R7 journey slice, not the umbrella methodology.
- The source corpus can drift into scope creep. Each cited research improvement must map to sharper criteria, ordering, or quality bars only; no new phase, gate, deliverable, or capability.
- The distill subroutine can become a second analysis engine if its contract is not strict. It should transform completed run artifacts into `.spec/shared/business/strategy/` files and `SOURCE.md`, never invent missing strategy conclusions.
- Contribution inputs can collide with existing phase inputs if `strategy_path` is already introduced elsewhere during the patch. The composition runbook treats input collisions as errors, so verify the final handoff shape before approving (`.claude/workflow/orchestrator/extension-composition.md`).
- The multi-gate strategy excursion will make selected website builds pause after `info-gathering`; the operator-selection surface needs to make that visible so the pause is expected.

# Simpler Alternative

The smallest acceptable implementation is still the full planned shape, but with strict discipline on what changes:

- Keep the extension declarative: one manifest, one doc, no extension-system code changes.
- Keep the distill behavior inside the renamed strategy skill: one new scope row and one new finalize subroutine.
- Keep downstream consumption as data discovery plus `strategy_path` handoff input, not bespoke consumers.
- Keep verification to the already-named gates and broad framework verification, rather than adding a new verification mechanism inside this issue.

Anything smaller than that, such as only renaming docs or only adding strategy discovery rows, would not satisfy the approved planning outcome because clients would still lack the selectable strategy-driven website buildout.

# Checklist

- [ ] Rewrite `implementation/plan.md` from the planning synthesis before implementation execution is approved.
- [ ] Inventory all live `7r`, `7R`, `seven-r`, `test-audit-7r`, `seven-r-audit`, and `audit/7r-audit` references.
- [ ] Rename the umbrella surfaces to Journey Strategy while preserving intentional R1-R7 slice terminology.
- [ ] Update reference-index rows and any hooks/tests/fixtures/path constants touched by the rename.
- [ ] Build a source ledger for R0, R1-R7, and report craft improvements.
- [ ] Apply research-backed sharpening to the methodology docs and corresponding strategy skill subroutines without adding artifacts, gates, phases, or capabilities.
- [ ] Add `scope: distill` to the renamed strategy skill dispatch map and catalog.
- [ ] Add `finalize/distill-business-strategy` to write the nine strategy consumables plus `SOURCE.md`.
- [ ] Adapt `r0/record-intake` so extension-context intake can derive the brief from `.spec/shared/business/`, while preserving `client_brief_path` for standalone runs.
- [ ] Add `.claude/extensions/journey-strategy-buildout/extension.yaml` and `extension.md` with the two-phase excursion/distill shape and Phase Contracts coverage.
- [ ] Add `extension_points:` after `info-gathering` to `local-business-website`, `national-brand-website`, and `ecommerce-website`.
- [ ] Add `strategy_path` contributions to `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system`.
- [ ] Add per-file strategy rows and the four-dimension precedence paragraph to `business-data-discovery.md`.
- [ ] Verify unselected website blueprint composition remains baseline-equivalent.
- [ ] Run `bun .claude/hooks/tests/test-blueprint-extension-points.ts`.
- [ ] Run `bun .claude/hooks/tests/test-extension-verify-gates.ts`.
- [ ] Run `bun run hooks:verify`.
- [ ] Run `bun run framework:verify`.
- [ ] Inspect the final diff for accidental new artifacts, gates, phases, capabilities, or second-orchestrator behavior.

## Rebuttal Addendum

Claude's implementation position is directionally right and usefully sharper than mine in three places.

First, the execution plan should explicitly search and rewrite count-bearing strategy-skill prose when adding `scope: distill`. The live skill does not merely list an enum; it describes "18 blueprint producer scopes" in the dispatch prose, validates `scope` as one of "18 producer scopes", and repeats the "18 blueprint tokens" validation checklist. Adding a nineteenth scope without changing those sentences would leave the skill internally contradictory, so the implementation plan should promote Claude's grep-for-`18` item into the extension/consumption workstream (`.claude/skills/test-audit-7r/SKILL.md`).

Second, Claude is right that rename inventory must treat `SKILL.md` prose as a path-bearing surface. The current skill frontmatter and body name `audit/7r-audit`, `seven-r-audit`, `test-audit-7r`, and the default run path in multiple places, while the promotion subroutine also validates and declares `audit/7r-audit` as the shared deliverable name. A rename plan that only moves folders, blueprint names, and library references would miss behavior-significant text (`.claude/skills/test-audit-7r/SKILL.md`; `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`).

Third, Claude's collision and write-surface checks belong in the implementation plan. Extension contribution inputs merge with collision rejection, and the composition runbook halts on duplicate input keys, so `strategy_path` should be checked against the five target phase `inputs:` blocks before approval. The target website phases currently exist across all three blueprints, and `strategy_path` is not present in the targeted blueprint scan, so this is a confirmation step rather than a design fork (`.claude/docs/extensions.md`; `.claude/workflow/orchestrator/extension-composition.md`; `.claude/workspaces/website/blueprints/local-business-website.md`; `.claude/workspaces/website/blueprints/national-brand-website.md`; `.claude/workspaces/website/blueprints/ecommerce-website.md`).

My pushback is on converting the implementation plan into a hard commit choreography. The plan should require verifier-green atomic groups, not mandate an exact number of commits. Claude's "three commits plus one improvement commit series" is a good execution suggestion, but the lifecycle artifact should stay implementation-grade without binding the implementer to a commit count. The real invariant is: rename lands as one internally consistent rename change-set; each research-improvement slice keeps docs and matching subroutine prose together; extension manifest, attach points, dispatch row, real distill subroutine, and consumption wiring land together because the verifier resolves attach points, `target_phase`, and subroutine files on disk (`.claude/hooks/tests/test-extension-verify-gates.ts`; `.claude/hooks/tests/test-blueprint-extension-points.ts`).

I also would not put a placeholder literal such as `<from excursion completion handoff>` into the extension manifest. The schema permits `inputs:` on extension phases and permits `invokes_blueprint`, but `blueprint-call.md` describes the caller pause, callee activation, return summary, and frame clearing; it does not define a manifest-templating language for dynamically binding the callee run directory into the next extension phase. The implementation plan should require an early handoff-shape confirmation and then choose a concrete, framework-valid input strategy: either an existing handoff value that the orchestrator already emits, or the strategy skill's existing resolved default `run_path` rule from `client_slug`, with `SOURCE.md` recording the concrete resolved path. That keeps the no-glob-guess criterion without inventing manifest interpolation (`.claude/schemas/extension.schema.yaml`; `.claude/workflow/orchestrator/blueprint-call.md`; `.claude/skills/test-audit-7r/SKILL.md`).

So my synthesis recommendation after reading Claude is: adopt Claude's added implementation guardrails, especially the `18` prose rewrite, full path-bearing `SKILL.md` inventory, write-surface preflight, collision check, and run-path handoff confirmation. Keep Codex's plan-migration gate and "atomic where verifier-driven" framing. Do not freeze the execution brief to a specific commit count, and do not author dynamic-looking manifest placeholders unless a live framework contract supports them.

## Addendum Log

- 2026-07-02: Codex wrote the independent implementation position from the scaffold implementation brief, synthesized planning plan, configured grounding docs, and targeted live framework contracts.
- 2026-07-02: Codex rebutted Claude's independent implementation position, accepting the live-file guardrails while keeping atomicity defined by verifier constraints rather than exact commit count.
