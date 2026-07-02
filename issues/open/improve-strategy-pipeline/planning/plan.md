# Planning Brief

Issue root: `issues/open/improve-strategy-pipeline/`

## User Intent Snapshot

Requested change: Rename the 7R strategy methodology to **Journey Strategy** (umbrella rename; "7R" survives only as the accurate name of the R1–R7 journey slice inside it), improve every phase of the methodology using published external research without expanding capabilities, and add a framework extension that runs the full strategy after the website blueprints' `info-gathering` phase so paying strategy clients get a strategy-driven buildout.
Outcome sought: A renamed, research-sharpened Journey Strategy methodology, plus an operator-selectable extension whose distilled consumable lands in `.spec/shared/business/strategy/` and becomes downstream source of truth for architecture, writing, messaging, and design alongside the existing gathered business info.
Why this matters now: Clients who pay for strategy should get a website buildout grounded in that strategy, not only in the basic `.spec/shared/business/` intake files.
Constraints and exclusions: Do not stray from each phase's existing intent; sharpen methods only — no new artifacts, phases, or capabilities. Base website flow must be unchanged when the extension is not selected. Strategy deliverables stay in the strategy workspace exactly as today; only the distilled consumable is added.
Decision trigger: Operator selects the strategy extension for a client who has paid for strategy; all forks below were settled by the operator in the planning grill on 2026-07-02.

## Scope

- Umbrella rename to **Journey Strategy** across: pack spine (`7r-methodology.md` → `journey-strategy-methodology.md`), canon doc (`7r-journey-canon.md` → `journey-strategy-canon.md`), blueprint (`seven-r-audit` → `journey-strategy-audit`), skill (`test-audit-7r` → `test-audit-journey-strategy`), deliverable paths (`audit/7r-audit/` → `audit/journey-strategy/`), client-facing brand ("7R Tamdoma Framework" → "Tamdoma Journey Strategy"), plus every citing surface (reference index, hooks/tests, cross-references). "7R" is retained wherever it names the R1–R7 journey slice specifically (stage labels, journey-slice terminology, §7 table name).
- Research-backed improvement of all methodology phases (R0 intel components, R1–R7 execution method, report craft docs) in the knowledge pack AND in the `test-audit-journey-strategy` skill subroutines where they restate the improved method — so runs behave better, not just read better. Hard bar: sharpen technique, criteria, ordering, and quality bars only; each phase keeps its exact artifact set and intent.
- Author one registry extension under `.claude/extensions/` with two phases: (1) an excursion phase carrying `invokes_blueprint: strategy/journey-strategy-audit` that runs the full 21-phase strategy blueprint (all five gates including report + commercial close), and (2) a distill/consume phase that writes the strategy consumable into `.spec/shared/business/strategy/`.
- Add a dedicated distill subroutine to the strategy skill (`test-audit-journey-strategy`) that the consume phase executes; the extension does not carry ad-hoc logic.
- Declare `extension_points:` with `after_phase: info-gathering` on all three website blueprints: `local-business-website`, `national-brand-website`, `ecommerce-website` (all currently declare none; phase names are identical across the three, so one extension manifest serves all).
- Adapt the strategy intake so `r0-intake-brief` can derive the client brief from the already-populated `.spec/shared/business/` folders (info, USP, competitors, goals, services) in extension context — no duplicate client interview; operator may add strategy-specific notes on top.
- Consumption wiring on both lanes: a `strategy/` discovery row set in `.claude/skills/_shared/business-data-discovery.md`, plus extension `contributions[]` merging a `strategy_path` input into `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system`.
- Encode the precedence rule downstream: strategy wins on positioning, messaging, audience, and tone when `.spec/shared/business/strategy/` exists; hard facts (addresses, hours, services offered, credentials) always come from the raw business folders.

## Non-Goals

