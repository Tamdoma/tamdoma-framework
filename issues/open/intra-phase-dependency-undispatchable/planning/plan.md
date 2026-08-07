# Planning Brief

Seed: `issues/open/intra-phase-dependency-undispatchable.md`

## User Intent Snapshot

**Requested change** — Make a blueprint phase able to declare a producer subroutine and its consumer subroutine together and still be dispatchable, by giving handoff input verification a notion of provenance instead of an unconditional "file already exists on disk" precondition.

**Outcome sought** — `technical-seo-audit` phase `seo-analysis` dispatches in blueprint mode carrying both `validation/spider-findings-ingest` and `validation/spider-findings-triage`, with no pre-created `findings.json` anywhere on disk, and no relaxation of the existence guarantee for inputs that genuinely must pre-exist.

**Why this matters now** — The phase is undispatchable by every legal encoding, so the only remaining moves are deviation (fall back to direct mode) or fabrication (pre-create an empty `findings.json` at the exact path the consumer reads). Fabrication is the dangerous one: it converts a loud missing-artifact failure into a silent empty-result success. The seed records that the run's orchestrator and two workers each independently declined to self-grant write permission, which is the right call and also evidence that the framework is manufacturing the pressure to self-grant.

**Constraints and exclusions** — Do not make `verified_inputs` existence checks advisory. Do not pre-create placeholder artifacts, in framework code or by convention. Do not relax the orchestrator-write guard (`.claude/hooks/validation/validate-orchestrator-work.ts`, `.claude/hooks/pretool/declared-output-window.ts`); it behaved correctly. Do not rewrite affected blueprints to split producer and consumer into separate phases. Two sibling issues (`unit-execution-mandate-overreach`, `output-declaration-unrepresentable`) block other phases of this same blueprint through different contracts — plan them together, do not merge them.

**Decision trigger** — Planning is complete when both consultants agree on: (a) how intra-phase provenance is expressed and where it is checked, (b) whether staged dispatch of a multi-subroutine phase stays forbidden, and (c) how far the fix's audit and regression coverage reaches across the 35 at-risk shipped phases.

## Scope

Named live surfaces this issue touches or reads.

Validator core (the three interlocking rules):

- `.claude/hooks/validation/validate-handoff-schema.ts`
  - `validatePathInput` (L730-745) — rule 2. Unconditionally errors with `Input path "<key>" references non-existent file: <value>` when `fs.existsSync(resolveRepoPathField(value))` is false. There is no warning-severity branch for this condition anywhere in the file.
  - `validateVerifiedInputs` / `enforceEntry` (L877-958) and `requiresVerification` (L837-839) — rule 1. Every `type: path` or `source: deliverable` manifest entry must be listed in `verified_inputs`, so omission is not an escape from rule 2.
  - Blueprint subroutine-count check (L225-245) — rule 3. `subroutines length mismatch: blueprint phase declares N, handoff carries M` plus per-index equality, so staged dispatch of a declared phase is refused.
  - `resolveEffectiveInputManifest` (L1106-1126) — the mechanical root cause. It flattens every selected subroutine's `required`/`optional`/`variants` into one merged manifest, discarding which subroutine declared which input and in what order. The merged view cannot express "required by subroutine[1], produced by subroutine[0]".
  - `collectDeclaredSubroutineOutputs` region (L270-340) — existing primitive that already loads per-subroutine `outputs_written` with ordering and subroutine attribution, resolves `[placeholder]` fields, and reports unresolved placeholders. A wiring check has this available today.
  - `validateInputsAgainstManifest` (L823-827) and `manifestInputsToValidate` (L695-709) — the call path that applies `MANIFEST_VALUE_VALIDATORS.path` to required entries.

Escape-hatch surfaces (read-only context; explicitly not to be changed):

- `.claude/hooks/pretool/declared-output-window.ts` — `buildDeclaredOutputAuthority` / `openDeclaredOutputAuthority` (L49-85). Write authority derives only from `outputs.log_path`, `outputs.deliverable_path`, `outputs.deliverable_dir`, and the narrow qualified `run_path` root.
- `.claude/hooks/pretool/pretool-agent.ts` — opens that window on Agent dispatch, which is the circularity: the write authority needed to satisfy the precondition is granted only by the dispatch the precondition blocks.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the orchestrator-write guard.

Contract and documentation surfaces:

