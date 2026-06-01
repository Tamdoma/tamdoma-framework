# Seeded Framework Issue

## User Intent Snapshot

The operator wants the ad-hoc ChatGPT PR-generation workflow turned into a reusable Tamdoma blueprint for data-led digital PR campaigns. The workflow should not depend on one giant prompt or a deterministic local calculator, because every PR angle may require different research, datasets, formulas, and judgment. Instead, the framework should split the work into multiple prompted phases, including an explicit ChatGPT UI research QA prompt after research is done and before final copywriting, and it should preserve browser-core action recording and pack/recipe promotion paths.

## Observed Symptom

During a live PR research run, a single master prompt produced plausible press release and research article drafts before the central index calculations were complete. A manual follow-up prompt was required to tell ChatGPT to run the calculations, revise the outputs, and remove placeholders. The process also required manual operator corrections for continuing a long-running ChatGPT response, preserving browser-core recording, renaming Codex outputs, selecting a less crowded angle, and avoiding interruption of ChatGPT thinking.

The immediate prompt was improved with a calculation gate, source ledger requirement, and reproducibility bundle. That patch helps the local prompt but does not solve the framework-level issue: the framework has no reusable blueprint that decomposes PR campaign creation into durable phases, handoffs, checkpoints, browser recording, research QA, and final markdown/PDF production.

## Expected Behavior

The framework should provide a reusable multi-phase blueprint for data-led PR campaign creation. The blueprint should run ideation, source discovery, research/calculation, ChatGPT UI research QA, final copywriting, browser-run recording, and final artifact extraction as separate phases with explicit handoff contracts.

The research QA phase should prompt ChatGPT in the UI after the research bundle exists. It should force a double-check of the completed research, validate that the chosen angle is still defensible, confirm that core rankings or quantified findings are calculated or explicitly blocked, disclose source substitutions, check limitations, and return `approved`, `revise`, or `blocked` before any final copy is written.

For complex implementation, the seed should materialize through the framework's issue-series path: the seed report carries an `Issue Series Breakdown`, and `consult-issue` later creates `SERIES.md`, numbered phase subfolders, and leaf seed files for the blueprint, skills/subroutines, browser automation, and integration verification work.

## Violated Framework Intent

Tamdoma's documented execution hierarchy is `Workspace > Blueprint > Phase > Skill > Subroutine`. A blueprint is the framework's durable playbook for a repeatable multi-phase project type, and each phase should hand off verifiable deliverables to the next phase. The current PR workflow exists only as a local prompt and browser dry run, so it bypasses the framework intent that complex repeatable workflows become blueprints with phase contracts, checkpoints, skill sufficiency analysis, and verification-aware handoffs.

The framework also documents browser packs as reusable browser workflows above browser-core, with exploratory dry runs recorded under `.spec/workspaces/<ws>/browser-automation/runs/<run-id>/` before promotion to recipes and candidate packs. The PR workflow used browser-core correctly, but the framework has no PR blueprint phase that treats ChatGPT browser automation, long-running response monitoring, output extraction, and run-manifest capture as a first-class handoff surface.

## Why This Is Framework-Owned

This is framework-owned because the missing capability is a reusable framework workflow contract, not a defect in Good Gene Medical content or a one-off client prompt. The framework can fix it by adding or updating framework-owned blueprint, skill, subroutine, browser-pack, and verification surfaces without needing consumer-app internals.

The operator's local PR run is evidence of a systemic orchestration gap: one giant prompt can drift into premature final copy, while a blueprint can force phase boundaries, research QA, checkpoints, and file outputs. That is exactly the kind of repeatable process Tamdoma blueprints are meant to own.

## Broken Systemic Contract

The framework lacks a contract for data-led PR campaign production where the research method is intentionally variable but the workflow shape is stable. The stable workflow should be:

1. collect client/business context and current media context;
2. generate and choose a campaign angle;
3. gather sources and calculate or clearly block quantified findings;
4. run a separate ChatGPT UI research QA prompt/check against the completed research bundle;
5. write final PR, research article, and journalist pitch artifacts only from QA-approved findings;
6. extract outputs into stable deliverable files;
7. record browser-core actions and preserve promotion evidence for future recipes/packs.

