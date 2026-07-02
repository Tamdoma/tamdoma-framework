# Implementation Plan

Issue root: `issues/open/improve-strategy-pipeline/`
Inherited decision context: `planning/plan.md` (11 locked decisions; none re-opened here).

## Inherited Intent Snapshot

Requested change: Rename the 7R strategy methodology to **Journey Strategy** (umbrella rename; "7R" survives only as the name of the R1–R7 journey slice), research-sharpen every methodology phase without capability expansion, and add the registry extension `journey-strategy-buildout` that runs the full gated strategy blueprint after the website blueprints' `info-gathering` phase and distills it into `.spec/shared/business/strategy/` for downstream consumption.
Execution outcome sought: All three workstreams landed in the locked order — rename, improvement, extension + consumption — with every intermediate committed state verifier-green and no locked planning decision drifting during execution.
Why this implementation matters now: Planning is approved; clients who pay for strategy should get a strategy-driven buildout, and the framework surfaces to deliver it are fully specified.
Constraints and exclusions: Sharpen methods only — no new artifacts, phases, gates, or capabilities; base website flow byte-identical when the extension is not selected; strategy-workspace deliverables untouched; no extension-system mechanism changes (seeded separately in `issues/open/extension-merge-verification.md`); no verify gates on downstream strategy citation.
Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Everything here is declarative manifest/doc/prose work riding existing mechanisms — extension registry, `invokes_blueprint` excursion, scope dispatch, discovery table; no new orchestrator behavior.
Execution trigger: Implementation synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

Three code change-sets executed in the locked order, plus a closing regression sweep. Atomicity is defined by verifier constraints, not by a mandated commit count: each change-set must leave the repository verifier-green when committed, the rename must be internally consistent within its change-set, each improvement slice must keep the library doc and its mirrored skill subroutine together, and the extension change-set must land manifest, attach points, dispatch row, distill subroutine, and consumption wiring together because `test-extension-verify-gates.ts` resolves attach points, contribution `target_phase` names, and subroutine files on disk. Commit grouping within those invariants (e.g. one improvement commit per phase group) is implementer's choice.

## Non-Goals

- No new strategy capabilities, blueprint phases, methodology artifacts, or second orchestrator.
- No behavior change to any website blueprint when the extension is not selected.
- No relocation of strategy-workspace deliverables or changes to the strategy blueprint's promotion behavior.
- No extension-system code or verification-mechanism changes; the existing verifier lane is used as-is.
- The distill subroutine transforms completed strategy run artifacts only; it never re-analyzes, invents conclusions, or adds deliverables.
- No manifest-templating or dynamic-interpolation constructs the framework does not define.

## Deliverables

Carried verbatim from the approved planning brief (`planning/plan.md` Deliverables): renamed methodology surfaces per the locked rename map; sharpened methodology docs plus mirrored skill subroutine prose with inline citations; `.claude/extensions/journey-strategy-buildout/extension.yaml` + `extension.md` with `### Coverage` Phase Contracts; `scope: distill` + `finalize/distill-business-strategy` producing the nine consumables plus `SOURCE.md` under `.spec/shared/business/strategy/`; `r0/record-intake` source-precedence rule; `extension_points:` blocks on the three website blueprints; nine per-file discovery rows plus the four-dimension precedence paragraph in `business-data-discovery.md`; updated `reference-index.md` rows for every touched surface.

## Risks

