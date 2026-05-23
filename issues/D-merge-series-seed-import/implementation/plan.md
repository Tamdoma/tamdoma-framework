# Implementation Brief — Series Seed Import

Status: Implementation complete. Both consultants converged across two rebuttal rounds; no `User choice required` fork remains. Ready for independent checking.

## Inherited Intent Snapshot

**Requested change:** Wire the documented `issue-series-structure.md` contract into both ends of the framework's seed-and-consult lifecycle: standard and Tamdoma `seed-issue` skills gain a complex-series authoring lane; standard and Tamdoma `consult-issue` skills gain a complex-series detection-and-materialization branch nested inside their existing portable seed-import flow. Single-issue paths remain the default; the parent root seed is preserved as the canonical intent record. Mirror across both installed skill roots (`.claude/skills/` and `.codex/skills/`) so Claude and Codex behave identically — eight skill files total.

**Execution outcome sought:** After this implementation lands, an operator can author a root seed at `issues/P-draft-<systemic-slug>.md` carrying a deterministic series breakdown inside `## Recommended Direction`, then run `consult-issue` or `tamdoma-consult-issue` against it and receive `issues/<series-slug>/SERIES.md`, numbered `NN-<phase-slug>/` subfolders, and flat `P-draft-<leaf-slug>.md` leaf seeds in each phase folder — with the parent seed left untouched at the root. Ordinary single-issue seeds continue to import as before with byte-identical scaffold output. A malformed `### Issue Series Breakdown` block halts with a structured error rather than falling through to the single-issue path.

**Why this implementation matters now:** The contract is currently live in documentation but dead in code — `issue-series-structure.md` describes a two-skill collaboration that neither skill performs. Until both ends are wired, complex framework work collapses into one oversized issue and the documented lifecycle for parallelizable framework features cannot run.

**Constraints and exclusions:**

- No subagents.
- No new issue runner.
- No changes to implement, check, or merge skill semantics.
- No move of the issue lifecycle out of `issues/`.
- No replacement of the dual-consult process.
- No verbosity addition to ordinary single-issue seed authoring (the complex-series lane is opt-in).
- No per-leaf interactive confirmation during materialization (determinism is the contract).
- No semantic validation of the breakdown (parallelization is an authored assertion, not a runtime check).
- No deletion or relocation of the parent root seed.
- No `planning/` or `implementation/` folder creation for the parent seed root.
- No new top-level `##` section in either consult skill — the materializer text nests inside the existing `## Portable Seed Report Import Flow` as a `### Complex Series Materialization Sub-Flow` subsection.
- No runtime parser, CLI, or package command — the skills are prompt-native instruction files and the materializer runs through the LLM.
- No checked-in drift-detection script — the eight skill files live outside the framework checkout, so drift is caught by manual cross-file diff recorded in the regression checklist.
- No per-leaf `SERIES.md` state updates by `consult-issue` after initial materialization — `SERIES.md` is written once at materialization with every leaf at `P-draft`; lifecycle-state synchronization is a follow-up dependency on `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue`.
- Standard and Tamdoma variants must remain behaviorally aligned on the import-branch logic itself; the Tamdoma variants add framework grounding sections and `Grounding:` footer determinism only.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The materialization branch integrates into the existing `## Portable Seed Report Import Flow` as a nested `### Complex Series Materialization Sub-Flow` rather than a sibling top-level flow section. The locked breakdown schema is duplicated literally across the eight skill files (centralizing would force a root artifact to carry prescriptive authoring vocabulary or add a new doc surface to maintain); drift between eight files is loud to catch via diff.

**Execution trigger:** Implementation synthesis is complete. Both consultant files contain substantive independent positions plus substantive round-1 rebuttal addendums plus substantive round-2 rebuttal-of-rebuttal subsections (operator-invoked deeper-debate round). All structural decisions are settled. Execution begins when the operator approves the issue root advancement to `I-ready-series-seed-import/`.

## Implementation Scope

The implementation edits eight global user-skill SKILL.md files plus three framework-checkout deliverables.

### User-skill SKILL.md edits (eight files, outside framework checkout)

- `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md` — add a `## Complex Series Authoring Lane` section between `## Report Structure` and `## Sanitization Rules`.
- `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md` — mirror verbatim.
- `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md` — mirror, preserving framework-anchor wrappers and the seed grill gate's exclusion of `## Recommended Direction`.
- `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md` — mirror verbatim.
- `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` — insert a detection step between current step 7 and current step 8 of `## Portable Seed Report Import Flow`; nest a `### Complex Series Materialization Sub-Flow` subsection under the same `##` section; append three `###` locked-fragment subheadings (`### Locked Breakdown Schema`, `### Locked SERIES.md Template`, `### Locked Leaf-Seed Template`); extend the `## Duplicate-State Guard` with the unprefixed-series-folder scan bullet.
- `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md` — mirror verbatim.
- `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md` — mirror, plus document the Tamdoma-only `Grounding:` footer determinism inside the detection step and the per-leaf `## Framework Anchors` / `## Doc/Code Tensions` append rule inside the materialization sub-flow's per-leaf write step.
- `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md` — mirror verbatim.

### Framework-checkout edits (three deliverables, tracked by git)

