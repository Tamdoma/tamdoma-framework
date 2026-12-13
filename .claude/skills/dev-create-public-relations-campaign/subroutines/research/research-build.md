---
name: research/research-build
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Read the user-approved selection in selected-angle.md before any browser submission, then drive ChatGPT once per approved research question through connectors/browser-automation and save the completed replies as research-bundle.md evidence.
inputs:
  required:
    - key: business_data_path
      type: path
      description: "Path to the shared business data directory."
    - key: angle_options_path
      type: path
      description: "Runtime angle-options.md reviewed at the pr-angle-review checkpoint."
    - key: selected_angle_path
      type: path
      description: "Runtime selected-angle.md recording the user's actual pick from this run's angle-options.md."
    - key: checkpoint_approval_log_path
      type: path
      description: "Manual checkpoint approval log recording the angle approval."
    - key: ideation_evidence_path
      type: path
      description: "ChatGPT ideation browser evidence from pr-prompt-intake."
---

# Research Build

## Purpose

Run `pr-research-build` (also the `default` route): build source-backed research evidence for the one angle the user approved. ChatGPT authors the research inside the ChatGPT UI; this procedure submits the approved-angle questions, extracts completed replies, and saves them as `research-bundle.md`. This procedure drafts no copy.

## Approval gate, before any submission

1. Read `selected_angle_path` before any browser submission or write. It must name a chosen option of the current run's `angle_options_path`.
2. Stop with `ANGLE_NOT_APPROVED` when `selected-angle.md` names no option of this run's `angle-options.md`, or records a revision or skip instead of an approval. A revision goes back to the angle-review checkpoint; it never enters research build.
3. Confirm `checkpoint_approval_log_path` records the `pr-angle-review` approval for this run's selected angle. The four approval inputs are presence- and path-checked by the handoff validator (PCC-DLPR-003) before this skill starts; paths are not consent, so the recorded approval is read here as well.

## Procedure

1. Derive the runtime root from the directory of `selected_angle_path`. Start `research-bundle.md` from `templates/runtime-pack/research-bundle.md` under `.claude/workspaces/seo/data-led-pr-campaign/`.
2. Through `connectors/browser-automation` (`blepsis`): open your own tab, navigate to ChatGPT, and confirm the intended conversation, composer, and model state with `snapshot` or `eval`.
3. For each research question the filled prompt assigns to the approved angle: insert the question with `blepsis type`, then submit once with `click` on the send control or `press_key` Enter. The draft scripts report `prompt_sent` after `blepsis type` only; that proves insertion, never submission.
4. Wait for each generation to end with `wait_for_selector`, `snapshot`, `html`, or `eval` polling only. Never click Stop-generating, press Escape, navigate/reload/close, submit a canceling message, or run `blepsis stop` on the tab until generation completes.
5. Extract only the completed reply to each turn and append it to the evidence ledger in `research-bundle.md`: claims, sources, methods, limitations, and calculation notes, with no universal calculation schema imposed. A revision request or blocked output is recorded as a gap, never saved as evidence.
6. Close your own tab with `close_tab`.

## Output

`research-bundle.md` in the runtime root, placeholder-free, with claims, sources, and unresolved gaps visible to `pr-research-qa`.
