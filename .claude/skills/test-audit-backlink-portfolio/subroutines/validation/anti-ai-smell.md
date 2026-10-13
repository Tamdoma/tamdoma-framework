---
name: "validation/anti-ai-smell"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Blocking report validator that runs the humanizer contract pass 1 against
  rendered team and client reports, writes the per-report pass-1 result file,
  and writes advisory pass-2 review notes for the operator.
inputs:
  required:
    - key: "report_team_path"
      type: "path"
      description: "Rendered report-team.md to validate."
    - key: "report_client_path"
      type: "path"
      description: "Rendered report-client.md to validate."
    - key: "run_root"
      type: "path"
      description: "Current run root where pass-2 note files are written."
outputs_written:
  - path: "[run_root]/analysis/validation-pass-1-team.json"
    type: "JSON"
  - path: "[run_root]/analysis/validation-pass-1-client.json"
    type: "JSON"
  - path: "[run_root]/pass-2-note-team.md"
    type: "Markdown"
  - path: "[run_root]/pass-2-note-client.md"
    type: "Markdown"
outputs: []
---

# Subroutine: validation/anti-ai-smell

## Purpose

Hard-fail the analysis phase when rendered reports contain kit-defined hard-fail prose tells or exceed calibrated density caps, and write advisory pass-2 review notes the operator reads with the reports before approval. The validator runs against `report-team.md` and `report-client.md` independently.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `report_team_path` | path | The rendered team report. |
| `report_client_path` | path | The rendered client report. |
| `run_root` | path | Current run root where pass-2 note files are written. |

## Pass 1 Contract

Load `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and every rule where `binds_to_pass == 1`. On completion write the per-report result file:

```text
[run_root]/analysis/validation-pass-1-<side>.json
```

with shape `{"report": "report-<side>.md", "status": "pass"|"fail", "findings": [<AntiAiSmellFailure>...], "report_sha256": "<64-hex of report-<side>.md>"}`. `status` is `"pass"` only when `findings` is empty.

Pass 1 severity tracks the kit verbatim:

| severity | validator behavior |
|---|---|
| `hard-fail` | Any match blocks. |
| `density-capped` | Block only when the calibrated threshold is exceeded. |
| `advisory` | Not loaded by pass 1. |

The loader validates that each loaded rule exposes `rule_id`, `category`, `severity`, `binds_to_pass`, `threshold`, and `failure_output`. Schema drift blocks the phase with `RULE_SCHEMA_MISMATCH`; do not silently skip changed rules.

Loaded pass-1 rules at implementation time:

| rule_id | severity | threshold state |
|---|---|---|
| `chatbot-artifacts` | hard-fail | not applicable |
| `knowledge-cutoff` | hard-fail | not applicable |
| `em-dash` | density-capped | calibrated |
| `banned-words` | density-capped | calibrated |
| `formulaic-sentences` | density-capped | calibrated |
| `promotional-tone` | density-capped | calibrated |
| `vague-attribution` | density-capped | calibrated |
| `hedging` | density-capped | calibrated |
| `formatting-tells` | density-capped | calibrated |

## Pass 2 Contract

Pass 2 is the validator's own judgment pass: the analysis agent reads each finished report and writes one advisory review note per report. Severity is advisory; nothing in pass 2 blocks. Pass-1 failures still block.

Pass 2 writes notes for both reports regardless of pass or fail:

```text
[run_root]/pass-2-note-team.md
[run_root]/pass-2-note-client.md
```

Each note opens with a `---` frontmatter block recording the sha256 of the report it reviews, then lists located concerns with suggested rewrites, or states an explicit no-concerns conclusion. A missing or empty note fails analysis completion.

```yaml
---
report_sha256: <64-hex sha256 of the reviewed report file>
---
```

Notes are never promoted. If a report changes before approval, mechanical checks rerun and its note is refreshed, so the recorded sha256 always binds the note to the report the operator reads.

## Pass 2 Review Instructions

Apply these instructions verbatim to each report:

```text
You are reviewing a finished backlink audit report for AI-writing residue.
Judge the report as a professional audit deliverable, not as marketing copy.
Write one advisory Markdown note: open with a `---` frontmatter block
carrying `report_sha256: <64-hex of the reviewed report file>`, then list
each concern with its report location, a short reason, and a suggested
rewrite, or state an explicit no-concerns conclusion.

Look for:
- flat repeated sentence rhythm that makes unrelated sections sound templated;
- elegant variation where one entity is renamed instead of reused plainly;
- trailing -ing phrases that add fake depth without evidence;
- generic significance inflation detached from backlink evidence;
- conversational assistant residue not caught by pass 1.

