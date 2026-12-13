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

Read the handoff JSON from `$ARGUMENTS` before any other operation. The resolved route names exactly one subroutine above; execute it in its own file. A resolved route with no entries delegates to `default`. Halt with `NEEDS_CLARIFICATION` when the handoff does not identify its required inputs or output paths.

## Shared rules

- Use `outputs.deliverable_dir` as the runtime root for this client and run. For recording it is the browser run directory instead. Confirm the directory matches the run before writing. The delivery scripts publish hard deliverables under `seo/deliverables/pr/`.
- Every browser action goes through `.claude/skills/_shared/subroutines/connectors/browser-automation.md` (the `blepsis` CLI). No alternate browser lane.
- Each procedure establishes its phase and any prior approval before any browser submission or write. Paths are not consent.
- A ChatGPT-driving procedure confirms the intended conversation and composer, submits once, waits for generation to end, and extracts only the completed reply to that turn. `blepsis type` only inserts text at the focused element; a `prompt_sent` status from the draft scripts is never read as submitted.
- While a response is generating, never interrupt it: no Stop-generating click, no Escape in the compose box, no navigate/reload/close, no new message that cancels it, and no `blepsis stop` on the watched tab until the run completes. Observe with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only.
- A revision request or blocked ChatGPT output is not success. Report it instead of saving the reply as a deliverable.
- `default` never runs through a checkpoint stop. The manual phases (`pr-angle-review`, `pr-final-review`) are not owned by this skill.

## Structured errors

- `MISSING_REQUIRED_INPUT`
- `ANGLE_NOT_APPROVED`
- `REVISION_REQUESTED`
- `CHATGPT_OUTPUT_BLOCKED`
- `GENERATION_NOT_COMPLETED`
