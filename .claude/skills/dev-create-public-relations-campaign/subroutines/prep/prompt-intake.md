---
name: prep/prompt-intake
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Normalize the campaign brief from the source prompt and business context, fill the master prompt, drive ChatGPT ideation once, and save angle-options.md plus the ideation browser evidence the research-build approval check consumes.
inputs:
  required:
    - key: source_prompt_path
      type: path
      description: "Runtime source-prompt.md from pr-campaign-preflight."
    - key: business_context_path
      type: path
      description: "Runtime business-context.md from pr-campaign-preflight."
---

# Prompt Intake

## Purpose

Run `pr-prompt-intake`: turn the referenced source prompt and business context into the submission-ready filled prompt, then collect candidate campaign angles from ChatGPT. ChatGPT authors the angles; this procedure submits, extracts, and saves.

## Procedure

1. Confirm the preflight checkpoint approval is recorded. Paths are not consent.
2. Compose `filled-prompt.md` in the runtime root from `templates/runtime-pack/filled-prompt.md` under `.claude/workspaces/seo/data-led-pr-campaign/`: immutable master-prompt reference, filled `VARIABLES TO FILL IN` block with per-variable provenance, anti-index steering, dormant overlay, and the `prompt_snapshot` digest per `schemas/filled-prompt.schema.json`. Validate before any submission.
3. Through `connectors/browser-automation` (`blepsis`): open your own tab, navigate to ChatGPT, and confirm the intended conversation, composer, and model state with `snapshot` or `eval`.
4. Read the master at `prompt_snapshot.source_path`. Stop if its digest or size differs. For submission only, apply the filled variables and steering to its ideation instructions. Include the generation, scoring and kill rules from `templates/runtime-pack/angle-options.md` and request options with evidence needs and source plans. Stop the request at angle review. Keep the master unchanged and its body out of `filled-prompt.md`. Focus the composer, insert the assembled prompt with `blepsis type`, then submit once with `click` on Send or `press_key` Enter.
5. Wait for generation to end with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only. Never click Stop-generating, press Escape, navigate/reload/close, submit a canceling message, or run `blepsis stop` on the tab until generation completes.
6. Extract only the completed reply to that turn. Save it as `angle-options.md` from `templates/runtime-pack/angle-options.md` in the runtime root, placeholder-free. A revision request or blocked output is not saved as angles; report it instead.
7. Record the ideation browser evidence (run manifest reference) in the runtime root. This is the `ideation_evidence_path` the research-build approval check requires.
8. Close your own tab with `close_tab`.

## Output

`filled-prompt.md`, `angle-options.md`, and the ideation evidence reference in the runtime root, ready for the manual `pr-angle-review` checkpoint.