Because this contract is absent, quality controls live inside prompt prose instead of framework phases. The missing phase boundary allowed draft copy with placeholders before calculations were complete. The missing research QA phase required manual intervention. The missing blueprint/package shape means future PR campaigns will repeat the same manual supervision rather than using a reusable Tamdoma workflow.

## Scope Of The Framework Problem

In scope:

- Create a new reusable PR campaign blueprint or blueprint package for data-led digital PR workflows.
- Define phase boundaries for client intake, campaign ideation, angle selection, research/source discovery, calculation or quantified-finding production, research QA, final markdown/PDF drafting, browser-run recording, and artifact extraction.
- Add or identify the needed skills/subroutines for PR campaign research, research QA, final PR/article/pitch writing, PDF rendering, and browser-core ChatGPT automation.
- Define artifact contracts for source ledgers, reproducibility bundles, research QA reports, selected angle notes, final press release/research article/journalist pitch outputs, and browser-run manifests.
- Preserve browser-core as the browser automation lane and use browser packs only where recipes are stable enough for promotion.
- Include a complex issue series so the implementation can create subfolders and leaf issues through the normal `consult-issue` materialization path.

Out of scope:

- Building a deterministic universal calculator. The operator explicitly rejected this because every PR angle may require different datasets and methods.
- Hard-coding Good Gene Medical, the No-Relief Nights Index, or the current ChatGPT conversation into the framework.
- Creating consumer-app content or client website pages as part of the framework issue.
- Creating issue phase folders directly during seed authoring; the seed carries the series breakdown and `consult-issue` materializes the folders later.

## Recommended Direction

Create a complex issue series for a new data-led PR campaign blueprint. The blueprint should split prompting into durable phases and add a mandatory ChatGPT UI research QA phase after research is complete and before final copy. The QA phase should be prompt-driven rather than deterministic-calculator-driven: it should force the model to re-open its assumptions, verify source access, check calculations against the declared method, disclose substitutions, and either approve final drafting or block final copy with a structured reason.

The blueprint should use browser-core for ChatGPT browser automation and should record exploratory runs under the browser-automation dry-run structure. Stable browser actions may later become project recipes or candidate browser packs only after repeated successful runs.

### Issue Series Breakdown