- `.claude/workflow/orchestrator/handoff-schema.md` — `## Warnings` table (L164) and `**Blocking errors:**` table (L171-174); `### Input Verification (MANDATORY)` (L182-193).
- `.claude/workflow/patterns.md` and `.claude/workflow/orchestrator/parallel.md` — the prep/unit/finalize staging model this issue's failure contradicts.
- `.claude/workflow/orchestrator/invoke-contract.md` Step 3 — the verification protocol `handoff-schema.md` defers to.

Confirmed failing pair and its blueprint:

- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — declares `outputs_written: [deliverable_dir]/findings.json` (ownership `shared`) and output key `findings_path`.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — declares required `findings_path` (`type: path`, "Path to findings.json produced by spider-findings-ingest").
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — phase `seo-analysis` (L18-24) declares exactly those two subroutines in that order.

Population at risk:

- 35 phases across `advertising-landing-page`, `technical-seo-audit`, `ecommerce-website`, `local-business-website`, `national-brand-website` declare two or more subroutines. The seed did not cleanly establish which of those chain a required path input; all 35 are subject to the exact-count rule.

Schema and registry surfaces (touched only if the chosen fix declares provenance in manifests):

- `.claude/hooks/infrastructure/subroutine-registry.ts` — `loadSubroutineInputs`, `subroutineFileExists`, `DeclaredOutputShape`.
- `.claude/workflow/skill-shape-contract.md` — subroutine frontmatter contract.
- `.claude/docs/reference-index.md` — rows for every added or materially re-described file.

## Non-Goals

- Making `verified_inputs` existence checks advisory or downgrading the cross-phase existence error to a warning.
- Introducing placeholder or stub artifacts at consumer read paths, in framework code or by documented convention.
- Changing `validate-orchestrator-work.ts` or `declared-output-window.ts` write authority.
- Splitting `seo-analysis` (or any affected phase) into two blueprint phases to dodge the contract.
- Merging this issue with `unit-execution-mandate-overreach` or `output-declaration-unrepresentable`.
- Adding a general orchestrator override or acknowledged-failure path to handoff validation.

## Deliverables

- A provenance-aware treatment of required `type: path` inputs in `validate-handoff-schema.ts` such that an input produced by an earlier subroutine of the same handoff is verified as declared wiring rather than as an existing file.
- Preserved blocking behavior for path inputs with no intra-phase producer.
- A decision, recorded with a decision ID, on whether staged dispatch of a multi-subroutine phase stays forbidden or gains a supported partial-execution encoding.
- `handoff-schema.md` corrected so its documented severities match validator behavior, including the currently false "forward-reference is a warning" row.
- Regression fixtures covering: intra-phase forward reference passes; cross-phase missing input still fails; a consumer whose declared producer does not actually write the path still fails.
- A blueprint-wide assertion that every shipped phase declaring two or more subroutines has at least one legal handoff encoding.
- `.claude/docs/reference-index.md` rows for every added or materially re-described file.

## Inputs Reviewed

- `issues/open/intra-phase-dependency-undispatchable.md` (seed report).
- The live surfaces enumerated under `## Scope`, read during the import grounding pass.
- `.claude/docs/reference-index.md` (partial: skills section, lines 1-156; hooks and workflow rows not read this pass).

## Findings

To be written from the consultant positions in `a.md` and `b.md`.

## Judge Synthesis

Pending planning synthesis.

## Decision

Pending planning synthesis.

## Dependencies

- Sibling issues `unit-execution-mandate-overreach` and `output-declaration-unrepresentable` block other phases of `technical-seo-audit`. This issue does not depend on them mechanically, but the three share a fabrication-pressure theme and their fixes must not contradict each other.
- Any manifest-frontmatter change touches `subroutine-registry.ts` and `skill-shape-contract.md`, which are consumed by every skill.

## Detailed Checklist

Pending planning synthesis. The synthesized brief must satisfy `authoring-reference.md` `## Checklist Quality Bar`.

## Acceptance Criteria

- `technical-seo-audit` phase `seo-analysis` dispatches in blueprint mode with both declared subroutines and no pre-created `findings.json`.
- A required path input produced by an earlier subroutine in the same phase satisfies verification without existing beforehand.
- Cross-phase inputs that genuinely must pre-exist are still refused when absent; the existing guarantee is not weakened.
- The orchestrator-write guard is unchanged — the fix must not work by letting orchestrators write skill outputs.
- A test asserts that every shipped blueprint phase declaring two or more subroutines has at least one legal handoff encoding.
- A test asserts that no shipped phase requires an artifact that only that phase produces. (Open: as written this reads as forbidding the shape the fix is meant to legalize; the intended reading is to be confirmed with the operator before it becomes a decision.)

