# Implementation Brief — Impeccable Design Gate

## Inherited Intent Snapshot

**Requested change.** Inherited from `planning/plan.md`. Build a portable, framework-owned anti-AI-slop quality gate for the design domain mirroring the existing `_shared/libraries/humanizer-contract/` precedent, with strict P0/P1/P2 blocking and workspace-level written exceptions allowed.

**Execution outcome sought.** Land the shared library, the new audit skill with its local validator subroutine, the per-skill redirects, the principles binding, the reference-index and phase-lifecycle doc updates, the fixture corpus, and the uniform blueprint surgery. Verify end-to-end through deterministic deliverable verification and at least one live blueprint halt-behavior smoke per affected blueprint family. The `admin-bootstrap-impeccable-contract` skill is **not** part of this issue's done-means; it is deferred to a clearly-named follow-up issue per the synthesized planning decision (planning Decision item 10).

**Why this implementation matters now.** Planning synthesis is approved. Five planning forks are resolved. Both implementation consultant files now carry substantive independent positions plus substantive rebuttal addendums. Four implementation forks were surfaced in the rebuttal round and are resolved below in `## Implementation Decisions Synthesized`. Execution can proceed once this synthesized brief is approved.

**Constraints and exclusions.** Forward-only. No mockup-creation side effects. No new model dependencies. No autonomous upstream sync. No bypass flag. No license-incompatible vendoring. Pass-2 ships in HALT mode regardless of phase.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the humanizer-contract shape exactly rather than inventing a parallel resolver vocabulary. Reuse the existing `test-verify` adjacent-verification phase shape rather than inventing a new sub-phase concept. Apply the YAGNI rule to `_shared/subroutines/` promotion (wait for second caller) and to `browser_packs:` authoring (wait for second caller).

**Execution trigger.** Issue root advances `I-synth → I-ready` only after the user approves this synthesized implementation brief.

## Implementation Scope

Inherited from `planning/plan.md` `## Scope` with the following synthesis refinements layered on top:

