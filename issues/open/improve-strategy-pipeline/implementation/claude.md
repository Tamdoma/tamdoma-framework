# Position

The planning brief is fully settled (11 locked decision items), so the implementation question is purely mechanical sequencing: how to land three change-sets — rename, improvement, extension+consumption — so that no intermediate commit is verifier-red and no locked decision drifts during execution. My position is that the plan's three workstreams map to exactly **three commits plus one improvement commit series**, executed in the locked order, with a machine-checkable gate between each.

Key implementation facts my position rests on:

- The skill spine hardcodes the producer-scope count as "18" in at least four places: the scope enum description, the Dispatch section ("dispatches the 18 blueprint producer scopes"), Step 1 validation ("one of the 18 producer scopes"), and the Validation Checklist ("`scope` is one of the 18 blueprint tokens") — adding `scope: distill` is therefore not just an enum edit plus a dispatch row; every count-bearing sentence must be rewritten in the same patch or the skill's own validation prose contradicts its enum (`.claude/skills/test-audit-7r/SKILL.md`).
- The deliverable path `audit/7r-audit/` appears inside the skill's input descriptions, Step 1 resolution rule, and Validation Checklist, not only in subroutines — the rename inventory must treat SKILL.md prose as path-bearing surface, not just frontmatter (`.claude/skills/test-audit-7r/SKILL.md`).
- The excursion phase shape is already proven verbatim in all three website blueprints: `skill: manual`, `checkpoint: false`, `actor: system`, `invokes_blueprint: seo/technical-seo-audit` — phase 1 of the extension copies this shape with the strategy target (`.claude/workspaces/website/blueprints/local-business-website.md`).
- The extension schema permits `scope:` and `inputs:` on extension phase entries and `invokes_blueprint:` with a package-qualified pattern, so phase 2 can carry `skill`, `scope: distill`, and explicit `inputs` (run path, output path) with no schema change (`.claude/schemas/extension.schema.yaml`).
- `contributions[].inputs` merges "with collision rejection"; `strategy_path` collides with no existing input key on the five target phases, but the atomic patch must confirm this against each blueprint's phase `inputs:` blocks before landing (`.claude/schemas/extension.schema.yaml`).
- `business-data-discovery.md` has exactly one structural table and one `## Precedence Rule` section; the nine per-file rows extend the table and the precedence paragraph extends the existing section, both without new headings (`.claude/skills/_shared/business-data-discovery.md`).
- The blueprint schema's top-level `extension_points:` is additive and regression-tested by `test-blueprint-extension-points.ts`; the composed-sequence baseline for unselected extensions is untouched because `extension_points:` never edits `phases[]` (`.claude/schemas/blueprint.schema.yaml`, `.claude/hooks/tests/test-blueprint-extension-points.ts`).

# Recommended Direction

Execute as four gated change-sets in the locked order.

**Change-set 1 — Rename (one atomic commit).** Build the inventory first with a repo-wide case-insensitive scan for `7r`, `seven-r`, and `audit/7r-audit` scoped to `.claude/` plus `package.json` scripts, classifying every hit as: (a) umbrella surface → rename, (b) R1–R7 slice terminology → keep, (c) path constant in hooks/tests → rewrite. Then in one commit: `git mv` `_shared/libraries/7r-methodology.md` → `journey-strategy-methodology.md`, `7r-journey-canon.md` → `journey-strategy-canon.md`, `workspaces/strategy/blueprints/seven-r-audit.md` → `journey-strategy-audit.md`, and the skill folder `test-audit-7r/` → `test-audit-journey-strategy/`; rewrite the skill frontmatter `name:`, the two `libraries.required` relative paths, all deliverable-path prose (`audit/7r-audit/` → `audit/journey-strategy/`), the blueprint's `skill:` references and doc title, the client-facing brand string, every hooks/tests reference, and the `reference-index.md` rows. The classification ledger (b-list) goes in the commit message or the implementation plan addendum — not a new doc file. Gate: `bun run hooks:verify` and `bun run framework:verify` green.

