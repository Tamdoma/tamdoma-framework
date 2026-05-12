---
name: "validation/anti-ai-smell"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Blocking report validator that runs the humanizer contract pass 1 against
  rendered team and client reports and runs a separate structured pass-2
  self-prompt for medium/high AI-writing tells.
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
  - path: "<run_root>/pass-2-note-team.md"
    type: "Markdown"
  - path: "<run_root>/pass-2-note-client.md"
    type: "Markdown"
outputs: []
---

# Subroutine: validation/anti-ai-smell

## Purpose

Hard-fail the analysis phase when rendered reports contain kit-defined hard-fail prose tells, exceed calibrated density caps, or receive a structured pass-2 verdict with medium/high AI-writing tells. The validator runs against `report-team.md` and `report-client.md` independently.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `report_team_path` | path | The rendered team report. |
| `report_client_path` | path | The rendered client report. |
| `run_root` | path | Current run root where pass-2 note files are written. |

## Pass 1 Contract

Load `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` and every rule where `binds_to_pass == 1`.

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

Pass 2 is separate from the humanizer kit's advisory pass-2 rules. The kit advisory rules remain advisory; this validator's self-prompt verdict blocks only when its own structured output contains a tell with `severity` in `{medium, high}`.

Use the live skill model alias:

```yaml
model: sonnet
temperature: 0
max_tokens: report_word_count + 900
structured_output: required
invalid_output_policy: fail-fast
```

The live skill frontmatter has `disable-model-invocation: true`, so pass 2 starts in HALT mode in this worktree. The validator must execute pass 2 only inside an explicit subroutine handoff where model invocation is available and structured output is enforced. If that runtime is unavailable, HALT:

```text
HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output
```

If structured output is enforced and the response is invalid, emit blocking `pass-2-structured-output-invalid` on first occurrence. No implicit retry is declared.

Activation condition: replace the HALT-mode fixture proof with a runtime-capture proof only after the pass-2 handoff can enforce the schema above for the `sonnet` model alias. Until then, fixtures that exercise pass 2 record `VALIDATION_BLOCKED`, not medium/high verdict stability.

Pass 2 writes notes for both reports regardless of pass or fail:

```text
<run_root>/pass-2-note-team.md
<run_root>/pass-2-note-client.md
```

## Pass 2 Prompt

Use this prompt verbatim for each report:

```text
You are validating a finished backlink audit report for AI-writing residue.
Return only structured findings that match the schema. Judge the report as a
professional audit deliverable, not as marketing copy.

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

For every finding, include the report location, a short reason, and severity.
Severity must be one of: low, medium, high.
Medium or high means the report would look machine-shaped to a client or analyst.
Low means the sentence could be improved but should not block the phase.
```

Structured output schema:

```typescript
interface Pass2Finding {
  rule_id?: string;
  category:
    | "flat-rhythm"
    | "elegant-variation"
    | "trailing-ing"
    | "significance-inflation"
    | "assistant-residue"
    | "other-ai-smell";
  severity: "low" | "medium" | "high";
  source_location: string;
  reason: string;
  suggested_rewrite?: string;
}

interface Pass2Verdict {
  target_report: "report-team.md" | "report-client.md";
  findings: Pass2Finding[];
}
```

## Reconciliation With Kit

Pass 1 is the mechanical kit gate. It loads kit rules where `binds_to_pass == 1` and honors kit severities exactly.

Pass 2 is the validator's independent self-prompt gate. It may block on medium/high verdicts, but that does not change `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`, does not promote kit advisory rules, and does not rewrite rule severity. Future changes to kit severity or pass binding belong in [03], not here.

## Failure Record

```typescript
interface AntiAiSmellFailure {
  target_report: "report-team.md" | "report-client.md";
  line: number;
  case:
    | "RULE_SCHEMA_MISMATCH"
    | "HARD_FAIL_MATCH"
    | "DENSITY_CAP_EXCEEDED"
    | "PASS_2_MEDIUM_HIGH"
    | "PASS_2_STRUCTURED_OUTPUT_INVALID";
  rule_id: string;
  matched_text: string;
  detail: Record<string, string>;
}
```

