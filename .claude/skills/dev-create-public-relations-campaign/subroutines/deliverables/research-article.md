---
name: deliverables/research-article
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Drive the research-article drafting prompt through ChatGPT once via connectors/browser-automation, gate the extracted reply with scripts/research-article-draft.mjs, then save the hard markdown deliverable with scripts/research-article-deliverables.mjs.
inputs:
  required:
    - key: research_qa_path
      type: path
      description: "Runtime research-qa.md; status must be approved before final copy."
    - key: research_bundle_path
      type: path
      description: "Runtime research-bundle.md from pr-research-build."
    - key: press_release_path
      type: path
      description: "Runtime press-release.md from pr-press-release, for continuity checks."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/data-led-pr-campaign/"
    description: "Campaign runtime pack directory holding the runtime research-article.md for this run."
---

# Research Article

## Purpose

Run `pr-research-article`: produce the research article deliverable under `seo/deliverables/pr/`. ChatGPT authors the copy in the ChatGPT UI; this procedure submits its drafting prompt once, extracts the completed reply, and runs the existing draft and delivery gates. It drafts no copy itself.

## Procedure

1. Confirm `research_qa_path` carries `status: approved` and the press-release checkpoint approval is recorded. Otherwise stop.
2. Derive the runtime root from the directory of `research_qa_path`. Through `connectors/browser-automation` (`blepsis`), open your own tab, navigate to ChatGPT, and confirm the intended conversation, composer, and model state with `snapshot` or `eval`.
3. Run the draft gate's prompt composition: `scripts/research-article-draft.mjs` under `.claude/workspaces/seo/data-led-pr-campaign/scripts/` composes the drafting prompt and sends it with `sendPromptToBlepsis`, which only runs `blepsis type`. That `prompt_sent` status proves insertion only. Submit once yourself with `click` on the send control or `press_key` Enter through the connector's Control table.
4. Wait for generation to end with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only. Never click Stop-generating, press Escape, navigate/reload/close, submit a canceling message, or run `blepsis stop` on the tab until generation completes.
5. Extract only the completed reply to that turn and save the single raw markdown block. Rerun `research-article-draft.mjs` without `--chatgpt-target` so its gate imports the block, verifies approved-QA evidence, press-release continuity, source coverage, and article shape, and writes runtime `research-article.md` with `consumed_research_qa` and `placeholder_scan: clear`. A revision request or blocked output is not saved as the draft.
6. Run `scripts/research-article-deliverables.mjs` to strip runtime frontmatter into the hard markdown deliverable under `seo/deliverables/pr/`, verifying source-marker bijection and QA approval.
7. Close your own tab with `close_tab`.

## Output

Runtime `research-article.md` plus the hard markdown deliverable under `seo/deliverables/pr/`, ready for the `pr-research-article` checkpoint.