Do not flag:
- necessary audit terminology;
- citation keys and source lists;
- plain repetition of stable entity names;
- low-severity style roughness that does not make the report feel generated.

Severity must be one of: low, medium, high.
Medium or high means the report would look machine-shaped to a client or analyst.
Low means the sentence could be improved but stays advisory either way.
```

## Reconciliation With Kit

Pass 1 is the mechanical kit gate. It loads kit rules where `binds_to_pass == 1` and honors kit severities exactly.

Pass 2 is the validator's advisory review note. It never blocks, does not change `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`, does not promote kit advisory rules, and does not rewrite rule severity. Future changes to kit severity or pass binding belong in [03], not here.

## Failure Record

```typescript
interface AntiAiSmellFailure {
  target_report: "report-team.md" | "report-client.md";
  line: number;
  case:
    | "RULE_SCHEMA_MISMATCH"
    | "HARD_FAIL_MATCH"
    | "DENSITY_CAP_EXCEEDED";
  rule_id: string;
  matched_text: string;
  detail: Record<string, string>;
}
```

Any failure blocks the phase.

## Procedure

1. Validate `report_team_path`, `report_client_path`, and `run_root`; otherwise HALT `MISSING_INPUT: [key]`.
2. Load `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`.
3. Load all pass-1 rule files and validate their shape.
4. Run pass 1 against both reports independently.
5. Write `[run_root]/analysis/validation-pass-1-team.json` and `[run_root]/analysis/validation-pass-1-client.json`.
6. Review each report under the pass-2 review instructions and write `pass-2-note-team.md` and `pass-2-note-client.md` with the `report_sha256` frontmatter.
7. Emit all pass-1 failures found for both reports.
8. HALT `VALIDATION_FAIL: anti-ai-smell` when any failure exists.
9. Emit `VALIDATION_OK: anti-ai-smell` when both reports pass.

## Outputs

Returns nothing. Writes the per-report pass-1 result files and the advisory pass-2 note files.

## Implementation Notes

Phase 1 audit, 2026-05-04:

- The humanizer index lists two hard-fail pass-1 rules, seven density-capped pass-1 rules requiring calibration, and two advisory pass-2 rules. Kit advisory rules remain advisory.
- Density-capped rules requiring calibration at execution time were `em-dash`, `banned-words`, `formulaic-sentences`, `promotional-tone`, `vague-attribution`, `hedging`, and `formatting-tells`.
- Live kit roots at execution time are `patent-reference`, `data-studies`, `disavow-rules`, `humanizer-contract`, and `fixtures`. Live roots for `ahrefs-signal-reference`, `toxicity-rules`, and `spam-signals` are absent; fixture-local mocks are used by source-citation fixtures.
- `meta-update-skill-subroutines` exists as a local Claude skill at `.claude/skills/meta-update-skill-subroutines/`, but there is no shell command on PATH. Registration for this implementation is the `SKILL.md` dispatch table edit.
- The implementation brief named a nested `anti-ai-smell/SUBROUTINE.md` target, but the live dispatcher and `meta-update-skill-subroutines` contract require `subroutines/[partition]/[name].md`. This subroutine is therefore written at `subroutines/validation/anti-ai-smell.md`.
- Existing fixture convention is artifact-driven: `INDEX.md`, `input.json`, expected artifacts, and report markdown. No per-fixture verifier script convention was found.
- No per-fixture sibling-surface metadata convention was found. Cross-cutting sibling provenance is centralized in `kit/fixtures/validation/INDEX.md`.
- No local historical sample run artifact was found; no dedicated Metro regression fixture is created.

pass-two-review-notes, 2026-10-12:

- The blocking structured pass-2 verdict was removed (report-validation 1a): pass 2 is now the agent-written advisory note contract above. The former sonnet runtime block, schema gate, and pass-2 HALT mode no longer exist.
- Per-report pass-1 result files moved to `[run_root]/analysis/validation-pass-1-<side>.json`; `check-analysis-completion.ts` is the analysis exit gate that binds notes and results to the reports' sha256.

## Verification

- [ ] Both reports are validated independently.
- [ ] Pass 1 loads only `binds_to_pass == 1` rules.
- [ ] Pass 1 severities match the kit verbatim.
- [ ] Density caps are calibrated and no plain `TBD` remains in density-capped rule files.
- [ ] Pass-1 result files are written for both reports.
- [ ] Pass 2 writes a non-empty note file for each report with a `report_sha256` frontmatter line.
- [ ] Pass-2 notes stay advisory: no pass-2 outcome blocks the phase.
- [ ] Kit advisory rules remain advisory in the kit.

## HALT Conditions

- `HALT: MISSING_INPUT: [key]`
- `HALT: VALIDATION_FAIL: anti-ai-smell`