```yaml
series_slug: pr-blueprint-phasing
phases:
  - phase_folder: 01-blueprint-contract
    parallelization_claim:
      files_disjoint: Blueprint manifest, artifact contracts, and skill contracts target separate framework surfaces.
      runtime_independent: Contract drafting reads framework docs, live skill surfaces, and the copied source prompt only.
      acceptance_independent: Each leaf has its own acceptance surface before integration assembles them.
    dependency_barrier: Blueprint, artifact, and skill contracts must be accepted before prompted workflow leaves hard-pin handoff names.
    is_integration_phase: false
    leaves:
      - leaf_slug: pr-blueprint-manifest
        execution_mode: parallel
        leaf_file: P-draft-01p-pr-blueprint-manifest.md
        summary: Define the reusable data-led PR campaign blueprint manifest and phase sequence.
        scope: Blueprint frontmatter, phase list, checkpoints, phase contracts, placement metadata, and skill sufficiency analysis.
        observed_symptom: The PR workflow currently exists as a local prompt run rather than a reusable framework blueprint.
        expected_behavior: A blueprint defines the repeatable phase sequence for intake, ideation, research, research QA, final deliverables, extraction, and recording.
        recommended_direction: Use meta-create-blueprint to create a pure manifest plus any sibling umbrella artifacts required by the blueprint.
        acceptance_criteria: The blueprint validates against blueprint.schema.yaml and declares every cross-phase promise in Phase Contracts.
        constraints_and_exclusions: Do not embed client-specific Good Gene Medical facts or domain schemas directly inside the blueprint manifest.
      - leaf_slug: pr-artifact-contracts
        execution_mode: parallel
        leaf_file: P-draft-02p-pr-artifact-contracts.md
        summary: Define stable artifact contracts for PR campaign handoffs.
        scope: Source prompt snapshot, business context, angle options, selected angle note, research bundle, research QA report, final deliverables, and browser-run manifest references.
        observed_symptom: Manual prompt edits were needed because calculations, source substitutions, and final markdown outputs lacked a durable handoff shape.
        expected_behavior: Each PR phase writes a concrete artifact that the next phase can validate before proceeding.
        recommended_direction: Specify artifact shapes and paths under workspace deliverables without requiring one universal calculation schema.
        acceptance_criteria: Handoff artifacts can represent varied PR angles while still gating placeholders, missing sources, and blocked findings.
        constraints_and_exclusions: Do not require a deterministic universal calculator or a fixed metric schema for all campaigns.
      - leaf_slug: pr-skill-contracts
        execution_mode: parallel
        leaf_file: P-draft-03p-pr-skill-contracts.md
        summary: Decide which skills/subroutines are needed and how large each should be.
        scope: Skill-shape standards, naming conventions, reuse analysis, proposed PR writing, research QA, PDF, and browser automation skill contracts.
        observed_symptom: The manual workflow crossed research, QA, writing, rendering, and browser automation without a stable skill boundary.
        expected_behavior: Each new or reused skill has one reason to change, follows naming conventions, and advertises bounded subroutines where needed.
        recommended_direction: Prefer existing framework primitives, add only the missing PR-specific skills or subroutines, and document why each addition is needed.
        acceptance_criteria: Skill recommendations comply with naming and skill-shape standards and identify exact inputs, outputs, and halt points.
        constraints_and_exclusions: Do not create broad catch-all PR skills that swallow browser automation, research QA, writing, and PDF rendering into one surface.
  - phase_folder: 02-chatgpt-prompt-flow
    sequentiality_claim:
      artifact_chain: Prompt intake produces the business-filled prompt, angle checkpoint consumes its first ChatGPT response, research build consumes the selected angle, and research QA consumes the completed research bundle.
      live_run_order: The future client-facing ChatGPT workflow must run 04 -> 05 -> 06 -> 07.
      separate_acceptance: Each step still has its own artifact and checkpoint, so failures return to the exact upstream step instead of reopening the whole campaign.
    dependency_barrier: Prompt-flow artifacts must exist before final deliverable leaves can consume QA-approved findings.
    is_integration_phase: false
    leaves:
      - leaf_slug: pr-prompt-intake
        execution_mode: sequential
        leaf_file: P-draft-04s-pr-prompt-intake.md
        summary: Fill the copied master prompt with business variables and submit it through ChatGPT Pro Extended.
        scope: Source prompt preservation, shared/business lookup, public research fallback, variable provenance, non-index angle variety, browser-core submission, and no-stop invariant.
        observed_symptom: The first run depended on manual prompt filling and operator reminders to preserve browser-core recording.
        expected_behavior: The blueprint can create a complete prompt input from framework business data or public evidence and submit it safely.
        recommended_direction: Preserve the current prompt as basis while slightly reducing default index bias and recording every variable source.
        acceptance_criteria: The submitted prompt has filled variables, recorded provenance, model/mode confirmation, and browser-core action evidence.
        constraints_and_exclusions: Do not automate login or bypass ChatGPT authentication.
      - leaf_slug: pr-angle-checkpoint
        execution_mode: sequential
        leaf_file: P-draft-05s-pr-angle-checkpoint.md
        summary: Present top ChatGPT ideas to the operator and capture the approved angle.
        scope: Top three options, virality potential scoring, operator approval, rejected directions, and selected-angle artifact.
        observed_symptom: The operator had to manually choose option C and redirect it away from a crowded generic sleep-city angle.
        expected_behavior: The blueprint captures campaign options, selection rationale, and anti-crowding constraints before research starts.
        recommended_direction: Add an operator checkpoint that can request more ideas or approve one subject with constraints.
        acceptance_criteria: The phase records shortlisted options, scores, rationale, and the selected angle constraints for downstream phases.
        constraints_and_exclusions: Do not let final drafting start before the selected-angle artifact exists.
      - leaf_slug: pr-research-build
        execution_mode: sequential
        leaf_file: P-draft-06s-pr-research-build.md
        summary: Create the flexible research phase for the approved angle.
        scope: Source discovery, source access ledger, variable selection, calculation or proxy selection, findings table, and blocked-data behavior.
        observed_symptom: The first final-copy run produced placeholders because the calculations were not completed before drafting.
        expected_behavior: Research produces real calculated or explicitly blocked findings before QA and final copy.
        recommended_direction: Use prompt contracts that require source ledgers and reproducibility bundles while allowing each campaign to choose its own method.
        acceptance_criteria: The phase output includes datasets, variables, method, top/bottom or equivalent findings, substitutions, limitations, and publishability status.
        constraints_and_exclusions: Do not mandate a deterministic local data runner or a single universal scoring model.
      - leaf_slug: pr-research-qa
        execution_mode: sequential
        leaf_file: P-draft-07s-pr-research-qa.md
        summary: Add the mandatory ChatGPT UI double-check prompt after research and before final copy.
        scope: Independent model QA of findings, calculations, placeholders, citations, substitutions, limitations, and final-copy readiness.
        observed_symptom: Manual follow-up was required to make ChatGPT double-check and revise its calculated results.
        expected_behavior: A separate QA phase approves final drafting only after findings, methods, and source disclosures pass.
        recommended_direction: Create a QA prompt/subroutine that challenges the research output and emits approved, revise, or blocked status.
        acceptance_criteria: Final-copy phases cannot run unless the research QA artifact says publishable or explicitly approves proxy-based findings.
        constraints_and_exclusions: Do not treat fluent prose as evidence; QA must inspect numbers, method, source access, and placeholder absence.
  - phase_folder: 03-deliverable-production
    parallelization_claim:
      files_disjoint: Press release, research article, and journalist pitch have separate output files and copy rules.
      runtime_independent: Each leaf consumes the approved research/QA bundle and can be implemented as an independent phase.
      acceptance_independent: Each deliverable has a separate operator approval checkpoint.
    dependency_barrier: All three deliverables must pass their own checks before the integration leaf declares the blueprint complete.
    is_integration_phase: false
    leaves:
      - leaf_slug: pr-press-release
        execution_mode: parallel
        leaf_file: P-draft-08p-pr-press-release.md
        summary: Create the press release markdown and styled PDF deliverable.
        scope: Raw markdown block extraction, PDF rendering, design-system gate, fallback operator choice for agent styling, and deliverable naming.
        observed_symptom: Earlier outputs needed manual extraction and later renaming.
        expected_behavior: The press release consumes QA-approved research and saves markdown plus `{client}-press-release-mm-dd-yyyy.pdf` under `seo/deliverables/pr/`.
        recommended_direction: Use the global shared design system when available; otherwise halt for mini-blueprint or operator-approved agent styling.
        acceptance_criteria: PDF and markdown sources exist, contain no placeholders, and cite the research QA artifact consumed.
        constraints_and_exclusions: Do not invent styling when the design-system gate is unresolved.
      - leaf_slug: pr-research-article
        execution_mode: parallel
        leaf_file: P-draft-09p-pr-research-article.md
        summary: Create the in-depth website research article markdown deliverable.
        scope: Detailed article, footnotes/resources section, raw markdown block extraction, file naming, and approval checkpoint.
        observed_symptom: Website article output was generated in the same prompt as PR copy before enough QA separation existed.
        expected_behavior: The article consumes QA-approved research and saves `research-article-mm-dd-yyyy.md`.
        recommended_direction: Keep page build, animations, and charts out of scope; future website blueprint consumes this markdown.
        acceptance_criteria: Article markdown includes sources in footnotes, preserves limitations, and contains no unresolved placeholders.
        constraints_and_exclusions: Do not build the website article page in this blueprint.
      - leaf_slug: pr-journalist-pitch
        execution_mode: parallel
        leaf_file: P-draft-10p-pr-journalist-pitch.md
        summary: Create the journalist pitch markdown deliverable without media-list building.
        scope: Pitch subject lines, core email, follow-up, customization placeholders, case-study-informed pitch rules, file naming, and approval checkpoint.
        observed_symptom: The original proposal risked expanding into media list building, which the operator excluded.
        expected_behavior: The pitch is personalization-ready but does not create journalist names, outlet lists, contacts, or targeting spreadsheets.
        recommended_direction: Research public best practices for journalist pitching and encode them into the phase prompt/subroutine.
        acceptance_criteria: `journalist-pitch-mm-dd-yyyy.md` exists and avoids media-list scope.
        constraints_and_exclusions: Do not build or imply a media list for this blueprint version.
  - phase_folder: 04-browser-recording
    parallelization_claim:
      files_disjoint: Browser-run recording and pack-promotion criteria target separate framework surfaces.
      runtime_independent: Run logging can be specified without promoting a global pack.
      acceptance_independent: Dry-run recording can pass while pack promotion remains candidate-only or deferred.
    dependency_barrier: Recording evidence must exist before integration verification can claim the workflow is reproducible.
    is_integration_phase: false
    leaves:
      - leaf_slug: pr-browser-core-recording
        execution_mode: parallel
        leaf_file: P-draft-11p-pr-browser-core-recording.md
        summary: Define browser-core recording for PR ChatGPT workflows.
        scope: Dry-run manifests, run logs, output extraction evidence, recipe promotion notes, browser pack eligibility, no-stop invariant, and resume instruction.
        observed_symptom: Browser actions were recorded manually after the operator insisted on framework browser actions and packs.
        expected_behavior: The PR blueprint records browser-core actions and stores dry-run evidence in the correct workspace structure.
        recommended_direction: Add a browser automation phase that writes run manifests and only promotes stable recipes through the documented pack ladder.
        acceptance_criteria: A completed PR run records ops, target, conversation URL, materialized files, quality checks, and promotion status.
        constraints_and_exclusions: Do not promote dynamic ChatGPT branching logic into a browser pack; packs stay flat recipes only.
      - leaf_slug: pr-pack-promotion
        execution_mode: sequential
        leaf_file: P-draft-12s-pr-pack-promotion.md
        summary: Decide when PR browser actions become a project recipe or candidate browser pack.
        scope: Promotion criteria, signoffs, dynamic-branching exclusions, pack manifest requirements, and review ladder.
        observed_symptom: The operator asked that all browser actions and packs be recorded according to the framework mechanism.
        expected_behavior: Stable browser actions have a promotion path, while one-off dynamic ChatGPT behavior remains run evidence.
        recommended_direction: Keep this leaf sequential after recording evidence exists.
        acceptance_criteria: Promotion criteria distinguish dry-run evidence, project recipes, candidate packs, and verified packs.
        constraints_and_exclusions: Do not claim verified pack status from one exploratory run.
  - phase_folder: 05-integration-verification
    is_integration_phase: true
    sequentiality_claim:
      final_barrier: Integration runs after all prior leaf contracts are accepted.
      single_leaf: There is no parallel peer in this wave.
      acceptance_scope: This leaf checks the assembled blueprint, hard deliverables, prompt gates, research QA gate, and browser evidence as one system.
    leaves:
      - leaf_slug: pr-blueprint-integration
        execution_mode: sequential
        leaf_file: P-draft-13s-pr-blueprint-integration.md
        summary: Integrate the PR blueprint series and verify the full workflow contract.
        scope: Blueprint manifest, phase contracts, artifact contracts, browser recording, fixtures, hard deliverables, and framework verification.
        observed_symptom: The PR workflow needed manual intervention across prompting, browser recording, output naming, calculation QA, and final QA.
        expected_behavior: The integrated blueprint can run the same workflow with explicit phases, checkpoints, research QA gates, and recorded browser evidence.
        recommended_direction: Assemble the accepted leaves, run framework verification, and perform one dry-run fixture or documented manual smoke.
        acceptance_criteria: The blueprint passes framework verification and demonstrates that final copy cannot be produced before research-QA-approved findings exist.
        constraints_and_exclusions: Do not declare the blueprint verified until the missing issue-series materialization documentation/code tension is resolved or explicitly waived.
```

