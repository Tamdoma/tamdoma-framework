# Position

This implementation is mechanical but precision-critical. The planning brief resolved all six forks, elevated two risk callouts to hard requirements, and corrected three inherited errors. There is no remaining design work — only execution discipline against an eight-file mirror, a locked schema fragment that has to land byte-identically in all eight, and three documentation deliverables in the framework checkout. The four target SKILL.md files live in two user-skill roots outside the framework checkout (`C:\Users\ijura\.claude\skills\` and `C:\Users\ijura\.codex\skills\`); only the reference-index row, the fixtures under `.claude/skills/_fixtures/series-import/`, and any walkthrough manifests live in the framework repo itself. That ownership boundary shapes both the execution order and the drift-detection strategy.

The shape of execution should be: lock the schema text once, then mirror it. Lock each template once, then mirror it. Standard variant first, Tamdoma variant immediately after against the same canonical wording. `.claude/` root first, then `.codex/` root verbatim. Edits to seed skills before edits to consult skills, because the consult skill's documentation references the seed authoring lane. Verification fixtures and reference-index row last, after the four skills can actually exercise the contract. Walkthroughs are LLM-driven (no runtime parser exists or is in scope) — "halt on malformed breakdown" is a documented instruction the LLM follows, not a code path.

Three execution-order calls that the planning brief left implicit but the implementation phase must commit to:

- **Materializer body integration**: dissolve into expanded numbered steps (8a–8h) inside the existing `## Portable Seed Report Import Flow` 17-step list, not as a `### Complex Series Materialization Sub-Flow` subsection. The existing flow is already a single linear narrative; adding a sibling `###` block forces operators to mentally jump from step 7 to the subsection and back. Expanded steps keep the flow as one linear read. Codex may favor the subsection shape — flagging this as a residual fork-on-style.

- **Drift-detection convention**: a manual cross-file diff step recorded in the implementation plan's regression checklist, not a checked-in script. The eight SKILL.md files live in user-skill global folders outside the framework checkout, so the framework's existing hook/test infrastructure under `.claude/hooks/` cannot see them (`CLAUDE.md` places hook source under `.claude/hooks/` and `.claude/workflow/scripts/`). A `bun` script would have to read user-skill paths the framework's `package.json` has no business knowing about. Manual diff is the right fit — and the regression checklist is the right surface to enforce it.

- **Mirror order discipline**: standard `.claude/` → standard `.codex/` → Tamdoma `.claude/` → Tamdoma `.codex/` for each of the two skill pairs. Author the canonical wording once on the standard `.claude/` copy, then `Read` it and `Write` it byte-identically to the other three. The framework-anchor wrappers in the Tamdoma variants are additive prose around an unchanged body — they do not transform the import-branch logic.

# Recommended Direction

## 1. Author the canonical schema fragment and templates first

Before any skill file is touched, author three locked text blocks as authoritative source-of-truth, then propagate them verbatim:

**Locked breakdown schema fragment** — the exact text every consult and seed skill embeds:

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
        summary: <one-line summary>
        scope: <one-line bounded surface for this leaf>
        acceptance: <one-line acceptance criterion>
      - leaf_slug: <leaf-slug>
        leaf_file: P-draft-<leaf-slug>.md
        summary: <one-line summary>
        scope: <one-line bounded surface for this leaf>
        acceptance: <one-line acceptance criterion>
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
        acceptance: <one-line acceptance>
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
        acceptance: <one-line acceptance>
```
````

snake_case YAML keys inside the fence; title-case markdown heading outside per the planning Fork 4 resolution.

**Locked leaf-seed template fragment** — the body shape the materializer authors for each `P-draft-<leaf-slug>.md`:

```markdown
# Series Leaf Seed

Parent seed: `issues/P-draft-<systemic-slug>.md`
Series: `issues/<series-slug>/`
Phase: `<phase_folder>`

## User Intent Snapshot

<leaf-scoped restating from the breakdown's per-leaf `summary` field>

## Observed Symptom

<one line, leaf-scoped, derived from the leaf's `scope` and the parent's systemic symptom>

## Expected Behavior

<one line, leaf-scoped, derived from the leaf's `acceptance` field>

## Scope Of The Leaf

<verbatim from the breakdown's `scope` field>

## Recommended Direction

<verbatim from the breakdown's `summary` field expanded with the `scope` field>

## Acceptance Criteria

<verbatim from the breakdown's `acceptance` field>

## Constraints And Exclusions

- This leaf is part of a series; cross-cutting decisions live in the parent seed.
- Sibling leaves in the same phase folder are independent per the breakdown's `parallelization_claim`; do not assume coordination during planning or implementation.
```

The Tamdoma variant additionally appends `## Framework Anchors` and `## Doc/Code Tensions` per Fork 5.

**Locked `SERIES.md` template fragment** — the index `consult-issue` writes once at materialization:

```markdown
# <Series Slug> — Series Index

Parent seed: `issues/P-draft-<systemic-slug>.md`

## Phases

### 01-<phase-slug>

- Parallelization claim:
  - files_disjoint: <verbatim from breakdown>
  - runtime_independent: <verbatim from breakdown>
  - acceptance_independent: <verbatim from breakdown>
- Dependency barrier before next phase: <verbatim or `none`>

| State   | Leaf            | File                                  |
|---------|-----------------|---------------------------------------|
| P-draft | <leaf-slug>     | `01-<phase-slug>/P-draft-<leaf-slug>.md` |
| P-draft | <leaf-slug>     | `01-<phase-slug>/P-draft-<leaf-slug>.md` |

### 02-<phase-slug>
...
```

No framework anchors on `SERIES.md` per Fork 5. State updates by later lifecycle skills are out of scope for this issue (Fork 6 follow-up dependency).

These three fragments are the canonical source-of-truth. Author them in the implementation plan's deliverables section first, then copy them into the SKILL.md files.

## 2. Apply seed-skill edits in mirror order

**Step 2a** — Edit `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`. Insert a new `## Complex Series Authoring Lane` section between the current `## Report Structure` (which ends at line 126) and the current `## Sanitization Rules` (which begins at line 128). The section text:

```markdown
## Complex Series Authoring Lane

When the seed describes a framework problem too large to fit in one normal consult cycle — spanning multiple disjoint implementation leaves with natural parallelism — the seed author MAY embed an `### Issue Series Breakdown` block inside the report's `## Recommended Direction` section. The block uses the locked deterministic schema below.

Rules:

- The seed itself is still exactly one root-level `issues/P-draft-<systemic-slug>.md` file. This skill does not write per-leaf seeds; that materialization happens later when `consult-issue` imports the seed.
- The breakdown is opt-in. Ordinary single-leaf seeds do not carry it.
- The seed author asserts the three parallelization sub-claims (`files_disjoint`, `runtime_independent`, `acceptance_independent`) per phase; `consult-issue` takes these claims as authored and does not validate them semantically.
- The seed author chooses whether to add a final `NN-<integration-phase-slug>` phase when the series needs a single sequential wiring step at the end.
- The seed grill gate excludes `## Recommended Direction`, so the breakdown is authored post-grill.
- When `consult-issue` later detects this block but the YAML doesn't parse or required fields are missing, it halts with a structured error rather than falling through to single-issue import. Authors should validate the breakdown before invoking `consult-issue`.

Locked breakdown schema:

[INSERT VERBATIM LOCKED SCHEMA FRAGMENT FROM SECTION 1]
```

**Step 2b** — Edit `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`. Read the file, locate the same insertion point, write the same section verbatim.

**Step 2c** — Edit `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md`. Locate the post-`## Report Structure` insertion point. Write the same `## Complex Series Authoring Lane` section, then immediately verify the Tamdoma variant's framework-anchor sections (`## Framework Context Anchor`, `## Per-Skill Anchor Map`, `## Activation And Fallback`, `## Anchor Capture Format`) remain undisturbed and that the seed grill gate's exclusion of `## Recommended Direction` is preserved.

**Step 2d** — Edit `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`. Mirror step 2c verbatim.

After each step, diff the two `.claude/`/`.codex/` siblings to confirm byte-identical `## Complex Series Authoring Lane` text.

## 3. Apply consult-skill edits in mirror order

**Step 3a** — Edit `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`. The `## Portable Seed Report Import Flow` block lives at lines 269-303 of the current file as a 17-step numbered list. Insert the detection branch between current step 7 (line 279: "Stop and reconcile first if a same-slug issue root already exists anywhere under `issues/`") and current step 8 (line 280: "Create the issue root as `issues/P-draft-<slug>/`").

Renumber the existing 17-step list to accommodate the insertion. The new numbered shape becomes:

```markdown
## Portable Seed Report Import Flow

When the user references a portable seeded framework issue report:

1. Resolve the markdown report path.
2. Read the report first.
3. Treat the report as pre-planning source material, not as a canonical phase brief.
4. Derive the issue slug from the report filename, shortening it to no more than three hyphen-separated words when needed.
5. Ensure repo-root `issues/` exists.
6. Before creating anything, inspect the main checkout and any active worktree for the same slug across all issue-state prefixes AND for any unprefixed `issues/<series-slug>/` directory matching the derived slug.
7. Stop and reconcile first if a same-slug issue root or series folder already exists anywhere under `issues/`.
8. Inspect the root seed's `## Recommended Direction` for an `### Issue Series Breakdown` block.
   - If absent, continue with step 9 (single-issue path).
   - If present and parses cleanly against the locked schema below, do not create the parent's issue folder; hand off to step 8a (series materialization sub-flow); return after the materializer completes.
   - If present but malformed (missing required fields, indentation error, schema mismatch), halt with a structured error that names the offending fields. Do not create any scaffold. Do not fall through to the single-issue path.

  8a. Derive `<series-slug>` from the breakdown's `series_slug` field.
  8b. Re-run the duplicate-state guard with `<series-slug>` against existing series folders.
  8c. Create `issues/<series-slug>/`.
  8d. Write `issues/<series-slug>/SERIES.md` using the locked SERIES.md template below, with every leaf at initial state `P-draft`.
  8e. For each phase entry in order:
     - Create `issues/<series-slug>/<phase_folder>/`.
     - For each leaf entry in that phase, write `issues/<series-slug>/<phase_folder>/<leaf_file>` using the locked leaf-seed template below. Source the leaf's `## Scope Of The Leaf`, `## Recommended Direction`, and `## Acceptance Criteria` sections verbatim from the breakdown's per-leaf `scope`, `summary`, and `acceptance` fields. Do not invent prose.
  8f. Leave the parent seed at `issues/P-draft-<systemic-slug>.md` untouched.
  8g. Do not create `planning/` or `implementation/` subfolders for the parent seed.
  8h. End the consult turn after materialization. The operator runs `consult-issue` separately against each leaf seed later.

9. Create the issue root as `issues/P-draft-<slug>/`. (continued single-issue path; renumbered from current step 8.)
10. Create the planning and implementation phase files. (renumbered from current step 9.)
11. Seed `planning/plan.md` from the seed report. (renumbered from current step 10.)
... [continue renumbering through the end of the list]
```

After the renumbered flow, append three locked fragments under explicit subheadings nested inside the same `## Portable Seed Report Import Flow` section (not as new top-level `##` sections):

```markdown
### Locked Breakdown Schema

[INSERT VERBATIM LOCKED SCHEMA FRAGMENT FROM SECTION 1]

### Locked SERIES.md Template

[INSERT VERBATIM LOCKED SERIES.md TEMPLATE FROM SECTION 1]

### Locked Leaf-Seed Template

[INSERT VERBATIM LOCKED LEAF-SEED TEMPLATE FROM SECTION 1]
```

These three `###` subheadings nest under `## Portable Seed Report Import Flow` per the planning Fork 4 / heading-shape correction.

**Step 3b** — Edit `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`. Mirror step 3a verbatim. Diff against the `.claude/` copy.

**Step 3c** — Edit `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`. The Tamdoma variant has its own `## Portable Seed Report Import Flow` section that mirrors the standard skill plus framework-grounding wrappers. Apply the same renumbered list and the same three `###` locked-fragment subheadings. Additionally, document the `Grounding:` footer determinism rule explicitly inside step 8 of the renumbered flow:

```markdown
(Tamdoma variant only, inside step 8) Activation is determined once at the start of the turn per `## Activation And Fallback`. The materialization sub-flow (steps 8a–8h) inherits that determination. The `Grounding:` footer line lists only framework doc paths read during the turn — typically `.claude/docs/reference-index.md` from the activation check. Root artifacts such as `issue-series-structure.md` are surfaced via `## Framework Anchors` / `### Root Artifacts` on each materialized leaf seed, not via `Grounding:`.

(Tamdoma variant only, step 8e per-leaf write extension) Append `## Framework Anchors` and `## Doc/Code Tensions` sections to each materialized leaf seed. `## Framework Anchors` lists the framework files the materializer consulted during the turn (typically `.claude/docs/reference-index.md`). `## Doc/Code Tensions` defaults to `None observed during the materialization grounding pass.` unless a tension surfaced.

(Tamdoma variant only, step 8d) `SERIES.md` does not carry framework anchor sections — it is a state index only per Fork 5.
```

**Step 3d** — Edit `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`. Mirror step 3c verbatim.

After all four edits, diff each `.claude/`/`.codex/` pair to confirm byte-identical bodies.

## 4. Extend the duplicate-state guard inline

The duplicate-state guard text lives in both `consult-issue` SKILL.md files (currently lines 78-87 of the standard variant) and both `tamdoma-consult-issue` SKILL.md files. The planning brief elevated unprefixed series-folder scanning from "residual risk" to "hard implementation requirement."

Insert this bullet into the `## Duplicate-State Guard` section of all four consult SKILL.md files (the two standard + the two Tamdoma copies):

```markdown
- Before any series-folder materialization, inspect both the main checkout and the active issue worktree for `issues/<series-slug>/` directories matching the breakdown's `series_slug`. A series-slug collision with an existing series folder must be caught pre-materialization, not after the folder is half-written. The unprefixed series-folder scan runs alongside the existing prefixed-issue-root scan.
```

Place this bullet at the end of the existing bullet list inside `## Duplicate-State Guard`, before the next `##` heading. Verify the four copies are byte-identical.

## 5. Land the verification fixtures

Create the fixture surface inside the framework checkout (this is a framework-tracked file edit, unlike the user-skill edits above):

- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\complex-seed\P-draft-fixture-complex.md` — a realistic root seed report with a deterministic breakdown:
  - 3 phases declared
  - Phase 01: 2 parallel leaves
  - Phase 02: 1 leaf
  - Phase 03 (`is_integration_phase: true`): 1 integration leaf
- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\complex-seed\expected-tree.md` — manifest documenting the expected materializer output:
  ```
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
- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\ordinary-seed\P-draft-fixture-ordinary.md` — a realistic root seed report with no breakdown block.
- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\ordinary-seed\expected-tree.md` — manifest documenting the unchanged single-issue scaffold output.
- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\malformed-seed\P-draft-fixture-malformed.md` — a seed with a present-but-malformed `### Issue Series Breakdown` block (e.g., missing the `acceptance_independent` sub-field).
- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\malformed-seed\expected-tree.md` — manifest documenting the structured halt error and the absence of any scaffold.
- `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\README.md` — walkthrough notes documenting how to run a manual verification pass under each consult variant in each installed skill root.

The third fixture (malformed) addresses an acceptance criterion the planning brief listed but did not explicitly carve a fixture for. Adding it makes the halt-on-malformed-breakdown contract reviewer-checkable.

## 6. Update `.claude/docs/reference-index.md`

Add a Root Artifacts row for `issue-series-structure.md`. The exact insertion point is the Root Artifacts table inside `.claude/docs/reference-index.md` per the planning brief's verification. Row contents:

| File | Purpose | Related Docs |
|------|---------|--------------|
| `issue-series-structure.md` | Defines the complex-issue-series materialization contract — `consult-issue` converts a seed with `### Issue Series Breakdown` into `issues/<series-slug>/SERIES.md` plus numbered phase subfolders plus flat `P-draft-<leaf-slug>.md` leaf seeds; parent seed is preserved. | `seed-issue`, `tamdoma-seed-issue`, `consult-issue`, `tamdoma-consult-issue` |

This is the only framework-doc edit in the entire implementation. No other `.claude/docs/*.md` file needs changes.

## 7. Record the drift-detection convention in the regression checklist

In the implementation plan's regression checklist, add an explicit pre-merge step: "Manually diff the four canonical text fragments (locked schema, locked `SERIES.md` template, locked leaf-seed template, duplicate-state guard extension bullet) across all eight skill files. Verify each fragment is byte-identical across `.claude/skills/{seed-issue,tamdoma-seed-issue,consult-issue,tamdoma-consult-issue}/SKILL.md` and `.codex/skills/{seed-issue,tamdoma-seed-issue,consult-issue,tamdoma-consult-issue}/SKILL.md`. Drift = blocker." Manual diff fits because the user-skill files live outside the framework checkout and the framework's `bun` test harness cannot reach them.

## 8. Log the follow-up dependency

Append to the implementation plan's `## Addendum Log` a single-line note recording the known out-of-scope follow-up: "Per-leaf `SERIES.md` state updates (advancing `P-draft → P-synth → I-draft → ...` when leaves move through the lifecycle) require `tamdoma-implement-issue`, `tamdoma-check-issue`, and `tamdoma-merge-issue` to learn about the series index. That work is a follow-up issue dependency on this contract being live and is out of scope here." This logs the Fork 6 resolution as explicit known debt rather than silently absorbing it.

## 9. Order of operations summary

1. Author the three locked text fragments in the implementation plan's deliverables section.
2. Apply step 2a–2d (seed-skill edits, four files).
3. Apply step 3a–3d (consult-skill edits, four files).
4. Apply step 4 (duplicate-state guard extension across all four consult skill files).
5. Apply step 5 (verification fixtures in the framework checkout).
6. Apply step 6 (reference-index row).
7. Apply step 7 (regression-checklist drift convention).
8. Apply step 8 (follow-up dependency log entry).
9. Walk through each fixture under each consult variant in each installed skill root (six walkthroughs minimum: 3 fixtures × 2 variants). Capture the results in the fixture README.
10. Run framework verification (`bun run hooks:typecheck`, `bun run hooks:verify`) to confirm no incidental regression in framework code — though no framework code changed, the verify pass establishes a clean post-edit baseline.

# Risks

1. **Schema drift across eight skill files.** The locked schema fragment, `SERIES.md` template, leaf-seed template, and duplicate-state guard extension all have to land byte-identically across eight files. Without a checked-in script the drift surface is real. Mitigation: the regression checklist requires manual cross-file diff as a hard pre-merge step; do that diff after every edit pass, not just at the end. If any pair diverges, fix the divergence in the same commit, not later.

2. **The materializer is LLM-driven, not code-driven.** "Halt on malformed breakdown" is an instruction the LLM follows, not an exception thrown by a parser. Wording precision matters: if the SKILL.md text says "halt with a structured error" but does not specify the error format, different LLM runs may emit different error shapes. Mitigation: the SKILL.md step 8 wording must say exactly "halt with a structured error that names the offending fields" and the walkthrough fixture for the malformed case must show one example error format that future walkthroughs can match.

3. **Materializer might invent leaf-seed prose instead of restating breakdown fields verbatim.** The leaf-seed template's `## Scope Of The Leaf`, `## Recommended Direction`, and `## Acceptance Criteria` sections are sourced from the breakdown's `scope`, `summary`, and `acceptance` fields verbatim. If the SKILL.md wording is weak ("derived from", "based on"), an LLM materializer may paraphrase or expand the breakdown content. Mitigation: SKILL.md step 8e says "verbatim from", not "derived from". The fixture walkthrough must verify the materializer literally pasted the breakdown's field values, not rewrote them.

4. **Tamdoma variant divergence on the import-branch body.** The framework-anchor wrappers are additive prose around an unchanged body. The temptation will be to "improve" the body's wording in the Tamdoma copies. Mitigation: the regression checklist explicitly requires byte-identical body diffs between standard and Tamdoma variants (anchor wrappers are the only diff allowed). The mirror order in step 9 enforces this by sequencing: write the standard wording, then `Read` it and `Write` it to the Tamdoma copy as a copy-paste, not a rewrite.

5. **Duplicate-state guard text duplication across four files.** The new bullet has to be byte-identical across all four consult SKILL.md files (two standard + two Tamdoma). Same drift risk as the locked fragments. Mitigation: same regression-checklist diff step covers this; the bullet is short, so the diff burden is small.

6. **Activation-and-fallback interaction at the import-branch boundary.** When activation markers are absent in the Tamdoma variant, the variant defers to the base skill. If the series-materialization sub-flow runs in mid-import after activation has been determined, the `Grounding:` footer determination must inherit cleanly. The SKILL.md text in step 8 (Tamdoma variant only) addresses this explicitly: "Activation is determined once at the start of the turn... The materialization sub-flow (steps 8a–8h) inherits that determination." Mitigation: the malformed-fixture walkthrough is a good place to verify this — if activation determination changed mid-import, the `Grounding:` footer would show a non-deterministic shape across runs.

7. **The walkthrough must reproduce across both installed skill roots.** Claude reads `C:\Users\ijura\.claude\skills\...`; Codex reads `C:\Users\ijura\.codex\skills\...`. The walkthrough has to confirm both agents emit the same materialized tree when fed the same fixture. Mitigation: the fixture README documents six walkthroughs explicitly (3 fixtures × 2 consult variants in the same skill root, then repeat under the other skill root by switching agents). If Claude and Codex behave differently, the SKILL.md copies have drifted between roots.

8. **The fixtures live under `.claude/skills/_fixtures/series-import/` in the framework checkout, but the materializer reads its instructions from user-skill files outside the checkout.** The walkthrough exercises a contract that crosses the user-skill-vs-framework-checkout boundary. There is no risk this fails to work; just a documentation risk that the README should be clear about which directory holds which artifact. Mitigation: the README's "how to run a walkthrough" section names both directory paths explicitly.

9. **`issue-series-structure.md` itself is a root artifact, not a `.claude/docs/` file. It already lives at the repo root.** The implementation must not move it into `.claude/docs/`. The reference-index row points to the existing repo-root location. Verified: `Glob "issue-series-structure.md"` shows it at the root of the main checkout (plus copies in each active worktree under `.claude/worktrees/`, which is expected).

# Simpler Alternative

Land only the standard-variant edits in this issue (Workstreams 2 and 4 of the planning brief) — four files total: `seed-issue` and `consult-issue` in both `.claude/skills/` and `.codex/skills/`. Punt the Tamdoma-variant edits (`tamdoma-seed-issue` and `tamdoma-consult-issue` in both roots) to a follow-up issue once the standard wiring is proven against fixtures.

This trades full contract coverage for faster iteration. The pro: smaller diff (4 files instead of 8), simpler fixture verification (one variant to walk through, not two), and less drift surface during the initial landing. The con: the framework's own `tamdoma-*` lifecycle is the one this repo runs on, so complex seeds authored inside the framework checkout would still collapse into single issues until the follow-up issue lands. The seed report explicitly required both variants to land together, and the planning brief's both-variants-together decision is correct on coverage grounds.

I do not recommend this alternative. The mirror operations are mechanical (read standard wording, paste into Tamdoma variant); the marginal cost of mirroring four short edits is low compared to the cost of leaving the framework-running variant misaligned with documentation. Land all eight files together as the planning brief decided.

A second, weaker alternative would be to skip the fixtures and rely on documentation alone, treating the contract as "live when SKILL.md says it is." Reject — the planning brief's Acceptance Criteria explicitly require fixture-driven verification, and the contract is too easy to silently break without a reproducible walkthrough.

# Checklist

## Pre-execution

- [ ] Author the locked breakdown schema fragment as authoritative source-of-truth in the implementation plan's deliverables section.
- [ ] Author the locked `SERIES.md` template fragment.
- [ ] Author the locked leaf-seed template fragment (standard + Tamdoma-extension variants).
- [ ] Confirm no active worktree exists for the `series-seed-import` slug (verified via `git worktree list`; no entry for this slug). All edits land in the main checkout for framework-tracked files and in user-skill global folders for SKILL.md edits.

## Seed skill edits

- [ ] Edit `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`: insert `## Complex Series Authoring Lane` section between `## Report Structure` and `## Sanitization Rules`. Embed locked schema verbatim.
- [ ] Edit `C:\Users\ijura\.codex\skills\seed-issue\SKILL.md`: mirror verbatim.
- [ ] Diff the two `seed-issue` SKILL.md copies; confirm new section is byte-identical.
- [ ] Edit `C:\Users\ijura\.claude\skills\tamdoma-seed-issue\SKILL.md`: same section, preserving framework-anchor wrappers and seed grill gate scope.
- [ ] Edit `C:\Users\ijura\.codex\skills\tamdoma-seed-issue\SKILL.md`: mirror verbatim.
- [ ] Diff the two `tamdoma-seed-issue` SKILL.md copies; confirm new section is byte-identical.
- [ ] Diff the new section across all four seed-skill copies (cross-variant); confirm the authoring lane body is byte-identical aside from the Tamdoma copies' surrounding anchor wrappers.

## Consult skill edits

- [ ] Edit `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`: insert detection step 8 between current step 7 and current step 8 of `## Portable Seed Report Import Flow`; add expanded materializer steps 8a–8h; renumber the rest of the list; append `### Locked Breakdown Schema`, `### Locked SERIES.md Template`, `### Locked Leaf-Seed Template` subheadings nested under `## Portable Seed Report Import Flow`.
- [ ] Edit `C:\Users\ijura\.codex\skills\consult-issue\SKILL.md`: mirror verbatim.
- [ ] Diff the two `consult-issue` SKILL.md copies; confirm the new section, the renumbered list, and the three locked fragments are byte-identical.
- [ ] Edit `C:\Users\ijura\.claude\skills\tamdoma-consult-issue\SKILL.md`: mirror the renumbered list + locked fragments; add the Tamdoma-only `Grounding:` footer determinism wording inside step 8; add the Tamdoma-only leaf-seed `## Framework Anchors` / `## Doc/Code Tensions` append rule inside step 8e; confirm `SERIES.md` carries no framework anchors per step 8d.
- [ ] Edit `C:\Users\ijura\.codex\skills\tamdoma-consult-issue\SKILL.md`: mirror verbatim.
- [ ] Diff the two `tamdoma-consult-issue` SKILL.md copies; confirm byte-identical.
- [ ] Diff the import-branch body across all four consult-skill copies; confirm the body is byte-identical aside from the Tamdoma copies' additional `Grounding:`/anchor-append wording in steps 8, 8d, and 8e.

## Duplicate-state guard extension

- [ ] Append the unprefixed-series-folder scan bullet to `## Duplicate-State Guard` in all four consult-skill SKILL.md files.
- [ ] Diff the new bullet across all four files; confirm byte-identical.

## Verification fixtures

- [ ] Create `D:\Code\Tamdoma\tamdoma-framework\.claude\skills\_fixtures\series-import\` (framework-checkout edit, tracked by git).
- [ ] Create `complex-seed/P-draft-fixture-complex.md` with 3 phases, 2 parallel leaves in phase 1, 1 leaf in phase 2, 1 integration leaf in phase 3.
- [ ] Create `complex-seed/expected-tree.md` documenting the materializer output tree.
- [ ] Create `ordinary-seed/P-draft-fixture-ordinary.md` with no breakdown block.
- [ ] Create `ordinary-seed/expected-tree.md` documenting the unchanged single-issue scaffold.
- [ ] Create `malformed-seed/P-draft-fixture-malformed.md` with a present-but-malformed breakdown (e.g., missing `acceptance_independent`).
- [ ] Create `malformed-seed/expected-tree.md` documenting the structured halt error and the absence of any scaffold.
- [ ] Create `_fixtures/series-import/README.md` with walkthrough instructions naming all six runs (3 fixtures × 2 consult variants).

## Documentation alignment

- [ ] Add a Root Artifacts row for `issue-series-structure.md` to `.claude/docs/reference-index.md`.
- [ ] Confirm no edits needed to `framework-overview.md`, `architecture.md`, or `llm-context.md`.
- [ ] Confirm `issue-series-structure.md` itself does not need edits (schema lives in skills).

## Walkthroughs

- [ ] Walkthrough 1: complex fixture under `consult-issue` in `.claude/skills/` → confirm materializer emits the expected tree.
- [ ] Walkthrough 2: complex fixture under `tamdoma-consult-issue` in `.claude/skills/` → confirm same tree plus per-leaf `## Framework Anchors` / `## Doc/Code Tensions`; confirm `SERIES.md` has no anchors; confirm `Grounding:` footer lists only `.claude/docs/reference-index.md`.
- [ ] Walkthrough 3: ordinary fixture under `consult-issue` in `.claude/skills/` → confirm unchanged single-issue scaffold.
- [ ] Walkthrough 4: ordinary fixture under `tamdoma-consult-issue` in `.claude/skills/` → confirm same.
- [ ] Walkthrough 5: malformed fixture under `consult-issue` in `.claude/skills/` → confirm structured halt naming offending fields.
- [ ] Walkthrough 6: malformed fixture under `tamdoma-consult-issue` in `.claude/skills/` → confirm same halt + correct `Grounding:` footer despite halt.
- [ ] Repeat walkthroughs 1–6 under the `.codex/skills/` installed root (Codex agent) to confirm cross-agent parity.
- [ ] Record walkthrough results in the fixture `README.md`.

## Regression and rollout

- [ ] Run `bun run hooks:typecheck` and `bun run hooks:verify` to confirm no framework code regression (no framework code changed; this establishes clean post-edit baseline).
- [ ] Manually diff the four canonical text fragments (locked schema, locked SERIES.md template, locked leaf-seed template, duplicate-state guard bullet) across all eight skill files. Confirm each is byte-identical.
- [ ] Log the follow-up dependency entry in the implementation plan's `## Addendum Log`: per-leaf `SERIES.md` state updates require later lifecycle skills to learn about the series index — out of scope here.
- [ ] Confirm the parent seed for the verification fixtures (if any get materialized during walkthrough) remains untouched after the walkthrough.

# Framework Anchors

## Skills

- `seed-issue` (standard, both roots) — `C:\Users\ijura\.claude\skills\seed-issue\SKILL.md` confirms exactly one root report contract, seed grill gate scope excludes `## Recommended Direction`, current `## Report Structure` block lives between lines 107-126 (insertion point for the new authoring lane is between line 126 and line 128) (`C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`).
- `tamdoma-seed-issue` (Tamdoma, both roots) — framework-anchor wrappers must remain undisturbed; seed grill gate exclusion of `## Recommended Direction` is preserved.
- `consult-issue` (standard, both roots) — `C:\Users\ijura\.claude\skills\consult-issue\SKILL.md` confirms `## Portable Seed Report Import Flow` lives at lines 269-303 as a 17-step numbered list; `## Duplicate-State Guard` lives at lines 78-87; insertion points for detection (between step 7 and step 8) and locked-fragment subheadings (after step 17) are concrete (`C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`).
- `tamdoma-consult-issue` (this skill, both roots) — the active skill running; framework-anchor map and activation behavior carry through; `Grounding:` footer is the variant-specific addition that must be documented inside the new step 8.

## Documentation

- `.claude/docs/reference-index.md` — required first lookup surface; Root Artifacts table receives the new `issue-series-structure.md` row (`.claude/docs/reference-index.md`).
- `.claude/docs/framework-overview.md` — confirms `issues/` is the mutable lifecycle working state and durable fixtures belong under `.claude/` (`.claude/docs/framework-overview.md`).
- `.claude/docs/architecture.md` — names `issues/` as the mutable working surface; confirms fixture placement under `.claude/skills/_fixtures/series-import/` (`.claude/docs/architecture.md`).
- `.claude/docs/llm-context.md` — vocabulary anchoring; `## Complex Series Authoring Lane` and `### Locked Breakdown Schema` use framework-native terminology consistent with this anchor (`.claude/docs/llm-context.md`).

## Workflow

- None consulted in this implementation grounding pass. The materialization sub-flow lives inside skill files, not under `.claude/workflow/`.

## Principles

- None consulted in this implementation grounding pass.

## Root Artifacts

- `issue-series-structure.md` — the structural reference for `consult-issue` series materialization. Lives at the repo root. Implementation deliverable adds the reference-index row that registers this file. The schema documented in the skills mirrors the contract this file defines; if `issue-series-structure.md` itself ever changes, the locked schema fragments in the eight skill files become a drift-watch surface.
- `CLAUDE.md` — confirms TypeScript hook sources under `/.claude/hooks/` and `bun` as the runtime; this rules out a checked-in drift-detection script for the user-skill files (script could not reach them from the framework's hook surface).

# Doc/Code Tensions

- The implementation phase did not surface any new doc/code tensions beyond what the planning brief already recorded. The four doc/code tensions logged in `planning/plan.md` (the bidirectional contract gap between `issue-series-structure.md` and the live skills, the reference-index drift, the per-leaf state-update scope boundary, and the root-artifact-vs-`Grounding:` footer rule) all carry forward to implementation execution unchanged. Execution closes the first two tensions via the planned edits; the third tension is closed by the explicit follow-up dependency log entry; the fourth tension is closed by the Tamdoma variant's documented `Grounding:` footer determinism.

## Rebuttal Addendum

Codex's independent implementation position lands close to mine on the central system shape — prompt-native skill-contract edit across eight files plus the framework checkout's reference-index row and fixture pack, no runtime parser, no new command, no script. The convergence is real and most of the implementation work is already settled. Three substantive points come out of measuring my independent position against Codex's:

**1. Concede Fork A (materializer body shape): the `### Complex Series Materialization Sub-Flow` subsection is the better integration than expanded numbered steps 8a–8h.** My position dissolved the materializer into expanded steps inside the 17-step list and renumbered the rest of the flow; Codex kept it as a nested `###` subsection without renumbering. Codex's argument is the deciding one: the 17-step flow is the single-issue import path, and the ordinary path is what every non-complex seed runs. Expanding 8a–8h in-line forces the ordinary-path reader to mentally skip over conditional sub-steps the ordinary path never enters. A `### Complex Series Materialization Sub-Flow` nested under `## Portable Seed Report Import Flow` is more honest about the conditional branching shape: the existing 17 steps stay readable for the ordinary path; the complex path is a clearly demarcated branch. The planning Fork 4 resolution explicitly left both shapes valid; on systems and cognitive-load grounds Codex's shape wins. The detection step itself still lives between current step 7 and current step 8 — it inspects the seed and either continues through the existing flow (marker absent) or hands off to the subsection (marker present) — but the 17-step ordinary-path numbering stays intact. Adopt this in implementation synthesis (`.claude/docs/llm-context.md`).

**2. Concede Fork B (leaf schema field coverage): expand the per-leaf field list so the materializer has authored source for every leaf-seed section.** Codex caught a real gap in my schema. My per-leaf fields were `leaf_slug`, `leaf_file`, `summary`, `scope`, `acceptance` — five fields. But the leaf-seed template required five substantive prose sections (`## Observed Symptom`, `## Expected Behavior`, `## Recommended Direction`, `## Acceptance Criteria`, `## Constraints And Exclusions`) plus three structural ones (`## User Intent Snapshot`, `## Scope Of The Leaf`, `Parent seed:` reference). With only five source fields, my template wording silently asked the materializer to "derive" or "expand" the missing sections — which is exactly the "do not invent prose" violation the planning brief forbids. Codex's expanded field list closes this gap by giving each leaf-seed section a single named source field. Merged per-leaf shape to adopt verbatim into the locked schema:

```yaml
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
```

The leaf-seed template's `## Constraints And Exclusions` section also loses its hardcoded boilerplate ("This leaf is part of a series...") in favor of the `constraints_and_exclusions` authored field — preserving the "materializer never invents prose" invariant. Adopt in implementation synthesis (`.claude/docs/llm-context.md`).

**3. Concede Codex's `implementation/plan.md` repair list.** Codex flagged three places where the current `implementation/plan.md` contradicts the synthesized planning brief and must be repaired during implementation synthesis: (a) the `Execution trigger` field says execution waits for `I-ready-series-seed-import`, but the planning brief has resolved all six forks so execution can proceed once implementation synthesis completes; (b) the `Implementation Scope` section names only `C:\Users\ijura\.claude\skills\` paths, but the planning brief expanded scope to both `.claude/skills/` and `.codex/skills/` installed roots (eight files total); (c) the `Deliverables` list calls the reference-index row "optional" (deliverable 9, "Optional `.claude/docs/reference-index.md` row update"), but the planning brief made it a hard implementation requirement. These three repairs should land during implementation synthesis when `plan.md` is rewritten as one coherent execution brief. They are not blockers to writing consultant positions — but they would silently misdirect execution if left unrepaired. Codex's call is correct.

**Reinforce — points my position raised that Codex's checklist does not yet sharpen:**

**Halt-error format precision.** My Risk 2 argued that "halt with a structured error" is meaningless without a worked example. Codex says "halt on malformed YAML with missing-field details" — same spirit but less explicit about the format-specification piece. Synthesis should require the malformed-fixture walkthrough to show one example error message format (e.g., `Halt: \`### Issue Series Breakdown\` block missing required fields: \`acceptance_independent\` on phase 02. No scaffold created. Parent seed unchanged.`) so future LLM runs of the materializer can match that shape and the contract is reviewer-checkable across runs.

**Cross-agent walkthrough parity.** My pre-execution checklist explicitly required walking through every fixture under both consult variants in both installed skill roots — 3 fixtures × 2 consult variants × 2 agents = 12 walkthrough confirmations. Codex's checklist names "both installed roots" as a mirroring requirement but does not carve cross-agent walkthrough discipline. Synthesis should keep my explicit walkthrough matrix so "behavior is mirrored" becomes a verification line item rather than an assertion.

**Reference-index row contents.** My implementation position proposed exact row contents for the `issue-series-structure.md` registration (`File`, `Purpose`, `Related Docs` columns filled in). Codex's checklist names the row as a deliverable but does not propose contents. Synthesis should adopt my proposed row text verbatim so the implementation phase has nothing to debate on contents (`.claude/docs/reference-index.md`).

**Mirror order discipline.** My position fixed the four-step mirror order: standard `.claude/` → standard `.codex/` → Tamdoma `.claude/` → Tamdoma `.codex/`, with each step being a `Read` of the canonical wording and a verbatim `Write` to the target. Codex says "mirrored pairs" but does not fix the order. Synthesis should adopt the four-step mirror order as the execution contract so the standard-variant wording is always the source-of-truth and the Tamdoma framework-anchor wrappers are always the additive layer.

**Where I hold against Codex (no actual disagreement, just non-overlap):**

- **Drift-detection convention.** Both positions agree on manual diff over a checked-in script. Aligned.
- **Activation-and-fallback inheritance.** Both positions agree that activation is determined once at turn start and the materialization sub-flow inherits. Aligned.
- **`SERIES.md` write-once with follow-up dependency.** Both positions agree. Aligned.
- **Halt-on-malformed rather than fall-through.** Both positions agree. Aligned.
- **No runtime parser, no script, no new command.** Both positions agree. Aligned.

**Net for implementation synthesis after rebuttal:**

- Adopt Codex's `### Complex Series Materialization Sub-Flow` subsection shape (Fork A).
- Adopt the merged 9-field per-leaf schema (Fork B): `leaf_slug`, `leaf_file`, `summary`, `scope`, `observed_symptom`, `expected_behavior`, `recommended_direction`, `acceptance_criteria`, `constraints_and_exclusions`.
- Repair the three `implementation/plan.md` contradictions during synthesis (Codex's call).
- Retain my pre-execution walkthrough matrix (3 fixtures × 2 variants × 2 agents = 12 walkthroughs recorded in the fixture README).
- Retain my proposed reference-index row contents verbatim.
- Retain my fixed four-step mirror order as the execution contract.
- Retain the halt-error-format precision requirement and bake one worked example into the malformed-fixture walkthrough.

The implementation synthesis should be straightforward after these moves. No `User choice required` fork remains.

### Rebuttal Of Rebuttal

The user explicitly invoked deeper debate (`rebuttal of rebuttal`), so this round responds to Codex's `### Rebuttal Of Rebuttal` section specifically — which my round-1 rebuttal could not see. Codex's round-2 lands as predicted: it accepts both substantive concessions from my round-1 (nested sub-flow shape and 9-field leaf schema) as settled, adopts my round-1 sharpeners (halt-format precision, 12-walkthrough matrix, fixed four-step mirror order) as reviewer-checkable execution lines, and raises exactly one new substantive correction plus one downstream cleanup call. Both are right.

**1. Concede: the proposed reference-index row uses wrong column headers and wrong `Related Docs` cell content.** Codex caught a real fit-against-live-surface error. I proposed `| File | Purpose | Related Docs |` and put bare skill names (`seed-issue`, `tamdoma-seed-issue`, `consult-issue`, `tamdoma-consult-issue`) in the `Related Docs` cell. The live `.claude/docs/reference-index.md` Root Artifacts table at lines 235-243 uses `| Path | Purpose | Related Docs |` and the `Related Docs` cells reference framework-internal doc paths (`integrations/docs/http-runner.md`, `.claude/docs/batched-delivery.md`) or `---` when no framework-tracked related doc exists. The user-skill SKILL.md files live outside the framework checkout and cannot path-reference into the table at all. Corrected row contents to land in implementation synthesis (`.claude/docs/reference-index.md`):

```markdown
| `issue-series-structure.md` | Defines the complex-issue-series materialization contract — `consult-issue` converts a seed with `### Issue Series Breakdown` into `issues/<series-slug>/SERIES.md` plus numbered phase subfolders plus flat `P-draft-<leaf-slug>.md` leaf seeds; parent seed is preserved. | `.claude/skills/_fixtures/series-import/README.md` |
```

The `Related Docs` cell points at the fixture-pack README this issue creates as a framework-tracked deliverable — that is the only framework-internal surface the contract relates to. If implementation synthesis judges even that reference too forward-looking for a Root Artifacts row, fall back to `---`; both are consistent with live table conventions. Adopted (`.claude/docs/reference-index.md`).

**2. Concede: planning-brief schema staleness must be silently absorbed by the implementation-plan rewrite, not propagated.** Codex flagged that the synthesized `planning/plan.md` still carries the round-1 five-field per-leaf schema (`{leaf_slug, leaf_file, summary, scope, acceptance}`) in three places — Finding #4 (line 86), Deliverable 7 (line 60), and Workstream 1 checklist (line 154) — even though both implementation rebuttals now converge on the nine-field schema. The right resolution lands inside the substantive-consultant-file rule and the issue-state-prefix rule: implementation synthesis does not reopen planning (which is `P-synth` complete and approved), so it does not edit `planning/plan.md`; instead, the rewritten `implementation/plan.md` carries the nine-field schema as the authoritative execution contract. Execution follows `implementation/plan.md`, not `planning/plan.md`. The planning brief's stale field list becomes a historical-record drift on a closed phase — annoying but not blocking, because no executor reads `planning/plan.md` for execution detail under the framework's canonical file model (`plan.md` in each phase is the canonical judge file for that phase). If a future check-phase review surfaces the drift as confusing, log a follow-up issue to refresh the planning brief; do not retroactively edit it during this issue's implementation. Adopted.

**3. Affirm: the structural decision space is now fully closed.** Codex's round-2 explicitly states "no implementation fork needs the operator's call" — same conclusion as my round-1 closing. The settled execution contract after two rounds:

- Nested `### Complex Series Materialization Sub-Flow` subsection inside `## Portable Seed Report Import Flow` (Fork A — Codex's shape, Claude conceded round-1).
- Nine-field per-leaf schema: `leaf_slug`, `leaf_file`, `summary`, `scope`, `observed_symptom`, `expected_behavior`, `recommended_direction`, `acceptance_criteria`, `constraints_and_exclusions` (Fork B — Codex's expansion, Claude conceded round-1).
- Three `implementation/plan.md` contradictions repaired during synthesis: execution-trigger wording, `.codex/skills/` scope expansion, reference-index row required-not-optional (Codex's repair list, Claude conceded round-1).
- Halt-error format precision with one worked example in the malformed-fixture walkthrough (Claude's round-1 sharpener, Codex round-2 adopted).
- Twelve-walkthrough verification matrix: three fixtures × two consult variants × two installed agent roots, recorded in fixture `README.md` (Claude's round-1 sharpener, Codex round-2 adopted).
- Four-step fixed mirror order: standard `.claude/` → standard `.codex/` → Tamdoma `.claude/` → Tamdoma `.codex/`, with `Read`-then-verbatim-`Write` discipline (Claude's round-1 sharpener, Codex round-2 adopted).
- Manual cross-file diff as the drift-detection convention, recorded in the implementation plan's regression checklist (both rounds aligned).
- Activation determined once at start of turn; materialization sub-flow inherits; `Grounding:` footer lists only framework doc paths read during the turn; root artifacts excluded (both rounds aligned).
- `SERIES.md` written once at materialization with every leaf at `P-draft`; per-leaf state updates by later lifecycle skills logged as a follow-up dependency (both rounds aligned).
- Reference-index row corrected to match live table shape (Codex round-2 correction, Claude round-2 conceded — this addendum).

**4. Note: planning-phase round-2 already ratified two implementation-relevant requirements that the implementation-phase rounds independently re-converged on.** The planning rebuttal-of-rebuttal records the duplicate-state guard extension for unprefixed series folders and the three-explicit-claim parallelization format (`files_disjoint`, `runtime_independent`, `acceptance_independent`) as hard implementation requirements elevated from round-1 risk callouts. Both implementation rebuttal rounds carry these forward without contention. Synthesis should treat them as load-bearing acceptance criteria, not as risk-list residue.

**5. No remaining `User choice required` fork after the deeper round.** Implementation synthesis can rewrite `implementation/plan.md` directly from the converged decisions above. The walkthrough explanation for the synthesis turn should record Forks A and B as `Where both sides landed` rather than `Where the disagreements were` — they were real round-1 disagreements that Claude conceded to Codex, then Codex round-2 accepted Claude's framing of the concessions. The remaining "forks" listed in earlier rounds (reference-index row contents, planning-brief staleness handling) are wording-level corrections, not design forks; synthesis applies them inline.

The implementation phase is execution-ready as soon as `plan.md` is rewritten.

## Addendum Log

- 2026-05-23: Initial independent implementation position written from `implementation/plan.md`, inherited decision context from `planning/plan.md`, live current `consult-issue` SKILL.md (`C:\Users\ijura\.claude\skills\consult-issue\SKILL.md`), live current `seed-issue` SKILL.md (`C:\Users\ijura\.claude\skills\seed-issue\SKILL.md`), `.claude/docs/reference-index.md` (activation marker check via `Glob`), `git worktree list` output (confirming no active worktree for this slug). `codex.md` was not read.
- 2026-05-23: Claude implementation rebuttal addendum written after reading `implementation/plan.md`, sibling `planning/plan.md` as inherited decision context, Claude's own independent implementation position, and Codex's independent implementation position only. Codex's rebuttal addendum (still pending) was not read.
- 2026-05-23: Claude implementation rebuttal-of-rebuttal written after operator-invoked deeper-debate pass. Read `implementation/plan.md`, sibling `planning/plan.md` as inherited decision context, Claude's own independent position and round-1 rebuttal addendum, Codex's independent position and round-1 rebuttal addendum (including the `### Rebuttal Of Rebuttal` subsection). Verified live `.claude/docs/reference-index.md` Root Artifacts table shape (`Path | Purpose | Related Docs`, repository-path-style `Related Docs` cells or `---`). Conceded Codex's reference-index row table-shape correction and planning-brief staleness call.