Any failure blocks the phase.

## Procedure

1. Validate `report_team_path`, `report_client_path`, and `run_root`; otherwise HALT `MISSING_INPUT: <key>`.
2. Load `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md`.
3. Load all pass-1 rule files and validate their shape.
4. Run pass 1 against both reports independently.
5. Run pass 2 against both reports independently only when structured output enforcement is available; otherwise HALT with the explicit pass-2 runtime message.
6. Write pass-2 notes for both reports.
7. Emit all failures found for both reports.
8. HALT `VALIDATION_FAIL: anti-ai-smell` when any failure exists.
9. Emit `VALIDATION_OK: anti-ai-smell` when both reports pass.

## Outputs

Returns nothing. Writes pass-2 note files for both reports.

## Cost Note

Pass 2 costs two model calls per validator run: one for `report-team.md` and one for `report-client.md`.

## Implementation Notes

Phase 1 audit, 2026-05-04:

- The live skill frontmatter uses `model: sonnet`; no supported full model-version id is pinned in the local runtime contracts.
- The live skill frontmatter sets `disable-model-invocation: true`; pass 2 must run only through an explicit runtime path that can enforce structured output. If that runtime is unavailable, HALT rather than ship a non-deterministic prompted-JSON gate.
- The humanizer index lists two hard-fail pass-1 rules, seven density-capped pass-1 rules requiring calibration, and two advisory pass-2 rules. Kit advisory rules remain advisory.
- Density-capped rules requiring calibration at execution time were `em-dash`, `banned-words`, `formulaic-sentences`, `promotional-tone`, `vague-attribution`, `hedging`, and `formatting-tells`.
- Live kit roots at execution time are `patent-reference`, `data-studies`, `disavow-rules`, `humanizer-contract`, and `fixtures`. Live roots for `ahrefs-signal-reference`, `toxicity-rules`, and `spam-signals` are absent; fixture-local mocks are used by source-citation fixtures.
- `meta-update-skill-subroutines` exists as a local Claude skill at `.claude/skills/meta-update-skill-subroutines/`, but there is no shell command on PATH. Registration for this implementation is the `SKILL.md` dispatch table edit.
- The implementation brief named a nested `anti-ai-smell/SUBROUTINE.md` target, but the live dispatcher and `meta-update-skill-subroutines` contract require `subroutines/<partition>/<name>.md`. This subroutine is therefore written at `subroutines/validation/anti-ai-smell.md`.
- Existing fixture convention is artifact-driven: `INDEX.md`, `input.json`, expected artifacts, and report markdown. No per-fixture verifier script convention was found.
- No per-fixture sibling-surface metadata convention was found. Cross-cutting sibling provenance is centralized in `kit/fixtures/validation/INDEX.md`.
- No local historical sample run artifact was found; no dedicated Metro regression fixture is created.

## Verification

- [ ] Both reports are validated independently.
- [ ] Pass 1 loads only `binds_to_pass == 1` rules.
- [ ] Pass 1 severities match the kit verbatim.
- [ ] Density caps are calibrated and no plain `TBD` remains in density-capped rule files.
- [ ] Pass 2 writes note files for both reports.
- [ ] Pass 2 starts in HALT mode when structured output enforcement is unavailable.
- [ ] Pass 2 blocks only medium/high self-prompt tells after a structured-output runtime is available.
- [ ] Pass 2 low-severity-only findings do not block after a structured-output runtime is available.
- [ ] Kit advisory rules remain advisory in the kit.

## HALT Conditions

- `HALT: MISSING_INPUT: <key>`
- `HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output`
- `HALT: VALIDATION_FAIL: anti-ai-smell`