- No new strategy capabilities, no new phase in the strategy blueprint, no new artifacts in any methodology phase, no second orchestrator.
- No behavior change to website blueprints when the extension is not selected.
- No relocation of strategy deliverables: the strategy workspace run and its shared promotion stay exactly as the standard blueprint behaves today.
- No verify gates checking that downstream deliverables cite the strategy (operator declined the verify-gate lane).
- No extension-system mechanism changes inside this issue (a separate seed covers extension-system hardening if needed).

## Deliverables

- Renamed methodology surfaces per the locked rename map (docs, blueprint, skill, deliverable paths, brand, citing surfaces).
- Improved methodology docs and matching skill subroutine prose per phase, each improvement grounded in cited external research and bounded by the sharpen-only bar.
- `.claude/extensions/<extension-id>/extension.yaml` + `extension.md` (two phases: excursion + distill; contributions to the five named target phases).
- New distill subroutine in the strategy skill producing the consumable set:
  - `.spec/shared/business/strategy/positioning.md` ← R2 `relevance-architecture.md` (Positioning, Message Map) — feeds IA, wireframes, content.
  - `.spec/shared/business/strategy/audience-substrate.md` ← R0 substrate (VOC, OCEAN, valence, awareness) — feeds content writing, design persona.
  - `.spec/shared/business/strategy/voice-and-narrative.md` ← R3 (Narrative, Tone of Voice) + R4 `identity-worldview.md` — feeds brand voice consumers, design system.
  - `.spec/shared/business/strategy/content-pillars.md` ← R3 Content Pillars — feeds IA, content planning.
  - `.spec/shared/business/strategy/journey-prescriptions.md` ← substrate §7 (7R × prescription × channel) — feeds all phases, CTAs.
  - `.spec/shared/business/strategy/keywords-and-reach.md` ← R1 `reach-audit.md` (Keyword Universe, Segments, Channel Map) — feeds seo-planning.
  - `.spec/shared/business/strategy/conversion-and-nurture.md` ← R5 flows + `crm-model.md` — feeds goals/conversion, forms, CTAs.
  - `.spec/shared/business/strategy/proof-and-trust.md` ← R6 `reliance-system.md` + R7 `reality-plan.md` — feeds testimonials/credentials, trust sections.
  - `.spec/shared/business/strategy/SOURCE.md` ← provenance: strategy run path + per-file source artifacts.
- `extension_points:` blocks on the three website blueprints.
- Strategy row set in `business-data-discovery.md` plus the precedence rule text.
- Updated `reference-index.md` rows for every touched surface.

## Inputs Reviewed

