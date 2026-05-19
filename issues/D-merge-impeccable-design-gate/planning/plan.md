# Planning Brief — Impeccable Design Gate

## User Intent Snapshot

**Requested change.** Build a portable, framework-owned anti-AI-slop quality gate for the design domain that mirrors the existing anti-AI-smell gate the write domain already ships at `_shared/libraries/humanizer-contract/`. The gate must apply uniformly across every `design-`-prefixed skill in every blueprint, with strict blocking on P0/P1/P2 severity bands and written workspace-level exceptions allowed.

**Outcome sought.** Every blueprint that contains `design-`-prefixed phases dispatches a deterministic anti-AI-slop validation step bound to a single shared library before the phase can reach a user checkpoint. Pass-1 (static-source) deterministic detectors block on P0/P1/P2 findings; pass-2 (rendered) LLM-judge critique ships in documented HALT mode mirroring the precedent in `test-audit-backlink-portfolio`'s `analysis/anti-ai-smell` validator.

**Why this matters now.** A consumer-project Phase 8 (`design-create-mockup`) deliverable shipped with at least thirteen AI-slop tells across surface treatments, compositional templates, and chromatic drift. No framework hook, skill, principle, schema, or checkpoint contract caught any of the tells before the operator did. The operator's hand-fix using an externally-sourced critique skill (`pbakaus/impeccable`) was non-reproducible, non-portable, and undocumented as a framework contract. The framework already treats anti-AI-detection as a first-class quality concern for write work and must do the same for design work.

**Constraints and exclusions.** Forward-only — no retroactive re-audit of in-flight workspaces. No new model dependencies. No autonomous upstream sync. No bypass flag (waivers go through a written workspace exceptions file with per-occurrence justification). No license-incompatible vendoring. PBN-flavored design skills (`design-pick-from-pool`, `design-bootstrap-image-slots`) keep pass-1 deterministic binding but may opt out of pass-2 LLM critique because deterministic-by-design SVG slot bootstraps produce contextually meaningless rendered output.

**Decision trigger.** Approval of this planning brief unblocks implementation planning. Implementation cannot begin until the open decision forks below are resolved either in-brief or by the user.

## Scope

### In scope

