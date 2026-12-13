---
name: validation/research-qa
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Compose the ChatGPT-UI QA prompt from the research bundle, selected angle and angle options, drive it once through connectors/browser-automation, and write the verdict to research-qa.md under schemas/research-qa.schema.json.
inputs:
  required:
    - key: research_bundle_path
      type: path
      description: "Runtime research-bundle.md from pr-research-build."
    - key: selected_angle_path
      type: path
      description: "Runtime selected-angle.md recording the user's approved pick."
    - key: angle_options_path
      type: path
      description: "Runtime angle-options.md reviewed at the pr-angle-review checkpoint."
outputs_written:
  - path: "/.spec/workspaces/[workspace]/data-led-pr-campaign/"
    description: "Campaign runtime pack directory holding research-qa.md for this run."
---

# Research QA

## Purpose

Run `pr-research-qa`: check research readiness before any final copy. The QA turn is a ChatGPT turn composed at the turn; there is no standalone QA-prompt file.

## Procedure

1. Confirm the selected angle is still the approved one: `selected_angle_path` names an option of this run's `angle_options_path`. Stop with `ANGLE_NOT_APPROVED` otherwise.
2. Compose the QA prompt from `research_bundle_path`, `selected_angle_path`, and `angle_options_path`, with the rule library at `.claude/skills/_shared/libraries/digital-pr-angles/`: re-score the selected angle's evidence against the scoring matrix, apply the kill rules as disqualifiers, audit the proof-ledger source hierarchy, tiers and red flags, and recalculate every number, denominator, ranking, formula, weight, and proxy boundary.
3. Through `connectors/browser-automation` (`blepsis`): open your own tab, navigate to ChatGPT, and confirm the intended conversation and composer with `snapshot` or `eval`. Insert the QA prompt with `blepsis type`, then submit once with `click` on the send control or `press_key` Enter. `blepsis type` proves insertion only, never submission.
4. Wait for generation to end with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only. Never click Stop-generating, press Escape, navigate/reload/close, submit a canceling message, or run `blepsis stop` on the tab until generation completes.
5. Extract only the completed reply. Write the verdict to `research-qa.md` in the runtime root from `templates/runtime-pack/research-qa.md`, verbatim under `schemas/research-qa.schema.json`: one `status` of `approved`, `revise`, or `blocked`, rule-application evidence in `## Checks`, repairs in `issues_found[]`. No new artifact, field, or version bump. A `revise` or `blocked` verdict is not success; stop at the checkpoint with it recorded.
6. Close your own tab with `close_tab`.

## Output

`research-qa.md` in the runtime root. Final-copy phases consume it through their required `consumed_research_qa` frontmatter.
