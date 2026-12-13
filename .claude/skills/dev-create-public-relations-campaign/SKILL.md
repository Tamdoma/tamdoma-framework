---
name: dev-create-public-relations-campaign
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Owns the eight work phases of the SEO data-led PR campaign blueprint. Each phase route drives ChatGPT through the blepsis CLI via connectors/browser-automation, reuses the scripts, templates and schemas in .claude/workspaces/seo/data-led-pr-campaign/, extracts only the completed reply, and saves or renders the deliverable. The skill drafts no copy: ChatGPT authors every deliverable inside the ChatGPT UI, and the manual angle-review pick is read from selected-angle.md before any research submission.
model: claude-opus-5-5
effort: medium
tools: Read, Write, Bash
output-type: artifact
workspace: seo
context: fork
allowed-tools: [Read, Write, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: business_data_path
      type: path
      description: "Path to the shared business data directory."
routes:
  default:
    - research/research-build
  preflight:
    - prep/preflight
  prompt-intake:
    - prep/prompt-intake
  research-build:
    - research/research-build
  research-qa:
    - validation/research-qa
  press-release:
    - deliverables/press-release
  research-article:
    - deliverables/research-article
  journalist-pitch:
    - deliverables/journalist-pitch
  recording:
    - recording/browser-run-recording
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" dev-create-public-relations-campaign "$ARGUMENTS" --page 10`

# Create Public Relations Campaign

## Subroutines

| id | purpose | use when |
|---|---|---|
| `prep/preflight` | Establish campaign runtime state and confirm inputs. | Phase `pr-campaign-preflight`. |
| `prep/prompt-intake` | Normalize the source prompt into the filled prompt and candidate angles, with ideation evidence. | Phase `pr-prompt-intake`. |
| `research/research-build` | Build source-backed research evidence for the user-approved angle. | Phase `pr-research-build`, the `research-build` route, or `default`. |
| `validation/research-qa` | Score the research bundle against the selected angle and record the QA verdict. | Phase `pr-research-qa`. |
| `deliverables/press-release` | Draft, then render and verify, the press release deliverable. | Phase `pr-press-release`. |
| `deliverables/research-article` | Draft and save the research article deliverable. | Phase `pr-research-article`. |
| `deliverables/journalist-pitch` | Draft and save the journalist pitch deliverable. | Phase `pr-journalist-pitch`. |
| `recording/browser-run-recording` | Record browser-run manifest, log and no-stop attestation for the completed workflow. | Phase `pr-blepsis-recording`. |

## Dispatch

Read the injected handoff first. Execute only the injected procedure for the resolved route. Halt with `NEEDS_CLARIFICATION` if the procedure, required inputs or output paths are missing.

Write the execution log to `outputs.log_path` using the injected Log facts contract. Record the route, procedure, evidence and actual outputs. Report incomplete work or a halt with its reason. Return the result and `Log: <outputs.log_path>`. Use `DONE` only after verifying the phase outputs.

## Shared rules

- Use `outputs.deliverable_dir` as the runtime root for this client and run. For recording it is the browser run directory instead. Confirm the directory matches the run before writing. The delivery scripts publish hard deliverables under `seo/deliverables/pr/`.
- Every browser action goes through `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (the `blepsis` CLI). No alternate browser lane.
- Each procedure establishes its phase and any prior approval before any browser submission or write. Paths are not consent.
- A ChatGPT-driving procedure confirms the intended conversation and composer, submits once, waits for generation to end, and extracts only the completed reply to that turn. `blepsis type` only inserts text at the focused element; a `prompt_sent` status from the draft scripts is never read as submitted.
- While a response is generating, never interrupt it: no Stop-generating click, no Escape in the compose box, no navigate/reload/close, no new message that cancels it, and no `blepsis stop` on the watched tab until the run completes. Observe with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only.
- A revision request or blocked ChatGPT output is not success. Report it instead of saving the reply as a deliverable.
- Before closing any ChatGPT tab, save the observations in the body of this phase's execution log, including on a halt. Identify the client, run, phase, target, model and conversation URL when available. Record start and end times, operations in order (`op` and `with`), completion and extraction evidence, any interruption and recovery, and materialized paths. Use references for prompt and response provenance. Omit private text, transcripts and account data.
- `default` never runs through a checkpoint stop. The manual phases (`pr-angle-review`, `pr-final-review`) are not owned by this skill.

## Structured errors

- `MISSING_REQUIRED_INPUT`
- `ANGLE_NOT_APPROVED`
- `REVISION_REQUESTED`
- `CHATGPT_OUTPUT_BLOCKED`
- `GENERATION_NOT_COMPLETED`