## Acceptance Criteria

- A new PR campaign blueprint exists or is fully specified for creation through `meta-create-blueprint`, with phases for prompt intake, angle checkpoint, research build, research QA, deliverable production, browser recording, pack promotion, and integration verification.
- The blueprint includes an explicit ChatGPT UI research QA phase after research is complete and before final copywriting.
- The research QA phase can approve, require revision, or block final drafting based on source access, method, calculations, placeholders, substitutions, limitations, and publishability.
- The workflow supports variable PR angles and methods without requiring a deterministic universal calculator.
- Final copy phases consume a research-QA-approved findings bundle and emit the press release, website research article, and journalist pitch deliverables.
- Browser automation phases use browser-core, record dry-run manifests/logs, and preserve the no-stop invariant for active ChatGPT responses.
- Any stable browser automation is eligible for the documented dry-run -> recipe -> candidate pack -> verified pack ladder, but dynamic ChatGPT branching is not forced into a flat browser pack.
- The complex series breakdown materializes through `consult-issue` into `SERIES.md`, numbered phase subfolders, and leaf seed files.

## Constraints And Exclusions

- Do not implement a deterministic universal calculator for all PR campaigns.
- Do not keep the workflow as one monolithic master prompt.
- Do not produce final publishable copy before a separate ChatGPT UI research QA phase approves the findings.
- Do not automate login or credential handling for ChatGPT.
- Do not use Claude-in-Chrome MCP for this browser workflow; browser automation must use browser-core or framework-approved browser-core surfaces.
- Do not create issue phase folders during seed authoring; the seed skill writes one root seed and the complex-series materializer creates subfolders later.
- Do not make Good Gene Medical or the No-Relief Nights campaign the blueprint's hard-coded default.