1. **New shared library** at `.claude/skills/_shared/libraries/impeccable-design-contract/` mirroring the `humanizer-contract` shape: `INDEX.md` resolver registry, `SKILL.md` vendored upstream definition, `two-pass-audit.md` runtime contract, `bibliography.md`, `caveat.md`, `exceptions.md` (zero-entry default), `upstream-provenance.json` (commit hash + last sync timestamp), `rules/` for pass-1 deterministic detectors, `heuristics/` for pass-2 LLM-judge rubrics, `reference/` for verbatim vendored upstream files with attribution, `fixtures/` with pass/fail samples per rule plus a verifier script.
2. **New validation subroutine as a local target on the new audit skill** at `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` that consumes the shared library, runs pass-1 against the design-phase artifacts (HTML, CSS, token files, component manifest, composition JSON), routes desktop (1440) + mobile (390) screenshots through `connectors/browser-automation` (or a registered `browser_packs:` recipe), runs pass-2 LLM-judge against rendered images with structured output expectations (always halts in HALT mode until structured-output enforcement is wired), and emits both `impeccable-audit.json` and `impeccable-audit.md` with the critique format (heuristic table, persona red flags, anti-pattern verdict, design health score, plus per-rule `pass_2_applicability` field with reason). Promotion to `_shared/subroutines/` happens only when a second caller appears.
3. **Audit dispatch surface** as the new `test-audit-design-impeccable` skill, inserted as a phase immediately after every `design-`-prefixed phase that produces a checkpointable output. Phase entry shape: `skill: test-audit-design-impeccable` with `checkpoint: false` (gated by the parent design phase's checkpoint).
4. **Per-skill redirects.** The two existing duplicated `aesthetic-doctrine.md` files at `.claude/skills/design-create-mockup/libraries/aesthetic-doctrine.md` and `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md` become thin redirects pointing at the shared library. The existing skill-local `design-create-mockup/subroutines/validation/visual-validation.md` is migrated to invoke the shared validator with no behavioral regression.
5. **Blueprint surgery.** Every blueprint that contains `design-`-prefixed phases inserts the new audit phase immediately after each design phase. Affected blueprints: `local-business-website`, `national-brand-website`, `ecommerce-website`, plus any landing-page, satellite-network, and pitch blueprints that contain `design-` phases.
6. **Principles binding.** `.claude/skills/_principles/principles-design.md` adds a section that binds the design domain to `impeccable-design-contract` as the authoritative anti-AI-slop quality bar — the analogue of `principles-write.md`'s humanizer-contract binding.
7. **Reference-index update.** `.claude/docs/reference-index.md` registers the new shared library under `## Shared` and the new validation subroutine alongside any new audit skill.
8. **Phase-lifecycle doc update.** `.claude/docs/phase-lifecycle.md` adds "after every design-prefixed phase" to the documented common placements for adjacent verification phases.
9. **Pass-2 HALT-mode shipping policy.** Pass-2 LLM-judge ships in HALT mode under a structured halt code until tool-use structured-output enforcement is contractually guaranteed, mirroring `validation/anti-ai-smell` in `test-audit-backlink-portfolio`. Pass-1 ships fully active on day one.
10. **Fixture corpus** under `_shared/libraries/impeccable-design-contract/fixtures/` with pass and fail samples for every shipped pass-1 rule and a verifier script, mirroring `kit/fixtures/validation/` in `test-audit-backlink-portfolio`.
11. **Upstream-sync skill — deferred to follow-up issue.** A future `admin-bootstrap-impeccable-contract` skill modeled on `admin-bootstrap-operator-ds` is out of scope for this issue. Pinned commit hash, license SHA, full file inventory, and per-file attribution headers in `upstream-provenance.json` make the vendored contract portable, auditable, and rollback-safe without an admin skill. A follow-up issue will reuse the `admin-bootstrap-operator-ds` shape verbatim when upstream-drift management becomes a real operator pain point.
12. **Schema awareness.** Confirm the blueprint schema admits the new phase line shape without further changes. If a new schema field is required to declare a phase as an impeccable-audit slot, that addition is in scope (current read of `blueprint.schema.yaml` indicates no schema field change is required because phases accept any `name` + `skill` pair plus optional `subroutines:` already).

### Out of scope

- Consumer-project visual remediation. Forward-only; the consumer's already-approved Phase 8 deliverables are not retroactively re-audited.
- New blueprint creation. This is a contract change, not blueprint authoring.
- Workspace-specific brand-token customization (handled by the workspace exceptions file, not the framework contract).
- Generic Tailwind-CSS linting. The contract is anti-AI-slop-specific.
- Authoring net-new critique rules beyond what upstream `pbakaus/impeccable` ships and what the operator's hand-applied fixes proved (vendor verbatim; extend only by documented finding).

## Non-Goals

- Changing what mockups look like or how they are authored. Only a checking layer is added.
- Introducing a `--skip-impeccable` bypass flag. Strict halt-on-failure with written exceptions only.
- Replacing or refactoring `design-create-design-system`, `design-create-mockup`, `design-create-components`, or `design-create-compositions` skill internals beyond the redirect of their duplicated doctrine files.
- Re-running pass-2 on every blueprint without the operator-controlled HALT shipping mode.

## Deliverables

| Deliverable | Path | Shape |
|---|---|---|
| Shared library root | `.claude/skills/_shared/libraries/impeccable-design-contract/` | Folder mirroring humanizer-contract shape |
| Resolver registry | `_shared/libraries/impeccable-design-contract/INDEX.md` | Frontmatter resolver + rules table |
| Upstream skill mirror | `_shared/libraries/impeccable-design-contract/SKILL.md` | Vendored verbatim with attribution header |
| Runtime contract | `_shared/libraries/impeccable-design-contract/two-pass-audit.md` | Pass ordering, expected artifacts, failure semantics, halt codes |
| Pass-1 rule files | `_shared/libraries/impeccable-design-contract/rules/<rule_id>.md` | One file per rule; regex/AST detector + severity + evidence-capture template |
| Pass-2 heuristic files | `_shared/libraries/impeccable-design-contract/heuristics/<topic>.md` | Vendored or framework-authored heuristic rubrics |
| Reference tree | `_shared/libraries/impeccable-design-contract/reference/` | Verbatim vendored upstream files |
| Provenance file | `_shared/libraries/impeccable-design-contract/upstream-provenance.json` | Commit hash + retrieval timestamp + file inventory |
| Bibliography / caveat / exceptions | `_shared/libraries/impeccable-design-contract/{bibliography,caveat,exceptions}.md` | Attribution, false-positives, zero-entry default |
| Audit skill (local target) | `.claude/skills/test-audit-design-impeccable/SKILL.md` + `subroutines/validation/anti-ai-design-smell.md` | New `test-audit-*` skill advertising the validator as a local target; promotion to `_shared/subroutines/` deferred to second-caller appearance |
| Per-skill aesthetic redirects | `design-create-mockup/libraries/aesthetic-doctrine.md`, `design-create-components/libraries/aesthetic-doctrine.md` | Thin redirects to SSoT |
| Visual-validation migration | `design-create-mockup/subroutines/validation/visual-validation.md` | Invokes the new audit skill's local validator |
| Audit dispatch surface | `test-audit-design-impeccable` (skill name) | Phase line inserted after every `design-`-prefixed phase across affected blueprints in PR 2 |
| Principles binding | `_principles/principles-design.md` | New section binding the contract (lands in PR 2 alongside blueprint surgery) |
| Reference-index entry | `.claude/docs/reference-index.md` | `## Shared` library row + new audit skill row registered in PR 1 ("registered, activation pending"); finalized wording in PR 2 |
| Phase-lifecycle doc update | `.claude/docs/phase-lifecycle.md` | Adds "after every design-prefixed phase" to common placements (lands in PR 2) |
| Fixture corpus | `_shared/libraries/impeccable-design-contract/fixtures/` | Pass/fail samples per rule + verifier script wired to `bun run framework:verify` |
| Workspace exceptions convention | `.claude/docs/<name>.md` + `.spec/workspaces/<name>/impeccable-exceptions.md` runtime path | Convention spec lives under `.claude/docs/`; per-workspace waiver file lives as runtime workspace state under `.spec/` |

## Inputs Reviewed

- Seed report: `issues/P-draft-impeccable-design-gate.md` (this issue's source artifact)
- Reference index: `.claude/docs/reference-index.md` — surveyed `## Skills`, `## Principles`, `## Shared`, `## Documentation`, `## Workflow`, `## Schemas` rows touching the design and write quality contracts.
- Framework overview: `.claude/docs/framework-overview.md` — vocabulary anchoring for workspace / blueprint / phase / skill / subroutine / checkpoint / deliverable.
- Phase lifecycle: `.claude/docs/phase-lifecycle.md` — confirms `test-verify` phase insertion as the documented pattern for adjacent verification phases; confirms the design-phase omission flagged in the seed.
- Naming convention: `.claude/docs/naming-convention.md` — confirms `test-` is the reserved category prefix for the controlled verb "audit"; confirms `design-` is the reserved category prefix for the controlled verb that means "plan structure". This is decisive for the naming fork.
- Principles: `.claude/skills/_principles/principles-design.md` — confirms the file is normatively complete (six principles) but operationally empty (no detector, no validator, no binding).
- Humanizer contract precedent: `.claude/skills/_shared/libraries/humanizer-contract/{INDEX.md,SKILL.md,two-pass-audit.md}` — confirms the shape, severity contract, pass ordering, expected-artifact list, and HALT-mode pattern.
- Existing duplicated files: `design-create-mockup/libraries/aesthetic-doctrine.md` and `design-create-components/libraries/aesthetic-doctrine.md` — ~95% identical, DRY claim confirmed.
- Live blueprint sample: `.claude/workspaces/website/blueprints/local-business-website.md` — confirms three live `test-verify` phase insertions (`content-writing-verify`, `development-foundation-verify`, `development-render-verify`) with their own `subroutines:` arrays. This is decisive precedent for blueprint surgery shape.
- Blueprint schema: `.claude/schemas/blueprint.schema.yaml` — confirms new phase lines do not require a schema field addition; `name` + `skill` is enough.
- `test-audit-backlink-portfolio` row in reference-index — confirms `analysis/anti-ai-smell` validator binds `kit/humanizer-contract/INDEX.md` rules verbatim and currently ships pass-2 in HALT mode.

## Inherited Agreements

None. This is a fresh issue from a portable seed report. No prior planning consensus exists.

## Findings

1. **Quality-gate asymmetry across domains is real and visible at the catalog layer.** `reference-index.md` registers `humanizer-contract` under `## Shared` with `Related Docs` pointing to `principles-write.md`. No analogous design-side row exists. The asymmetry is not just absent code; the catalog itself documents the gap.
2. **The duplicated `aesthetic-doctrine.md` files are functionally identical except for the verb framing ("creating mockups" vs "extracting components").** Both files declare the same six aesthetic guidelines (Typography, Color & Theme, Motion, Spatial Composition, Backgrounds & Visual Details) and the same NEVER list (overused fonts, cliched color schemes, predictable layouts). Neither file declares absolute bans for the symptoms the operator hand-fixed. Both files are aesthetic doctrine (positive guidance), not anti-slop contract (negative absolute bans).
3. **`design-create-mockup/subroutines/validation/visual-validation.md` is freestanding.** It implies a validation contract but binds to no shared library. Compare with `analysis/anti-ai-smell` in `test-audit-backlink-portfolio`, which explicitly binds `kit/humanizer-contract/INDEX.md` rules verbatim. The visual-validation subroutine has the same shape as anti-ai-smell but lacks the shared-library backing.
4. **Live blueprint precedent for verification-phase insertion exists.** `local-business-website.md` already shows three `test-verify`-skill phases inserted right after work phases: `content-writing-verify` after `content-writing-execution`, `development-foundation-verify` after the parallel data/component cohort, and `development-render-verify` after `development-page-assembly`. Each carries its own `subroutines:` array of `verify/*` items. This precedent is the cleanest insertion pattern available to the design audit gate.
5. **Naming convention forces the audit verb into the `test-` category prefix.** `naming-convention.md` reserves the verb `audit` ("examine for issues") for the `test-` prefix, and reserves `design` for "plan structure". A `design-audit-impeccable` skill would put an audit verb under the design prefix and violate the controlled-verb table. The seed correctly flags this as a `consult-issue` decision tension.
6. **The blueprint schema does not need a new field for the audit phase.** `blueprint.schema.yaml` accepts any phase with `name` + `skill`, optional `subroutines:`, optional `scope:`, optional `checkpoint:`. The audit phase line slots in as a regular phase entry.
7. **Pass-2 cannot ship live without the same caveat the write domain already documents.** `test-audit-backlink-portfolio`'s `validation/anti-ai-smell` ships pass-2 in HALT mode `VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output` until tool-use schema enforcement is available. The same caveat applies here verbatim; there is no path to live pass-2 LLM-judge enforcement until that runtime gap closes.
8. **The seed's symptom catalogue mixes regex-detectable, AST-detectable, and judgment-only tells.** Side-stripe accent borders, glassmorphism `backdrop-blur`, gradient text `bg-clip-text`, and generic neutral `#4a5568` are regex-grade. Identical card grids with N+ siblings and the hero-metric trio template require AST traversal of the rendered HTML to count compositional patterns. Centered-stack-default with no asymmetric variation, modal-first interaction triggers, and color drift between sibling section dividers require judgment. The library must split its rule files by detector class and surface that split in the resolver frontmatter.
9. **Library file count is non-trivial.** Pass-1 has 12 candidate rules in the seed. Pass-2 has 6 candidate heuristics. The vendored upstream `reference/` tree adds at least 4 confirmed files (`critique.md`, `audit.md`, `codex.md`, `layout.md`) plus an unknown set the implementer must inventory. Together with `INDEX.md`, `SKILL.md`, `two-pass-audit.md`, `bibliography.md`, `caveat.md`, `exceptions.md`, `upstream-provenance.json`, and the fixture corpus, the shared library alone is ~28–35 files.
10. **Blueprint surgery scope is non-trivial.** With six checkpointable `design-`-prefixed skills (`design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-pick-from-pool`, `design-bootstrap-image-slots`) and at least four blueprints carrying multiple of them, the audit-phase insertion count is in the range of 16–24 lines across blueprints, before counting future blueprints.

## Decisions

Five forks were declared in the consultant round. Four closed bidirectionally during independent positions and rebuttals; the fifth (rollout shape) was the only live disagreement going into synthesis and is resolved below in favor of Codex's position with a stated refinement.

### Fork 1 — Resolved: new `test-audit-design-impeccable` skill

Both consultants converged on a new framework skill named `test-audit-design-impeccable`. The controlled-verb table in `.claude/docs/naming-convention.md` reserves `test-` for audit verbs and `design-` for "plan structure"; a `design-audit-impeccable` skill would violate the table. The new skill mirrors the shape of `test-audit-deliverable/` (the simplest existing `test-audit-*` precedent) and inserts as an adjacent verification phase after every `design-`-prefixed phase that produces a checkpointable output. Option B (re-scoping `test-verify`) is rejected because `test-verify` is a deterministic cross-reference skill and stretching it into a blocking audit with rendered evidence and severity semantics would distort its current contract.

### Fork 2 — Resolved: framework severity tokens with `upstream_band` provenance

Both consultants agreed that the resolver frontmatter at `_shared/libraries/impeccable-design-contract/INDEX.md` uses the framework's existing severity vocabulary (`hard-fail` / `density-capped` / `advisory`) for enforcement, mirroring `_shared/libraries/humanizer-contract/INDEX.md` byte-for-byte. Upstream `pbakaus/impeccable`'s P0/P1/P2/P3 bands are carried in a separate `upstream_band` field as provenance metadata. Pass-1 blocking is driven by `failure_output.blocks_phase: true` on the framework severity field, not by importing upstream P-band names as framework severity tokens. The P-band → framework-severity mapping table lives in `two-pass-audit.md` for documentation purposes.

### Fork 3 — Resolved: strict anti-slop only

Both consultants agreed the contract is anti-slop only. The library may flag token-like anti-patterns where they are evidence of slop (generic neutral defaults, repeated stock gradient recipes) but does not own positive token generation. `design-create-design-system` retains exclusive ownership of brand-token authoring, including its `discovery_answers.typography_class` exception precedent. The impeccable contract emits findings against the design-phase artifacts; the design-system phase is the source of canonical tokens those artifacts must satisfy.

### Fork 4 — Resolved: artifact-class pass-2 applicability (supersedes PBN-named carve-out)

The seed proposed a PBN-named carve-out where `design-pick-from-pool` and `design-bootstrap-image-slots` opt out of pass-2 because their rendered output is contextually meaningless to an LLM judge. Codex's independent position correctly identified that "PBN" is the wrong taxonomy: the real distinction is whether a phase produces a meaningful rendered design surface. The synthesized resolution: every design-prefixed phase dispatches the audit; pass-1 always binds; the shared validator marks pass-2 as `non_applicable` with a reason field inside `impeccable-audit.json` when the artifact class lacks rendered evidence (token-only outputs, deterministic SVG slot bootstraps, non-visual selection artifacts). The PBN-named carve-out drops out as a side effect of the artifact-class rule.

### Fork 5 — Resolved: Codex's dormant-library-then-uniform rollout, with refinement

This was the only live fork going into synthesis. Claude advocated a calibration-staged two-PR rollout where PR 1 ships library + pass-1 + pass-2 HALT-mode + a single blueprint integration (`local-business-website`) plus per-skill redirects, principles binding, and reference-index update; PR 2 extends to remaining blueprints plus workspace exceptions. Codex advocated dormant-library-then-uniform: PR 1 ships library + provenance + per-skill redirects only with no active blueprint integration; PR 2 activates uniformly across every affected blueprint plus verifier.

The synthesized resolution adopts Codex's rollout shape because the agreed detector-class split + `threshold.state: requires-calibration` mechanism (both consultants endorsed it) already provides Claude's calibration safety net without requiring an active-on-one-blueprint intermediate state. Specifically: the six regex-detectable pass-1 rules are clean enough to bind uniformly on day one; the four AST-density-capped rules ship in `threshold.state: requires-calibration` (non-blocking until calibration evidence accrues) in either rollout shape; pass-2 ships in HALT mode (no live LLM judge calls) in either rollout shape. With those three safety valves already in place, the calibration-window argument Claude raised no longer requires a single-blueprint intermediate state to land safely. Meanwhile, the docs-vs-runtime asymmetry Codex flagged (docs/principles claiming a uniform contract while runtime only covers one blueprint during the intermediate state) is a real framework-integrity concern that Claude's docs-wording-softening refinement only mitigates rather than removes.

**Refinement.** If the combined PR 2 change footprint exceeds a reviewable threshold in practice, the implementer may split PR 2 into "blueprint surgery batch A" plus "blueprint surgery batch B" along clean blueprint groupings (e.g., website blueprints first, then satellite-network and pitch blueprints), provided every PR in that split keeps the gate either fully active across every blueprint in scope or fully inactive — never half-active across a single blueprint while docs claim uniform coverage.

## Decision

The synthesized planning direction is:

1. **New skill** `test-audit-design-impeccable` mirroring `test-audit-deliverable/` shape, with `SKILL.md` advertising `validation/anti-ai-design-smell` as a local subroutine target. The local target's procedure body lives in the skill's own `subroutines/validation/anti-ai-design-smell.md`. Promotion to a `_shared/subroutines/` partition happens only when a second caller (e.g., a future composition-maps-specific audit skill) materializes. This honors the skill-shape contract's local-target rule and the YAGNI side of host-codebase fit.

2. **New shared library** `_shared/libraries/impeccable-design-contract/` mirroring the humanizer-contract folder shape byte-for-byte: `INDEX.md`, `SKILL.md` (vendored upstream), `two-pass-audit.md`, `bibliography.md`, `caveat.md`, `exceptions.md` (zero-entry default), `upstream-provenance.json`, `rules/`, `heuristics/`, `reference/`, `fixtures/`.

3. **Resolver schema** with both `severity` (framework token: `hard-fail` / `density-capped` / `advisory`) and `upstream_band` (`P0` / `P1` / `P2` / `P3`) per rule. Pass-1 blocking driven by `failure_output.blocks_phase: true`. Pass-2 ships in HALT mode end-to-end via `IMPECCABLE_PASS_2_HALT_MODE`; structured-output enforcement is a separate future workstream and not part of this issue.

4. **Detector-class split** for pass-1 rules: six regex-detectable rules ship fully active; four AST-density-capped rules ship in `threshold.state: requires-calibration` (non-blocking until calibration evidence accrues); two judgment-class rules deferred to pass-2 heuristics with the deferral documented in `INDEX.md`.

5. **Browser routing** through `connectors/browser-automation` (or a registered `browser_packs:` recipe matching the 1440-desktop / 390-mobile capture pattern). Raw `browser-core` calls are not the framework-facing contract.

6. **Artifact-class pass-2 applicability.** Every design-prefixed phase dispatches the audit; pass-1 always binds; pass-2 records `non_applicable` with a reason in `impeccable-audit.json` when the artifact class lacks rendered evidence.

7. **Workspace exceptions** split: convention spec lives at `.claude/docs/<name>.md`; runtime waiver state lives at `.spec/workspaces/<name>/impeccable-exceptions.md`.

8. **Rollout shape: dormant-library-then-uniform two-PR.** PR 1 = library + provenance + per-skill redirects + validation-subroutine + new skill + reference-index registration (marked "registered, activation pending") + phase-lifecycle doc placeholder. No blueprint surgery in PR 1. PR 2 = blueprint surgery uniformly across every affected blueprint + principles binding + workspace exceptions convention doc + final reference-index and phase-lifecycle wording + fixture corpus verifier wired into `bun run framework:verify`. The optional refinement allowing a PR 2A / PR 2B split applies only if the combined PR 2 footprint exceeds a reviewable threshold, and only along clean blueprint groupings.

9. **License/commit provenance as blocking pre-work.** Before vendoring a single line, verify `pbakaus/impeccable`'s license permits redistribution. Pin upstream commit hash, enumerate the full file inventory, vendor with per-file attribution headers in `reference/`. License SHA, commit hash, retrieval timestamp, and full file inventory recorded in `upstream-provenance.json`.

10. **Bootstrap skill deferred to follow-up issue.** `admin-bootstrap-impeccable-contract` is operator-convenience refresh of the vendored tree, not the minimum-gate. License + pinned commit + file inventory + attribution headers make the vendored contract portable, auditable, and rollback-safe without an admin skill. A clearly-named follow-up issue can reuse the `admin-bootstrap-operator-ds` shape verbatim and ship when upstream-drift management becomes a real operator pain point.

Residual risks: (a) AST-density-capped rules' calibration window is now spread across all blueprints simultaneously rather than a single intermediate blueprint; the `requires-calibration` state plus pass-2 HALT mode together mean false-positive halts only fire for the six regex-clean rules, which are low-risk by construction. (b) PR 2 review footprint (blueprint surgery + principles + verifier + workspace exceptions) is larger than Claude's split implied; the PR 2A / PR 2B refinement above is the relief valve.

The five decision forks are resolved. No fork remains as `Why this needs your call`.

## Detailed Checklist

### Phase 0 — Framework-primitive grounding (mandatory before any creation work)

- [ ] Read `.claude/skills/meta-create-skill/SKILL.md` in full. Confirm the handoff-JSON input contract (`name`, `description`, `output-type`, `process-steps`, `validation-checks`, optional `subroutines`), the `Universal Rules` table (especially "Required scaffolding" — every generated skill includes `scripts/.gitkeep` and `kit/quickref.md` — and "Focused-change default"), and the `Prohibited Operations` row that forbids creating new skills outside this surface.
- [ ] Read `.claude/skills/meta-create-skill/kit/skill-template.md` and `kit/partitioned-skill-template.md` to understand which template the new `test-audit-design-impeccable` skill will be generated from. Anti-AI audit dispatch is a single-purpose surface; expect the whole-skill template, not the partitioned template.
- [ ] Inspect an existing `test-audit-*` precedent (start with `test-audit-deliverable/SKILL.md` because it is the simplest). Record whether the precedent carries `targeted/apply-change` in its `subroutines:` table. `meta-create-skill`'s "Focused-change default" rule auto-includes `targeted/apply-change` only for `arch-`, `design-`, `dev-`, and `write-` generated skills; `test-` is opt-in. Match whatever the precedent does.
- [ ] Read `.claude/workflow/skill-shape-contract.md` sections on `Mode-Independent Dispatch`, `Omitted-Target Local Planning`, `SKILL.md Allowed Content`, and `Plural Subroutines Field`. These bind the shape `meta-create-skill` will generate.
- [ ] Read `.claude/skills/meta-update-skill-subroutines/SKILL.md` to confirm it is **not** needed for this issue: the per-skill migration on `design-create-mockup/subroutines/validation/visual-validation.md` is an in-place edit to an existing subroutine file, not a new subroutine addition. If implementation grounding reveals a need to add a new subroutine to an existing design skill, route that addition through `meta-update-skill-subroutines` with a YAML spec.

### Phase A — Pre-work and inventory

- [ ] Verify `pbakaus/impeccable` license permits redistribution under the framework's terms. Block planning approval if the license is incompatible.
- [ ] Enumerate every file in `pbakaus/impeccable/.claude/skills/impeccable/` at a pinned commit. Record commit hash and full file list in a draft `upstream-provenance.json`. Vendor every file the seed-issue author missed (likely candidates: `reference/color.md`, `reference/typography.md`, `reference/motion.md`, `reference/components.md`, `examples/*`, `rubric.md`).
- [ ] Confirm the resolver-frontmatter shape from `humanizer-contract/INDEX.md` is the load-bearing precedent. Adapt detector classes (regex / AST / judgment) into the resolver schema as documented in `## Decision` item 4.
- [ ] Lock the resolver-frontmatter schema per `## Decision` item 3: `severity` (framework token) + `upstream_band` (P0/P1/P2/P3) + `failure_output.blocks_phase: true` for blocking rules. Mirror humanizer-contract byte-for-byte; document any field-shape divergence in `two-pass-audit.md`.

### Phase B — Shared library scaffold

- [ ] Create `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` with resolver frontmatter listing every rule_id, category, severity, binds_to_pass, threshold.state, file path, and failure_output.blocks_phase mapping.
- [ ] Create `SKILL.md` with the vendored upstream skill definition, attribution header (mirrored_from, commit_sha, license, license_sha, retrieved_at), and the upstream content verbatim.
- [ ] Create `two-pass-audit.md` documenting pass ordering, expected artifacts (`impeccable-audit.json` schema, `impeccable-audit.md` shape), failure semantics, halt codes (`IMPECCABLE_BLOCKED`, `IMPECCABLE_PASS_2_HALT_MODE`), and the cumulative-signals caveat for density-capped rules.
- [ ] Create `bibliography.md`, `caveat.md`, `exceptions.md` (zero-entry default), `upstream-provenance.json` (commit hash, license sha, retrieval timestamp, full vendored file inventory).
- [ ] Create `rules/` with one file per pass-1 rule. Minimum seed set from the seed report: `side-stripe-borders.md`, `glassmorphism.md`, `gradient-text.md`, `hero-metric-template.md`, `identical-card-grids.md`, `modal-first-trigger.md`, `centered-stack-default.md`, `nested-card-surface.md`, `generic-neutral-body-color.md`, `backdrop-blur-overlay.md`, `duplicate-stat-row.md`, `broken-clip-path.md`. Each file carries detector class (regex / AST / judgment), pattern signature, severity band, evidence-capture template, and the cumulative-signals caveat where density-capped.
- [ ] Create `heuristics/` with `color-theory.md`, `typography-laws.md`, `layout-rhythm.md`, `motion-restraint.md`, `surface-confirmation.md`, `persona-red-flags.md`. Each file vendored verbatim from upstream with attribution headers.
- [ ] Create `reference/` with every upstream file the inventory pass found. Each file carries a vendored-from header with commit hash. Minimum seed set: `critique.md` (heuristic table format, P0..P3, health score), `audit.md` (5-dimension scoring: a11y, perf, theming, responsive, anti-patterns), `codex.md` (anti-pattern catalog), `layout.md` (layout laws). Add any additional upstream files the inventory pass discovered.
- [ ] Create `fixtures/` with pass and fail samples for every shipped pass-1 rule. Each rule gets at least one `pass-*.html` and one `fail-*.html` fixture. Add a verifier script (TypeScript or Python, matching framework precedent) that exercises the rule corpus against the fixtures and is wired to `bun run framework:verify` or an equivalent skill-local script.

### Phase C — New skill via meta-create-skill

The new `test-audit-design-impeccable` skill is created exclusively through `meta-create-skill`. Hand-authoring the skill folder and `SKILL.md` is prohibited per `meta-create-skill`'s own `Prohibited Operations` row on inventing skills outside this surface.

- [ ] Author the handoff JSON for `meta-create-skill` at a temporary path (e.g., `.spec/tmp/test-audit-design-impeccable.handoff.json`). Schema is `handoff-v1` per `meta-create-skill/SKILL.md`'s Startup Contract.
- [ ] Populate the handoff inputs:
  - `name`: `test-audit-design-impeccable`
  - `description`: 40–80-word semantic description per `libraries/semantic-description-guide.md`. Describe what the audit produces (an `impeccable-audit.json` + `impeccable-audit.md` artifact pair from pass-1 deterministic detectors and pass-2 HALT-mode rendered critique against design-phase artifacts), grounded so the orchestrator can discover the skill from a design-phase context.
  - `output-type`: `artifact`
  - `process-steps`: 5–10 actionable steps covering handoff load, source-artifact ingestion, pass-1 detector loop, browser-automation dispatch (1440 desktop + 390 mobile), pass-2 LLM-judge invocation in HALT mode, audit-artifact emission, halt-code surface, exit.
  - `validation-checks`: 3+ domain-specific items (pass-1 rule corpus exercised against fixtures, halt code emitted on findings, audit artifacts written, browser routing via `connectors/browser-automation`, `pass_2_applicability` field correctly populated for non-renderable artifact classes).
  - `subroutines` (optional input array): `["validation/anti-ai-design-smell"]`. Pass exactly one ordered target so `meta-create-skill` generates the partitioned-template flavor with the local subroutine wired into `SKILL.md`'s subroutine table.
- [ ] If the Phase-0 inspection of `test-audit-deliverable/SKILL.md` (or whichever precedent the implementer picked) shows that precedent carries `targeted/apply-change`, add it as a second subroutine target so `meta-create-skill` wires it in by default. Otherwise omit it. `test-` is not in the "Focused-change default" auto-include set; this is an explicit per-skill decision matched to precedent.
- [ ] Invoke `meta-create-skill` via the standard skill-invocation path with the handoff JSON path passed as `$ARGUMENTS`. Honor the skill's `disable-model-invocation: true` constraint and `context: fork` isolation.
- [ ] Verify `meta-create-skill`'s Final Verification block passed: the new skill folder exists, `SKILL.md` and `kit/quickref.md` exist, `scripts/.gitkeep` exists, no placeholders remain, the execution log was written to the handoff `outputs.log_path`. Verify the two-trial self-test and `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run framework:verify` all pass per the skill's own Final Verification contract.
- [ ] Author the local validator body at `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` (the file `meta-create-skill` will have scaffolded but left as a template body). Document the input contract (design-phase artifacts: HTML, CSS, token YAML, component manifest, composition JSON), the rule-evaluation loop, browser-routing through `connectors/browser-automation` (or a registered `browser_packs:` recipe) for 1440-desktop + 390-mobile screenshots, the pass-2 LLM-judge invocation against rendered images with structured-output expectation, the audit-artifact emission (`impeccable-audit.json` + `impeccable-audit.md` with `pass_2_applicability: applicable | non_applicable` plus reason field per rule), and the halt-code surface (`IMPECCABLE_BLOCKED` on any pass-1 finding where `failure_output.blocks_phase: true`; `IMPECCABLE_PASS_2_HALT_MODE` always until structured-output enforcement is wired).
- [ ] Document the "promote to `_shared/subroutines/` on second-caller appearance" rule inline in the local validator file so the YAGNI boundary is visible to future maintainers. Note that promotion would route through `meta-update-skill-subroutines` for any future skill that needs to call the same procedure.
- [ ] Clean up the temporary handoff JSON under `.spec/tmp/`.

### Phase D — Per-skill consolidation

- [ ] Migrate `design-create-mockup/libraries/aesthetic-doctrine.md` content into the shared library as appropriate; replace the file with a thin redirect (`See: _shared/libraries/impeccable-design-contract/` plus a one-line summary).
- [ ] Migrate `design-create-components/libraries/aesthetic-doctrine.md` the same way.
- [ ] Migrate `design-create-mockup/subroutines/validation/visual-validation.md` to invoke the new audit skill's local validator. Preserve the existing input/output shape so the parent skill's subroutine dispatch is unaffected.
- [ ] Verify zero behavioral drift across affected skills' fixtures.

### Phase E — Reference-index registration (PR 1 close)

- [ ] Update `.claude/docs/reference-index.md`: register the new shared library row under `## Shared` with `Related Docs` pointing at `_principles/principles-design.md` and the affected design skills. Register the new audit skill row under `## Skills` with wording that explicitly notes "registered; blueprint activation pending PR 2".
- [ ] PR 1 stops here. The library, the new skill, the local validator, the per-skill redirects, the visual-validation migration, and the reference-index registration land together. No blueprint surgery, no principles binding, no phase-lifecycle wording change, no workspace exceptions doc in PR 1.

### Phase F — Blueprint surgery (PR 2)

- [ ] Insert the audit phase line (skill: `test-audit-design-impeccable`, `checkpoint: false`) immediately after every `design-`-prefixed phase in:
  - [ ] `local-business-website` (phases `design-system`, `mockups`, `design-components`, `composition-maps`)
  - [ ] `national-brand-website` (same four design phases)
  - [ ] `ecommerce-website` (same four design phases)
  - [ ] `advertising-landing-page` (design-related phases)
  - [ ] `satellite-network` blueprints (every `design-pick-from-pool` and `design-bootstrap-image-slots` phase line)
  - [ ] `client-pitch-presentation` (any `design-`-prefixed phase)
- [ ] Derive insertions from one canonical "design phases that produce checkpointable output" list so every blueprint stays in lock-step.
- [ ] Apply artifact-class pass-2 applicability: the validator records `pass_2_applicability: non_applicable` with a reason for token-only outputs, deterministic SVG slot bootstraps, and non-visual selection artifacts. Pass-1 always binds. The validator does not need a phase-line opt-out flag — applicability is intrinsic to the artifact class.
- [ ] **Optional refinement.** If the combined PR 2 footprint exceeds a reviewable threshold, split into PR 2A (website blueprints) and PR 2B (satellite-network + pitch blueprints) along clean blueprint groupings. Each sub-PR must keep the gate either fully active or fully inactive for every blueprint in its scope.

### Phase G — Principles, phase-lifecycle, workspace exceptions (PR 2)

- [ ] Update `.claude/skills/_principles/principles-design.md` with a section binding the design domain to `impeccable-design-contract` as the authoritative anti-AI-slop quality bar. Mirror the wording posture of `principles-write.md`'s humanizer-contract reference.
- [ ] Update `.claude/docs/phase-lifecycle.md` to add "after every design-prefixed phase" to the documented common placements for adjacent verification phases.
- [ ] Update `.claude/docs/reference-index.md` to remove the "registered; blueprint activation pending PR 2" qualifier on the new audit skill row.
- [ ] Author the workspace-exceptions convention doc under `.claude/docs/` describing the per-occurrence justification shape, the `.spec/workspaces/<name>/impeccable-exceptions.md` runtime path, and the validator's waiver-surfacing behavior in the audit report.

### Phase H — Verification

- [ ] Verify the six regex-detectable pass-1 rules ship fully active and the four AST-density-capped pass-1 rules ship in `threshold.state: requires-calibration`.
- [ ] Verify the two judgment-class rules are deferred to pass-2 heuristics with the deferral documented in `INDEX.md`.
- [ ] Verify pass-2 ships in HALT mode with `IMPECCABLE_PASS_2_HALT_MODE` documented in `two-pass-audit.md`. No live LLM judge runs.
- [ ] Verify the fixture corpus exercises every shipped pass-1 rule with pass and fail samples and that the verifier script passes via `bun run framework:verify` (or an equivalent skill-local script).
- [ ] Verify halt behavior end-to-end on at least one PR 2 design-phase path per affected blueprint family.
- [ ] Verify the two duplicated `aesthetic-doctrine.md` files have been migrated to redirects and `design-create-mockup/subroutines/validation/visual-validation.md` invokes the new audit skill's local validator with no behavioral regression.
- [ ] Verify the new audit skill is registered in `.claude/docs/reference-index.md` and the qualifier "registered; blueprint activation pending PR 2" has been removed in PR 2.

## Acceptance Criteria

The planning brief is considered fully addressed when:

1. The shared library `_shared/libraries/impeccable-design-contract/` exists with the structure in Scope item 1 and a vendored `upstream-provenance.json` entry referencing a specific `pbakaus/impeccable` commit hash, license SHA, retrieval timestamp, and full file inventory with per-file attribution headers in `reference/`.
2. The new audit skill `test-audit-design-impeccable` exists with `SKILL.md` advertising `validation/anti-ai-design-smell` as a local subroutine target, the local target file at `subroutines/validation/anti-ai-design-smell.md` dispatches both passes through `connectors/browser-automation` (or a registered `browser_packs:` recipe), emits both artifacts, and halts with the documented structured halt codes.
3. Every design-prefixed skill that produces a checkpointable output (`design-create-design-system`, `design-create-mockup`, `design-create-components`, `design-create-compositions`, `design-pick-from-pool`, `design-bootstrap-image-slots`) has the `test-audit-design-impeccable` phase running after it in every affected blueprint after PR 2 lands, with halt behavior verified end-to-end on at least one design-phase path per affected blueprint family. Pass-2 records `pass_2_applicability: non_applicable` with a reason for token-only outputs, SVG slot bootstraps, and non-visual selection artifacts.
4. The two duplicated `aesthetic-doctrine.md` files have been migrated to redirects and `design-create-mockup/subroutines/validation/visual-validation.md` invokes the new audit skill's local validator with no behavioral regression.
5. `_principles/principles-design.md` binds the impeccable-design-contract as the design domain anti-AI-slop quality bar.
6. `.claude/docs/reference-index.md` registers the new library under `## Shared` and the new audit skill under `## Skills`, with `Related Docs` columns pointing at `_principles/principles-design.md` and the affected design skills. The PR-1 "registered; blueprint activation pending PR 2" qualifier on the audit-skill row is removed in PR 2.
7. `.claude/docs/phase-lifecycle.md` documents "after every design-prefixed phase" as a documented common placement for verification phases.
8. A fixture corpus exists under `_shared/libraries/impeccable-design-contract/fixtures/` with pass and fail cases for every shipped pass-1 rule, plus a verifier script that exercises the corpus and is wired to `bun run framework:verify` (or an equivalent skill-local script).
9. Pass-1 detector-class split honored: six regex-detectable rules ship fully active, four AST-density-capped rules ship in `threshold.state: requires-calibration` (non-blocking until calibration evidence accrues), two judgment-class rules deferred to pass-2 heuristics with the deferral documented in `INDEX.md`. Pass-2 ships in HALT mode with `IMPECCABLE_PASS_2_HALT_MODE`. Both behaviors are documented in `two-pass-audit.md`.
10. Resolver-frontmatter rules carry both `severity` (framework token: `hard-fail` / `density-capped` / `advisory`) and `upstream_band` (`P0` / `P1` / `P2` / `P3`) per rule. Pass-1 blocking is driven by `failure_output.blocks_phase: true`.
11. Workspace-level waivers are honored, surfaced in audit reports, and require written justification per occurrence. The exceptions convention is documented under `.claude/docs/`; runtime waiver state lives at `.spec/workspaces/<name>/impeccable-exceptions.md`.

The `admin-bootstrap-impeccable-contract` skill is explicitly **not** an acceptance criterion for this issue. License + pinned commit + file inventory + attribution headers make the vendored contract auditable and rollback-safe without an admin skill. The admin skill ships in a clearly-named follow-up issue.

## Constraints And Exclusions

1. **Forward-only.** No retroactive re-audit of in-flight workspaces. The Phase 8 single-canonical homepage that revealed this bug is not re-audited as part of this contract change.
2. **No mockup-creation side effects.** This contract change does not alter what mockups look like or how they are authored; it only adds a checking layer.
3. **No new model dependencies.** Pass-2 LLM-judge uses the same model lane the framework already uses; no new external service is introduced. Pass-2 ships in HALT mode regardless until structured-output enforcement is wired as a separate future workstream.
4. **No autonomous upstream sync.** The upstream-sync bootstrap skill is deferred to a follow-up issue; until that skill ships, upstream refreshes happen via manual `cp` + provenance update per the documented procedure.
5. **No bypass flag.** Mirroring `test-audit-pbn-network`'s "strict halt-on-failure with no operator bypass flags" policy, the impeccable gate has no `--skip-impeccable` or equivalent. Waivers go through `.spec/workspaces/<name>/impeccable-exceptions.md` with justification.
6. **No license-incompatible vendoring.** Before vendoring, the implementer must verify `pbakaus/impeccable`'s license permits redistribution under the framework's terms. Attribution lives in `bibliography.md` and per-file headers in `reference/`. License SHA recorded in `upstream-provenance.json`.
7. **Browser routing via `connectors/browser-automation` only.** The shared validator dispatches desktop (1440) + mobile (390) captures through the framework's browser connector or a registered `browser_packs:` recipe. Raw `browser-core` calls are not the framework-facing contract; `browser-core` is the underlying adapter only.
8. **Artifact-class pass-2 applicability.** Every design-prefixed phase dispatches the audit and pass-1 always binds. Pass-2 records `non_applicable` with a reason for artifact classes that lack rendered evidence (token-only outputs, deterministic SVG slot bootstraps, non-visual selection artifacts). The distinction is intrinsic to the artifact class, not labeled by workspace.

## Done Means

- Both planning consultant files (`planning/claude.md`, `planning/codex.md`) carry substantive independent positions plus substantive rebuttal addendums; Claude also carries a second-round response written at explicit user request.
- All five decision forks are resolved in `plan.md` under `## Decisions` and `## Decision`. No fork is surfaced as `Why this needs your call`.
- The issue root advances `P-synth → I-draft` only after the user approves this synthesized planning brief.

## Framework Anchors

### Skills

- `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-contract/SKILL.md`
- `.claude/skills/_shared/libraries/humanizer-contract/two-pass-audit.md`
- `.claude/skills/_shared/libraries/humanizer-contract/exceptions.md`
- `.claude/skills/design-create-mockup/libraries/aesthetic-doctrine.md`
- `.claude/skills/design-create-components/libraries/aesthetic-doctrine.md`
- `.claude/skills/design-create-mockup/subroutines/validation/visual-validation.md`
- `.claude/skills/design-create-mockup/subroutines/validation/above-the-fold.md`
- `.claude/skills/design-create-mockup/subroutines/validation/mobile-first.md`
- `.claude/skills/design-create-design-system/`
- `.claude/skills/design-create-compositions/`
- `.claude/skills/design-pick-from-pool/`
- `.claude/skills/design-bootstrap-image-slots/`
- `.claude/skills/test-audit-backlink-portfolio/` (precedent for `analysis/anti-ai-smell` validator and HALT-mode policy)
- `.claude/skills/test-audit-pbn-network/` (precedent for strict halt-on-failure with no bypass flags)
- `.claude/skills/test-audit-deliverable/` (precedent for `test-audit-*` skill shape)
- `.claude/skills/test-verify/` (precedent for adjacent verification-phase insertion)
- `.claude/skills/admin-bootstrap-operator-ds/` (precedent for vendored-bootstrap skill shape with concurrency lock and validate-archive-rollback)
- `.claude/skills/admin-fetchmerge/` (precedent for upstream-sync operator command)
- `.claude/skills/meta-create-skill/` (mandatory creation surface for the new `test-audit-design-impeccable` skill; hand-authoring skill folders is prohibited)
- `.claude/skills/meta-create-skill/kit/skill-template.md` and `kit/partitioned-skill-template.md` (templates the generated skill will be built from)
- `.claude/skills/meta-create-skill/libraries/semantic-description-guide.md` (40–80-word description writing contract)
- `.claude/skills/meta-update-skill-subroutines/` (not used in this issue; future promotion of the validator to `_shared/subroutines/` would route through this skill)

### Documentation

- `.claude/docs/reference-index.md` (mandatory anchor; mandatory edit target on landing)
- `.claude/docs/framework-overview.md` (vocabulary)
- `.claude/docs/phase-lifecycle.md` (verification-phase placement)
- `.claude/docs/naming-convention.md` (controlled-verb table; decisive for Fork 1)
- `.claude/docs/architecture.md` (folder ownership boundaries)
- `.claude/docs/browser-default.md` (connector-first browser automation policy)
- `.claude/docs/validation.md` (hook and enforcement layers)
- `.claude/docs/concepts.md` (mental models)
- `.claude/docs/llm-context.md` (vocabulary anchoring)

### Workflow

- `.claude/workflow/orchestrator.md` (activation marker)
- `.claude/workflow/skill-shape-contract.md` (durable contract for `SKILL.md`, subroutines, blueprint `subroutines:`)

### Principles

- `.claude/skills/_principles/principles-design.md` (target of principles binding)
- `.claude/skills/_principles/principles-write.md` (precedent for category-principles + shared-library binding pattern)

### Root Artifacts

- None consulted from framework root. Consumer-project state files were explicitly excluded by the seed report from the framework scope.

## Doc/Code Tensions

1. **`_principles/principles-design.md` is normatively complete but operationally empty.** The file declares six normative principles and a structural note on extraction fidelity. No detector, rule corpus, validator binding, or checkpoint gate is named. The doc-vs-live tension is decisive: the principles read as aspirational, the live code does not honor them as a contract. Resolution path: this issue's principles-binding deliverable closes the tension.
2. **`phase-lifecycle.md` documents verification-phase placement after content writing, content extraction, component build, and rendered page assembly — but not after raw design-phase output.** The omission is structural. Resolution path: this issue's phase-lifecycle doc update closes the tension.
3. **Symmetry break between write-side and design-side category principles.** The write domain ships an enforceable anti-AI-smell contract (`_shared/libraries/humanizer-contract/` consumed by `validation/anti-ai-smell` in `test-audit-backlink-portfolio`). The design domain principles file is the same category-shape file but has no analogous shared library or shared validator. Resolution path: this issue's shared-library + subroutine + binding deliverables close the tension.
4. **Duplicate `aesthetic-doctrine.md` across `design-create-mockup` and `design-create-components`.** Same conceptual file, ~95% identical content. DRY violation across two sibling skills in the same category. Reference-index registers neither as a shared library because neither is shared — they are duplicated. Resolution path: this issue's redirect consolidation closes the tension.
5. **`design-create-mockup/subroutines/validation/visual-validation.md` is freestanding.** A skill-local validation subroutine exists but binds to no `_shared/libraries/` file. Compare with `analysis/anti-ai-smell` in `test-audit-backlink-portfolio`, which binds `kit/humanizer-contract/INDEX.md` verbatim. Resolution path: this issue's shared-validator migration closes the tension.
6. **Reference-index gap.** `.claude/docs/reference-index.md`'s `## Shared` section registers `humanizer-contract` for the write side but has no analogous design-side entry. The asymmetry is visible at the catalog layer. Resolution path: this issue's reference-index update closes the tension.
7. **Naming-convention precedent for the audit skill is decisive.** `naming-convention.md` reserves `test-` for QA verbs and `design-` for "plan structure". The seed's working name `design-audit-impeccable` violates the controlled-verb table; the framework-fit name is `test-audit-design-impeccable`. Resolution path: Fork 1 resolves the tension in favor of the `test-` prefix (Option A in the checklist).
8. **Browser-routing terminology must use the connector-first policy.** The brief's shorthand "dispatches `browser-core`" names the underlying adapter, but `.claude/docs/browser-default.md` makes `connectors/browser-automation` the framework entrypoint for skill and validation browser work. Resolution path: implementation wording should require `connectors/browser-automation` or a registered `browser_packs:` recipe, not raw `browser-core` calls.

## Addendum Log

- **2026-05-19** — Imported from portable seed report `issues/P-draft-impeccable-design-gate.md`. Carried forward user-intent snapshot, observed symptom, expected behavior, violated framework intent, broken systemic contract, recommended direction, acceptance criteria, and constraints/exclusions. Restructured into canonical planning brief shape per `tamdoma-consult-issue` workflow. Added five open decision forks the planning round must resolve. Recorded framework anchors and doc/code tensions per Tamdoma anchor capture format.
- **2026-05-19** — Codex independent planning pass added browser-default grounding and recorded that browser automation wording should route through `connectors/browser-automation`, not raw `browser-core`.
- **2026-05-19** — Claude independent planning position written with three refinements (audit-surface naming, framework severity tokens, two-PR calibration-staged rollout). Codex independent position landed on the same architecture and added five framework-fit corrections (browser routing, artifact-class pass-2 applicability, workspace-exceptions runtime path, `upstream_band` field naming, skill-shape local-target boundary).
- **2026-05-19** — First rebuttal round: Claude conceded all five framework-fit corrections Codex raised and pushed back on rollout shape with a docs-wording-softening refinement. Codex's rebuttal restated the five framework-fit points and disagreed with Claude's two-PR rollout in favor of a dormant-library-then-uniform-activation split. User explicitly requested a second-round response from Claude; Claude conceded bootstrap-skill timing (admin skill deferred to follow-up) and clarified that the pass-2 wording in PR 2 step 12 was a wording bug, not a behavior split.
- **2026-05-19** — Planning synthesis. Forks 1, 2, 3, 4 closed as bidirectional consensus. Fork 5 resolved in favor of Codex's dormant-library-then-uniform rollout because the agreed detector-class split + `threshold.state: requires-calibration` mechanism already provides the calibration safety Claude's staged-active-on-one-blueprint argument was solving for, while the docs-vs-runtime asymmetry Codex flagged is a real framework-integrity concern that Claude's docs-wording softening only mitigates rather than removes. Bootstrap skill deferred to follow-up issue (Claude's second-round concession ratified). PR 2 may optionally split into PR 2A / PR 2B along clean blueprint groupings if review-burden requires, provided every sub-PR keeps the gate either fully active or fully inactive for every blueprint in its scope.
- **2026-05-19** — Post-synthesis correction in response to a framework-primitive grounding question from the user: the synthesized plan did not route new-skill creation through `meta-create-skill`. Added a new Phase 0 (framework-primitive grounding) requiring the implementer to read `meta-create-skill/SKILL.md`, its templates, the skill-shape contract, and inspect an existing `test-audit-*` precedent for the `targeted/apply-change` decision before creation. Rewrote Phase C to invoke `meta-create-skill` with a handoff JSON, pass `validation/anti-ai-design-smell` as an ordered subroutine target, and honor the skill's Final Verification contract. Confirmed `meta-update-skill-subroutines` is not needed for this issue because the per-skill migration on `design-create-mockup` is an in-place edit rather than a new subroutine addition; noted that future promotion of the validator to `_shared/subroutines/` would route through `meta-update-skill-subroutines`. Added meta-* anchors to `## Framework Anchors`.