## Done Means

Pending planning synthesis.

## Grounding Anchors

- `.claude/docs/reference-index.md` — configured `grounding.index`; first lookup surface for framework file purpose and related docs.
- `.claude/hooks/validation/validate-handoff-schema.ts` — live contract for all three interlocking rules and for the merged-manifest root cause.
- `.claude/hooks/pretool/declared-output-window.ts` — live contract for how declared-output write authority is derived.
- `.claude/hooks/pretool/pretool-agent.ts` — live surface that opens the declared-output window on Agent dispatch.
- `.claude/hooks/validation/validate-orchestrator-work.ts` — the orchestrator-write guard named as out of scope.
- `.claude/workflow/orchestrator/handoff-schema.md` — vocabulary source for `verified_inputs`, warning/error severities, and the input-verification protocol.
- `.claude/workflow/patterns.md`, `.claude/workflow/orchestrator/parallel.md` — vocabulary source for the prep/unit/finalize staging model.
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-ingest.md` — live producer manifest (`outputs_written`, `outputs.findings_path`).
- `.claude/skills/test-audit-technical-seo/subroutines/validation/spider-findings-triage.md` — live consumer manifest (required `findings_path`, `type: path`).
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md` — live blueprint phase declaring the two subroutines in order.

## Doc/Code Tensions

- `handoff-schema.md` `## Warnings` (L164) lists "Input path references non-existent file" as a non-blocking forward-reference diagnostic. `validate-handoff-schema.ts` `validatePathInput` (L730-745) returns it as an error, and the file contains no `warnings.push` for that condition at all (only L902, L1255, L1266, L1376, L1431). The documented severity is false for every manifest-validated path input (diverged).
- The three rules have an empty intersection for intra-phase chains: `enforceEntry` (L940-943) requires the key in `verified_inputs`, `validatePathInput` (L739) requires the file to exist, and the blueprint check (L238-245) refuses a shorter subroutine list. Confirmed against the live file this pass (diverged).
- `patterns.md` and `parallel.md` present prep/unit/finalize staging as the standard model, while the exact-count rule forecloses staged dispatch of a declared phase (diverged, carried from the seed; the two workflow docs were located and their role confirmed, not re-read line by line this pass).
- `resolveEffectiveInputManifest` (L1106-1126) flattens per-subroutine manifests into one list, discarding the subroutine attribution and ordering that a provenance check would need — while `collectDeclaredSubroutineOutputs` (L270-340) already preserves exactly that attribution for outputs. The primitive needed for a wiring check exists on the output side and is thrown away on the input side (confirmed).
- `declared-output-window.ts` (L49-85) derives write authority only from declared outputs and is opened by `pretool-agent.ts` on Agent dispatch, so the escape hatch is circular by construction rather than merely absent. Both surfaces are internally consistent and behaved correctly (confirmed).
- The seed's "35 phases across 5 blueprints" figure was not re-derived this pass; it is carried forward as an unverified population estimate and must be re-established before any acceptance criterion depends on the number.

## Addendum Log

- 2026-08-07 — Imported from `issues/open/intra-phase-dependency-undispatchable.md` through `consult-issue`. Seed grounding anchors re-resolved against live surfaces; results recorded in `## Doc/Code Tensions`.
- 2026-08-07 — Scope lock (operator, position interview): intra-phase provenance is **derived** by the validator from earlier subroutines' declared `outputs_written`, not declared via a new subroutine frontmatter field. No change to `skill-shape-contract.md` or `subroutine-registry.ts` manifest vocabulary.
- 2026-08-07 — Scope lock (operator, position interview): the blueprint exact-subroutine-count rule stays unchanged and no partial-execution encoding is added. The fix must make the whole-phase encoding legal instead.
- 2026-08-07 — Scope lock (operator, position interview): acceptance criterion 6 means every required path input must trace to a real producer — an earlier subroutine in the same phase, or an earlier phase. It does not forbid intra-phase production, which this issue legalizes.
- 2026-08-07 — Scope lock (operator, position interview): reach is fix-the-contract, re-derive the real at-risk count, assert it in a test, and repair only what the audit proves broken. No pre-committed repair of all at-risk phases.
- 2026-08-07 — Established fact (slot A position pass): the seed's "35 phases across 5 blueprints" reproduces. Parsing `.claude/workspaces/**/blueprints/*.md` frontmatter yields 13 blueprint files, 216 phases, 35 with two or more declared subroutines, in exactly the five named blueprints.
