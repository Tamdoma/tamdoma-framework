# Planning Brief

Issue root: `issues/open/improve-strategy-pipeline/`

## User Intent Snapshot

Requested change: Rename the 7R strategy methodology to **Journey Strategy** (umbrella rename; "7R" survives only as the accurate name of the R1–R7 journey slice inside it), improve every phase of the methodology using published external research without expanding capabilities, and add a framework extension that runs the full strategy after the website blueprints' `info-gathering` phase so paying strategy clients get a strategy-driven buildout.
Outcome sought: A renamed, research-sharpened Journey Strategy methodology, plus an operator-selectable extension whose distilled consumable lands in `.spec/shared/business/strategy/` and becomes downstream source of truth for architecture, writing, messaging, and design alongside the existing gathered business info.
Why this matters now: Clients who pay for strategy should get a website buildout grounded in that strategy, not only in the basic `.spec/shared/business/` intake files.
Constraints and exclusions: Do not stray from each phase's existing intent; sharpen methods only — no new artifacts, phases, or capabilities. Base website flow must be unchanged when the extension is not selected. Strategy deliverables stay in the strategy workspace exactly as today; only the distilled consumable is added.
Decision trigger: Operator selects the strategy extension for a client who has paid for strategy; all ten grill forks plus the five consultant items are settled — see Decision.

## Scope

- Umbrella rename to **Journey Strategy** across: pack spine (`7r-methodology.md` → `journey-strategy-methodology.md`), canon doc (`7r-journey-canon.md` → `journey-strategy-canon.md`), blueprint (`seven-r-audit` → `journey-strategy-audit`), skill (`test-audit-7r` → `test-audit-journey-strategy`), deliverable paths (`audit/7r-audit/` → `audit/journey-strategy/`), client-facing brand ("7R Tamdoma Framework" → "Tamdoma Journey Strategy"), plus every citing surface (reference index, hooks/tests, cross-references). "7R" is retained wherever it names the R1–R7 journey slice specifically (stage labels, journey-slice terminology, §7 table name).
- Research-backed improvement of all methodology phases (R0 intel components, R1–R7 execution method, report craft docs) in the knowledge pack AND in the `test-audit-journey-strategy` skill subroutines where they restate the improved method — so runs behave better, not just read better. Hard bar: sharpen technique, criteria, ordering, and quality bars only; each phase keeps its exact artifact set and intent.
- Author the registry extension `journey-strategy-buildout` under `.claude/extensions/` with two phases: (1) `journey-strategy-audit-call`, a manual-shaped excursion phase carrying `invokes_blueprint: strategy/journey-strategy-audit` that runs the full 21-phase strategy blueprint (all five gates including report + commercial close), and (2) `journey-strategy-distill`, running the strategy skill with `scope: distill` to write the strategy consumable into `.spec/shared/business/strategy/`.
- Add `scope: distill` to the strategy skill's scope enum and dispatch map, executing a new dedicated subroutine `finalize/distill-business-strategy`; the extension carries no ad-hoc logic.
- Declare `extension_points:` with `after_phase: info-gathering` (allowlisting only `journey-strategy-buildout`) on all three website blueprints: `local-business-website`, `national-brand-website`, `ecommerce-website` (all currently declare none; phase names are identical across the three, so one extension manifest serves all).
- Adapt the strategy intake so `r0/record-intake` can derive the client brief from the already-populated `.spec/shared/business/` folders (info, USP, competitors, goals, services) in extension context — a source-precedence rule inside the existing subroutine, not a mode flag or second subroutine; the existing `client_brief_path` lane stays for standalone runs, and operator notes are additive.
- Consumption wiring on both lanes: per-file strategy discovery rows in `.claude/skills/_shared/business-data-discovery.md` (one row per consumable so the right file lands in the right phase), plus extension `contributions[]` merging a `strategy_path` input into `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system`.
- Encode the precedence rule downstream as one paragraph inside the existing `## Precedence Rule` section of `business-data-discovery.md`: when `<business_data_path>/strategy/` exists, its files are authoritative for positioning, messaging, audience definition, and tone of voice; hard facts (addresses, hours, services offered, credentials, team) always come from the raw business folders. `journey-prescriptions.md` and `proof-and-trust.md` get full discovery rows and `strategy_path` availability but no precedence entry — they have no raw-folder counterpart, so no precedence conflict exists for them. Consumers surface, not silently trust, a consumable whose `SOURCE.md` provenance is older than the raw folders.