**Change-set 2 — Improvement (one commit per phase group, sequential).** For each phase (R0 components, R1–R7, report craft): research from the advisory corpus, record a per-phase source ledger, apply sharpen-only edits to the renamed library doc, and mirror into the matching skill subroutine in the same commit so doc and runtime prose never diverge across commits. Enforce the mechanical bar per phase: extract the artifact's member/schema list from the doc before and after the edit and diff them — any member add/remove reverts the edit. Grouping into ~4 commits (R0, R1–R3, R4–R7, report craft) keeps each reviewable without violating atomicity, since no commit here touches executable wiring.

**Change-set 3 — Extension + consumption (one atomic verifier-green commit).** Pre-flight first: confirm no gitignore rule or workspace-scoping hook drops writes under `.spec/shared/business/strategy/` (the strategy shared-promotion path needed an explicit exception, so check `.gitignore` and the write-guard hooks before authoring). Then in one commit: (1) `scope: distill` in the enum, dispatch row `distill -> finalize/distill-business-strategy`, catalog row in the Subroutines table, and rewrite of every "18"-count sentence to name the new total explicitly (e.g. "19 scopes: 18 producers plus `distill`"); (2) the `finalize/distill-business-strategy.md` subroutine — transform-only contract stated in its own non-goals, nine files plus `SOURCE.md`, run path taken from handoff inputs, HALT if any source artifact is missing rather than inventing content; (3) `r0/record-intake.md` source-precedence rule (business folders in extension context, `client_brief_path` lane preserved, operator notes additive); (4) `.claude/extensions/journey-strategy-buildout/extension.yaml` + `extension.md` with `### Coverage` Phase Contracts; (5) `extension_points:` blocks on the three website blueprints plus the multi-gate pause note at the operator-selection surface; (6) the nine discovery rows and the precedence paragraph in `business-data-discovery.md`; (7) `reference-index.md` rows for every new/changed surface. Gate: `bun .claude/hooks/tests/test-blueprint-extension-points.ts`, `bun .claude/hooks/tests/test-extension-verify-gates.ts`, `bun run framework:verify` all green.

**Change-set 4 — Regression sweep (no code, verification only).** Diff the three blueprints' `phases[]` against pre-issue baseline (must be byte-identical apart from the additive `extension_points:` block); dry-run the discovery table against a fixture `strategy/` folder; confirm standalone strategy dispatch still covers every producer scope plus `distill`; manual final-diff read for accidental runtime behavior.