1. The new `test-audit-design-impeccable` skill is created exclusively through `meta-create-skill` with `output-type: artifact`. The skill's `SKILL.md` advertises `validation/anti-ai-design-smell` as a local subroutine target. `targeted/apply-change` is **not** included in the subroutine table — `test-` is not in the `meta-create-skill` "Focused-change default" auto-include set, and the `test-audit-deliverable` precedent omits it.
2. The local validator at `subroutines/validation/anti-ai-design-smell.md` mirrors the section structure of the live precedent at `test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` end-to-end, with two design-domain refinements: (a) per-rule `pass_2_applicability: applicable | non_applicable` plus reason field in `impeccable-audit.json`; (b) input manifest follows the `test-verify` shape — `phase_handoff_path` (required), `run_root` (required), `previous_phase_handoff_path` (optional, only when a specific rule needs upstream comparison). The validator dereferences the handoff to find artifact paths rather than enumerating artifact file types.
3. The validator is a **leaf executor**: it does not spawn another skill, infer sibling work, or read unrelated workspace state. It validates rule shape before applying rules, halting on schema drift rather than silently skipping unknown rules. Workspace exceptions are applied **after** findings are produced so waived findings remain visible in the report.
4. Pass-2 HALT mode is framed as a **capability-based** runtime contract: pass-2 runs only when the pass-2 handoff can enforce the structured-output schema. The current implementation surface that satisfies this contract is the skill's `disable-model-invocation: true` frontmatter, which structurally prevents model invocation and therefore prevents runtime structured-output enforcement. If structured-output enforcement is unavailable, HALT with `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`. Replacing HALT-mode fixture proof with runtime-capture proof is future work, not part of this issue.
5. Halt-code grammar mirrors the live precedent at `validation/anti-ai-smell.md` lines 87–89, 188–189 verbatim: `HALT: VALIDATION_FAIL: anti-ai-design-smell` on any blocking pass-1 finding; `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` whenever the capability check fails; `VALIDATION_OK: anti-ai-design-smell` on success. The library name (`impeccable-design-contract`) and the audit-artifact names (`impeccable-audit.json`, `impeccable-audit.md`) are not part of the halt-code grammar — the prefix is always the validator name.
6. Pass-1 detector-class split per planning Decision item 4: six regex-detectable rules ship fully active; four AST-density-capped rules ship with `threshold.state: requires-calibration` and explicit non-blocking semantics until calibration evidence accrues; two judgment-class rules are deferred to pass-2 heuristics with the deferral documented in `INDEX.md`. The execution brief binds the detector-class split as a fixed contract; specific rule file names are **candidates** pending the Phase A upstream inventory pass (per implementation Fork III resolution). Every active pass-1 rule must trace to upstream `pbakaus/impeccable`, the seed report's observed symptoms, or an explicitly documented framework-authored extension recorded in `INDEX.md`.
7. Blueprint phase line carries an **explicit** `subroutines: [validation/anti-ai-design-smell]` array (per implementation Fork II resolution and the `test-verify` precedent in `local-business-website.md`). The blueprint reader must not have to load `SKILL.md` to know what the phase dispatches.
8. Browser routing: the validator calls `connectors/browser-automation` directly for 1440-desktop / 390-mobile captures. If a `browser_packs:` recipe matching that capture pattern already exists, reference it by `pack_id`. If none exists, **do not author a new pack in this issue** — pack creation is deferred to a second-caller appearance, mirroring the YAGNI rule the synthesized plan applies to `_shared/subroutines/` promotion (per implementation Fork IV resolution).
9. Fixture verifier ships as a `test:audit-design-impeccable` package.json script that invokes `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` (TypeScript under Bun, matching the `test-audit-pbn-network/test/run-fixtures.ts` precedent and using the repo's existing `node-html-parser`, `postcss`, and `js-yaml` dependencies). The script is **also wired into the `framework:verify` aggregate** because this gate has framework-wide scope across blueprints, shared libraries, skill shape, browser policy, and docs (per implementation Fork I resolution). The rationale is documented inline in `two-pass-audit.md`.

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals`. Additionally:

- The `admin-bootstrap-impeccable-contract` skill is **not** part of this issue. Operator-convenience refresh of the vendored tree ships in a clearly-named follow-up issue reusing the `admin-bootstrap-operator-ds` shape verbatim.
- Authoring a new `browser_packs:` recipe for the 1440-desktop / 390-mobile capture pattern is **not** part of this issue. Direct connector calls satisfy the browser-default policy until a second caller appears.
- Locking specific pass-1 rule file names before the Phase A upstream inventory completes. Names are candidates; the detector-class split is binding.

## Deliverables

Inherited from `planning/plan.md` `## Deliverables` with these synthesis refinements:

| Deliverable | Path | Shape |
|---|---|---|
| Local validator subroutine | `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` | Mirrors `validation/anti-ai-smell.md` structure end-to-end; input manifest = `phase_handoff_path` + `run_root` + optional `previous_phase_handoff_path`; capability-based HALT semantics; explicit `pass_2_applicability` field per-rule in emitted artifact |
| Pass-2 stability proof | `_shared/libraries/impeccable-design-contract/fixtures/pass-2-stability.json` | One entry per fixture case recording expected `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` HALT (mirrors backlink-portfolio precedent) |
| Fixture runner | `.claude/skills/test-audit-design-impeccable/test/run-fixtures.ts` | TypeScript-under-Bun runner exercising the corpus at `_shared/libraries/impeccable-design-contract/fixtures/`; uses repo's existing `node-html-parser`, `postcss`, `js-yaml`; pass-2 always HALTs via the capability guard |
| Package.json script | `test:audit-design-impeccable` | Invokes the fixture runner; **wired into `framework:verify` aggregate** per Fork I resolution |
| Per-skill consolidation targets | `design-create-mockup/{libraries/aesthetic-doctrine.md, subroutines/validation/visual-validation.md}` and `design-create-components/{libraries/aesthetic-doctrine.md, subroutines/validation/visual-validation.md}` if each exists | Aesthetic doctrines → thin redirects; visual-validation subroutines → invoke the new validator, connector-first browser language preserved |

All other deliverables carry forward verbatim from `planning/plan.md` `## Deliverables`.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. YAGNI applies to `_shared/subroutines/` promotion, `browser_packs:` recipe authoring, and rule-file naming before upstream inventory.

## Implementation Decisions Synthesized

Four forks were declared in the implementation consultant round. All four are resolved on evidence:

### Fork I — Resolved: `test:audit-design-impeccable` runs standalone AND inside `framework:verify`

Claude argued standalone-only mirroring `test-audit-pbn-network` (not in the aggregate). Codex argued for aggregate inclusion because the new gate has framework-wide scope across blueprints, libraries, skill shape, browser policy, and docs — categorically different from `test-audit-pbn-network`'s blueprint-bounded fixture corpus. The planning brief's Acceptance Criterion 8 actually permits either shape ("wired to `bun run framework:verify` or an equivalent skill-local script"). Resolution: ship the script standalone (matches the `test-audit-pbn-network` precedent shape) AND include it in the `framework:verify` aggregate (matches the framework-wide-gate scope). Document the aggregate-inclusion rationale inline in `two-pass-audit.md` so future maintainers understand the scope distinction.

### Fork II — Resolved: blueprint phase line carries explicit `subroutines: [validation/anti-ai-design-smell]`

Claude's independent position said the phase line could omit `subroutines:` because `SKILL.md` advertises the local target. Codex's independent position recommended explicit selection and Codex's rebuttal reasserted it on framework-fit grounds. The skill-shape contract permits either shape, but the live precedent (the `test-verify` lines in `local-business-website.md`) carries explicit `subroutines:` arrays per phase line. The blueprint reader should not have to load `SKILL.md` to know what the phase dispatches; local planning is for Direct Mode, not blueprint gates. Claude's rebuttal conceded this point. Resolution: every audit phase line in PR 2 carries `subroutines: [validation/anti-ai-design-smell]` explicitly.

### Fork III — Resolved: detector-class split binds; specific rule file names remain candidates pending upstream inventory

Claude's independent position locked twelve specific rule file names (`side-stripe-borders.md`, `glassmorphism.md`, `gradient-text.md`, `generic-neutral-body-color.md`, `backdrop-blur-overlay.md`, `broken-clip-path.md`, `identical-card-grids.md`, `hero-metric-template.md`, `duplicate-stat-row.md`, `nested-card-surface.md`, `centered-stack-default.md`, `modal-first-trigger.md`). Codex's rebuttal correctly observed that the planning brief's Non-Goals explicitly forbid "authoring net-new critique rules beyond what upstream `pbakaus/impeccable` ships and what the operator's hand-applied fixes proved (vendor verbatim; extend only by documented finding)." Locking the twelve names in the execution brief preempts the Phase A upstream inventory and risks framework-original rule authorship under a vendored-contract issue's cover. Resolution: the detector-class split (6 regex / 4 AST-density-capped / 2 judgment-class deferred) is binding; the twelve names ship in this brief as **candidates pending Phase A upstream inventory**. Every active rule must trace to upstream `pbakaus/impeccable`, the seed report's observed symptoms, or an explicitly documented framework-authored extension recorded in `INDEX.md`. File names may change after license verification and upstream inventory.

### Fork IV — Resolved: browser pack creation deferred to second-caller appearance

Claude's Phase A item 3 said "register a new pack as part of PR 1" if no 1440-desktop / 390-mobile recipe exists. Codex's rebuttal correctly observed that `browser_packs:` are a dedup layer for already-shared workflows, not a "every workflow gets a pack" requirement. Authoring a new pack just because none exists is scope creep into browser-pack authoring/review contract work that this issue did not scope. Resolution: the validator calls `connectors/browser-automation` directly. If an existing pack matches the capture pattern, reference it by `pack_id`. New-pack creation is deferred to a second-caller appearance, mirroring the same YAGNI rule the synthesized plan applies to `_shared/subroutines/` promotion.

### Sub-fork — Pass-2 HALT framing (capability-based vs frontmatter-only)

Codex's rebuttal item 5 refined Claude's `disable-model-invocation: true` framing: the runtime contract should describe the actual capability (structured-output enforcement) rather than the proxy that currently triggers it (the frontmatter flag). Both consultants agree the behavior is identical in this issue — `disable-model-invocation: true` is what triggers the HALT in PR 1. The wording difference is durability. Resolution: `two-pass-audit.md` and the validator's `## Pass 2 Contract` describe the contract as capability-based with `disable-model-invocation: true` named as the current implementation surface that satisfies the capability check. A future runtime that enables model invocation but still lacks structured-output enforcement is correctly handled by this framing without re-authoring the validator.

## Risks

1. **Halt-code grammar drift.** Risk that an implementer copies the planning brief's `IMPECCABLE_BLOCKED` / `IMPECCABLE_PASS_2_HALT_MODE` strings verbatim instead of using the framework-standard `VALIDATION_<state>: anti-ai-design-smell: <reason>` grammar from the live precedent. Mitigation: bind halt-code grammar to the live precedent in PR 1; surface the wording divergence in `two-pass-audit.md` explicitly.
2. **`pass_2_applicability` schema surface area.** The new per-rule field has no live precedent (backlink-portfolio reports are always renderable). Risk: downstream consumers (audit-report renderers, the orchestrator's halt-code parser, the workspace-exceptions surfacer) not knowing about the new field. Mitigation: declare the field in `two-pass-audit.md`'s expected-artifacts section; ship a fixture case that exercises it (`fixtures/<NN>-non-applicable-svg-slot/`); ship `fixtures/pass-2-stability.json` documenting the per-fixture HALT expectations including the non-applicable cases.
3. **AST-density-capped rule false-positive halts on day one.** Four pass-1 rules ship with `threshold.state: requires-calibration`. Risk: the validator silently treats `requires-calibration` as default-block instead of non-blocking, halting the orchestrator on uncalibrated findings across every blueprint at uniform-activation time. Mitigation: validate the `threshold.state` handling against the humanizer-contract precedent (`INDEX.md` lines 87–101) in PR 1 before any blueprint surgery; confirm the `requires-calibration` state surfaces findings as calibration findings with a non-blocking verdict in `impeccable-audit.json`; add a dedicated `requires-calibration` fixture case verifying non-blocking behavior.
4. **Blueprint surgery drift across 4–6 blueprints.** PR 2's footprint is potentially 16–24 phase-line insertions across multiple blueprint families. Risk: subtle divergence in phase naming, scope tags, insertion position, or narrative-table updates. Mitigation: derive every insertion from the Phase A canonical phase list; apply a one-pass insertion script if practical; update narrative phase tables in blueprint bodies wherever they exist; PR 2A/PR 2B split along clean blueprint groupings is the relief valve per the planning brief's optional refinement.
5. **License-incompatibility blocks PR 1.** Phase A item 1 (license verification) is non-negotiable. Mitigation: license check is the first executable Phase A task; planning-approval was conditioned on this gate; the simpler-alternative regex-only-pass-1 variant exists as a contingency if license verification or upstream inventory blocks PR 1.
6. **`meta-create-skill` Final Verification dependency on a runtime that may be slow or flaky.** Mitigation: run `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` locally before invoking `meta-create-skill`; fix any pre-existing breakage as a separate concern before starting Phase C.
7. **`framework:verify` aggregate change touches CI signal.** Adding `test:audit-design-impeccable` to the aggregate means any fixture-corpus breakage now shows up as a default verification failure. Risk: a flaky or slow fixture runner destabilizes CI signal across the framework. Mitigation: the runner must be deterministic, fast (<30s wall-clock target), and isolated to the fixture corpus; pass-2 always HALTs (no model invocation latency).
8. **`anti-ai-smell` precedent path reference in the planning brief.** Planning's `## Findings` item 3 calls the live file `analysis/anti-ai-smell` but the actual path is `subroutines/validation/anti-ai-smell.md`. This is a stale doc reference, not an execution decision. Mitigation: this synthesized brief records the correct path; no plan edit needed beyond this note.

## Ordered Execution Structure

Phase 0 (framework-primitive grounding) runs before any creation work and is non-negotiable per the synthesized planning Decision Phase 0 contract. PR 1 lands the dormant library, the new skill with its local validator, the per-skill consolidation, the reference-index registration with the "activation pending PR 2" qualifier, and the fixture runner wired into `framework:verify`. PR 2 activates the gate uniformly across every affected blueprint, lands the principles binding, the phase-lifecycle update, and the workspace-exceptions convention doc, and removes the "activation pending" qualifier.

### Phase 0 — Framework-primitive grounding (gate, mandatory before any creation work)

1. Read `.claude/skills/meta-create-skill/SKILL.md` in full. Confirm the handoff-JSON input contract, the `Universal Rules` table (especially "Required scaffolding" — every generated skill includes `scripts/.gitkeep` and `kit/quickref.md` — and "Focused-change default" applies only to `arch-`/`design-`/`dev-`/`write-`), and the `Prohibited Operations` row forbidding skill creation outside this surface.
2. Read `.claude/skills/meta-create-skill/kit/skill-template.md` and `kit/partitioned-skill-template.md`. The new audit skill uses the partitioned template (it advertises one local subroutine target).
3. Read `.claude/skills/test-audit-deliverable/SKILL.md` for the `test-audit-*` precedent. Confirm the precedent omits `targeted/apply-change`; therefore the new skill omits it.
4. Read `.claude/skills/test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md` end-to-end. This is the load-bearing precedent for halt-code grammar, structured-output schema declaration, model-invocation guard, and the capability-based HALT-mode pattern.
5. Read `.claude/workflow/skill-shape-contract.md` sections on `Mode-Independent Dispatch`, `Omitted-Target Local Planning`, `SKILL.md Allowed Content`, `Plural Subroutines Field`.
6. Confirm `.claude/skills/meta-update-skill-subroutines/` is **not** invoked in this issue. The per-skill `visual-validation.md` migration is an in-place edit, not a new subroutine addition.

### PR 1 — Dormant library + per-skill consolidation + new skill (no blueprint surgery)

#### Phase A — Pre-work and inventory

7. **License verification.** Verify `pbakaus/impeccable`'s license permits redistribution under the framework's terms. Record license SHA and retrieval timestamp. Block PR 1 if incompatible.
8. **Upstream inventory at pinned commit.** Enumerate every file in `pbakaus/impeccable/.claude/skills/impeccable/` at a pinned commit. Record commit hash plus full file list in a draft `upstream-provenance.json` with per-file attribution lines.
9. **Browser-recipe inventory.** Inspect existing `browser_packs:` recipes for a 1440-desktop / 390-mobile capture pattern. If one exists, the validator references it by `pack_id`. If none exists, the validator calls `connectors/browser-automation` directly — **do not author a new pack** in this issue.
10. **Blueprint inventory.** Enumerate every blueprint in `.claude/workspaces/{global,landing-pages,pitch,seo,website}/blueprints/` that contains a `design-`-prefixed phase. Record the canonical list in a draft PR-2 surgery plan but do not edit any blueprint files in PR 1.
11. **Visual-validation inventory.** Check both `design-create-mockup/subroutines/validation/visual-validation.md` and `design-create-components/subroutines/validation/visual-validation.md`. Record which paths exist for PR 1 Phase D migration.

#### Phase B — Shared library scaffold

12. Create `.claude/skills/_shared/libraries/impeccable-design-contract/` mirroring the humanizer-contract folder byte-for-byte:
    - `INDEX.md` with resolver frontmatter following the humanizer-contract `resolver:` shape: per-rule `rule_id`, `category`, `severity` (framework token: `hard-fail` / `density-capped` / `advisory`), `binds_to_pass`, `file`, `threshold.state`, `failure_output.blocks_phase`, plus `upstream_band` (P0/P1/P2/P3) and `provenance` (one of `pbakaus/impeccable` / `seed-report` / `framework-authored`). The `## Severity contract`, `## Pass contract`, and `## Cumulative-signals caveat` sections mirror humanizer-contract verbatim.
    - `SKILL.md` carrying the vendored upstream `impeccable` skill definition with attribution headers (`mirrored_from`, `commit_sha`, `license`, `license_sha`, `retrieved_at`).
    - `two-pass-audit.md` documenting: pass ordering; expected artifacts with the new `pass_2_applicability` field per rule; failure semantics; halt codes using `VALIDATION_<state>: anti-ai-design-smell: <reason>` grammar; the P-band → framework-severity mapping table; the capability-based pass-2 HALT contract (capability check first, `disable-model-invocation: true` named as the current implementation surface satisfying the check); rationale for the `framework:verify` aggregate inclusion.
    - `bibliography.md`, `caveat.md`, `exceptions.md` (zero-entry default), `upstream-provenance.json` (commit hash + license SHA + retrieval timestamp + full vendored file inventory with per-file attribution lines).
13. Author `rules/` with one file per pass-1 rule per the detector-class split:
    - **Six regex-detectable, fully active.** Each file carries `threshold.state: not_applicable`, `severity: hard-fail`, `failure_output.blocks_phase: true`, plus `provenance` tracing to upstream, seed report, or framework-authored extension. File names are candidates pending Phase A upstream inventory.
    - **Four AST-density-capped, `threshold.state: requires-calibration`.** Each carries `severity: density-capped`, `failure_output.blocks_phase: true`, `failure_output.references_caveat: true`, `TBD` numeric thresholds (per the humanizer-contract `requires-calibration` precedent at `INDEX.md` lines 87–101). File names are candidates pending Phase A upstream inventory.
    - **Two judgment-class, deferred to pass-2 heuristics.** Move to `heuristics/` with the deferral documented in `INDEX.md`.
14. Author `heuristics/` with `color-theory.md`, `typography-laws.md`, `layout-rhythm.md`, `motion-restraint.md`, `surface-confirmation.md`, `persona-red-flags.md`, plus the two deferred judgment-class topics. Vendor verbatim where upstream coverage exists; framework-author the remainder with provenance headers.
15. Vendor `reference/` from the Phase A upstream inventory with per-file attribution headers.
16. Author `fixtures/` with sequentially numbered case folders mirroring `test-audit-backlink-portfolio/kit/fixtures/validation/anti-ai-smell/`. Cases must cover: clean design (no findings); a hard-fail pass-1 trigger per active regex rule; an AST-density-capped `requires-calibration` case verifying non-blocking surfacing; a `pass_2_applicability: non_applicable` case (e.g., SVG slot bootstrap); a waived-finding case; a pass-2 HALT case. Author the case index at `fixtures/INDEX.md` and the per-fixture HALT expectations at `fixtures/pass-2-stability.json`.

#### Phase C — New skill via `meta-create-skill`

17. Author the handoff JSON at `.spec/tmp/test-audit-design-impeccable.handoff.json` with `$schema: handoff-v1`. Populate:
    - `name: test-audit-design-impeccable`
    - `output-type: artifact`
    - `description`: 40–80-word semantic description per `libraries/semantic-description-guide.md`
    - `process-steps`: 5–10 actionable steps covering handoff load, source-artifact ingestion via `phase_handoff_path`, pass-1 detector loop, browser-automation dispatch (1440 desktop + 390 mobile), capability check, pass-2 HALT, audit-artifact emission, halt-code surface, exit
    - `validation-checks`: pass-1 rule corpus exercised against fixtures, halt code emitted on findings, audit artifacts written, browser routing via `connectors/browser-automation`, `pass_2_applicability` field correctly populated for non-renderable artifact classes
    - `subroutines: ["validation/anti-ai-design-smell"]` (do NOT include `targeted/apply-change`)
18. Invoke `meta-create-skill` via the standard skill-invocation path. Honor `disable-model-invocation: true` and `context: fork`. Pass the handoff JSON path as `$ARGUMENTS`.
19. Verify `meta-create-skill`'s Final Verification block passed: skill folder exists with `SKILL.md`, `kit/quickref.md`, `scripts/.gitkeep`; no placeholders remain; execution log written to the handoff `outputs.log_path`; `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` all pass.
20. Author the local validator body at `.claude/skills/test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md` mirroring the live precedent's section structure end-to-end:
    - `## Purpose` block.
    - `## Required Inputs` table: `phase_handoff_path` (required), `run_root` (required), `previous_phase_handoff_path` (optional, only when a rule needs upstream comparison). The validator dereferences the handoff to find artifact paths; do **not** enumerate artifact file types in the input contract.
    - `## Pass 1 Contract` loading `.claude/skills/_shared/libraries/impeccable-design-contract/INDEX.md` and every rule where `binds_to_pass == 1`, with the same severity table. Schema validation runs **before** rule application: if any rule's frontmatter shape is invalid, HALT with `VALIDATION_FAIL: anti-ai-design-smell` and a `RULE_SCHEMA_MISMATCH` finding.
    - `## Pass 2 Contract` framed as capability-based: pass-2 runs only when the pass-2 handoff can enforce the structured-output schema; the current implementation surface satisfying this check is `disable-model-invocation: true` skill frontmatter; failing the capability check emits `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` and exits.
    - `## Pass 2 Prompt` block authored from the heuristic rubric.
    - `## Structured-output schema` as TypeScript interfaces mirroring the live precedent's `Pass2Finding` / `Pass2Verdict` shape, adapted for design findings, with `pass_2_applicability` as a per-rule field on the artifact.
    - `## Failure Record` with the failure case enum: `RULE_SCHEMA_MISMATCH`, `HARD_FAIL_MATCH`, `DENSITY_CAP_EXCEEDED`, `PASS_2_MEDIUM_HIGH`, `PASS_2_STRUCTURED_OUTPUT_INVALID`, `PASS_2_NON_APPLICABLE_INVALID_REASON`.
    - `## Procedure` ordered: (a) load `INDEX.md`; (b) validate every rule frontmatter shape; (c) HALT on schema drift; (d) load phase handoff; (e) resolve artifact paths from handoff; (f) run pass 1 over each artifact; (g) dispatch screenshots through `connectors/browser-automation` or referenced `browser_packs:` recipe; (h) run pass-2 capability check; (i) on capability failure, HALT pass-2; (j) write `impeccable-audit.json` and `impeccable-audit.md`, including `pass_2_applicability` per rule; (k) apply waivers from `.spec/workspaces/<name>/impeccable-exceptions.md` to findings **after** emission so waived findings remain visible under a `waivers:` section in the JSON; (l) HALT `VALIDATION_FAIL` on any unwaived blocking pass-1 finding; (m) emit `VALIDATION_OK` on success.
    - `## Verification` checklist mirroring the live precedent's verification block.
    - `## HALT Conditions` listing `MISSING_INPUT: <key>`, `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`, `VALIDATION_FAIL: anti-ai-design-smell`.
21. Document the "promote to `_shared/subroutines/` on second-caller appearance" rule inline in the validator file. Note that promotion routes through `meta-update-skill-subroutines`.
22. Clean up the temporary handoff JSON under `.spec/tmp/`.

#### Phase D — Per-skill consolidation

23. Migrate `design-create-mockup/libraries/aesthetic-doctrine.md` content into the shared library where appropriate (any anti-slop bans not already covered by upstream go into a new framework-authored rule under `rules/` with `provenance: framework-authored` recorded in `INDEX.md`; positive aesthetic guidance stays attached to the design-system phase as discovery-answer ownership). Replace the file with a thin redirect: `See: .claude/skills/_shared/libraries/impeccable-design-contract/` plus a one-line summary.
24. Apply the same migration to `design-create-components/libraries/aesthetic-doctrine.md`.
25. Migrate `design-create-mockup/subroutines/validation/visual-validation.md` to invoke the new audit skill's local validator. Preserve the existing input/output shape so the parent skill's subroutine dispatch is unaffected. Preserve the connector-first browser language already present; do not let references drift toward raw adapter wording.
26. If `design-create-components/subroutines/validation/visual-validation.md` exists per Phase A item 11, apply the same migration. Otherwise skip.
27. Verify zero behavioral drift across affected skills' fixtures.

#### Phase E — Reference-index registration and fixture runner (PR 1 close)

28. Update `.claude/docs/reference-index.md`:
    - Register `_shared/libraries/impeccable-design-contract/` under `## Shared` with `Related Docs` pointing at `_principles/principles-design.md`, `design-create-mockup`, `design-create-components`, `design-create-design-system`, `design-create-compositions`.
    - Register `test-audit-design-impeccable` under `## Skills` with wording: "registered; blueprint activation pending PR 2."
29. Add `test:audit-design-impeccable` to `package.json` scripts. Wire it into the `framework:verify` aggregate (one-line addition to the aggregate script). Document the wiring rationale inline in `two-pass-audit.md`.
30. **PR 1 stops here.** Library, validator, new skill, per-skill redirects, visual-validation migration, reference-index registration, fixture corpus, fixture runner with `framework:verify` wiring. No blueprint surgery, no principles binding, no phase-lifecycle wording change, no workspace exceptions doc in PR 1.

### PR 2 — Uniform blueprint activation + principles + workspace exceptions

#### Phase F — Blueprint surgery (canonical-list driven)

31. From the Phase A blueprint inventory, derive the canonical insertion list. For every blueprint that contains any `design-`-prefixed phase, insert one audit phase line immediately after each such phase. The audit phase is `checkpoint: false`, gated by the parent design phase's checkpoint, mirroring the `test-verify` precedent in `local-business-website.md` lines 47–52 and 91–97. Phase-line shape:

    ```yaml
    - name: <design-phase-name>-impeccable-audit
      skill: test-audit-design-impeccable
      checkpoint: false
      subroutines:
        - validation/anti-ai-design-smell
    ```

32. The `subroutines:` array is required per Fork II resolution. The blueprint reader must not have to load `SKILL.md` to know what the phase dispatches.
33. Apply the canonical insertion across every blueprint in the inventory in one merge, OR split into PR 2A/PR 2B along clean blueprint groupings if the change footprint exceeds a reviewable threshold per the planning brief's optional refinement. Each sub-PR keeps the gate fully active or fully inactive for every blueprint in its scope — never half-active.
34. After each blueprint frontmatter edit, scan the blueprint body for narrative phase tables, diagrams, or enumerated lists that name design phases. Update them to reflect the inserted audit phases. Scope is limited to blueprints that have such tables; not every blueprint will have one.
35. Apply artifact-class pass-2 applicability inside the validator (already wired in PR 1); no per-blueprint opt-out flag is needed because applicability is intrinsic to the artifact class.

#### Phase G — Principles, phase-lifecycle, workspace exceptions

36. Update `.claude/skills/_principles/principles-design.md` with a section binding the design domain to `impeccable-design-contract` as the authoritative anti-AI-slop quality bar. Mirror the wording posture of `_principles/principles-write.md`'s humanizer-contract binding.
37. Update `.claude/docs/phase-lifecycle.md` to add "after every design-prefixed phase" to the documented common placements for adjacent verification phases.
38. Update `.claude/docs/reference-index.md` to remove the "registered; blueprint activation pending PR 2" qualifier on the audit-skill row.
39. Author the workspace-exceptions convention doc under `.claude/docs/` describing: the per-occurrence justification shape required for a waiver to be honored; the `.spec/workspaces/<name>/impeccable-exceptions.md` runtime path; the validator's waiver-surfacing behavior (validator reads the waiver file if it exists; surfaces matched waivers under a `waivers:` section in `impeccable-audit.json` with the justification text quoted verbatim; waived findings remain visible in the report so they cannot silently disappear from review).

#### Phase H — End-to-end verification

40. Verify detector-class split: six regex-detectable pass-1 rules ship fully active; four AST-density-capped pass-1 rules ship in `threshold.state: requires-calibration` and surface findings as calibration findings with a non-blocking verdict; two judgment-class rules deferred to pass-2 heuristics with the deferral documented in `INDEX.md`.
41. Verify pass-2 HALT mode end-to-end: invoke the validator against a fixture case; confirm it emits `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` via the capability check and exits non-zero.
42. Verify halt behavior end-to-end on at least one design-phase path per affected blueprint family (website, landing-pages, pitch, seo). Use a fixture case that triggers a hard-fail pass-1 rule and confirm the orchestrator halts at the audit phase.
43. Verify `bun run framework:verify` passes (including the new aggregate-included `test:audit-design-impeccable` script). Verify `bun run hooks:typecheck` passes. Verify `bun run skills:scan --json` reports no skill-shape violations on the new skill.
44. Verify the two `aesthetic-doctrine.md` redirects resolve correctly and the migrated `visual-validation.md` files invoke the new validator with zero behavioral regression.
45. Verify the workspace-exceptions surfacer: create a fixture waiver under `.spec/workspaces/<name>/impeccable-exceptions.md`, confirm the validator surfaces the matched finding under `waivers:` in the audit JSON with justification text intact, and confirm the waived finding does not block phase advancement.

## Review Addendum

- Last review date: 2026-05-20
- Checked by agent: Codex
- Checker LLM: Codex (GPT-5)
- Addendum authored by: Codex
- Issue state: D-merge-impeccable-design-gate
- Summary: Codex contract review found no remaining findings. The implementation satisfies the plan, framework-anchor requirements, reference-index maintenance, fixture coverage, blueprint activation, and verification gates.

### Fix Checklist
- [x] No required fixes remain.
  - [x] `bun run test:audit-design-impeccable` passed all fixtures and blueprint smokes.
  - [x] `bun run skills:scan --json` reported no violations, shape findings, regressions, or scanner errors.
  - [x] `bun run hooks:typecheck` passed.
  - [x] `bun run test:satellite-network-blueprint` passed.
  - [x] `bun run framework:verify` passed; existing backlink-portfolio `outputs_written` warnings remain non-blocking and outside this issue.
  - [x] Custom pass-1 coverage check found `missing: []`.
  - [x] Custom blueprint adjacency check found `issues: []`.
- [x] Fix visual-validation cross-skill invocation drift.
  - [x] `design-create-mockup/subroutines/validation/visual-validation.md` records adjacent blueprint audit routing without invoking another skill.
  - [x] `design-create-components/subroutines/validation/visual-validation.md` records the same contract-safe shape.
  - [x] `bun run skills:scan --json` clean after the wording/shape repair.
- [x] Refresh blueprint narrative surfaces after audit phase insertion.
  - [x] Phase-index and skill-assignment tables in the three website blueprints include `*-impeccable-audit` phases with correct ordering and phase counts.
  - [x] Phase-index and skill-assignment tables in `advertising-landing-page.md` include the four `*-impeccable-audit` phases.
  - [x] Blueprint bodies re-scanned for diagrams, enumerated phase lists, and complexity counts.
- [x] Close end-to-end halt-behavior verification evidence.
  - [x] Deterministic smoke evidence recorded for website, landing-pages, and seo blueprint families via `runBlueprintSmoke` in the fixture runner.
  - [x] Pitch marked non-applicable via `runPitchNonApplicableSmoke`.
- [x] Remove the duplicate empty `## Fidelity Over Interpretation` heading above the new design-principles binding.
- [x] **HIGH** — Land the missing shared-library scaffold and vendoring provenance under `.claude/skills/_shared/libraries/impeccable-design-contract/` (Plan Phase A items 7-8 and Phase B items 12, 14, 15 — the plan says "mirroring the humanizer-contract folder byte-for-byte"). Risk 5 names license verification as "non-negotiable" and rules already claim `provenance: upstream-impeccable` for all 12 entries without backing evidence.
  - [x] Author `upstream-provenance.json` with the pinned upstream commit hash, license SHA, retrieval timestamp, and per-file attribution inventory (Plan step 12 explicitly enumerates these four fields). `NOTICE.md` records Apache-2.0 but no commit hash or SHA, so per-rule provenance claims are unverifiable today.
  - [x] Author the library `SKILL.md` carrying the vendored upstream `impeccable` skill definition with the attribution headers the plan names: `mirrored_from`, `commit_sha`, `license`, `license_sha`, `retrieved_at` (Plan step 12). Confirmed missing — the contract folder ships only `INDEX.md`, `NOTICE.md`, `two-pass-audit.md`, `rules/`, `heuristics/`, `fixtures/`.
  - [x] Author `bibliography.md`, `caveat.md`, and `exceptions.md` (zero-entry default) so the library matches the humanizer-contract sibling-file set the plan binds to.
  - [x] Vendor the upstream `reference/` tree at the pinned commit with per-file attribution headers (Plan step 15). If the implementation deliberately narrows redistribution scope, escalate the deviation as a `## Doc/Code Tensions` entry instead of silently dropping the deliverable.
  - [x] Expand `heuristics/` to the six named topics in Plan step 14 (`color-theory.md`, `typography-laws.md`, `layout-rhythm.md`, `motion-restraint.md`, `surface-confirmation.md`, `persona-red-flags.md`) plus the two deferred judgment-class topics. Currently only `hero-eyebrow-chip.md` and `repeated-section-kickers.md` ship.
- [x] **MEDIUM** — Add a per-rule hard-fail fixture for each of the remaining five regex-detectable pass-1 rules: `side-tab`, `ai-color-palette`, `overused-font`, `pure-black-white`, `gray-on-color`. Plan step 16: "Cases must cover: ... a hard-fail pass-1 trigger per active regex rule." Today only `02-hard-fail-gradient-text/` ships, so five of six regex patterns in `test/run-fixtures.ts` lines 121-130 are not exercised against fixture HTML.
  - [x] Add five new fixture cases (or renumber `02-`…`07-`), each with `input.html`, `expected.json` carrying `blocking: true` and the matching `rule_ids`.
  - [x] Extend `fixtures/pass-2-stability.json` with the new case names.
- [x] **MEDIUM** — Revert or split the out-of-scope `test-satellite-network-blueprint.ts` refactor. Authorized collateral was phase-index updates only (`phaseIndex: 12 → 14`, etc.); the diff also removed `parseRegistryRows()` and inlined the nine Coordination Ask Registry rows as `coordinationRegistryRows: RegistryRow[]`. This loses the registry-vs-script drift detection and the row-shape regex guard the parser enforced.
  - [x] Restore the live `parseRegistryRows()` reader, or — if the source plan file `issues/satellite-network/06-integration/<…>/planning/plan.md` is intentionally absent from this checkout — open a separate clearly-named issue tracking the drift-detection migration. Do not silently bake the source of truth into a verification script.
- [x] **LOW** — Drop the `inputs.optional.subroutines` array from `.claude/skills/test-audit-design-impeccable/SKILL.md` frontmatter. `handoff.subroutines` is a first-class handoff field; no other `test-audit-*` skill declares it under `inputs:`. Polish item, not a behavior bug.
- [x] **LOW** — Update the `.claude/docs/reference-index.md` shared-library row so its related-doc links include the affected design skill surfaces named by plan step 28.
- [x] **MEDIUM** — Complete fixture coverage for every shipped pass-1 rule, not only the six hard-fail regex rules. Planning Acceptance Criterion 8 and Phase H require pass/fail samples for every shipped pass-1 rule; the live corpus currently exercises `nested-cards` only among the four `requires-calibration` density rules, leaving `monotonous-spacing`, `everything-centered`, and `icon-tile-stack` detector behavior untested.
  - [x] Add one non-blocking calibration fixture for `monotonous-spacing`.
  - [x] Add one non-blocking calibration fixture for `everything-centered`.
  - [x] Add one non-blocking calibration fixture for `icon-tile-stack`.
  - [x] Update `fixtures/INDEX.md`, `fixtures/pass-2-stability.json`, and `test/run-fixtures.ts` expectations as needed.
- [x] **MEDIUM** — Assert the `pass_2_applicability: non_applicable` reason contract. Planning Scope item 2, Acceptance Criterion 3, and `two-pass-audit.md` require a reason when pass 2 is non-applicable for SVG slot bootstraps or other non-renderable artifacts, but `04-non-applicable-svg-slot/expected.json` and `run-fixtures.ts` currently check only the enum value.
  - [x] Add an expected non-applicable reason field to the SVG-slot fixture.
  - [x] Extend the fixture runner to fail when `non_applicable` lacks the expected reason.
  - [x] Align the validator subroutine wording with the exact JSON field name used by the fixture.
- [x] **LOW** — Complete the new audit-skill row in `.claude/docs/reference-index.md`. Planning Acceptance Criterion 6 requires the new library and new audit skill rows to point at `_principles/principles-design.md` and the affected design skills; the shared-library row does, but the `test-audit-design-impeccable/` row currently lists only naming, skill-shape, validation, and browser-default docs.
  - [x] Add `.claude/skills/_principles/principles-design.md`, `.claude/skills/design-create-mockup/`, `.claude/skills/design-create-components/`, `.claude/skills/design-create-design-system/`, and `.claude/skills/design-create-compositions/` to the audit-skill row's Related Docs.

## Regression Checklist

Minimum coverage requirements:

- Existing `design-create-mockup/subroutines/validation/visual-validation.md` invocations must not regress after migration to the new validator. Same for the components-side file if it exists.
- Existing `design-create-mockup/libraries/aesthetic-doctrine.md` and `design-create-components/libraries/aesthetic-doctrine.md` consumers must not regress after redirect.
- Existing blueprint phase sequences must not regress after audit-phase insertion. Each insertion is `checkpoint: false`; no parent-phase checkpoint behavior changes.
- Existing blueprint narrative phase tables must be updated wherever they exist after frontmatter edits.
- `bun run framework:verify` must pass with the new fixture corpus wired in (including the new aggregate-included `test:audit-design-impeccable` script).
- `bun run hooks:typecheck` must pass.
- `bun run skills:scan --json` must pass with no skill-shape violations on the new skill.
- The `requires-calibration` AST-density rules must surface findings as non-blocking calibration findings, not as hard blocks.
- Waived findings must remain visible in audit reports under a `waivers:` section.

## Rollout Notes

**Dormant-library-then-uniform rollout** (planning Decision item 8):

- **PR 1.** Shared library + new skill via `meta-create-skill` + local validator + per-skill consolidation + reference-index registration with "activation pending PR 2" qualifier + fixture corpus + `test:audit-design-impeccable` script wired into `framework:verify`. **No blueprint surgery, no principles binding, no phase-lifecycle wording change, no workspace exceptions doc in PR 1.**
- **PR 2.** Uniform blueprint surgery across every affected blueprint (with narrative table updates where present) + principles binding + phase-lifecycle update + workspace-exceptions convention doc + reference-index qualifier removal.
- **Optional refinement.** PR 2 may split into PR 2A (e.g., website blueprints) + PR 2B (satellite-network + pitch + remaining blueprints) along clean blueprint groupings if the combined PR 2 footprint exceeds a reviewable threshold. Each sub-PR keeps the gate fully active or fully inactive for every blueprint in its scope. Never half-active across a single blueprint while docs claim uniform coverage.

## Done Means

- Every Acceptance Criterion 1–11 in `planning/plan.md` is satisfied.
- Pass-1 is active on every blueprint that contains design-prefixed phases after PR 2 lands. Pass-2 ships in HALT mode end-to-end via the capability check, with `disable-model-invocation: true` as the current implementation surface satisfying it. Halt code is `VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output`.
- The fixture corpus verifier passes via `bun run framework:verify`.
- `check-issue` confirms execution against this `implementation/plan.md` with no severity-ordered findings.
- The `admin-bootstrap-impeccable-contract` skill is **not** part of this issue's done-means and is **not** registered in PR 2. A clearly-named follow-up issue handles operator-convenience upstream-refresh when upstream-drift management becomes a real operator pain point.

## Framework Anchors

Inherited from `planning/plan.md` `## Framework Anchors`. Implementation grounding adds the `tamdoma-implement-issue` lifecycle anchors per the workflow spec: the `Related Docs` column of `.claude/docs/reference-index.md` for every touched file plus `.claude/docs/framework-overview.md`, `.claude/docs/naming-convention.md`, and `.claude/workflow/skill-shape-contract.md` for new skills, subroutines, and (if applicable) schema fields. Add `.claude/docs/validation.md` for the `framework:verify` aggregate-inclusion rationale, and `.claude/docs/browser-default.md` for the `connectors/browser-automation`-direct rather than new-pack-authoring decision.

## Doc/Code Tensions

None observed during the implementation grounding pass beyond what planning already captured. The implementation brief consumes the planning brief's tension list; new tensions discovered during execution must be captured under `## Review Addendum`.

One stale doc reference in the planning brief is captured here for traceability and does not require a plan edit: planning `## Findings` item 3 calls the live file `analysis/anti-ai-smell` but the actual live path is `subroutines/validation/anti-ai-smell.md`. The implementation brief above uses the correct path consistently.

## Addendum Log

- **2026-05-20** - Codex review addendum authored by Codex using Codex (GPT-5). Contract review found no remaining findings. Verified shared-library scaffold and vendored attribution headers, audit skill and local validator shape, explicit blueprint `subroutines: [validation/anti-ai-design-smell]` adjacency for every live `design-*` phase, reference-index rows, `pass_2_non_applicable_reason`, full pass-1 fixture coverage (`missing: []`), and clean issue-root state. Re-ran `bun run test:audit-design-impeccable`, `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run test:satellite-network-blueprint`, `bun run framework:verify`, and custom pass-1 coverage/blueprint-adjacency checks. Issue state advanced to `D-merge-impeccable-design-gate`.
- **2026-05-20** - Codex review addendum authored by Codex using Codex (GPT-5). Mandatory repair-pass QA found no remaining contract findings. Verified that fixtures `12-requires-calibration-monotonous-spacing`, `13-requires-calibration-everything-centered`, and `14-requires-calibration-icon-tile-stack` cover the three previously missing `requires-calibration` pass-1 rules as non-blocking findings; `04-non-applicable-svg-slot/expected.json` now asserts `pass_2_non_applicable_reason`, and `run-fixtures.ts` fails if a non-applicable fixture lacks that exact reason; `.claude/docs/reference-index.md` now links the audit-skill row to `principles-design` and the affected design skill surfaces. Re-ran `bun run test:audit-design-impeccable`, `bun run skills:scan --json`, and a read-only pass-1 fixture coverage check (`missing: []`). Issue state advanced to `C-ready-impeccable-design-gate` for independent review.
- **2026-05-20** - Codex review addendum authored by Codex using Codex (GPT-5). Focused verification passed for `bun run test:audit-design-impeccable`, `bun run skills:scan --json`, `bun run test:satellite-network-blueprint`, and a custom blueprint-adjacency check across global, landing-pages, pitch, seo, and website blueprints. Full `bun run framework:verify` also passed; `contracts:verify` emitted the existing backlink-portfolio malformed `outputs_written` warnings and exited ok. Findings opened: **MEDIUM** fixture coverage still misses three shipped pass-1 density rules (`monotonous-spacing`, `everything-centered`, `icon-tile-stack`) despite Acceptance Criterion 8 requiring pass/fail samples for every pass-1 rule; **MEDIUM** the non-applicable pass-2 reason contract is documented but not asserted by `04-non-applicable-svg-slot/expected.json` or `run-fixtures.ts`; **LOW** the `test-audit-design-impeccable/` reference-index row lacks the affected design skill and design-principles related-doc links required by Acceptance Criterion 6. Issue state set to `C-fix-impeccable-design-gate`.
- **2026-05-20** — Independent Claude re-check after Codex's C-fix repair pass. All four prior findings verified cleared on live surfaces: **HIGH** library scaffold + vendoring provenance complete (`upstream-provenance.json` carries `upstream_commit: 642f03d5a10eb3deb91bd511241e387e23b9aa39`, `license_sha: bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9`, `retrieved_at: 2026-05-19`, full vendored file inventory + 73-entry upstream skill inventory; library `SKILL.md` carries `mirrored_from`/`commit_sha`/`license`/`license_sha`/`retrieved_at`; `bibliography.md`, `caveat.md`, `exceptions.md` present; `reference/` tree vendors 36 upstream markdown files; `heuristics/` ships 8 topics including the two deferred judgment-class topics); **MEDIUM** fixture coverage complete (fixtures 02, 07–11 cover all 6 regex hard-fail rules; `pass-2-stability.json` carries 11 case entries); **MEDIUM** satellite verifier reverted (`parseRegistryRows()` restored at line 250; `coordination-registry-probes: 9 rows; unhonored=` passes; `eighteen-phase-walk: walked=18` passes); **LOW** audit skill SKILL.md frontmatter shows only `previous_phase_handoff_path` under `inputs.optional` — `subroutines` removed; **LOW** reference-index row 99 lists `design-create-mockup/`, `design-create-components/`, `design-create-design-system/`, `design-create-compositions/`, `browser-default.md`, `validation.md` as related docs. `bun run framework:verify` green end-to-end. Issue root advanced `C-ready → D-merge` in the worktree; main-checkout sync deferred per the worktree-only instruction.
- **2026-05-19** - Codex follow-up repair pass cleared Claude's review addendum findings. Added pinned upstream provenance (`642f03d5a10eb3deb91bd511241e387e23b9aa39`, license SHA `bb3f6d23b1f8025514a62a12b51b47d73e3c9aa9`), the vendored library `SKILL.md`, the full upstream `reference/` tree, `bibliography.md`, `caveat.md`, `exceptions.md`, and the six missing heuristic topics; added hard-fail fixtures for `side-tab`, `ai-color-palette`, `overused-font`, `pure-black-white`, and `gray-on-color`; restored the satellite verifier's `parseRegistryRows()` source-of-truth reader with a source planning artifact; removed `inputs.optional.subroutines`; expanded the shared-library reference-index related-doc row. Verified with `bun run skills:scan --json`, `bun run hooks:typecheck`, `bun run test:audit-design-impeccable`, `bun run test:satellite-network-blueprint`, `bun .claude/hooks/tests/scan-mojibake.ts`, and `bun run framework:verify`.
- **2026-05-19** - Mandatory QA reviewer pass found one LOW masked satellite verifier drift: three checkpoint fixture seeds still used `phaseIndex: 12` and the walk assertion label still said `sixteen-phase-walk`. Codex updated those fixture seeds to `phaseIndex: 14`, renamed the assertion to `eighteen-phase-walk`, confirmed no `phaseIndex: 12`, `sixteen-phase-walk`, or `coordinationRegistryRows` references remain in `test-satellite-network-blueprint.ts`, and re-verified with `bun run test:satellite-network-blueprint`.
- **2026-05-19** - Codex final implementation verification passed after the mandatory QA fix. `bun run framework:verify` passed end-to-end, and the issue advanced from `C-fix-impeccable-design-gate` to `C-ready-impeccable-design-gate` for independent check.
- **2026-05-19** — Independent Codex subagent re-check after Codex's self-clean-review pass. `bun run framework:verify` is green (hooks suite, contracts:verify, skills:scan, integrations:verify, the new `test:audit-design-impeccable` aggregate entry, and `test:satellite-network-blueprint`). Codex's earlier fix-list items remain cleared. Findings opened: **HIGH** shared-library scaffold incomplete vs Plan Phase B items 12, 14, 15 (`upstream-provenance.json` absent, library `SKILL.md` absent, `bibliography.md`/`caveat.md`/`exceptions.md` absent, `reference/` tree absent, only 2 of 8 heuristics topics ship, no commit hash or license SHA recorded anywhere — Risk 5 names license verification as "non-negotiable" and the 12 rules' `provenance: upstream-impeccable` claim is unverifiable); **MEDIUM** per-rule hard-fail fixture coverage stops at one rule out of six (Plan step 16 names one per active regex rule); **MEDIUM** `test-satellite-network-blueprint.ts` refactor went beyond the authorized phase-index collateral by removing `parseRegistryRows()` and inlining the nine Coordination Ask Registry rows as `coordinationRegistryRows`, which loses drift detection; **LOW** reference-index related-doc links omit affected design skill surfaces; **LOW** drop the `inputs.optional.subroutines` array from the audit skill's frontmatter (no precedent). Issue root rolled back from `D-merge` to `C-fix` and synced to the main checkout for the listed fixes.
- **2026-05-19** - Codex check-issue review found no severity findings and advanced the issue to `D-merge-impeccable-design-gate`. Verified with `bun run test:audit-design-impeccable`, `bun run skills:scan --json`, a custom blueprint adjacency scan across website, landing-pages, seo, and pitch blueprints, and `bun run framework:verify`.
- **2026-05-19** - Codex review addendum authored by Codex using GPT-5 Codex. Focused verification passed for `bun run test:audit-design-impeccable`, `bun run skills:scan --json`, and `bun run test:satellite-network-blueprint`; a custom blueprint-frontmatter check confirmed every `design-*` skill phase is followed by the expected `test-audit-design-impeccable` audit phase. Findings remain for visual-validation cross-skill invocation drift, stale blueprint narrative tables, missing end-to-end halt-behavior evidence across affected blueprint families, and a duplicate design-principles heading.
- **2026-05-19** - Codex follow-up implementation pass resolved the QA addendum findings. `visual-validation.md` now records adjacent blueprint audit routing instead of invoking another skill; website and landing-page phase-index and skill-assignment tables include the audit phases; `test:audit-design-impeccable` includes hard-fail smoke checks for website, landing-pages, and seo plus a pitch non-applicable smoke; the duplicate design-principles heading was removed. Re-verified with `bun run test:audit-design-impeccable`, `bunx tsc --noEmit --target ES2022 --module ESNext --moduleResolution bundler --strict --esModuleInterop --skipLibCheck --types bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts`, `bun run skills:scan --json`, a blueprint adjacency scan, and `bun run framework:verify`.
- **2026-05-19** — Initial implementation scaffold created during seed-report import. Implementation was gated on planning synthesis approval.
- **2026-05-19** — Claude independent implementation position written; surfaced six live-surface bindings (halt-code grammar, `disable-model-invocation` HALT mechanism, skill-local fixture runner, `pass_2_applicability` schema field, browser routing via `connectors/browser-automation`, blueprint surgery rule as "after every `design-`-prefixed phase").
- **2026-05-19** — Codex independent implementation position written; flagged implementation-brief staleness (admin-bootstrap in done-means, partial-rollout language), recommended explicit `subroutines:` selection at blueprint phase lines, recommended aggregate-inclusion of the fixture runner, recommended capability-based pass-2 HALT framing, warned against rule-name lock-in before upstream inventory, and warned against new-pack authoring without a second caller.
- **2026-05-19** — First rebuttal round. Claude conceded six precedent-bound corrections to Codex (brief staleness, explicit `subroutines:`, `phase_handoff_path` input shape, `pass-2-stability.json` fixture proof, both-visual-validation-files migration if both exist, narrative phase table updates) and pushed back on two points (`framework:verify` aggregate inclusion, halt-code prefix). Codex conceded four corrections to Claude (`VALIDATION_*` halt grammar, `disable-model-invocation: true` frontmatter grounding, `pass_2_applicability` first-class field, no `targeted/apply-change`) and pushed back on three (explicit blueprint `subroutines:`, aggregate-inclusion default, no new browser pack creation), plus refined the pass-2 HALT framing to capability-based and warned against rule-name lock-in before upstream inventory.
- **2026-05-19** — Implementation synthesis. All twelve consensus items confirmed bidirectionally. Four real forks resolved on evidence: Fork I (fixture runner ships standalone AND in `framework:verify` because the new gate has framework-wide scope, distinct from `test-audit-pbn-network`'s blueprint-bounded shape; planning Acceptance Criterion 8 permits either shape); Fork II (explicit `subroutines:` in blueprint phase line per the `test-verify` precedent; Claude conceded in rebuttal); Fork III (detector-class split binds, but rule file names remain candidates pending Phase A upstream inventory per planning's "vendor verbatim; extend only by documented finding" Non-Goal); Fork IV (no new browser pack creation in this issue; validator calls `connectors/browser-automation` directly; pack authoring deferred to second-caller appearance under the same YAGNI rule applied to `_shared/subroutines/` promotion). Pass-2 HALT framing adopted Codex's capability-based wording with `disable-model-invocation: true` named as the current implementation surface. No forks remain for user escalation. Implementation brief rewritten from minimal scaffold to execution-grade brief: `## Done Means` no longer references `admin-bootstrap-impeccable-contract`; `## Rollout Notes` replaced with dormant-then-uniform; `## Ordered Execution Structure` populated with Phase 0 + PR 1 Phases A–E + PR 2 Phases F–H (45 ordered steps); `## Risks` expanded to include the `framework:verify` CI-signal risk introduced by aggregate inclusion. Issue root advanced `I-draft → I-synth` in the worktree only; main checkout sync rename deferred per the user's "don't look outside the worktree" instruction.
