---
name: research/research-build
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Read the approved selection, submit its research request once through connectors/browser-automation and save the completed ChatGPT reply as research-bundle.md.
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

Run `pr-research-build` (also the `default` route) to collect ChatGPT's research for the one angle the user approved.

## Approval gate, before any submission

1. Read `selected_angle_path` before any browser submission or write. It must name a chosen option of the current run's `angle_options_path`.
2. Stop with `ANGLE_NOT_APPROVED` when `selected-angle.md` names no option of this run's `angle-options.md`, or records a revision or skip instead of an approval. A revision goes back to the angle-review checkpoint; it never enters research build.
3. Confirm `checkpoint_approval_log_path` records the `pr-angle-review` approval for this run's selected angle. The four approval inputs are presence- and path-checked by the handoff validator (PCC-DLPR-003) before this skill starts; paths are not consent, so the recorded approval is read here as well.
4. Read `ideation_evidence_path`. Stop if it does not document the completed ideation turn that produced this run's angle options.

## Procedure

1. Read `filled-prompt.md` beside `selected_angle_path` and load the master from `prompt_snapshot.source_path`. Stop if the client, run, digest or byte size differs. Apply the filled variables to the master's research instructions in memory. Include the selected claim, its evidence requirements and the matching option's source plan. Ask ChatGPT to test that claim, report unresolved gaps and return only the research sections from `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/research-bundle.md`, with a source table as in `examples/research-bundle.example.md`.
2. Through `connectors/browser-automation` (`blepsis`): open your own tab, navigate to ChatGPT, and confirm the intended conversation, composer, and model state with `snapshot` or `eval`.
3. Focus the composer, insert the assembled request with `blepsis type`, then submit once with `click` on Send or `press_key` Enter.
4. Wait for generation to end under the shared no-interrupt rule.
5. Extract only the completed reply to this turn. Stop on a revision request or blocked output and report the gap. Save ChatGPT's evidence ledger, method, findings and limitations under the template's runtime header in `research-bundle.md`.
6. Close your own tab with `close_tab`.

## Output

`research-bundle.md` in the runtime root, placeholder-free, with claims, sources, and unresolved gaps visible to `pr-research-qa`.
