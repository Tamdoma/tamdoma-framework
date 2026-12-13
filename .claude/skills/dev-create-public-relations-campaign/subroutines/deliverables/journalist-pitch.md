---
name: deliverables/journalist-pitch
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Drive the journalist-pitch drafting prompt through ChatGPT once via connectors/browser-automation, gate the extracted reply with scripts/journalist-pitch-draft.mjs, then save the hard markdown deliverable with scripts/journalist-pitch-deliverables.mjs.
inputs:
  required:
    - key: research_qa_path
      type: path
      description: "Runtime research-qa.md; status must be approved before final copy."
    - key: press_release_path
      type: path
      description: "Runtime press-release.md from pr-press-release."
    - key: research_article_path
      type: path
      description: "Runtime research-article.md from pr-research-article."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/data-led-pr-campaign/"
    description: "Campaign runtime pack directory holding the runtime journalist-pitch.md for this run."
---

# Journalist Pitch

## Purpose

Run `pr-journalist-pitch`: produce the journalist pitch deliverable under `seo/deliverables/pr/`. ChatGPT authors the copy in the ChatGPT UI; this procedure submits its drafting prompt once, extracts the completed reply, and runs the existing draft and delivery gates. It drafts no copy itself.

## Procedure

1. Confirm `research_qa_path` carries `status: approved` and the research-article checkpoint approval is recorded. Otherwise stop.
2. Derive the runtime root from the directory of `research_qa_path`. Through `connectors/browser-automation` (`blepsis`), open your own tab, navigate to ChatGPT, and confirm the intended conversation, composer, and model state with `snapshot` or `eval`.
3. Run the draft gate's prompt composition: `scripts/journalist-pitch-draft.mjs` under `.claude/workspaces/seo/data-led-pr-campaign/scripts/` composes the PHASE 20 drafting prompt and sends it with `sendPromptToBlepsis`, which only runs `blepsis type`. That `prompt_sent` status proves insertion only. Submit once yourself with `click` on the send control or `press_key` Enter through the connector's Control table.
4. Wait for generation to end with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only. Never click Stop-generating, press Escape, navigate/reload/close, submit a canceling message, or run `blepsis stop` on the tab until generation completes.
5. Extract only the completed reply to that turn and save the single raw markdown block. Rerun `journalist-pitch-draft.mjs` without `--chatgpt-target` so its gate imports the block, verifies approved-QA evidence, personalization tokens, and pitch shape, and writes runtime `journalist-pitch.md` with `consumed_research_qa` and `placeholder_scan: clear`. A revision request or blocked output is not saved as the draft.
6. Run `scripts/journalist-pitch-deliverables.mjs` to strip runtime frontmatter into the hard markdown deliverable under `seo/deliverables/pr/`, reusing the draft-time run date.
7. Close your own tab with `close_tab`.

## Output

Runtime `journalist-pitch.md` plus the hard markdown deliverable under `seo/deliverables/pr/`, ready for the `pr-journalist-pitch` checkpoint.