## Non-Goals

- No new strategy capabilities, no new phase in the strategy blueprint, no new artifacts in any methodology phase, no second orchestrator.
- No behavior change to website blueprints when the extension is not selected.
- No relocation of strategy deliverables: the strategy workspace run and its shared promotion stay exactly as the standard blueprint behaves today.
- No verify gates checking that downstream deliverables cite the strategy (operator declined the verify-gate lane); staleness is handled by `SOURCE.md` provenance and precedence wording only.
- No extension-system mechanism changes inside this issue (a separate seed, `issues/open/extension-merge-verification.md`, covers extension verification-lane hardening).
- The distill subroutine only transforms completed strategy run artifacts into the consumable files; it never reruns analysis, invents missing conclusions, or adds strategy deliverables.

## Deliverables

- Renamed methodology surfaces per the locked rename map (docs, blueprint, skill, deliverable paths, brand, citing surfaces).
- Improved methodology docs and matching skill subroutine prose per phase, each improvement grounded in cited external research and bounded by the sharpen-only bar.
- `.claude/extensions/journey-strategy-buildout/extension.yaml` + `extension.md` (two phases: excursion + distill; `### Coverage` Phase Contracts for the call-to-distill and distill-to-downstream boundaries; contributions to the five named target phases; insert-or-skip, nesting forbidden, mirroring the fixture-extension manifest shape).
- New `finalize/distill-business-strategy` subroutine in the strategy skill (plus `scope: distill` enum value and dispatch row) producing the consumable set:
  - `.spec/shared/business/strategy/positioning.md` ← R2 `relevance-architecture.md` (Positioning, Message Map) — feeds IA, wireframes, content.
  - `.spec/shared/business/strategy/audience-substrate.md` ← R0 substrate (VOC, OCEAN, valence, awareness) — feeds content writing, design persona.
  - `.spec/shared/business/strategy/voice-and-narrative.md` ← R3 (Narrative, Tone of Voice) + R4 `identity-worldview.md` — feeds brand voice consumers, design system.
  - `.spec/shared/business/strategy/content-pillars.md` ← R3 Content Pillars — feeds IA, content planning.
  - `.spec/shared/business/strategy/journey-prescriptions.md` ← substrate §7 (7R × prescription × channel) — feeds all phases, CTAs.
  - `.spec/shared/business/strategy/keywords-and-reach.md` ← R1 `reach-audit.md` (Keyword Universe, Segments, Channel Map) — feeds seo-planning.
  - `.spec/shared/business/strategy/conversion-and-nurture.md` ← R5 flows + `crm-model.md` — feeds goals/conversion, forms, CTAs.
  - `.spec/shared/business/strategy/proof-and-trust.md` ← R6 `reliance-system.md` + R7 `reality-plan.md` — feeds testimonials/credentials, trust sections.
  - `.spec/shared/business/strategy/SOURCE.md` ← provenance: strategy run path + per-file source artifacts; the distill phase receives the concrete run path from the excursion phase's completion handoff, never a glob guess.
- `extension_points:` blocks on the three website blueprints.
- Per-file strategy row set in `business-data-discovery.md` plus the precedence paragraph inside the existing `## Precedence Rule` section.
- Updated `reference-index.md` rows for every touched surface.

## Inputs Reviewed