- `.claude/skills/_fixtures/series-import/` — fixture pack containing three seed fixtures (complex, ordinary, malformed), three expected-tree manifests, and a walkthrough README naming all twelve walkthrough runs.
- `.claude/docs/reference-index.md` — append a Root Artifacts row registering `issue-series-structure.md` with the corrected live table shape.
- This `implementation/plan.md` — records the authoritative locked-fragment text and the regression checklist drift-detection convention.

## Non-Goals

- No edits to implement-issue, tamdoma-implement-issue, check-issue, tamdoma-check-issue, merge-issue, tamdoma-merge-issue.
- No edits to orchestrator, workflow scripts, hooks, schemas, or any other framework surface beyond the eight named skill files plus the three framework-checkout deliverables.
- No introduction of a `SERIES.md` writer outside the consult skills.
- No automatic state-prefix update on `SERIES.md` rows by `consult-issue` after initial materialization (Fork 6 resolution from planning synthesis).
- No deletion of the parent seed file at any point.
- No edits to `issue-series-structure.md` itself — the schema lives in the skills, not in the structure doc.
- No retroactive edits to `planning/plan.md` to refresh stale five-field schema wording — planning is `P-synth` complete and approved; execution follows `implementation/plan.md` under the canonical file model. If a future check-phase review surfaces the drift as confusing, log a follow-up issue.

## Deliverables

1. Updated `seed-issue` SKILL.md in both `.claude/skills/` and `.codex/skills/` with the complex-series authoring lane and the locked breakdown schema embedded verbatim.
2. Updated `tamdoma-seed-issue` SKILL.md in both `.claude/skills/` and `.codex/skills/` with the same authoring lane while preserving framework-anchor sections and the seed grill gate scope.
3. Updated `consult-issue` SKILL.md in both `.claude/skills/` and `.codex/skills/` with the detection step, the nested `### Complex Series Materialization Sub-Flow` subsection, the duplicate-state guard extension, and the three locked-fragment `###` subheadings.
4. Updated `tamdoma-consult-issue` SKILL.md in both `.claude/skills/` and `.codex/skills/` with the same nested sub-flow plus Tamdoma-only `Grounding:` footer determinism wording and per-leaf framework-anchor capture.
5. Locked breakdown schema fragment (text recorded in section `## Locked Text Fragments` below) embedded literally in all eight skill files.
6. Locked `SERIES.md` template fragment embedded literally in both `consult-issue` SKILL.md copies and both `tamdoma-consult-issue` SKILL.md copies.
7. Locked leaf-seed template fragment (standard variant; Tamdoma-extension variant adds two anchor sections) embedded literally in both `consult-issue` SKILL.md copies and both `tamdoma-consult-issue` SKILL.md copies.
8. Verification fixtures under `.claude/skills/_fixtures/series-import/` covering three scenarios (complex materialization, ordinary single-issue import, malformed-breakdown halt) plus expected-tree manifests and a walkthrough README.
9. `.claude/docs/reference-index.md` Root Artifacts row for `issue-series-structure.md`, fit to the live `Path | Purpose | Related Docs` table shape.
10. Follow-up dependency note logged in this brief's `## Addendum Log` recording that per-leaf `SERIES.md` state updates require `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue` to learn about the series index — out of scope for this issue.

## Locked Text Fragments

These three fragments are the authoritative source-of-truth. Author them here once, then embed verbatim into the eight SKILL.md files. The regression checklist requires a byte-identical cross-file diff before merge.

### Locked Breakdown Schema

````markdown
### Issue Series Breakdown

```yaml
series_slug: <series-slug>
phases:
  - phase_folder: 01-<phase-slug>
    parallelization_claim:
      files_disjoint: <one-line assertion>
      runtime_independent: <one-line assertion>
      acceptance_independent: <one-line assertion>
    dependency_barrier: <optional one-line condition or omit field>
    is_integration_phase: false
    leaves:
      - leaf_slug: <leaf-slug>
        leaf_file: P-draft-<leaf-slug>.md
        summary: <one-line summary — sources `## User Intent Snapshot`>
        scope: <one-line bounded surface — sources `## Scope Of The Leaf`>
        observed_symptom: <one-line, leaf-scoped — sources `## Observed Symptom`>
        expected_behavior: <one-line, leaf-scoped — sources `## Expected Behavior`>
        recommended_direction: <one-line direction — sources `## Recommended Direction`>
        acceptance_criteria: <one-line acceptance — sources `## Acceptance Criteria`>
        constraints_and_exclusions: <one-line constraints — sources `## Constraints And Exclusions`>
      - leaf_slug: <leaf-slug>
        leaf_file: P-draft-<leaf-slug>.md
        summary: <one-line summary>
        scope: <one-line bounded surface>
        observed_symptom: <one-line, leaf-scoped>
        expected_behavior: <one-line, leaf-scoped>
        recommended_direction: <one-line direction>
        acceptance_criteria: <one-line acceptance>
        constraints_and_exclusions: <one-line constraints>
  - phase_folder: 02-<phase-slug>
    parallelization_claim:
      files_disjoint: <one-line assertion>
      runtime_independent: <one-line assertion>
      acceptance_independent: <one-line assertion>
    leaves:
      - leaf_slug: <leaf-slug>
        leaf_file: P-draft-<leaf-slug>.md
        summary: <one-line summary>
        scope: <one-line bounded surface>
        observed_symptom: <one-line, leaf-scoped>
        expected_behavior: <one-line, leaf-scoped>
        recommended_direction: <one-line direction>
        acceptance_criteria: <one-line acceptance>
        constraints_and_exclusions: <one-line constraints>
  - phase_folder: NN-<integration-phase-slug>
    is_integration_phase: true
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    leaves:
      - leaf_slug: <integration-leaf-slug>
        leaf_file: P-draft-<integration-leaf-slug>.md
        summary: <one-line summary>
        scope: <one-line bounded surface>
        observed_symptom: <one-line, leaf-scoped>
        expected_behavior: <one-line, leaf-scoped>
        recommended_direction: <one-line direction>
        acceptance_criteria: <one-line acceptance>
        constraints_and_exclusions: <one-line constraints>