## Sanitized Evidence Summary

- A live PR run required manual browser-core operation, model selection, prompt injection, operator angle selection, and output extraction.
- A one-shot final drafting prompt produced output that still depended on unresolved calculation placeholders.
- A follow-up prompt forced ChatGPT to run calculations and produce revised outputs with real rankings and component scores.
- Local prompt edits added a calculation gate, placeholder ban, source access ledger, and reproducibility bundle, proving the needed controls are workflow-level controls rather than client-specific copy edits.
- Browser-run artifacts were recorded manually under the website workspace dry-run structure, demonstrating the right evidence shape but no reusable blueprint phase.
- The operator explicitly rejected a deterministic universal calculator and instead requested multi-phase prompting with a ChatGPT UI double-check prompt after research is done.

## Framework Context Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md` (blueprint generation, skill sufficiency analysis, Phase Contracts, pure-manifest convention)
- `.claude/skills/admin-design-mini-blueprint/` (reference-index row only; distinguishes transient mini-blueprints from permanent blueprint creation)
- `.claude/skills/admin-select-blueprint/` (reference-index row only; blueprint selection lifecycle)

### Documentation

- `.claude/docs/reference-index.md` (required lookup map; rows for blueprint, browser packs, schemas, issue-series root artifact)
- `.claude/docs/framework-overview.md` (workspace > blueprint > phase > skill > subroutine hierarchy; blueprint/phase/checkpoint vocabulary)
- `.claude/docs/architecture.md` (ownership model, deliverable placement, browser-pack layer, browser-core distinction)
- `.claude/docs/llm-context.md` (agent vocabulary for blueprint, phase, skill, subroutine, meta-create-blueprint)
- `.claude/docs/browser-packs.md` (dry-run to recipe to candidate/verified pack ladder)
- `.claude/docs/browser-pack-authoring.md` (flat-ops constraint and pack non-goals)

### Workflow

- `.claude/workflow/orchestrator.md` (Blueprint mode, phase sequencing, canonical spawn lane, verification after phase completion)

### Principles

- None directly consulted.

### Root Artifacts

- `issue-series-structure.md` (referenced by `.claude/docs/reference-index.md` but not present in this checkout)
- `.claude/schemas/blueprint.schema.yaml` (blueprint frontmatter fields, phase fields, `browser_packs:` field)

## Doc/Code Tensions

- The operator asked for a complex blueprint issue that "contains subfolders inside of the issue." The active `tamdoma-seed-issue` contract says a complex-series seed is still exactly one root-level seed report and never writes per-leaf seed files, `SERIES.md`, phase folders, planning folders, or implementation folders. Resolved term for this seed: write a root seed with `### Issue Series Breakdown`; `consult-issue` later materializes the subfolders.
- `.claude/docs/reference-index.md` lists root artifact `issue-series-structure.md` as the contract defining complex-issue-series materialization, but `issue-series-structure.md` is absent from this checkout. The seed relies on the complex-series YAML contract embedded in `tamdoma-seed-issue`; consult/implementation should restore, relocate, or correct the missing root artifact before treating series materialization as fully documented.
