---
name: test-verify
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Verifies phase outputs against upstream artifacts with narrow, handoff-driven cross-reference checks. It confirms extracted data coverage, writer section coverage, mockup content coverage, component file coverage, rendered HTML body and meta slices, image-slot resolution, proper-noun consistency, and targeted remediation evidence, then reports explicit PASS or FAIL outcomes for blueprint QA sub-phases.
model: claude-opus-5-5
effort: medium
tools: Read, Glob, Grep, Bash
output-type: log
workspace: testing
produces:
  - key: redirect-coverage-report
    output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/testing/redirect-continuity/[project]/coverage-report.json"
    format: json
    description: "Independent redirect continuity verdict and excluded-URL evidence."
context: fork
allowed-tools: [Read, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Handoff JSON for the phase being verified"
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff when verification needs upstream context"
  optional:
    - key: existing_url_inventory_path
      type: path
      description: "Canonical crawled-200 URL inventory."
    - key: approved_redirect_map_path
      type: path
      description: "Frozen approved redirect map."
    - key: public_redirects_path
      type: path
      description: "Source public/_redirects file."
    - key: dist_root
      type: path
      description: "Freshly rebuilt Astro dist directory."
    - key: redirect_coverage_report_path
      type: path
      description: "Destination for coverage-report.json."
    - key: wrangler_config_path
      type: path
      description: "Optional Wrangler static-assets config when deployment prep already exists."
    - key: assignments_path
      type: path
      description: "Variant assignments file declaring the planned mockup set; defaults to the walk's _variant-assignments.yaml (mockup-content route)."
    - key: state_path
      type: path
      description: "Workspace runtime state.md carrying the mockup selection record; defaults to the active workspace state (mockup-content route)."
    - key: component_library_path
      type: path
      description: "Design component library HTML and component map JSON."
    - key: composition_maps_path
      type: path
      description: "Per-page composition JSON files."
    - key: design_system_path
      type: path
      description: "Design-system deliverable directory holding tokens.yaml (brand colors, typography, accessibility) and design-system.md."
    - key: page_mockups_path
      type: path
      description: "Approved per-page mockup HTML directory; the page-level design authority when the phase carries one."
    - key: writer_content_path
      type: path
      description: "Path to per-page writer deliverables folder (contains manifest.yaml); the rendered-site review binds write-batch repair units through it."
libraries:
  required:
    - path: ../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
      purpose: Audience-concept substrate ontology — slot structure, conditional rules, and 7R feed checked by the substrate-coverage census.
    - path: ../_shared/libraries/r0-intel-method/input-distillation.md
      purpose: The 16 input-distillation slots the substrate-coverage census checks.
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    subroutines:
      verify/component-coverage:
        libraries: []
      verify/content-extraction-coverage:
        libraries: []
      verify/content-writing-coverage:
        libraries: []
      verify/css-output-coverage:
        libraries: []
      verify/finished-site-review:
        libraries: []
      verify/image-coverage:
        libraries: []
      verify/invariant-adherence:
        libraries: []
      verify/meta-content-coverage:
        libraries: []
      verify/mockup-content-coverage:
        libraries: []
      verify/nav-render-coverage:
        libraries: []
      verify/proper-noun-consistency:
        libraries: []
      verify/redirect-continuity:
        libraries: []
      verify/remediation-coverage:
        libraries: []
      verify/render-coverage:
        libraries: []
      verify/report-coverage:
        libraries: []
      verify/substrate-coverage:
        libraries:
          - ../_shared/libraries/audience-concept-substrate/audience-concept-substrate.md
          - ../_shared/libraries/r0-intel-method/input-distillation.md
      verify/text-contrast-measurement:
        libraries: []
routes:
  default:
    - verify/render-coverage
    - verify/image-coverage
    - verify/meta-content-coverage
    - verify/nav-render-coverage
    - verify/text-contrast-measurement
  writing:
    - verify/content-writing-coverage
    - verify/proper-noun-consistency
  mockup-content:
    - verify/mockup-content-coverage
  # Legacy: unsplit blueprints only; split blueprints use foundation-data/foundation-component.
  foundation:
    - verify/content-extraction-coverage
    - verify/component-coverage
  foundation-data:
    - verify/content-extraction-coverage
  foundation-component:
    - verify/component-coverage
  render:
    - verify/render-coverage
    - verify/image-coverage
    - verify/meta-content-coverage
    - verify/nav-render-coverage
    - verify/text-contrast-measurement
    - verify/finished-site-review
  render-minimal:
    - verify/render-coverage
    - verify/image-coverage
    - verify/text-contrast-measurement
    - verify/finished-site-review
  fixture-final:
    - verify/render-coverage
  remediation:
    - verify/remediation-coverage
  report-coverage:
    - verify/report-coverage
  redirect-continuity:
    - verify/redirect-continuity
  css-output:
    - verify/css-output-coverage
  invariant-adherence:
    - verify/invariant-adherence
  substrate-coverage:
    - verify/substrate-coverage
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS" --page 10`


# Test Verify

## Purpose

Run one explicit verification subroutine against phase artifacts. This skill is for deterministic cross-references, not open-ended review.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`
2. HALT with `HALT: MISSING_INPUT: [handoff_path]` if `$ARGUMENTS` is empty
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.phase_handoff_path`
5. Extract `handoff.inputs.previous_phase_handoff_path`
6. Extract `handoff.outputs.log_path`

### Step 1: Load Verification Target

1. Read `phase_handoff_path`
2. Read `previous_phase_handoff_path` when the selected subroutine requires upstream context
3. Resolve the selected verification subroutine from `subroutines/verify/[name].md`
4. If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised verification route.

### Step 2: Execute the Selected Cross-Reference

1. Follow the loaded subroutine instructions exactly
2. Read only the artifacts named by the subroutine
3. Run the specified cross-reference
4. Collect line-level or path-level citations for each finding

### Step 3: Apply Sanctions

For each collected finding, run the sanctions resolver:

```bash
node .claude/skills/_shared/libraries/sanctions-register/index.js check --rule-id <subroutine-id> --scope <cited-artifact-path>
```

- `rule_id` is the subroutine id (for example `verify/render-coverage`); `scope` is the artifact path the finding cites.
- When `matched` is `true`, downgrade the finding to WARN and cite the entry's `authority`, `justification`, and `date`. Sanctioned findings stay listed in the log; no entry suppresses a finding.
- When the resolver exits 2 (`SANCTIONS_REGISTER_INVALID`), halt the verification and record the stderr detail; the epilogue's halt verdict applies (neither findings nor repairs file is written).

### Step 4: Write the Verification Log

Write `handoff.outputs.log_path` with frontmatter carrying the log-facts contract (`skill`, `result`, `coverage` per `.claude/skills/_shared/log-facts-contract.md`) and these sections:
- Summary
- Deliverables Reviewed
- Coverage Findings
- Final Verdict
- Coverage Basis

A completed verification run records `result: DONE` in the frontmatter on PASS. On FAIL the result depends on the phase: a repairs gate (the Repairs epilogue below applies) still writes `result: DONE` because the repairs envelope carries the failure; a non-repairs phase writes `result: FAILED` with `coverage: complete`, which the completion hook records as a failed run so the walk does not advance. The PASS/FAIL verdict lives in the Final Verdict section either way.

The final verdict line in the log must be `PASS` or `FAIL` followed by the supporting citations. `FAIL` requires at least one unsanctioned finding; sanctioned findings alone do not fail.

The log must carry a `coverage_basis` line declaring the check's coverage:

```text
coverage_basis: scope=<census|sample>; surface=<what was searched>; renditions=<representations checked>
```

A verdict without `coverage_basis` is invalid.

#### Repairs epilogue (every route)

Every route runs `run-dir` first, before writing `findings.json` or calling `emit`. Resolve this gate run's directory from the gate handoff itself (`$ARGUMENTS` is the handoff JSON path); the adapter resolves the handoff's effective blueprint phase:

```bash
bun .claude/skills/_shared/scripts/gate-repairs.ts run-dir "$ARGUMENTS"
```

The command prints `NOT_REPAIRS_GATE` when the phase's effective declaration names no `repairs_with`, or the run directory (`<run_dir>`) when it does.

`NOT_REPAIRS_GATE` ends the epilogue: write neither `findings.json` nor `repairs.json` and skip emit. On a FAIL verdict the log's `result: FAILED` with `coverage: complete` (Step 4 above) is the record that blocks the phase from advancing; on PASS the log's `result: DONE` lets the walk continue.

A printed `<run_dir>` continues the epilogue: the findings record writes to `<run_dir>/findings.json` and the repairs envelope to `<run_dir>/repairs.json`.

When the verdict is final, write `<run_dir>/findings.json` through the trusted adapter. Pass the filled JSON on stdin, so the same command works under guarded `logs/` paths:

```bash
bun .claude/skills/_shared/scripts/gate-repairs.ts write-findings "$ARGUMENTS" <<'JSON'
{
  "gate_handoff_id": "<handoff.id of this gate run>",
  "blueprint": "<handoff.blueprint>",
  "route": "<handoff.phase>",
  "phase": "<handoff.phase>",
  "scope": "<handoff.scope or null>",
  "artifact_revision": "<handoff.delta.revision_id or null>",
  "output_dir": "<the verified phase's declared output directory, resolved per the dispatched subroutine's unit derivation; repo-absolute with a leading '/'>",
  "verdict": "pass | fail | halt",
  "findings": []
}
JSON
```

Fill `gate_handoff_id` from the gate handoff's `id`, `blueprint` from `handoff.blueprint`, `route` from `handoff.phase`, `phase` from `handoff.phase`, `scope` from `handoff.scope` or `null`, `artifact_revision` from `handoff.delta.revision_id` or `null`, `output_dir` per the subroutine's unit derivation, and `verdict` with the final verdict lowercased. `units_per_batch` may be added to override the repair batch cap.

- Verdict `pass`: `findings` is `[]`; run emit, which writes `<run_dir>/repairs.json` with `repairs: []`.
- Verdict `fail`: `findings` lists every unsanctioned finding as `{unit_id, kind, items, path, spec_path}` mapped per the subroutine's finding-to-kind table, with `path` relative to `output_dir`; run emit, which writes `<run_dir>/repairs.json` with exactly those units.
- Verdict `halt` (any `HALT:` outcome, including `SANCTIONS_REGISTER_INVALID`): write neither file and skip emit; a prior `repairs.json` stays untouched.

Run emit after the verdict is final:

```bash
bun .claude/skills/_shared/scripts/gate-repairs.ts emit <run_dir>/findings.json <run_dir>/repairs.json
```

Exit 0 prints `WRITTEN <path> <unit-count>`. Exit 1 prints `UNMAPPABLE_FINDING:<route>:<code>:<unit>` or a `gate-repairs:` schema error: the FAIL verdict stands, no `repairs.json` is written, and the emit error is recorded in the log. Exit 2 is usage.

### Return Format

Return only:
```text
PASS
coverage_basis: scope=<census|sample>; surface=<what was searched>; renditions=<representations checked>
- [citation] ...
```

or

```text
FAIL
coverage_basis: scope=<census|sample>; surface=<what was searched>; renditions=<representations checked>
- [citation] ...
```

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `verify/component-coverage` |  |  | yes | phase_handoff_path |  |
| `verify/content-extraction-coverage` |  |  | yes | phase_handoff_path |  |
| `verify/content-writing-coverage` |  |  | yes | phase_handoff_path, previous_phase_handoff_path |  |
| `verify/css-output-coverage` |  |  | yes | phase_handoff_path | verdict |
| `verify/finished-site-review` | Judges the published build's rendered pages against the approved design: delivered colors, section rhythm, missing actions, writer-shape fit, status-page look, product-first-screen, image-delivery, and card-navigation. | Render verification must judge form on the finished site after deterministic coverage checks. | yes | phase_handoff_path, previous_phase_handoff_path, dist_root | verdict, site-review |
| `verify/image-coverage` | Checks rendered image-bearing slots, literal img src values, local stand-ins, and approved-source provenance when authority is present. | Render verification must prove image slots are not empty, emitted image sources resolve, stand-ins are absent, and approved-authority slots trace to approved image sources. | yes | phase_handoff_path, known_external_allowlist, approved_image_sources, local_provenance_exceptions | verdict |
| `verify/invariant-adherence` | Verifies operator invariant declarations carried by the phase handoff. | Use when a workspace handoff carries `operator_invariant_refs[]`. | yes | phase_handoff_path, operator_invariant_refs | verdict |
| `verify/meta-content-coverage` |  |  | yes | phase_handoff_path, previous_phase_handoff_path | verdict |
| `verify/mockup-content-coverage` | Verifies every writer paragraph appears in the produced mockup HTML files. | A design-create-mockup phase has produced variant or page mockup HTML and content completeness must be confirmed against the writer deliverable. | yes | phase_handoff_path | verdict |
| `verify/nav-render-coverage` | Checks typed navigation panels in built HTML against `_navigation-spec.json`. | Render verification must prove dropdown and mega-menu markup survived the Astro build. | yes | phase_handoff_path, previous_phase_handoff_path | verdict |
| `verify/proper-noun-consistency` | Checks person, credential, and affiliation surfaces across writing and upstream artifacts against evidence-derived source-record keys. | Use after writing phases that must not invent proper nouns. | yes | phase_handoff_path, previous_phase_handoff_path, proper_noun_evidence_path | verdict |
| `verify/report-coverage` | Checks Journey Strategy report analysis coverage for render-demanded WHO/Personal Trust gates. | Use when a report renders WHO/Personal Trust in sections 11/15 and must prove sections 3/4 carry the social audience-analysis layer. | yes | phase_handoff_path, previous_phase_handoff_path | verdict |
| `verify/redirect-continuity` | Independently checks map coverage, emitted rules, rebuilt byte parity, terminal targets, and Worker routing shape. | A redirect-continuity extension has rebuilt the site. | yes | inventory, approved map, public redirects, dist root | coverage report, verdict |
| `verify/remediation-coverage` |  |  | yes | phase_handoff_path, execution_plan_path, affected_files |  |
| `verify/render-coverage` |  |  | yes | phase_handoff_path |  |
| `verify/substrate-coverage` | Verifies the R0 audience-concept substrate against the five upstream parts, the source-choice gate, and the 16-slot method list. | An `r0-substrate-verify` phase must prove the substrate is complete and faithful to its R0 evidence. | yes | phase_handoff_path | verdict |
| `verify/text-contrast-measurement` | Measures WCAG text contrast on every built route at 360px and 1440px in the emitted color schemes, resolving alpha-composited backgrounds and flagging image, opacity, and pseudo-element layers as unresolved. | Render verification must prove rendered text meets AA contrast on the published build. | yes | phase_handoff_path, dist_root, project_path, composition_maps_path | verdict |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```