- `.claude/skills/_shared/libraries/7r-methodology.md` (pack spine: R0 intel + R1–R7 + report craft, ownership seams, canonical terms).
- `.claude/skills/_shared/libraries/r1-r7-execution-method.md` (per-stage artifact schemas used to shape the consumable set).
- `.claude/workspaces/strategy/blueprints/seven-r-audit.md` (21-phase runnable blueprint, 4 commitment gates + commercial close, promote to shared prior state).
- `.claude/docs/extensions.md`, `.claude/schemas/extension.schema.yaml`, `.claude/workflow/orchestrator/extension-composition.md` (extension mechanism: insert-or-skip, attach points, contributions merge, `invokes_blueprint`).
- `.claude/workflow/orchestrator/blueprint-call.md` (one-level blueprint excursion semantics; excursion phase is manual-shaped with `invokes_blueprint`).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` (phase 1 `info-gathering` populates `.spec/shared/business/`; no `extension_points:` today; identical phase names across all three).
- `.claude/skills/_shared/business-data-discovery.md` (downstream discovery algorithm over `business_data_path`).
- `.claude/skills/test-audit-7r/SKILL.md` (exists; executes the strategy blueprint).
- Operator grill answers, 2026-07-02 (all forks settled; recorded in this brief).

## Findings

- The extension schema already supports an extension phase with `invokes_blueprint: strategy/<blueprint>`, giving a one-level excursion into the strategy workspace — chosen mechanism; no duplication of the 21 phases.
- The strategy blueprint's `promote` phase promotes the curated pack to `.spec/shared/deliverables/audit/<name>/<client-slug>/`; promotion granularity fires once per deliverable name. Strategy-workspace promotion stays untouched; the buildout consumable is written by the extension's distill phase, not by promotion.
- All three website blueprints use identical names for every contribution target phase, so a single extension manifest with one `contributions[]` set serves local, national, and ecommerce.
- Downstream skills discover business data through `business_data_path` structural rows; the `strategy/` row plus explicit `strategy_path` contributions are the two consumption lanes (both elected).
- The website blueprints declare no `extension_points:` today; the attach point after `info-gathering` is a required additive blueprint edit (schema already allows top-level `extension_points:`).
- The strategy blueprint carries five operator gates (R0 substrate, R1, R4, R7, commercial-close report review); the operator elected the full gated run including report inside the buildout.
- The live extension verifier checks that an extension contribution's `target_phase` exists in each blueprint offering the extension; use that existing gate for target-phase drift. Out of scope here: adding new extension-system mechanisms beyond the selected Journey Strategy extension.

## Decision Framing

All planning forks were settled by the operator in the grill (2026-07-02); none are re-opened:

1. Rename depth: umbrella rename to Journey Strategy across all surfaces; "7R" kept for the R1–R7 slice. Name locked: **Journey Strategy** ("Tamdoma Journey Strategy" client-facing).
2. Improvement targets: knowledge pack docs + strategy skill subroutine prose. Bar: sharpen methods only, no new artifacts.
3. Extension attach targets: local-business-website, national-brand-website, ecommerce-website.
4. Run mechanism: `invokes_blueprint` excursion (no manifest phase duplication).
5. Run posture: full run including report-build and commercial-close review; all five gates stay.
6. Brief source: `r0-intake-brief` derives the brief from `.spec/shared/business/` in extension context.
7. Consumable shape: the nine distilled purpose-named files under `.spec/shared/business/strategy/` listed in Deliverables; strategy-workspace deliverables stay untouched.
8. Consumer: second extension phase executing a dedicated distill subroutine owned by the strategy skill.
9. Binding depth: both lanes (discovery row + explicit `strategy_path` contributions); no verify gates.
10. Precedence: strategy wins on positioning/messaging/audience/tone; raw business folders keep hard facts.

Remaining planning work for the consultants: the exact extension id, the distill subroutine's partition/name, the research corpus per phase, how the precedence rule is worded into `business-data-discovery.md`, and the rename execution order that keeps hooks/tests green mid-change.

## Detailed Checklist

- Rename workstream:
  - [ ] Inventory every surface citing `7r`/`seven-r`/`test-audit-7r` (libraries pack, blueprint, skill, hooks/tests, `reference-index.md`, deliverable path constants).
  - [ ] Apply the locked rename map; keep "7R" where it names the R1–R7 slice (stage labels, §7 table, journey-slice prose).
  - [ ] Re-point all pack cross-references and the reference index; verify `bun run hooks:verify` and `framework:verify` stay green.
- Improvement workstream:
  - [ ] Per phase (R0 components, R1–R7, report craft): gather external best-practice research; record citations; apply sharpen-only improvements to the library doc.
  - [ ] Mirror each improvement into the strategy skill subroutine that restates the method.
  - [ ] Confirm no artifact schema gained or lost a member (sharpen-only bar).
- Extension workstream:
  - [ ] Author `.claude/extensions/<id>/extension.yaml` (two phases: manual-shaped excursion with `invokes_blueprint: strategy/journey-strategy-audit`; distill phase running the strategy skill's new subroutine) and `extension.md` with `### Coverage` Phase Contracts.
  - [ ] Add `extension_points:` (`after_phase: info-gathering`) to the three website blueprints.
  - [ ] Declare `contributions[]` merging `strategy_path: .spec/shared/business/strategy/` into `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, `design-system`.
  - [ ] Verify extension registry validation (`framework:verify`, `test-extension-verify-gates`) passes.
- Consumption workstream:
  - [ ] Build the distill subroutine producing the nine consumable files with provenance in `SOURCE.md`.
  - [ ] Adapt `r0-intake-brief` intake to derive the brief from `.spec/shared/business/` when invoked via the extension.
  - [ ] Add the strategy rows to `business-data-discovery.md` with the precedence rule (strategy wins positioning/messaging/audience/tone; raw folders keep facts).
  - [ ] Confirm downstream skills pick up `strategy/` via discovery in a dry run of the discovery table.
- Regression/preservation:
  - [ ] Unselected extension: composed sequence equals baseline `phases[]` for all three blueprints.
  - [ ] Standalone strategy runs (outside the extension) behave exactly as today apart from the rename.
  - [ ] Existing `.spec/shared/business/` intake structure and required-file validation unchanged.

## Acceptance Criteria

- Every 7R-named umbrella surface carries the Journey Strategy name; "7R" remains only where it names the R1–R7 slice; all hooks/tests/verify gates pass after the rename.
- Each methodology phase doc shows research-grounded sharpening with citations, with artifact sets and phase intent unchanged.
- Selecting the extension on any of the three website blueprints inserts the excursion + distill phases after `info-gathering`; the full gated strategy run executes; the nine consumable files exist under `.spec/shared/business/strategy/` with provenance.
- The five named downstream phases receive `strategy_path` in their handoffs; discovery exposes the strategy rows to all `business_data_path` consumers; the precedence rule is recorded where consumers read it.
- With the extension unselected, all three blueprints' effective sequences and handoffs are byte-identical to today.

## Done Means

The methodology runs under the Journey Strategy name with sharpened phases, and a selected extension runs the full gated strategy after info-gathering, distilling it into `.spec/shared/business/strategy/` where every downstream architecture, writing, and design phase consumes it as the positioning source of truth beside the raw business facts.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/skills/_shared/libraries/7r-methodology.md`
- `.claude/skills/_shared/libraries/r1-r7-execution-method.md`
- `.claude/workspaces/strategy/blueprints/seven-r-audit.md`
- `.claude/docs/extensions.md`
- `.claude/schemas/extension.schema.yaml`
- `.claude/workflow/orchestrator/extension-composition.md`
- `.claude/workflow/orchestrator/blueprint-call.md`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/skills/test-audit-7r/SKILL.md`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- User language "framework extension mechanism ... phase after the first phase" resolves to: blueprint `extension_points:` with `after_phase: info-gathering` plus a registry extension under `.claude/extensions/`; all three website blueprints currently declare no `extension_points:` (schema allows it additively).
- User language "the 7r blueprint" resolves to `.claude/workspaces/strategy/blueprints/seven-r-audit.md`; "7R strategy" as a whole resolves to the methodology pack `.claude/skills/_shared/libraries/7r-*` + strategy blueprint + `test-audit-7r` skill — renamed umbrella-wide to Journey Strategy per the grill.
- User language "shared/business/.../ folder" resolves to `.spec/shared/business/` (created at project-init, populated during `info-gathering`); the strategy consumable is the new `strategy/` subfolder inside it, while strategy deliverables themselves stay in the strategy workspace.
- Extension contributions target phases by name; verified that `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system` are identically named across all three website blueprints.
- Planning-brief assumption "No current verification catches a dangling `target_phase`" diverged from the live extension verifier: `test-extension-verify-gates.ts` checks each contribution target against every attaching blueprint and reports a missing `target_phase`. Keep this issue scoped to using that existing verifier, not adding a new mechanism.

## Addendum Log

- 2026-07-02: Issue created from operator request (rename + research-improve strategy methodology; extension after info-gathering running full strategy; deliverable consumed into `.spec/shared/business/` as downstream source of truth). Planning grill requested by operator.
- 2026-07-02: Planning grill round complete; operator settled all ten forks (Journey Strategy rename, sharpen-only improvement bar, three attach targets, excursion mechanism, full gated run, business-folder brief derivation, nine-file consumable, skill-owned distill subroutine, both binding lanes, positioning-over-facts precedence) and directed a separate seed for extension-system hardening if needed.