- `.claude/skills/_shared/libraries/7r-methodology.md` (pack spine: R0 intel + R1–R7 + report craft, ownership seams, canonical terms).
- `.claude/skills/_shared/libraries/r1-r7-execution-method.md` (per-stage artifact schemas used to shape the consumable set).
- `.claude/workspaces/strategy/blueprints/seven-r-audit.md` (21-phase runnable blueprint, 4 commitment gates + commercial close, promote to shared prior state).
- `.claude/docs/extensions.md`, `.claude/schemas/extension.schema.yaml`, `.claude/workflow/orchestrator/extension-composition.md` (extension mechanism: insert-or-skip, attach points, contributions merge, `invokes_blueprint`).
- `.claude/workflow/orchestrator/blueprint-call.md` (one-level blueprint excursion semantics; excursion phase is manual-shaped with `invokes_blueprint`).
- `.claude/extensions/fixture-extension-proof/extension.yaml` (canonical manifest shape the new extension mirrors).
- `.claude/workspaces/website/blueprints/local-business-website.md`, `national-brand-website.md`, `ecommerce-website.md` (phase 1 `info-gathering` populates `.spec/shared/business/`; no `extension_points:` today; identical phase names across all three; existing `seo-audit-call` phases prove the manual-shaped `invokes_blueprint` call shape).
- `.claude/skills/_shared/business-data-discovery.md` (downstream discovery algorithm over `business_data_path`; existing `## Precedence Rule` section).
- `.claude/skills/test-audit-7r/SKILL.md` (scope-keyed dispatch: 18 producer scopes routed to one leaf subroutine each; `finalize/` partition holds the terminal `promote-deliverable` step).
- Operator grill answers, 2026-07-02 (all forks settled; recorded in this brief).
- Consultant positions, rebuttals, and deeper-debate rounds in `planning/claude.md` and `planning/codex.md`, 2026-07-02.

## Findings

- The extension schema already supports an extension phase with `invokes_blueprint: strategy/<blueprint>`, giving a one-level excursion into the strategy workspace — chosen mechanism; no duplication of the 21 phases. The `seo-audit-call` phases in all three website blueprints already use exactly the required shape (`skill: manual`, `checkpoint: false`, `actor: system`, `invokes_blueprint:`).
- The strategy skill dispatches by `scope`: every blueprint phase passes a scope key routed through a dispatch table to exactly one leaf subroutine. The distill phase therefore lands as a new `scope: distill` enum value plus dispatch row, not merely a new subroutine file.
- The strategy blueprint's `promote` phase promotes the curated pack to `.spec/shared/deliverables/audit/<name>/<client-slug>/`; promotion granularity fires once per deliverable name. Strategy-workspace promotion stays untouched; the buildout consumable is written by the extension's distill phase, not by promotion.
- All three website blueprints use identical names for every contribution target phase, so a single extension manifest with one `contributions[]` set serves local, national, and ecommerce.
- Downstream skills discover business data through `business_data_path` structural rows; the per-file `strategy/` rows plus explicit `strategy_path` contributions are the two consumption lanes (both elected).
- The website blueprints declare no `extension_points:` today; the attach point after `info-gathering` is a required additive blueprint edit (schema already allows top-level `extension_points:`).
- The strategy blueprint carries five operator gates (R0 substrate, R1, R4, R7, commercial-close report review); the operator elected the full gated run including report inside the buildout.
- The live extension verifier checks attach points, `target_phase` existence in each attaching blueprint, and contribution-subroutine on-disk resolution; use those existing gates. Because the verifier resolves subroutines and targets against disk, the manifest, attach points, dispatch row, and real distill subroutine must land in one atomic verifier-green patch — no intentional red intermediate state.

## Judge Synthesis

Both consultants converged on every material point; the debate resolved all five consultant-open items with no fork left for the operator.