```
````

snake_case YAML keys inside the fence; title-case markdown heading outside. Required per-leaf fields: nine (`leaf_slug`, `leaf_file`, `summary`, `scope`, `observed_symptom`, `expected_behavior`, `recommended_direction`, `acceptance_criteria`, `constraints_and_exclusions`). Each leaf-seed section the materializer writes has exactly one authored source field — the materializer never invents prose. Optional per-phase fields: `dependency_barrier`, `is_integration_phase`.

### Locked SERIES.md Template

```markdown
# <Series Slug> - Series Index

Parent seed: `issues/P-draft-<systemic-slug>.md`

## Phases

### 01-<phase-slug>

- Parallelization claim:
  - files_disjoint: <verbatim from breakdown>
  - runtime_independent: <verbatim from breakdown>
  - acceptance_independent: <verbatim from breakdown>
- Dependency barrier before next phase: <verbatim or `none`>

| State   | Leaf            | File                                      |
|---------|-----------------|-------------------------------------------|
| P-draft | <leaf-slug>     | `01-<phase-slug>/P-draft-<leaf-slug>.md`  |
| P-draft | <leaf-slug>     | `01-<phase-slug>/P-draft-<leaf-slug>.md`  |

### 02-<phase-slug>
...
```

`SERIES.md` carries no framework anchors — it is a state index only (Fork 5 from planning synthesis). State updates by later lifecycle skills are out of scope for this issue (Fork 6 follow-up dependency logged below).

### Locked Leaf-Seed Template (Standard Variant)

```markdown
# Series Leaf Seed

Parent seed: `issues/P-draft-<systemic-slug>.md`
Series: `issues/<series-slug>/`
Phase: `<phase_folder>`

## User Intent Snapshot

<verbatim from the breakdown's per-leaf `summary` field>

## Observed Symptom

<verbatim from the breakdown's per-leaf `observed_symptom` field>

## Expected Behavior

<verbatim from the breakdown's per-leaf `expected_behavior` field>

## Scope Of The Leaf

<verbatim from the breakdown's per-leaf `scope` field>

## Recommended Direction

<verbatim from the breakdown's per-leaf `recommended_direction` field>

## Acceptance Criteria

<verbatim from the breakdown's per-leaf `acceptance_criteria` field>

## Constraints And Exclusions

<verbatim from the breakdown's per-leaf `constraints_and_exclusions` field>
```

### Locked Leaf-Seed Template (Tamdoma Variant Extension)

The Tamdoma variant appends two anchor sections after `## Constraints And Exclusions`:

