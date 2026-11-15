---
name: write-review-copy
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Reviews finished copy the way a careful editor reads it and fixes concrete defects in place for website pages, landing pages, pitch sections and satellite bodies. It asks the writer brief's four questions of every passage, removes or narrows claims no record supports, leaves approved text and titles untouched, flags approved-text conflicts, and logs every edit with its before, after, source and reason.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Edit, Glob, Grep, Bash
output-type: log
workspace: writing
context: fork
allowed-tools: [Read, Write, Edit, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
inputs:
  required:
    - key: phase_handoff_path
      type: path
      description: "Handoff JSON for this review phase"
    - key: previous_phase_handoff_path
      type: path
      description: "The writer phase's handoff; locates the copy, manifest and lane sources"
    - key: writer_brief_path
      type: path
      description: "The writer brief file the review applies as its rule"
  optional:
    - key: writer_brief_section
      type: string
      description: "Heading of the brief section inside writer_brief_path; empty means the whole file"
    - key: business_data_path
      type: path
      description: "Business folder; the agency folder on the pitch route"
    - key: voc_research_path
      type: path
      description: "Voice-of-customer research, read when the file exists"
    - key: unit_ids
      type: array
      description: "Route website only: the unit ids whose pages the review may edit; omitted means the whole pages dir"
routes:
  default:
    - lanes/website
  website:
    - lanes/website
  landing:
    - lanes/landing
  pitch:
    - lanes/pitch
  satellite:
    - lanes/satellite
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" write-review-copy "$ARGUMENTS" --page 10`

# Write Review Copy

## Purpose

Read finished copy as a careful editor would and fix concrete defects in place, so the copy that reaches verification makes sense, is backed by records, sounds like its voice owner and does what the writer brief asked. The writer stays the producer of the copy. This skill's own output is the edit log.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `lanes/website` | Maps the website writer's pages, manifest voice sources and business records into the review. | Reviewing write-content pages. | no | previous_phase_handoff_path, voc_research_path | edited pages, log |
| `lanes/landing` | Maps the landing project copy dir and approved copy into the review. | Reviewing write-draft-landing-copy output. | no | previous_phase_handoff_path | edited landing-page.md, log |
| `lanes/pitch` | Maps the pitch copy JSON, agency voice and source manifest into the review. | Reviewing write-draft-pitch-copy output. | no | previous_phase_handoff_path, business_data_path | edited pitch-copy.json, log |
| `lanes/satellite` | Maps satellite bodies, editorial identities and claim bindings into the review, then reassembles and refinalizes. | Reviewing write-satellite-content output. | no | previous_phase_handoff_path | edited bodies, assembled pages, log |

## Dispatch

Run Step 0 and every Step 0.x startup step before dispatch. A resolved route with entries executes its one lane subroutine. A resolved route with no entries uses `handoff.objective` and resolved inputs to choose the lane whose writer produced the copy, or halts with `NEEDS_CLARIFICATION`. `handoff.mode` does not decide dispatch. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

## Input

The handoff JSON path arrives as `$ARGUMENTS`; its `inputs` follow the frontmatter manifest.

- `phase_handoff_path` and `previous_phase_handoff_path`. The writer handoff locates the copy and the lane's sources.
- `writer_brief_path`, plus `writer_brief_section` when the rule is one heading of that file.
- `business_data_path` (the agency folder on the pitch route) and `voc_research_path` when present.
- `outputs.deliverable_dir` is the writer's deliverable root, the only place copy is edited. `outputs.log_path` is the edit log.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read the handoff JSON from `$ARGUMENTS`. HALT with `HALT: MISSING_INPUT: [handoff_path]` when it is empty.
2. Validate `$schema` is `handoff-v1` and extract `inputs.*`, `outputs.deliverable_dir` and `outputs.log_path`. HALT with `INVALID_HANDOFF` when any is missing.

### Step 1: Read the rule

Read `phase_handoff_path` and `previous_phase_handoff_path`. Read `writer_brief_path` whole, or only the section under the `writer_brief_section` heading when that input is set. The writer brief is the rule. The review keeps no second copy of it.

### Step 2: Load the lane

The lane subroutine names the target, the voice source, the fact sources and the structure to keep. Read the voice and fact sources it names before reading the copy.

### Step 3: Record the structure

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts record <lane> <target> <log_path stem>.before.json
```

### Step 4: Review in batches

A batch is sibling pages of one `page_type`, up to 8 pages. A type with more than 8 pages carries its distinctive passages forward into the next batch of that type, so repeats across batches are still caught.

- Ask four questions of each passage: does it make sense; is every claim backed by a record; does it sound like the voice owner; did the writer miss what the brief asked for. A sourced customer or prospect quote the brief says to build on, paraphrased or dropped in the copy, is a brief miss: restore its words from the source.
- A passage repeated within a page or on a sibling page is a concrete defect: keep one and remove the rest. It is never a taste note under Handoff Notes.
- Seven Sweeps is the reader's lens, not a checklist.
- Edit concrete defects in place. A claim no record supports is removed or narrowed to what the record supports, never left with a note.
- Approved text is never edited, only flagged. On website that means text inside either approved-marker form. On landing and pitch it means lines that quote the exact-wording part of `approved-copy.md`. A defect there goes to `## Approved-text conflicts`.
- Titles are never edited: website frontmatter and meta-mapping titles, the landing page title (the `**Page Title:**` line or the first line under `### Page Title`) and the satellite frontmatter `title`.
- Taste remarks are not edits. They go to Handoff Notes.

### Step 5: Write the log

Write `outputs.log_path` with frontmatter facts per `/.claude/skills/_shared/log-facts-contract.md` and the sections in Output. An `## Edits` row's `before` and `after` quote the passage text, never a description of the change.

### Step 6: Check the structure

```bash
bun .claude/skills/write-review-copy/scripts/check-review-edit.ts check <lane> <target> <log_path stem>.before.json
```

On a `REVIEW_EDIT_FINDING` line, fix your own edit and rerun. If it still fails, stop with `HALT` and the finding lines. Never restore copy from the before record.

### Step 7: Reply

```text
DONE | PARTIAL | FAILED
Log: [outputs.log_path]
```

End the reply with one `APPROVED_TEXT_CONFLICT <page>` line per page listed under `## Approved-text conflicts`.

There is no repairs.json and no repair loop.

## Output

The edited copy stays at the writer's paths under `outputs.deliverable_dir`. The log at `outputs.log_path`:

```markdown
---
skill: write-review-copy
result: DONE
coverage: complete
---

# Copy review: [project] [lane]

## Edits

| page | lens | before | after | source | reason |
|---|---|---|---|---|---|
| [page path] | [sense / record / voice / brief] | [passage before] | [passage after] | [path:line or brief heading] | [why] |

## Approved-text conflicts

| page | approved passage | conflicting record | reason |
|---|---|---|---|

## Handoff Notes

- Completed: [pages reviewed, edits made]
- Decisions: [judgment calls and why]
- Open: [taste remarks and items left for the client]
```

## Validation Checklist

- [ ] The log exists at `outputs.log_path` with `## Edits`, `## Approved-text conflicts` and `## Handoff Notes`.
- [ ] Every edit has a row with page, lens, before, after, source and reason.
- [ ] No claim without a backing record remains, and none was left with a note instead of an edit.
- [ ] Website approved spans are byte-identical; approved text and titles everywhere keep their value — the check compares the satellite title's parsed value, and landing/pitch approved exact-wording lines and meta-mapping titles are kept by review, not by the check.
- [ ] `check-review-edit.ts check` exits 0 on the final copy.
- [ ] No unfinished authored content remains (agent review, not a placeholder scan).

## Handoff Requirements

- The next verify phase reads this phase's handoff as its `previous_phase_handoff_path`, so it carries the writer's deliverable keys unchanged.
- The log names every edit and every approved-text conflict. The reply's `APPROVED_TEXT_CONFLICT` lines surface conflicts to the operator.
- Taste remarks and open items live in Handoff Notes.