- Extension id `journey-strategy-buildout`: proposed identically by both. Adopted.
- Distill subroutine: both placed it in `finalize/` beside `promote-deliverable` (Claude's partition argument); Codex's name `distill-business-strategy` won because the name should describe the durable domain contract downstream skills trust (business strategy under `.spec/shared/business/strategy/`), while the extension phase name carries the buildout context. Claude withdrew `distill-buildout-consumable`.
- Dispatch mechanism: Codex's `scope: distill` enum + dispatch-row specification adopted; Claude conceded it as the only host-conformant invocation path.
- Research contract: Codex's behavior-lock won as the durable contract (2–3 reputable sources per phase where useful, each mapped to a sharper criterion, ordering, or quality bar; hard rejection of any source implying new artifacts, gates, phases, or capabilities), with Claude's named corpus carried as a non-binding advisory seed so the research pass starts scoped rather than open-ended.
- Precedence width: Claude's four-dimension wording won; Codex conceded. Precedence names only dimensions where a raw-folder counterpart can compete (positioning, messaging, audience, tone); journey prescriptions and proof framing get discovery rows and `strategy_path` availability without a precedence entry.
- Sequencing: no real disagreement — rename first, improvement second, extension + consumption third; the extension workstream lands as one atomic verifier-green patch.
- Risk set: Claude's write-surface/gitignore check, multi-gate-pause visibility, stale-consumable posture, hooks-inventory breadth, and artifact-member diff check absorbed; Codex's distill-not-a-second-engine rule and explicit-inputs context transfer absorbed.
- An earlier Claude flag that this brief carried a stale `target_phase` finding was verified moot: the Findings and Doc/Code Tensions sections already record the corrected verifier behavior.

## Decision

All planning forks are settled; none are re-opened:

1. Rename depth: umbrella rename to Journey Strategy across all surfaces; "7R" kept for the R1–R7 slice. Name locked: **Journey Strategy** ("Tamdoma Journey Strategy" client-facing).
2. Improvement targets: knowledge pack docs + strategy skill subroutine prose. Bar: sharpen methods only, no new artifacts. Research contract: 2–3 reputable cited sources per phase where useful, each mapped to a sharper criterion, ordering, or quality bar; reject any source-driven change adding artifacts, gates, phases, or capabilities. Advisory starting corpus (non-binding; implementation may substitute better or more current sources): R0 — JTBD interviews, review-mining for VOC, search-intent classification; R1 — Bullseye channel prioritization (*Traction*), segment sizing; R2 — Dunford positioning (*Obviously Awesome*), Ries/Trout differentiation, message-map hierarchy testing; R3 — topic clusters/content pillars, StoryBrand narrative framing, NN/g four-dimension tone model; R4 — Sinek golden-circle framing, brand-archetype consistency; R5 — lifecycle-stage nurture, lead scoring, CRM field hygiene; R6 — Cialdini social proof, review-generation design, Edelman/Baymard trust research; R7 — digital PR, E-E-A-T signal building; report craft — Minto pyramid, evidence-first recommendations.
3. Extension attach targets: local-business-website, national-brand-website, ecommerce-website.
4. Run mechanism: `invokes_blueprint` excursion (no manifest phase duplication); extension id `journey-strategy-buildout`; phase names `journey-strategy-audit-call` and `journey-strategy-distill`.
5. Run posture: full run including report-build and commercial-close review; all five gates stay.
6. Brief source: `r0/record-intake` derives the brief from `.spec/shared/business/` in extension context via a source-precedence rule (operator notes additive; `client_brief_path` lane preserved for standalone runs).
7. Consumable shape: the nine distilled purpose-named files under `.spec/shared/business/strategy/` listed in Deliverables; strategy-workspace deliverables stay untouched.
8. Consumer: second extension phase executing `scope: distill` → `finalize/distill-business-strategy`, owned by the strategy skill.
9. Binding depth: both lanes (per-file discovery rows + explicit `strategy_path` contributions); no verify gates.
10. Precedence: strategy wins on positioning/messaging/audience/tone; raw business folders keep hard facts; no precedence entries for consumables without raw-folder counterparts; stale consumables are surfaced via `SOURCE.md` provenance, never silently trusted.
11. Execution order: rename → improvement → extension + consumption; the rename is one atomic change-set (inventory → `git mv` → cross-reference rewrite → `reference-index.md` → `hooks:verify` + `framework:verify` green); the extension workstream is one atomic verifier-green patch (manifest + attach points + dispatch row + real distill subroutine together).

## Detailed Checklist

- Rename workstream (first; one atomic change-set):
  - [ ] Inventory every surface citing `7r`/`7R`/`seven-r`/`test-audit-7r`/`seven-r-audit`/`audit/7r-audit` — libraries pack, blueprint, skill folder, hooks/tests/fixtures/path constants under `.claude/hooks/`, `reference-index.md`, cross-references.
  - [ ] `git mv` the library docs, blueprint file, and skill folder; rewrite all cross-references and deliverable-path constants in the same commit.
  - [ ] Keep "7R" where it names the R1–R7 slice (stage labels, §7 table, journey-slice prose); classify every surviving `7R` reference as intentional slice terminology or a bug.
  - [ ] Update `reference-index.md` rows; verify `bun run hooks:verify` and `framework:verify` green before committing.
- Improvement workstream (second):
  - [ ] Per phase (R0 components, R1–R7, report craft): research pass starting from the advisory corpus; build a source ledger; classify every improvement as sharper input criteria, ordering, quality bar, evidence expectation, or clearer non-goal.
  - [ ] Apply sharpen-only edits with inline citations to the library doc; mirror each improvement into the strategy skill subroutine that restates the method.
  - [ ] Mechanical bar check: diff each artifact's schema/member list before and after; any added or removed member is a violation.
- Extension workstream (third; one atomic verifier-green patch):
  - [ ] Verify no workspace-scoping hook or gitignore rule blocks or silently drops writes under `.spec/shared/business/strategy/` before building (the strategy blueprint needed an explicit gitignore exception for its shared promotion path).
  - [ ] Add `scope: distill` to the renamed strategy skill's scope enum and dispatch map.
  - [ ] Create `finalize/distill-business-strategy.md` producing the nine files + `SOURCE.md`, taking the strategy run path from the excursion completion handoff; transform-only, never re-analyze.
  - [ ] Adapt `r0/record-intake.md` with the business-folder source-precedence rule.
  - [ ] Author `.claude/extensions/journey-strategy-buildout/extension.yaml` (phase 1 `journey-strategy-audit-call`: `skill: manual`, `checkpoint: false`, `actor: system`, `invokes_blueprint: strategy/journey-strategy-audit`; phase 2 `journey-strategy-distill`: strategy skill, `scope: distill`, explicit inputs for run path and output path) and `extension.md` with `### Coverage` Phase Contracts.
  - [ ] Add `extension_points:` (`after_phase: info-gathering`, allowlisting only `journey-strategy-buildout`) to the three website blueprints.
  - [ ] Declare `contributions[]` merging `strategy_path: .spec/shared/business/strategy/` into exactly `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, `design-system`.
  - [ ] Document at the operator-selection surface that a selected extension makes website phase 1→2 a multi-gate, potentially multi-day pause.
  - [ ] Verify: `bun .claude/hooks/tests/test-blueprint-extension-points.ts`, `bun .claude/hooks/tests/test-extension-verify-gates.ts`, `bun run framework:verify` all green.
- Consumption workstream (with extension patch):
  - [ ] Add per-file strategy rows to the structural table in `business-data-discovery.md` (all nine consumables).
  - [ ] Add one precedence paragraph inside the existing `## Precedence Rule` section (four dimensions; hard facts stay raw; stale consumable surfaced, not silently trusted); no new heading.
  - [ ] Confirm downstream skills pick up `strategy/` via discovery in a dry run of the discovery table.
- Regression/preservation:
  - [ ] Unselected extension: composed sequence and ordinary handoffs byte-identical to baseline `phases[]` for all three blueprints.
  - [ ] Standalone strategy runs (outside the extension) behave exactly as today apart from the rename; scope dispatch still covers every producer scope plus `distill`.
  - [ ] Existing `.spec/shared/business/` intake structure and required-file validation unchanged.
  - [ ] Manually inspect the final diff for accidental new runtime behavior.

## Acceptance Criteria

- Every 7R-named umbrella surface carries the Journey Strategy name; "7R" remains only where it names the R1–R7 slice; all hooks/tests/verify gates pass after the rename.
- Each methodology phase doc shows research-grounded sharpening with citations, with artifact sets and phase intent unchanged (member-diff check clean per phase).
- Selecting the extension on any of the three website blueprints inserts the excursion + distill phases after `info-gathering`; the full gated strategy run executes; the nine consumable files exist under `.spec/shared/business/strategy/` with concrete run-path provenance in `SOURCE.md`.
- The five named downstream phases receive `strategy_path` in their handoffs; discovery exposes the per-file strategy rows to all `business_data_path` consumers; the precedence paragraph sits inside the existing `## Precedence Rule` section naming exactly the four locked dimensions.
- With the extension unselected, all three blueprints' effective sequences and handoffs are byte-identical to today.
- No intermediate commit leaves `extension.yaml` pointing at a missing subroutine or missing target phase.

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
- `.claude/extensions/fixture-extension-proof/extension.yaml`
- `.claude/workspaces/website/blueprints/local-business-website.md`
- `.claude/workspaces/website/blueprints/national-brand-website.md`
- `.claude/workspaces/website/blueprints/ecommerce-website.md`
- `.claude/skills/_shared/business-data-discovery.md`
- `.claude/skills/test-audit-7r/SKILL.md`
- `.claude/skills/test-audit-7r/subroutines/finalize/promote-deliverable.md`
- `.claude/hooks/tests/test-extension-verify-gates.ts`
- `issues/.scripts/lifecycle.ts`

## Doc/Code Tensions

- User language "framework extension mechanism ... phase after the first phase" resolves to: blueprint `extension_points:` with `after_phase: info-gathering` plus a registry extension under `.claude/extensions/`; all three website blueprints currently declare no `extension_points:` (schema allows it additively).
- User language "the 7r blueprint" resolves to `.claude/workspaces/strategy/blueprints/seven-r-audit.md`; "7R strategy" as a whole resolves to the methodology pack `.claude/skills/_shared/libraries/7r-*` + strategy blueprint + `test-audit-7r` skill — renamed umbrella-wide to Journey Strategy per the grill.
- User language "shared/business/.../ folder" resolves to `.spec/shared/business/` (created at project-init, populated during `info-gathering`); the strategy consumable is the new `strategy/` subfolder inside it, while strategy deliverables themselves stay in the strategy workspace.
- Extension contributions target phases by name; verified that `information-architecture`, `wireframing`, `seo-planning`, `content-writing-prep`, and `design-system` are identically named across all three website blueprints.
- Planning-brief assumption "No current verification catches a dangling `target_phase`" diverged from the live extension verifier: `test-extension-verify-gates.ts` checks each contribution target against every attaching blueprint and reports a missing `target_phase`. Keep this issue scoped to using that existing verifier, not adding a new mechanism; the residual verification gaps (contributed-inputs collisions, duplicate merged subroutines) are seeded separately in `issues/open/extension-merge-verification.md`.

## Addendum Log

- 2026-07-02: Issue created from operator request (rename + research-improve strategy methodology; extension after info-gathering running full strategy; deliverable consumed into `.spec/shared/business/` as downstream source of truth). Planning grill requested by operator.
- 2026-07-02: Planning grill round complete; operator settled all ten forks (Journey Strategy rename, sharpen-only improvement bar, three attach targets, excursion mechanism, full gated run, business-folder brief derivation, nine-file consumable, skill-owned distill subroutine, both binding lanes, positioning-over-facts precedence) and directed a separate seed for extension-system hardening if needed.
- 2026-07-02: Planning synthesis: merged both consultant positions, rebuttals, and deeper-debate rounds; resolved all five consultant items (id `journey-strategy-buildout`, `scope: distill` → `finalize/distill-business-strategy`, research-behavior contract with advisory corpus, four-dimension precedence paragraph in the existing section with per-file rows, rename-first atomic execution order); no fork escalated.