1. **Count-bearing prose drift (highest likelihood).** The strategy skill hardcodes "18" producer scopes in at least four prose locations (enum description, Dispatch lead-in, Step 1 validation, Validation Checklist); adding `scope: distill` without rewriting every count-bearing sentence leaves the skill self-contradictory. Mitigation: dedicated grep-for-`18` item inside change-set 3, plus post-edit re-grep (`.claude/skills/test-audit-7r/SKILL.md`).
2. **Rename blast radius.** `SKILL.md` prose and `finalize/promote-deliverable.md` are path-bearing surfaces (`audit/7r-audit/`, default run path, shared deliverable name), and hooks/tests under `.claude/hooks/` assert on literal names and paths. Mitigation: full inventory scan before any `git mv`, covering `.claude/` (hooks, tests, fixtures included) and `package.json`.
3. **Slice-vs-umbrella misclassification.** Over-renaming erases legitimate R1–R7 slice terminology; under-renaming leaves brand residue. Mitigation: classify every scan hit as (a) rename, (b) keep-as-slice, (c) path-constant rewrite; re-run the scan post-commit and confirm every surviving `7R` is class (b).
4. **Excursion run-path handoff shape.** `blueprint-call.md` defines caller pause, callee activation, return summary, and frame clearing — not a manifest-templating language for binding the callee run directory into the next extension phase. Mitigation: pre-flight confirmation of the handoff shape before authoring the manifest, then one of two concrete framework-valid strategies (see change-set 3, item 0b); no placeholder literals in `extension.yaml`.
5. **Write-surface block on `.spec/shared/business/strategy/`.** A gitignore rule or write-guard hook could silently drop distill output (the strategy shared-promotion path needed an explicit gitignore exception). Mitigation: pre-flight check is the first item of change-set 3.
6. **Distill re-analysis creep.** Mitigation: the subroutine's own text states the transform-only rule, embeds the nine-file source mapping as its extraction table, and HALTs on missing source artifacts rather than inventing content.
7. **`strategy_path` input collision.** Contribution inputs merge with collision rejection; the key does not exist on the five target phases today, but the patch itself introduces it in six places. Mitigation: re-check the final composed handoff shape against each blueprint's phase `inputs:` blocks inside the change-set (`.claude/workflow/orchestrator/extension-composition.md`).
8. **Improvement scope creep.** Each cited source must map to a sharper criterion, ordering, or quality bar only. Mitigation: per-phase member-diff check — extract each artifact's member/schema list before and after the edit; any member add/remove reverts the edit.
9. **Unexpected multi-day pause.** A selected extension makes website phase 1→2 a multi-gate, potentially multi-day pause. Mitigation: pause note at the operator-selection surface, landed with the extension change-set.

## Ordered Execution Structure

**Change-set 1 — Rename (one atomic, internally consistent change-set).**

1. Inventory: repo-wide case-insensitive scan for `7r`, `seven-r`, `audit/7r-audit` across `.claude/` and `package.json`; classify every hit as (a) umbrella → rename, (b) R1–R7 slice → keep, (c) path constant in hooks/tests → rewrite. The (b)-classification ledger goes in the commit message or this plan's Addendum Log — no new doc file.
2. `git mv`: `_shared/libraries/7r-methodology.md` → `journey-strategy-methodology.md`; `_shared/libraries/7r-journey-canon.md` → `journey-strategy-canon.md`; `workspaces/strategy/blueprints/seven-r-audit.md` → `journey-strategy-audit.md`; skill folder `test-audit-7r/` → `test-audit-journey-strategy/`.
3. Rewrite in the same change-set: skill frontmatter `name:`; the two `libraries.required` relative paths; all deliverable-path prose (`audit/7r-audit/` → `audit/journey-strategy/`) in `SKILL.md` and `finalize/promote-deliverable.md`; blueprint `skill:` references and doc title; client-facing brand string ("7R Tamdoma Framework" → "Tamdoma Journey Strategy"); every hooks/tests/fixture reference; `reference-index.md` rows.
4. Gate: `bun run hooks:verify` and `bun run framework:verify` green; post-commit re-scan shows only intentional slice `7R`.

**Change-set 2 — Improvement (sequential slices; doc + mirrored subroutine together per slice).**

Per phase group (R0 components, R1–R3, R4–R7, report craft — grouping advisory, mirror-together rule binding):