```markdown
## Framework Anchors

### Skills

- <framework files the materializer consulted during the turn>

### Documentation

- <framework doc paths read during the materialization turn — typically `.claude/docs/reference-index.md` from the activation check>

### Workflow

- <none unless workflow docs were read this turn>

### Principles

- <none unless `_principles/*.md` were read this turn>

### Root Artifacts

- `issue-series-structure.md` — the structural reference this series materialization honors.

## Doc/Code Tensions

None observed during the materialization grounding pass.
```

The materializer fills these from the activation-and-fallback determination made once at the start of the turn; the leaf is independently consultable later because the anchor capture lives on each leaf, not on `SERIES.md`.

### Locked Duplicate-State Guard Extension Bullet

The following bullet appends to `## Duplicate-State Guard` in all four consult-skill SKILL.md files (two standard + two Tamdoma):

```markdown
- Before any series-folder materialization, inspect both the main checkout and the active issue worktree for `issues/<series-slug>/` directories matching the breakdown's `series_slug`. A series-slug collision with an existing series folder must be caught pre-materialization, not after the folder is half-written. The unprefixed series-folder scan runs alongside the existing prefixed-issue-root scan.
```

## Ordered Execution Structure

Mirror order discipline applies to every multi-file edit: standard `.claude/` → standard `.codex/` → Tamdoma `.claude/` → Tamdoma `.codex/`. Author the canonical wording once on the standard `.claude/` copy, then `Read` it and `Write` it byte-identically to the other three. The Tamdoma framework-anchor wrappers are additive prose around an unchanged body; do not transform the import-branch logic when mirroring into Tamdoma copies.

### Workstream 1 — Lock the canonical fragments

1. Confirm the four locked fragments in `## Locked Text Fragments` above are the authoritative source-of-truth. Any later text divergence anywhere in the eight skill files is drift, not intent.

### Workstream 2 — Seed-skill edits (four files)

1. Edit `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`: insert a new `## Complex Series Authoring Lane` section between `## Report Structure` and `## Sanitization Rules`. The section documents (a) when a seed becomes a complex-series seed, (b) that the seed itself remains exactly one root-level file (no per-leaf seeds written by the seed skill), (c) the three parallelization sub-claims (`files_disjoint`, `runtime_independent`, `acceptance_independent`), (d) the optional final integration phase, (e) that the seed grill gate continues to exclude `## Recommended Direction` so the breakdown is authored post-grill, (f) the halt-on-malformed-breakdown contract that `consult-issue` will enforce. Embed the **Locked Breakdown Schema** fragment verbatim at the end of the section.
2. Edit `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`: mirror verbatim. `Read` step 1's edited file, `Write` the identical new section into the Codex root.
3. Diff the two `seed-issue` SKILL.md copies; confirm the new section is byte-identical.
4. Edit `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md`: locate the post-`## Report Structure` insertion point. Write the same `## Complex Series Authoring Lane` section verbatim. Verify the framework-anchor sections (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`) remain undisturbed and that the seed grill gate's exclusion of `## Recommended Direction` is preserved.
5. Edit `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`: mirror step 4 verbatim.
6. Diff the two `tamdoma-seed-issue` SKILL.md copies; confirm the new section is byte-identical.
7. Diff the new section across all four seed-skill copies (cross-variant); confirm the authoring lane body is byte-identical aside from the Tamdoma copies' surrounding anchor wrappers.

### Workstream 3 — Consult-skill edits (four files)

1. Edit `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`: in `## Portable Seed Report Import Flow`, insert a detection step between current step 7 (reconcile same-slug duplicates) and current step 8 (create `issues/P-draft-<slug>/`). The existing 17-step numbered list is not renumbered; the detection step is the only new numbered insertion. Detection-step wording:

   ```markdown
   Inspect the root seed's `## Recommended Direction` for an `### Issue Series Breakdown` block.
   - If absent, continue with the next step (single-issue path).
   - If present and parses cleanly against the **Locked Breakdown Schema** below, do not create the parent's issue folder; hand off to the `### Complex Series Materialization Sub-Flow` below; return after the materializer completes.
   - If present but malformed (missing required fields, indentation error, schema mismatch), halt with a structured error that names the offending fields. Do not create any scaffold. Do not fall through to the single-issue path. Example error format: `Halt: \`### Issue Series Breakdown\` block missing required fields: \`acceptance_independent\` on phase 02. No scaffold created. Parent seed unchanged.`
   ```

2. Append a `### Complex Series Materialization Sub-Flow` subsection inside the same `## Portable Seed Report Import Flow` section (nested under the existing `##`, not a sibling top-level `##`). The sub-flow:

   ```markdown
   ### Complex Series Materialization Sub-Flow

   When the detection step finds a valid `### Issue Series Breakdown` block:

   1. Derive `<series-slug>` from the breakdown's `series_slug` field.
   2. Re-run the duplicate-state guard with `<series-slug>` against existing series folders (per the `## Duplicate-State Guard` extension below).
   3. Create `issues/<series-slug>/`.
   4. Write `issues/<series-slug>/SERIES.md` using the **Locked SERIES.md Template** below, with every leaf at initial state `P-draft`.
   5. For each phase entry in order:
      - Create `issues/<series-slug>/<phase_folder>/`.
      - For each leaf entry in that phase, write `issues/<series-slug>/<phase_folder>/<leaf_file>` using the **Locked Leaf-Seed Template** below. Source each leaf-seed section verbatim from the breakdown's corresponding per-leaf field (`summary` → `## User Intent Snapshot`, `observed_symptom` → `## Observed Symptom`, `expected_behavior` → `## Expected Behavior`, `scope` → `## Scope Of The Leaf`, `recommended_direction` → `## Recommended Direction`, `acceptance_criteria` → `## Acceptance Criteria`, `constraints_and_exclusions` → `## Constraints And Exclusions`). Do not invent prose.
   6. Leave the parent seed at `issues/P-draft-<systemic-slug>.md` untouched.
   7. Do not create `planning/` or `implementation/` subfolders for the parent seed.
   8. End the consult turn after materialization. The operator runs `consult-issue` separately against each leaf seed later.
   ```

3. Append three `###` locked-fragment subheadings inside the same `## Portable Seed Report Import Flow` section (after the sub-flow):

   ```markdown
   ### Locked Breakdown Schema

   [INSERT THE LOCKED BREAKDOWN SCHEMA FRAGMENT VERBATIM]

   ### Locked SERIES.md Template

   [INSERT THE LOCKED SERIES.MD TEMPLATE FRAGMENT VERBATIM]

   ### Locked Leaf-Seed Template

   [INSERT THE LOCKED LEAF-SEED TEMPLATE (STANDARD VARIANT) FRAGMENT VERBATIM]
   ```

4. Append the **Locked Duplicate-State Guard Extension Bullet** to the `## Duplicate-State Guard` section.
5. Edit `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`: mirror steps 1–4 verbatim. Diff against the `.claude/` copy.
6. Edit `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`: mirror steps 1–4 with the following Tamdoma-only additions:
   - Inside the detection step, append: "Activation is determined once at the start of the turn per `## Activation And Fallback`. The materialization sub-flow inherits that determination. The `Grounding:` footer line lists only framework doc paths read during the turn — typically `.claude/docs/reference-index.md` from the activation check. Root artifacts such as `issue-series-structure.md` are surfaced via `## Framework Anchors` / `### Root Artifacts` on each materialized leaf seed, not via `Grounding:`."
   - Inside sub-flow step 5 (per-leaf write), append: "Each materialized leaf seed additionally carries `## Framework Anchors` and `## Doc/Code Tensions` sections per the **Locked Leaf-Seed Template (Tamdoma Variant Extension)**. `## Framework Anchors` lists the framework files the materializer consulted during the turn. `## Doc/Code Tensions` defaults to `None observed during the materialization grounding pass.` unless a tension surfaced."
   - Inside sub-flow step 4 (`SERIES.md` write), append: "`SERIES.md` does not carry framework anchor sections — it is a state index only per Fork 5 from planning synthesis."
   - Embed the **Locked Leaf-Seed Template (Tamdoma Variant Extension)** fragment after the standard-variant template fragment, under the existing `### Locked Leaf-Seed Template` subheading.
7. Edit `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`: mirror step 6 verbatim.
8. Diff each `.claude/`/`.codex/` pair to confirm byte-identical bodies. Diff the standard-vs-Tamdoma body across all four consult-skill copies; confirm the import-branch body is byte-identical aside from the Tamdoma copies' additional `Grounding:`/anchor-append wording and the Tamdoma-variant leaf-seed template extension.

### Workstream 4 — Verification fixture pack

1. Create `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\` (framework-tracked).
2. Create `complex-seed/P-draft-fixture-complex.md`: a realistic root seed report with a deterministic `### Issue Series Breakdown` block declaring 3 phases — phase 01 with 2 parallel leaves, phase 02 with 1 leaf, phase 03 (`is_integration_phase: true`) with 1 integration leaf. Each leaf carries all nine required fields.
3. Create `complex-seed/expected-tree.md`: manifest of the expected materializer output:
   ```text
   issues/<fixture-series-slug>/
     SERIES.md
     01-<phase-slug>/
       P-draft-<leaf-slug-1>.md
       P-draft-<leaf-slug-2>.md
     02-<phase-slug>/
       P-draft-<leaf-slug-3>.md
     03-<integration-phase-slug>/
       P-draft-<integration-leaf-slug>.md
   ```
   Plus expected `SERIES.md` content and one example expected leaf-seed body showing verbatim sourcing from breakdown fields.
4. Create `ordinary-seed/P-draft-fixture-ordinary.md`: a realistic root seed report with no `### Issue Series Breakdown` block.
5. Create `ordinary-seed/expected-tree.md`: manifest documenting the unchanged single-issue scaffold output.
6. Create `malformed-seed/P-draft-fixture-malformed.md`: a seed with a present-but-malformed `### Issue Series Breakdown` block (e.g., phase 02 missing the `acceptance_independent` sub-field).
7. Create `malformed-seed/expected-tree.md`: manifest documenting the structured halt error (one worked example matching the format specified in the consult-skill detection step) and the absence of any scaffold.
8. Create `_fixtures/series-import/README.md`: walkthrough notes naming all twelve walkthrough runs (3 fixtures × 2 consult variants × 2 installed agent roots), naming both directory paths (user-skill global roots vs framework checkout) so the fixture-vs-instruction boundary is unambiguous, and documenting the example halt-error format so future walkthroughs can match shape.

### Workstream 5 — Documentation alignment

1. Add a Root Artifacts row for `issue-series-structure.md` to `.claude/docs/reference-index.md`. The row must fit the live table shape (`Path | Purpose | Related Docs`):

   ```markdown
   | `issue-series-structure.md` | Defines the complex-issue-series materialization contract — `consult-issue` converts a seed with `### Issue Series Breakdown` into `issues/<series-slug>/SERIES.md` plus numbered phase subfolders plus flat `P-draft-<leaf-slug>.md` leaf seeds; parent seed is preserved. | `.claude/skills/_fixtures/series-import/README.md` |
   ```

   If the framework-tracked fixture README is judged too forward-looking for a Root Artifacts row at insertion time, fall back to `---` in the `Related Docs` cell. Both are consistent with live table conventions.
2. Confirm no edits are needed to `framework-overview.md`, `architecture.md`, or `llm-context.md` — they describe `issues/` generically and remain accurate.
3. Confirm `issue-series-structure.md` itself does not need edits — the schema lives in the skills, not in the structure doc.

### Workstream 6 — Twelve-walkthrough verification matrix

Walkthrough every fixture under every consult variant in every installed skill root. Twelve walkthroughs total (3 fixtures × 2 consult variants × 2 installed agent roots). Record each result in the fixture README.

1. Complex fixture under `consult-issue` in `.claude/skills/` root: confirm materializer emits the expected tree; parent seed preserved.
2. Complex fixture under `tamdoma-consult-issue` in `.claude/skills/` root: confirm same tree plus per-leaf `## Framework Anchors` / `## Doc/Code Tensions`; confirm `SERIES.md` has no anchors; confirm `Grounding:` footer lists only `.claude/docs/reference-index.md`.
3. Ordinary fixture under `consult-issue` in `.claude/skills/` root: confirm unchanged single-issue scaffold.
4. Ordinary fixture under `tamdoma-consult-issue` in `.claude/skills/` root: confirm same single-issue scaffold; confirm `Grounding:` footer behavior unchanged.
5. Malformed fixture under `consult-issue` in `.claude/skills/` root: confirm structured halt naming offending fields; confirm no scaffold created; confirm parent seed unchanged.
6. Malformed fixture under `tamdoma-consult-issue` in `.claude/skills/` root: confirm same halt; confirm `Grounding:` footer still emits correctly despite halt (activation was determined once at turn start, before materialization aborted).
7–12. Repeat walkthroughs 1–6 under the `.codex/skills/` installed root (Codex agent) to confirm cross-agent parity.

The twelve walkthroughs collectively verify: ordinary single-issue regression baseline, complex materialization correctness, malformed-halt determinism, Tamdoma-only framework-grounding behavior, cross-agent parity, and `Grounding:` footer determinism through the failure path.

### Workstream 7 — Regression and rollout

1. Run `bun run hooks:typecheck` and `bun run hooks:verify` to confirm no framework code regression (no framework code changed; this establishes a clean post-edit baseline).
2. Manually diff the four canonical text fragments (locked breakdown schema, locked `SERIES.md` template, locked leaf-seed template standard + Tamdoma extension, duplicate-state guard extension bullet) across all eight skill files. Each fragment must be byte-identical wherever it appears.
3. Confirm no top-level `## Complex Series Materialization` section exists in any consult skill (the sub-flow is nested under `## Portable Seed Report Import Flow`).
4. Confirm ordinary seed import text remains behaviorally unchanged when the marker is absent (walkthroughs 3, 4, 9, 10 satisfy this).
5. Confirm the schema marker `### Issue Series Breakdown` appears in all eight skill files and the fenced YAML block is byte-identical in each.
6. Confirm the parent seed file remains in place after every walkthrough that exercised the materializer.

## Regression Checklist

- [x] Ordinary single-issue seed import produces a byte-identical scaffold compared to pre-change behavior (walkthroughs 3, 4, 9, 10).
- [x] Existing `## Duplicate-State Guard` still catches same-slug duplicates before any new branch fires; the new bullet adds unprefixed series-folder coverage without changing prefixed-issue-root behavior.
- [x] Existing `## Active Worktree Rule` still applies when an active worktree is present.
- [x] Existing `## Issue State Sync Rule` still keeps issue-root prefix changes synced across main checkout and worktree.
- [x] Tamdoma `Grounding:` footer line still emits correctly (covering only framework docs consulted that turn) for ordinary, complex, and malformed paths.
- [x] Seed grill gate still excludes `## Recommended Direction` — the new authoring lane does not expand the grill's scope.
- [x] Seed report still output as exactly one root file by the seed skills (no per-leaf seeds written by the seed skills themselves).
- [x] Parent seed file remains in place after materialization with no content edits.
- [x] **Drift-detection pre-merge step:** Manually diff the four canonical text fragments across all eight skill files. Verify each fragment is byte-identical across `.claude/skills/{seed-issue,tamdoma-seed-issue,consult-issue,tamdoma-consult-issue}/SKILL.md` and `.codex/skills/{seed-issue,tamdoma-seed-issue,consult-issue,tamdoma-consult-issue}/SKILL.md`. Drift between any pair is a blocker. Manual diff fits because the user-skill files live outside the framework checkout and the framework's `bun` test harness cannot reach them.
- [x] Twelve walkthrough confirmations recorded in `.claude/skills/_fixtures/series-import/README.md` with one worked malformed-halt error example matching the format specified in the consult-skill detection step.

## Review Addendum

- Last review date: 2026-05-23
- Checked by agent: Codex (initial pass) and Claude (parallel follow-up pass)
- Checker LLMs: GPT-5 (Codex session); Claude Opus 4.7 (1M context, Claude session)
- Addendum authored by: Codex, refreshed by Claude
- Issue state: D-merge-series-seed-import
- Summary: Codex's initial check pass found no contract findings and advanced the issue to `D-merge`. Claude's parallel follow-up pass independently re-verified mirrored skill fragments, fixture coverage, reference-index registration, fragment byte-identity across all eight SKILL.md copies, and clean `bun run hooks:typecheck` plus `bun run hooks:verify` (32/32 tests, mojibake scan PASS, context-loading scan PASS). Claude additionally surfaced two character-level deviations between the plan's stored source-of-truth and the live implementation. One was reconciled by aligning the plan; the other is recorded as a known stylistic divergence outside `## Locked Text Fragments` scope. Both checkers agree the issue is merge-ready.

### Fix Checklist

- [x] (Codex initial pass) No required fixes — mirrored skill edits, fixture evidence, reference-index registration, fragment parity, and verification all matched the approved brief.
- [x] (Claude follow-up pass) Locked SERIES.md Template heading reconciled in the plan's `## Locked Text Fragments`. The plan previously stored `# <Series Slug> — Series Index` (em-dash); all eight skill files plus the fixture's expected-tree manifest agreed on `# <Series Slug> - Series Index` (hyphen). The 8-file byte-identity invariant is load-bearing; the plan's stored fragment is the downstream record. Aligned the plan to the implementation to preserve the invariant.
- [ ] (Claude follow-up pass — non-blocking, operator discretion) Reference-index row character-level deviation: the plan's Workstream 5 row text uses `... materialization contract — \`consult-issue\` converts ...` (em-dash); the actual `.claude/docs/reference-index.md` row uses `... materialization contract: \`consult-issue\` converts ...` (colon). The row sits outside `## Locked Text Fragments`, so this is not a regression-checklist violation; the colon is internally consistent with neighboring Root Artifacts rows. Recorded as known stylistic divergence; no fix applied.

## Rollout Notes

- The four target skill files live in the global user-skill folders (`C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`), not inside the framework checkout. Edits land in user-skill files but materially affect the framework's behavior on framework-checkout `issues/` operations. The implementation must respect that ownership boundary.
- After landing, exercise the twelve walkthroughs from a clean shell to confirm no stray state.
- If walkthrough 6 or walkthrough 12 (Tamdoma malformed-halt) shows a non-deterministic `Grounding:` footer, the activation-and-fallback inheritance text inside the detection step is underspecified — sharpen the SKILL.md wording before signoff.
- The drift-detection convention is manual cross-file diff in the regression checklist. A checked-in script is intentionally not in scope: the eight SKILL.md files live outside the framework checkout, so the framework's existing hook/test infrastructure (`bun` test harness under `.claude/hooks/`) cannot see them.

## Done Means

All eight skill files carry behaviorally aligned edits. The four locked fragments are byte-identical across every embedding. All twelve walkthroughs pass under both consult variants in both installed agent roots. Ordinary single-issue seed imports show no regression. `.claude/docs/reference-index.md` registers `issue-series-structure.md` with a row that fits the live `Path | Purpose | Related Docs` table shape. The malformed-fixture walkthrough captures one worked halt-error format that future runs can match. The follow-up dependency for per-leaf `SERIES.md` state updates is logged in `## Addendum Log` below. The issue is ready for the check phase.

## Framework Anchors

### Skills

- `seed-issue` (standard, both installed roots) — current SKILL.md confirms exactly one root report contract, seed grill gate scope excludes `## Recommended Direction`, current `## Report Structure` block provides the insertion point for the new authoring lane.
- `tamdoma-seed-issue` (Tamdoma variant, both installed roots) — framework-anchor wrappers must remain undisturbed; seed grill gate exclusion of `## Recommended Direction` is preserved.
- `consult-issue` (standard, both installed roots) — current SKILL.md confirms `## Portable Seed Report Import Flow` as a 17-step numbered list; `## Duplicate-State Guard` provides the insertion point for the unprefixed-series-folder scan bullet; the nested `### Complex Series Materialization Sub-Flow` sits inside the existing `##` section.
- `tamdoma-consult-issue` (Tamdoma variant, both installed roots) — framework-anchor map and activation behavior carry through; `Grounding:` footer determinism is the variant-specific addition documented inside the detection step and per-leaf write step.

### Documentation

- `.claude/docs/reference-index.md` — required first lookup surface; Root Artifacts table receives the new `issue-series-structure.md` row. Live table shape verified at lines 235–243 (`Path | Purpose | Related Docs`).
- `.claude/docs/framework-overview.md` — confirms `issues/` is the mutable lifecycle working state and durable fixtures belong under `.claude/`.
- `.claude/docs/architecture.md` — names `issues/` as the mutable working surface; confirms fixture placement under `.claude/skills/_fixtures/series-import/`.
- `.claude/docs/llm-context.md` — vocabulary anchoring for the framework's own terms; the `## Complex Series Authoring Lane` and locked-fragment subheadings use framework-native terminology consistent with this anchor.
- `.claude/docs/validation.md` — confirms framework validation is layered and deterministic but does not extend to user-skill-root schema drift; manual drift diff in this brief's regression checklist is the right verification surface.

### Workflow

- `.claude/workflow/skill-shape-contract.md` — confirms `SKILL.md` is the local entrypoint for universal skill behavior and that subroutines are scoped to skill-local execution procedures; the global `seed-issue` and `consult-issue` skills are not partitioned framework skills here, so no subroutine structure is added.

### Principles

- None consulted in this implementation grounding pass.

### Root Artifacts

- `issue-series-structure.md` — the structural reference for `consult-issue` series materialization. Lives at the repo root. Implementation deliverable adds the reference-index row that registers this file. The locked schema fragment in the eight skill files mirrors the contract this file defines; if `issue-series-structure.md` itself ever changes, the locked schema fragments become a drift-watch surface.
- `CLAUDE.md` — confirms TypeScript hook sources under `/.claude/hooks/` and `bun` as the runtime; this rules out a checked-in drift-detection script for the user-skill files (script could not reach them from the framework's hook surface).

## Doc/Code Tensions

- `issue-series-structure.md` states that `consult-issue` converts a complex seed report into a series folder with phase subfolders and leaf seed reports, but the live standard and Tamdoma `consult-issue` SKILL.md files (in both installed roots) describe only single-issue portable seed import. The live behavior does not match the documented contract. **Resolution:** Workstream 3 wires the contract through all four consult-skill files.
- `issue-series-structure.md` expects the seed's `## Recommended Direction` to embed a full proposed series breakdown, but the live standard and Tamdoma `seed-issue` SKILL.md files (in both installed roots) describe only single-root-report authoring with no series-breakdown lane. **Resolution:** Workstream 2 adds the authoring lane to all four seed-skill files.
- `.claude/docs/reference-index.md` does not currently register `issue-series-structure.md` under Root Artifacts. **Resolution:** Workstream 5 adds the row with the live table shape (`Path | Purpose | Related Docs`).
- `issue-series-structure.md` says `consult-issue` writes and updates `SERIES.md` as states change, but live state transitions are split across `consult-issue`, `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue`. **Resolution:** This issue scopes the materializer to write `SERIES.md` once at materialization with every leaf at `P-draft`. Per-leaf state updates by later lifecycle skills are logged as an explicit follow-up dependency in `## Addendum Log` below.
- `issue-series-structure.md` lives at the repository root (Root Artifacts), not under `.claude/docs/`. The Tamdoma `Grounding:` footer line excludes root artifacts. **Resolution:** The Tamdoma variants surface citations to this file via `## Framework Anchors` / `### Root Artifacts` on each materialized leaf seed, not via `Grounding:`. Documented inline in the consult-skill detection step.
- The synthesized `planning/plan.md` still carries the round-1 five-field per-leaf schema in three locations (Finding #4, Deliverable 7, Workstream 1 checklist), even though both implementation rebuttals converged on the nine-field schema. **Resolution:** Implementation synthesis does not reopen planning (closed at `P-synth`). This `implementation/plan.md` carries the nine-field schema authoritatively. Execution follows `implementation/plan.md` under the canonical file model. If a future check-phase review surfaces the drift as confusing, log a follow-up issue to refresh the planning brief.

## Addendum Log

- 2026-05-23: Implementation brief scaffolded alongside the planning brief during the initial `tamdoma-consult-issue` `## Portable Seed Report Import Flow`. Execution paused until planning synthesis resolved the six planning-phase forks and the issue root advanced.
- 2026-05-23: Claude independent implementation position written after planning synthesis completed and the issue root advanced to `I-draft-series-seed-import`.
- 2026-05-23: Codex independent implementation position written. Codex flagged three contradictions in the scaffolded `implementation/plan.md` (execution trigger waited for `I-ready`, scope named only `.claude/skills/`, reference-index row marked optional) for synthesis repair.
- 2026-05-23: Claude implementation rebuttal addendum written. Conceded Fork A (nested `### Complex Series Materialization Sub-Flow` shape over inline 8a–8h) and Fork B (nine-field per-leaf schema with one authored source field per leaf-seed section). Accepted Codex's three contradictions as synthesis repairs.
- 2026-05-23: Codex implementation rebuttal addendum written. Pushed back on Claude's proposed five-field leaf schema (would force materializer prose invention) and proposed the nine-field expansion. Held the nested sub-flow shape over inline renumbering. Accepted Claude's mirror order, manual drift check, malformed fixture, and reference-index row deliverables.
- 2026-05-23: Operator-invoked deeper-debate round. Codex implementation rebuttal-of-rebuttal accepted Claude's round-1 concessions on nested sub-flow shape and nine-field schema, adopted Claude's round-1 sharpeners (halt-error format precision, twelve-walkthrough matrix, four-step fixed mirror order) as reviewer-checkable execution lines, raised one substantive correction (reference-index row table-shape and `Related Docs` cell content), and flagged one downstream cleanup (planning-brief schema staleness must be silently absorbed by the implementation-plan rewrite). Claude implementation rebuttal-of-rebuttal conceded both round-2 calls; affirmed full closure of the structural decision space (ten-item settled-contract summary).
- 2026-05-23: Implementation synthesis. All design decisions settled across two rounds. Three planning-brief-vs-old-scaffold contradictions repaired during the rewrite: (a) execution trigger no longer waits for `I-ready` (synthesis is the trigger), (b) implementation scope expanded to both installed roots (eight skill files), (c) reference-index row promoted from "optional" to required deliverable. Nine-field per-leaf schema baked into the locked breakdown fragment. Nested `### Complex Series Materialization Sub-Flow` shape baked into Workstream 3. Twelve-walkthrough matrix baked into Workstream 6. Four-step mirror order baked into the mirror-order discipline note at the top of `## Ordered Execution Structure`. Manual cross-file diff drift-detection convention baked into the regression checklist. Reference-index row corrected to live `Path | Purpose | Related Docs` shape with framework-internal `Related Docs` cell. Halt-error format example baked into the consult-skill detection step wording. `plan.md` rewritten as one coherent execution brief; consultant files preserved as-is.
- 2026-05-23: Implementation completed. Updated all eight installed seed/consult skill files, added `.claude/skills/_fixtures/series-import/`, registered `issue-series-structure.md` in `.claude/docs/reference-index.md`, completed fragment drift checks, recorded twelve walkthrough confirmations, and passed `bun run hooks:typecheck` plus `bun run hooks:verify`.
- 2026-05-23: Independent contract review pass. Verified byte-identity of the four locked fragments across all eight skill files; confirmed nine-field schema, nested sub-flow shape, duplicate-state guard extension, Tamdoma-variant leaf-seed extension, fixture pack completeness, reference-index row landing, and clean hook regression. Two character-level deviations from the plan's stored source-of-truth surfaced: the locked SERIES.md template heading (em-dash in plan, hyphen in all eight files + fixture) was reconciled by aligning the plan to the implementation; the reference-index row's contract description (em-dash in plan workstream, colon in live row) sits outside `## Locked Text Fragments` and is recorded as known stylistic divergence. Replaced the implementer's pre-written self-clean Review Addendum with a checker-authored entry. Issue advanced from `C-ready` to `D-merge`.
- 2026-05-23: Codex review addendum authored by Codex, checker LLM GPT-5 (Codex session). No contract findings; verified mirrored skill fragments, fixture coverage, reference-index registration, issue-root uniqueness, and `bun run hooks:typecheck` plus `bun run hooks:verify`. Advanced issue state to `D-merge-series-seed-import`.
- **Follow-up dependency (out of scope for this issue):** Per-leaf `SERIES.md` state updates (advancing `P-draft → P-synth → I-draft → ...` when leaves move through the lifecycle) require `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue` to learn about the series index. That work is a follow-up issue dependency on this contract being live and is out of scope here.