Extension manifest shape I would author (mirroring the fixture manifest's field order, `.claude/extensions/fixture-extension-proof/extension.yaml`):

```yaml
id: journey-strategy-buildout
version: "1.0.0"
description: Runs the full gated Journey Strategy audit after info-gathering and distills it into .spec/shared/business/strategy/ for downstream buildout phases.
activation_mode: insert-or-skip
nesting: forbidden
phases:
  - name: journey-strategy-audit-call
    skill: manual
    checkpoint: false
    actor: system
    invokes_blueprint: strategy/journey-strategy-audit
  - name: journey-strategy-distill
    skill: test-audit-journey-strategy
    checkpoint: false
    scope: distill
    inputs:
      run_path: <from excursion completion handoff>
      strategy_output_path: .spec/shared/business/strategy/
contributions:
  - target_phase: information-architecture
    inputs:
      strategy_path: .spec/shared/business/strategy/
  - target_phase: wireframing
    inputs:
      strategy_path: .spec/shared/business/strategy/
  - target_phase: seo-planning
    inputs:
      strategy_path: .spec/shared/business/strategy/
  - target_phase: content-writing-prep
    inputs:
      strategy_path: .spec/shared/business/strategy/
  - target_phase: design-system
    inputs:
      strategy_path: .spec/shared/business/strategy/
```

The `run_path` transfer is the one place needing implementation-time confirmation against `blueprint-call.md`: how the excursion's completion handoff exposes the concrete run directory to the next extension phase. If the composition layer cannot thread it as a literal input value, the distill subroutine resolves it from `client_slug` using the skill's existing default-run-path rule — the same fallback the skill already defines for omitted `run_path` (`.claude/skills/test-audit-7r/SKILL.md`) — and `SOURCE.md` still records the resolved concrete path, satisfying the no-glob-guess criterion.

# Risks

1. **Count-bearing prose drift (highest likelihood).** The "18 scopes" phrasing lives in ≥4 SKILL.md locations plus the blueprint's phase-to-scope table and possibly hooks assertions; missing one leaves the skill self-contradictory. Mitigation: grep for `18` within the renamed skill and blueprint as a dedicated checklist item in change-set 3 (`.claude/skills/test-audit-7r/SKILL.md`).
2. **Rename blast radius in hooks.** Tests under `.claude/hooks/tests/` assert on literal skill names and paths (e.g. `test-extension-selection-flow.ts` asserts on file contents); the inventory scan must cover `.claude/hooks/` fully, including fixtures, or `hooks:verify` fails post-mv. Mitigation: inventory before any `git mv`, not after.
3. **Slice-vs-umbrella misclassification.** Over-renaming erases legitimate R1–R7 slice terminology (e.g. the canon's stage labels, §7 table); under-renaming leaves brand residue. Mitigation: the (b)-list classification ledger is reviewed as part of the rename commit, and the acceptance criterion "every surviving `7R` is intentional slice terminology" is checked by re-running the scan post-commit.
4. **Distill re-analysis creep.** A distill subroutine that "summarizes" is one prompt-drift away from re-deriving conclusions. Mitigation: the subroutine's own text must state the transform-only rule and HALT on missing sources; the nine-file mapping in the plan is copied into the subroutine as its extraction table.
5. **Write-surface block on `.spec/shared/business/strategy/`.** If a gitignore or pretool hook silently drops the distill output, the extension "succeeds" with an empty consumable. Mitigation: pre-flight check is the first item of change-set 3, before any authoring.
6. **Excursion run-path handoff shape.** If `blueprint-call.md` completion handoff does not expose the run directory, the manifest's `run_path` input needs the fallback above; deciding this late would break atomicity. Mitigation: read `blueprint-call.md` and the seo-audit-call handling before authoring the manifest, first thing in change-set 3.

# Simpler Alternative

Within the locked decisions the only defensible simplification is in change-set 2: instead of a per-phase source ledger file or addendum, put each phase's 2–3 citations inline in the edited doc section (the plan already requires inline citations) and let the commit message carry the criterion-mapping note. This drops a bookkeeping artifact without weakening the research contract. I do not recommend simplifying change-sets 1 or 3 — both atomicity requirements are verifier-driven, not stylistic.

# Checklist

- [ ] Change-set 1: inventory scan (`7r|7R|seven-r|audit/7r-audit` across `.claude/`, `package.json`) with a/b/c classification.
- [ ] Change-set 1: `git mv` four surfaces (two libraries, blueprint, skill folder) + rewrite frontmatter name, library relative paths, deliverable paths, blueprint skill refs, brand string, hooks/tests, `reference-index.md`.
- [ ] Change-set 1 gate: `bun run hooks:verify` + `bun run framework:verify` green; post-commit re-scan shows only intentional slice `7R`.
- [ ] Change-set 2: per phase group — advisory-corpus research, inline citations, mirrored subroutine edits in the same commit, member-diff clean.
- [ ] Change-set 3 pre-flight: gitignore/hook write-surface check for `.spec/shared/business/strategy/`; read `blueprint-call.md` for excursion completion-handoff run-path shape.
- [ ] Change-set 3: scope enum + dispatch row + catalog row + all "18"-count sentences rewritten.
- [ ] Change-set 3: `finalize/distill-business-strategy.md` (transform-only, nine files + `SOURCE.md`, HALT on missing sources).
- [ ] Change-set 3: `r0/record-intake.md` source-precedence rule.
- [ ] Change-set 3: extension manifest + `extension.md` Coverage contracts; `extension_points:` on three blueprints + pause note; discovery rows + precedence paragraph; `reference-index.md`.
- [ ] Change-set 3 gate: `test-blueprint-extension-points.ts`, `test-extension-verify-gates.ts`, `framework:verify` green in one commit.
- [ ] Change-set 4: blueprint `phases[]` baseline diff, discovery dry run, dispatch coverage check, manual final-diff read.

## Rebuttal Addendum

Codex's independent position and mine converge on every load-bearing structural call: rename first, sharpen second, extension + consumption last; the extension patch atomic and verifier-green because `test-extension-verify-gates.ts` resolves attach points, `target_phase` names, and subroutine files against disk (`.claude/hooks/tests/test-extension-verify-gates.ts`); `scope: distill` as a dispatch-map row owned by the strategy skill with the subroutine in `finalize/`; one manifest serving all three blueprints; both consumption lanes; no extension-system code changes. I endorse Codex's explicit sequencing rule that manifest, `extension_points:`, dispatch row, and distill subroutine commit together — it is the same atomicity constraint my change-set 3 encodes. I also accept Codex's `strategy_path` collision risk as worth a checklist line: my grounding found no existing `strategy_path` input key on the five target phases, but the atomic patch itself introduces the key in six places (five contributions plus the distill phase's own inputs), so the final composed handoff shape should be re-checked inside the patch, exactly as Codex proposes (`.claude/schemas/extension.schema.yaml`).

Three points where Codex's position, taken verbatim, would under-specify the execution brief:

1. **Workstream 1 ("implementation-plan migration") is the lifecycle's synthesis pass, not an execution workstream.** Codex is right that nobody should execute from the stale scaffold — but rewriting `implementation/plan.md` from the planning synthesis is precisely what the upcoming synthesis pass does in this consult lifecycle. Counting it as implementation workstream 1 double-books that step and implies the executor performs it; the migrated plan is the synthesis output the executor receives. The execution brief should carry three code workstreams plus a verification sweep, with plan migration handled by the process that is already running.
2. **The distill addition is wider than "dispatch map and catalog."** Codex's checklist adds `scope: distill` to the enum, dispatch map, and catalog, but the live skill hardcodes the producer-scope count as "18" in at least four prose locations — the enum description, the Dispatch lead-in, Step 1 validation, and the Validation Checklist — so an enum-plus-row edit leaves the skill's own validation prose contradicting its enum (`.claude/skills/test-audit-7r/SKILL.md`). The synthesis should carry the count-bearing-prose rewrite as an explicit item, plus a post-edit grep for the literal count inside the renamed skill and blueprint.
3. **The excursion-to-distill run-path handoff needs a named pre-flight and fallback.** The planning brief requires the distill phase to receive the concrete run path from the excursion's completion handoff, never a glob guess, but Codex's position does not say how that value threads through composition or what happens if `blueprint-call.md` exposes no literal path to the next extension phase. My position names the pre-flight (read `blueprint-call.md` and the live `seo-audit-call` handling before authoring the manifest) and the fallback (resolve from `client_slug` via the skill's existing default-run-path rule, with `SOURCE.md` recording the resolved concrete path) (`.claude/workflow/orchestrator/blueprint-call.md`; `.claude/skills/test-audit-7r/SKILL.md`). Deciding this mid-patch would break the atomicity both positions demand, so it belongs in the brief. The same applies to the write-surface pre-flight on `.spec/shared/business/strategy/`, which the planning checklist mandates but Codex's checklist drops.

Nothing in Codex's position conflicts with the locked planning decisions; these are completeness gaps in the execution contract, not direction disagreements. Synthesis should adopt the shared skeleton, fold in Codex's collision re-check and sequencing sentence, and carry my count-prose, run-path pre-flight/fallback, and write-surface pre-flight items so the atomic patch has no in-flight unknowns.

## Addendum Log

- 2026-07-02: Scaffold created.
- 2026-07-02: Independent implementation position written from the approved planning brief plus live-surface grounding (skill spine, extension schema, fixture manifest, website blueprint excursion shape, discovery doc, extension-point test lane).
- 2026-07-02: Rebuttal addendum written against Codex's independent implementation position.