1. Research pass starting from the planning brief's advisory corpus (non-binding; better or more current sources may substitute); 2–3 reputable cited sources per phase where useful, each mapped to a sharper criterion, ordering, or quality bar; reject any source-driven change adding artifacts, gates, phases, or capabilities.
2. Apply sharpen-only edits with inline citations to the renamed library doc; mirror each improvement into the strategy skill subroutine that restates the method in the same change-set. Inline citations are the source ledger; the commit message carries the criterion-mapping note.
3. Mechanical bar per phase: diff each artifact's member/schema list before and after; any member add/remove is a violation and reverts the edit.

**Change-set 3 — Extension + consumption (one atomic verifier-green change-set).**

Pre-flight (before authoring anything):

- 0a. Confirm no gitignore rule or write-guard hook blocks or silently drops writes under `.spec/shared/business/strategy/`.
- 0b. Read `.claude/workflow/orchestrator/blueprint-call.md` and the live `seo-audit-call` handling to confirm how the excursion's completion handoff exposes the concrete strategy run directory. Then commit to one concrete input strategy: (i) if the orchestrator already emits a handoff value the next extension phase can receive, declare that real value as the distill phase's `run_path` input; (ii) otherwise omit `run_path` and let the distill subroutine resolve it from `client_slug` via the skill's existing default-run-path rule. Either way `SOURCE.md` records the concrete resolved run path — never a glob guess — and no placeholder literal appears in `extension.yaml`.

Then, in one change-set:

1. `scope: distill` in the skill's scope enum; dispatch row `distill -> finalize/distill-business-strategy`; catalog row in the Subroutines table; rewrite every count-bearing "18" sentence (enum description, Dispatch lead-in, Step 1 validation, Validation Checklist, and any blueprint/hook occurrence found by grep) to name the new total explicitly (e.g. "19 scopes: 18 producers plus `distill`").
2. `finalize/distill-business-strategy.md`: transform-only contract stated in its own non-goals; produces the nine consumables plus `SOURCE.md` per the planning brief's per-file source mapping (embedded in the subroutine as its extraction table); HALT on any missing source artifact.
3. `r0/record-intake.md`: source-precedence rule — derive the brief from `.spec/shared/business/` folders in extension context; `client_brief_path` lane preserved for standalone runs; operator notes additive. No mode flag, no second subroutine.
4. `.claude/extensions/journey-strategy-buildout/extension.yaml` mirroring the fixture manifest's shape (`id`, `version`, `description`, `activation_mode: insert-or-skip`, `nesting: forbidden`): phase 1 `journey-strategy-audit-call` (`skill: manual`, `checkpoint: false`, `actor: system`, `invokes_blueprint: strategy/journey-strategy-audit`); phase 2 `journey-strategy-distill` (renamed strategy skill, `scope: distill`, explicit `inputs` per the 0b decision including `strategy_output_path: .spec/shared/business/strategy/`); `contributions[]` merging `strategy_path: .spec/shared/business/strategy/` into exactly `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, `design-system`. Plus `extension.md` with `### Coverage` Phase Contracts for the call-to-distill and distill-to-downstream boundaries.
5. `extension_points:` (`after_phase: info-gathering`, allowlisting only `journey-strategy-buildout`) on `local-business-website`, `national-brand-website`, `ecommerce-website`; multi-gate pause note at the operator-selection surface.
6. `business-data-discovery.md`: nine per-file strategy rows appended to the existing structural table; one precedence paragraph inside the existing `## Precedence Rule` section (strategy wins on positioning, messaging, audience, tone; hard facts stay raw; no precedence entries for `journey-prescriptions.md`/`proof-and-trust.md`; stale consumables surfaced via `SOURCE.md` provenance, never silently trusted); no new headings.
7. `reference-index.md` rows for every new or changed surface.
8. In-patch collision re-check: confirm `strategy_path` collides with no existing input key in any of the five target phases' `inputs:` blocks across all three blueprints.
9. Gate: `bun .claude/hooks/tests/test-blueprint-extension-points.ts`, `bun .claude/hooks/tests/test-extension-verify-gates.ts`, `bun run framework:verify` all green in the committed state.

**Change-set 4 — Regression sweep (verification only, no code).**

