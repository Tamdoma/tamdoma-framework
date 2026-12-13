---
name: deliverables/press-release
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Drive the press-release drafting prompt through ChatGPT once via connectors/browser-automation, gate the extracted reply with scripts/press-release-draft.mjs, then render and verify the hard markdown and PDF deliverables with scripts/press-release-deliverables.mjs.
inputs:
  required:
    - key: research_qa_path
      type: path
      description: "Runtime research-qa.md; status must be approved before final copy."
    - key: research_bundle_path
      type: path
      description: "Runtime research-bundle.md from pr-research-build."
    - key: selected_angle_path
      type: path
      description: "Runtime selected-angle.md recording the user's approved pick."
    - key: checkpoint_approval_log_path
      type: path
      description: "Manual checkpoint approval log recording the research-QA approval."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/data-led-pr-campaign/"
    description: "Campaign runtime pack directory holding the runtime press-release.md for this run."
---

# Press Release

## Purpose

Run `pr-press-release`: produce the press release deliverable under `seo/deliverables/pr/`. ChatGPT authors the copy in the ChatGPT UI; this procedure submits its drafting prompt once, extracts the completed reply, and runs the existing draft and render gates. It drafts no copy itself.

## Procedure

1. Confirm `research_qa_path` carries `status: approved` and the QA checkpoint approval is recorded. Otherwise stop; final copy never starts on unapproved research.
2. Derive the runtime root from the directory of `research_qa_path`. Through `connectors/browser-automation` (`blepsis`), open your own tab, navigate to ChatGPT, and confirm the intended conversation, composer, and model state with `snapshot` or `eval`.
3. Run the draft gate's prompt composition: `scripts/press-release-draft.mjs` under `.claude/workspaces/seo/data-led-pr-campaign/scripts/` composes the drafting prompt and sends it with `sendPromptToBlepsis`, which only runs `blepsis type`. That `prompt_sent` status proves insertion only. Submit once yourself with `click` on the send control or `press_key` Enter through the connector's Control table.
4. Wait for generation to end with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only. Never click Stop-generating, press Escape, navigate/reload/close, submit a canceling message, or run `blepsis stop` on the tab until generation completes.
5. Extract only the completed reply to that turn and save the single raw markdown block. Rerun `press-release-draft.mjs` without `--chatgpt-target` so its gate imports the block, verifies selected-angle and evidence continuity, and writes runtime `press-release.md` with `consumed_research_qa`, `placeholder_scan: clear`, `styling_source`, and `deliverable_run_date`. A revision request or blocked output is not saved as the draft.
6. Run `scripts/press-release-deliverables.mjs`: it strips runtime frontmatter for the hard markdown under `seo/deliverables/pr/`, resolves styling provenance against `templates/print/press-release.html`, renders the PDF through `blepsis render_pdf`, and verifies the PDF text. Filenames reuse the draft-time `deliverable_run_date`.
7. Close your own tab with `close_tab`.

## Output

Runtime `press-release.md`, plus the hard markdown and PDF press-release deliverables under `seo/deliverables/pr/`, ready for the `pr-press-release` checkpoint.
