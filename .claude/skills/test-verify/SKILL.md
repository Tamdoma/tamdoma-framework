---
name: test-verify
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Verifies phase outputs against upstream artifacts with narrow, handoff-driven cross-reference checks. It confirms extracted data coverage, writer section coverage, mockup content coverage, component file coverage, rendered HTML body and meta slices, image-slot resolution, proper-noun consistency, and targeted remediation evidence, then reports explicit PASS or FAIL outcomes for blueprint QA sub-phases.
model: claude-opus-4-8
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
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Handoff JSON for the phase being verified"
  optional:
    - key: previous_phase_handoff_path
      type: path
      description: "Previous phase handoff when verification needs upstream context"
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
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
routes:
  default:
    - verify/render-coverage
    - verify/image-coverage
    - verify/meta-content-coverage
    - verify/nav-render-coverage
  writing:
    - verify/content-writing-coverage
    - verify/proper-noun-consistency
  mockup-content:
    - verify/mockup-content-coverage
  foundation:
    - verify/content-extraction-coverage
    - verify/component-coverage
  render:
    - verify/render-coverage
    - verify/image-coverage
    - verify/meta-content-coverage
    - verify/nav-render-coverage
  render-minimal:
    - verify/render-coverage
    - verify/image-coverage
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
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-verify "$ARGUMENTS"`


# Test Verify

## Purpose

Run one explicit verification subroutine against phase artifacts. This skill is for deterministic cross-references, not open-ended review.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `handoff.subroutines` is present and non-empty, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`
2. HALT with `HALT: MISSING_INPUT: [handoff_path]` if `$ARGUMENTS` is empty
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.phase_handoff_path`
5. Extract `handoff.inputs.previous_phase_handoff_path` when present
6. Extract `handoff.outputs.log_path`

### Step 1: Load Verification Target

1. Read `phase_handoff_path`
2. Read `previous_phase_handoff_path` when the selected subroutine requires upstream context
3. Resolve the selected verification subroutine from `subroutines/verify/[name].md`
4. If `handoff.subroutines` is omitted or empty, local-plan from the objective and resolved inputs before choosing an advertised verification route.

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
- When the resolver exits 2 (`SANCTIONS_REGISTER_INVALID`), fail the verification and record the stderr detail.

### Step 4: Write the Verification Log

Write `handoff.outputs.log_path` with:
- Summary
- Deliverables Reviewed
- Coverage Findings
- Final Verdict
- Coverage Basis

The final verdict line in the log must be `PASS` or `FAIL` followed by the supporting citations. `FAIL` requires at least one unsanctioned finding; sanctioned findings alone do not fail.

The log must carry a `coverage_basis` line declaring the check's coverage:

```text
coverage_basis: scope=<census|sample>; surface=<what was searched>; renditions=<representations checked>
```

A verdict without `coverage_basis` is invalid.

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
| `verify/image-coverage` | Checks rendered image-bearing slots, literal img src values, local stand-ins, and approved-source provenance when authority is present. | Render verification must prove image slots are not empty, emitted image sources resolve, stand-ins are absent, and approved-authority slots trace to approved image sources. | yes | phase_handoff_path, known_external_allowlist, approved_image_sources, local_provenance_exceptions | verdict |
| `verify/invariant-adherence` | Verifies operator invariant declarations carried by the phase handoff. | Use when a workspace handoff carries `operator_invariant_refs[]`. | yes | phase_handoff_path, operator_invariant_refs | verdict |
| `verify/meta-content-coverage` |  |  | yes | phase_handoff_path, previous_phase_handoff_path | verdict |
| `verify/mockup-content-coverage` | Verifies every writer paragraph appears in the produced mockup HTML files. | A design-create-mockup phase has produced variant or page mockup HTML and content completeness must be confirmed against the writer deliverable. | yes | phase_handoff_path | verdict |
| `verify/nav-render-coverage` | Checks typed navigation panels in built HTML against `_navigation-spec.json`. | Render verification must prove dropdown and mega-menu markup survived the Astro build. | yes | phase_handoff_path, previous_phase_handoff_path | verdict |
| `verify/proper-noun-consistency` | Checks person, credential, and affiliation surfaces across writing and upstream artifacts against evidence-derived source-record keys. | Use after writing phases that must not invent proper nouns. | yes | phase_handoff_path, previous_phase_handoff_path, proper_noun_evidence_path | verdict |
| `verify/report-coverage` | Checks Journey Strategy report analysis coverage for render-demanded WHO/Personal Trust gates. | Use when a report renders WHO/Personal Trust in sections 11/15 and must prove sections 3/4 carry the social audience-analysis layer. | yes | phase_handoff_path, previous_phase_handoff_path | verdict |
| `verify/redirect-continuity` | Independently checks map coverage, emitted rules, rebuilt byte parity, terminal targets, and Worker routing shape. | A redirect-continuity extension has rebuilt the site. | yes | inventory, approved map, public redirects, dist root | coverage report, verdict |
| `verify/remediation-coverage` |  |  | yes | phase_handoff_path, execution_plan_path, affected_files |  |
| `verify/render-coverage` |  |  | yes | phase_handoff_path, previous_phase_handoff_path |  |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When `handoff.subroutines` is non-empty, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When `handoff.subroutines` is omitted or empty, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```