1. Diff all three blueprints' `phases[]` against the pre-issue baseline: byte-identical apart from the additive top-level `extension_points:` block.
2. Dry-run the discovery table against a fixture `strategy/` folder; confirm downstream skills pick up the per-file rows.
3. Confirm scope dispatch covers every producer scope plus `distill`; standalone strategy runs behave exactly as today apart from the rename.
4. Manual final-diff read for accidental new artifacts, gates, phases, capabilities, or second-orchestrator behavior.

## Review Addendum

Pending.

## Regression Checklist

- [x] Unselected extension: composed sequence and ordinary handoffs byte-identical to baseline `phases[]` for all three website blueprints.
- [x] Standalone strategy runs (outside the extension) unchanged apart from the rename; every producer scope still dispatches to its leaf subroutine.
- [x] `.spec/shared/business/` intake structure and required-file validation unchanged.
- [x] Post-rename scan: every surviving `7R` classified as intentional R1–R7 slice terminology.
- [x] Post-distill-addition grep: no residual "18"-count sentence contradicting the enum.
- [x] Member-diff clean per improved phase (no artifact member added or removed).
- [x] `bun run hooks:verify`, `bun run framework:verify`, `bun .claude/hooks/tests/test-blueprint-extension-points.ts`, `bun .claude/hooks/tests/test-extension-verify-gates.ts` all green at each change-set boundary that touches their surfaces.
- [x] Final diff inspected for accidental runtime behavior.

## Rollout Notes

- Execution order is locked: rename → improvement → extension + consumption. Change-set 3 must not begin before change-set 1 is committed, because the manifest and dispatch row reference the renamed skill and blueprint names.
- The extension is operator-selectable (`insert-or-skip`); nothing activates for existing projects unless selected, so no data or state migration exists. The only operator-visible rollout surface is the multi-gate pause note.
- The two pre-flights (0a write surface, 0b run-path handoff) run before any change-set 3 authoring so no unknown is resolved mid-patch.

## Done Means

The methodology runs under the Journey Strategy name with research-sharpened phases, and selecting `journey-strategy-buildout` on any of the three website blueprints runs the full gated strategy after `info-gathering` and distills it into `.spec/shared/business/strategy/`, where discovery rows and `strategy_path` handoffs make it the positioning source of truth beside the raw business facts — with all verifier gates green and unselected blueprints byte-identical to today.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/test-audit-7r/SKILL.md`
- `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`
- `.claude/schemas/extension.schema.yaml`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/docs/extensions.md`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/workflow/orchestrator/blueprint-call.md`
- `.claude/extensions/fixture-extension-proof/extension.yaml`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `.claude/hooks/tests/test-blueprint-extension-points.ts`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- `blueprint-call.md` defines excursion pause/activation/return semantics but no manifest-templating mechanism for binding the callee's run directory into a following extension phase; the plan therefore forbids placeholder literals in `extension.yaml` and mandates the 0b pre-flight with two concrete fallback strategies (existing handoff value, or the skill's default run-path rule from `client_slug`).
- The strategy skill's own prose is behavior-significant: scope counts ("18") and deliverable paths (`audit/7r-audit/`) live in validation sentences, not just frontmatter, so both the rename and the distill addition treat `SKILL.md` prose as a first-class rewrite surface.
- Inherited from planning: the live extension verifier already checks dangling `target_phase` and on-disk subroutines (`test-extension-verify-gates.ts`); residual merge-verification gaps are out of scope here, seeded in `issues/open/extension-merge-verification.md`.

## Addendum Log

- 2026-07-02: Scaffold created at issue creation.
- 2026-07-02: Implementation synthesis: merged both consultant positions and rebuttals. Adopted the shared four-change-set skeleton; adopted Claude's guardrails ("18"-count prose rewrite, path-bearing SKILL.md inventory, write-surface and run-path pre-flights, member-diff bar); adopted Codex's atomicity-by-verifier-invariant framing over a mandated commit count and its rejection of placeholder manifest literals in favor of the 0b concrete input strategy; plan migration recognized as this synthesis pass itself, leaving three code change-sets plus a regression sweep.
