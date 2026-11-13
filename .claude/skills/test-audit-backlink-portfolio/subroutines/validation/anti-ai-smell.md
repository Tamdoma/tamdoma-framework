---
name: "validation/anti-ai-smell"
parent_skill: test-audit-backlink-portfolio
version: "1.0.0"
subroutine_kind: "validation"
description: |
  Advisory review step that reads the rendered team and client reports and
  writes one pass-2 review note per report for the operator. It blocks nothing.
inputs:
  required:
    - key: "report_team_path"
      type: "path"
      description: "Rendered report-team.md to review."
    - key: "report_client_path"
      type: "path"
      description: "Rendered report-client.md to review."
    - key: "run_root"
      type: "path"
      description: "Current run root where pass-2 note files are written."
outputs_written:
  - path: "[run_root]/pass-2-note-team.md"
    type: "Markdown"
  - path: "[run_root]/pass-2-note-client.md"
    type: "Markdown"
outputs: []
---

# Subroutine: validation/anti-ai-smell

## Purpose

Write one advisory pass-2 review note per rendered report, which the operator reads with the reports before approval. The step reviews `report-team.md` and `report-client.md` independently. A note never blocks the phase, and no prose tell or density count fails a report.

## Required Inputs

| Input | Type | Description |
|---|---|---|
| `report_team_path` | path | The rendered team report. |
| `report_client_path` | path | The rendered client report. |
| `run_root` | path | Current run root where pass-2 note files are written. |

## Note Contract

Write a note for each report:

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

## Review Instructions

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
- conversational assistant residue.

Do not flag:
- necessary audit terminology;
- citation keys and source lists;
- plain repetition of stable entity names;
- low-severity style roughness that does not make the report feel generated.

Severity must be one of: low, medium, high.
Medium or high means the report would look machine-shaped to a client or analyst.
Low means the sentence could be improved but stays advisory either way.
```

`.claude/skills/_shared/libraries/humanizer-contract/INDEX.md` lists further patterns to look for. Use them as advice for the note. This step does not change that library.

## Procedure

1. Validate `report_team_path`, `report_client_path`, and `run_root`; otherwise HALT `MISSING_INPUT: [key]`.
2. Review each report under the review instructions.
3. Write `pass-2-note-team.md` and `pass-2-note-client.md` with the `report_sha256` frontmatter.

## Outputs

Returns nothing. Writes the two advisory pass-2 note files.

## Verification

- [ ] Both reports are reviewed independently.
- [ ] A non-empty note file exists for each report with a `report_sha256` frontmatter line.
- [ ] No note outcome blocks the phase.

## HALT Conditions

- `HALT: MISSING_INPUT: [key]`
