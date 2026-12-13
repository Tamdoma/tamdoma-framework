---
name: recording/browser-run-recording
parent_skill: dev-create-public-relations-campaign
version: "1.0.0"
description: Record schema-valid browser-run evidence for the completed PR workflow under .spec/workspaces/seo/browser-automation/runs/<run-id>/, with manifest, log, purposeful artifacts, no-stop attestation and durable seo/deliverables/pr/ references.
inputs:
  required:
    - key: press_release_path
      type: path
      description: "Runtime press-release.md from pr-press-release."
    - key: research_article_path
      type: path
      description: "Runtime research-article.md from pr-research-article."
    - key: journalist_pitch_path
      type: path
      description: "Runtime journalist-pitch.md from pr-journalist-pitch."
    - key: checkpoint_approval_log_path
      type: path
      description: "Manual checkpoint approval log covering the completed phases."
    - key: browser_log_paths
      type: array
      items_type: path
      description: "Execution logs of this run's ChatGPT phases in chronological order."
---

# Browser Run Recording

## Purpose

Run `pr-blepsis-recording`: record the evidence of the completed ChatGPT workflow. This phase makes no new ChatGPT submission; it writes the run manifest and log the final review verifies.

## Procedure

Read `browser_log_paths` and match the client and run to the runtime drafts. Verify coverage of intake, research, QA and all three drafts, including any interrupted attempts. If evidence is missing or inconsistent, stop and identify the gap. Build the manifest and no-stop attestation from those observations. Use the first start and last end as `started_at` and `ended_at`, preserve operation order and cite the source logs.

1. Confirm the press release, research article, and journalist pitch artifacts under `seo/deliverables/pr/` are stable, and the checkpoint approvals are recorded for the completed phases.
2. Write `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json` against `.claude/schemas/browser-run-manifest.schema.yaml`: `workspace: "seo"`, `phase: "data-led-pr-campaign:pr-blepsis-recording"`, `pack_id: null`, `recipe_id: null`, inputs with `chatgpt_target`, `model_selection`, `prompt_source`, and client or campaign references, canonical `ops[]` entries (`op` and `with` only), and outputs with `status`, `materialized_files`, `quality_check`, `notes`, and `conversation_url` when available. Every `outputs.materialized_files[]` entry points to a durable `seo/deliverables/pr/` path, never `.temp/`.
3. Write `log.md` beside it: operator constraints, actions recorded, checkpoint and selection state, completion state, materialized files, verification notes, and the no-stop attestation stating whether generation was interrupted and how the run recovered. Reference prompt and response provenance paths; embed no full private prompt text or transcript.
4. Put only purposeful evidence in the run's `artifacts/` directory: model or state confirmation, completion state, extraction proof, or materialization proof.
5. Record the promotion ledger in `outputs.notes` per the blueprint's Browser Run Recording Evidence section. The current stage is `exploratory dry run` until repeat-run evidence satisfies the promotion gates.

## Output

`manifest.json`, `log.md`, and `artifacts/` under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`, ready for `pr-final-review`.
