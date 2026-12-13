---
name: data-led-pr-campaign
version: "1.0.0"
type: blueprint
workspace_package: seo
workspace_scope: named
artifact_root: seo/
planning_root: .spec/workspaces/seo/
phases:
  - name: pr-campaign-preflight
    skill: dev-create-public-relations-campaign
    route: preflight
    checkpoint: true
    scope: setup
  - name: pr-prompt-intake
    skill: dev-create-public-relations-campaign
    route: prompt-intake
    checkpoint: false
    scope: prompt-intake
  - name: pr-angle-review
    skill: manual
    checkpoint: true
    actor: user
    scope: review
  - name: pr-research-build
    skill: dev-create-public-relations-campaign
    route: research-build
    checkpoint: false
    scope: research-build
  - name: pr-research-qa
    skill: dev-create-public-relations-campaign
    route: research-qa
    checkpoint: true
    scope: research-qa
  - name: pr-press-release
    skill: dev-create-public-relations-campaign
    route: press-release
    checkpoint: true
    scope: press-release
  - name: pr-research-article
    skill: dev-create-public-relations-campaign
    route: research-article
    checkpoint: true
    scope: research-article
  - name: pr-journalist-pitch
    skill: dev-create-public-relations-campaign
    route: journalist-pitch
    checkpoint: true
    scope: journalist-pitch
  - name: pr-blepsis-recording
    skill: dev-create-public-relations-campaign
    route: recording
    checkpoint: false
    scope: recording
  - name: pr-final-review
    skill: manual
    checkpoint: true
    actor: system
    scope: final-review
---

# Data-Led PR Campaign

Ten-phase SEO workspace blueprint for turning an operator-supplied data-led PR prompt into reviewed campaign angles, research evidence, final PR deliverables, and browser evidence without embedding client-specific facts in the manifest.

## Workflow

```text
CAMPAIGN INPUT
  -> pr-campaign-preflight [checkpoint]
  -> pr-prompt-intake
  -> pr-angle-review [checkpoint]
  -> pr-research-build
  -> pr-research-qa [checkpoint]
  -> pr-press-release [checkpoint]
  -> pr-research-article [checkpoint]
  -> pr-journalist-pitch [checkpoint]
  -> pr-blepsis-recording
  -> pr-final-review
```

## Phase Intent

| Phase | Intent |
|---|---|
| pr-campaign-preflight | Establish campaign runtime state under `.spec/workspaces/seo/`, confirm inputs, and checkpoint setup. |
| pr-prompt-intake | Reference the source prompt as future umbrella input without embedding it, then normalize the campaign brief. |
| pr-angle-review | User checkpoint for angle approval; maps leaf `05s-pr-angle-checkpoint` to the live campaign phase. |
| pr-research-build | Build research evidence for the approved angle through the owner skill's `research-build` route, which reads the recorded selection before any submission. |
| pr-research-qa | Check research readiness before final copy, with semantic gate details kept in `## Constraints`. |
| pr-press-release | Produce the press release deliverable under `seo/deliverables/pr/`. |
| pr-research-article | Produce the research article deliverable under `seo/deliverables/pr/`. |
| pr-journalist-pitch | Produce the journalist pitch deliverable under `seo/deliverables/pr/`. |
| pr-blepsis-recording | Record schema-valid browser run evidence, no-stop attestation, and durable `seo/deliverables/pr/` output references; maps leaf `11p-pr-browser-core-recording` to the live evidence phase. |
| pr-final-review | System-handled manual review verifies hard deliverables plus browser evidence; leaf `13s-pr-blueprint-integration` is not a live campaign phase. |

## Handoffs

Set `outputs.deliverable_dir` to this run's `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` for the campaign work and `.spec/workspaces/seo/browser-automation/runs/<run_id>/` for recording. Keep the same run ID across phases.

### Preflight -> Prompt Intake
- Campaign state, input roots, and output roots are known.
- The source prompt location is referenced without copying prompt text into the manifest.

### Prompt Intake -> Angle Review
- The normalized brief and candidate angles are available for user review.
- Open assumptions are carried into the review handoff.

### Angle Review -> Research Build
- User approval or revision direction is recorded.
- Pass the prompt-intake execution log referenced by `angle-options.md` as `ideation_evidence_path`.
- The orchestrator saves the user's actual pick to `selected-angle.md` in the runtime root, from `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/selected-angle.md`, naming the chosen option of this run's `angle-options.md`, the client, and the run.
- The selected angle is explicit enough for research work, and the research-build procedure reads `selected-angle.md` before any browser submission.

### Research Build -> Research QA
- Research evidence is gathered under `.spec/workspaces/seo/`.
- Claims, sources, and unresolved gaps are visible to QA.

### Research QA -> Press Release
- QA status is checkpoint-approved.
- Research evidence is fit to support final copy.

### Press Release -> Research Article
- Press release output is available for continuity checks.
- Remaining article-specific gaps are recorded.

### Research Article -> Journalist Pitch
- Article output is available for campaign consistency checks.
- Pitch-specific facts and story hooks are ready.

### Journalist Pitch -> Browser Core Recording
- Pass this run's execution logs for prompt intake, research build, QA, press release, article and pitch in chronological order as `inputs.browser_log_paths`. Include interrupted attempts and their recovery.
- Pitch output is available for evidence capture.
- Final press release, research article, and journalist pitch artifacts under `seo/deliverables/pr/` are stable enough to record.

### Browser Core Recording -> Final Review
- Browser evidence exists for the completed PR workflow.
- The runtime `PCC-DLPR-009` handoff declares the concrete resolved paths for the completed run's `manifest.json`, `log.md`, purposeful `artifacts/`, and every materialized `seo/deliverables/pr/` file.
- Final review receives references to all hard deliverables and recording evidence.

## Constraints

1. Research findings must pass `pr-research-qa` before `pr-press-release`, `pr-research-article`, or `pr-journalist-pitch` writes final copy. The QA turn consumes `research-bundle.md` (from `pr-research-build`), `selected-angle.md` and `angle-options.md` (from `pr-angle-review`), and the `digital-pr-angles` reference library (`.claude/skills/_shared/libraries/digital-pr-angles/`); it composes the ChatGPT-UI QA prompt at the turn through the Tier-1 `connectors/browser-automation` entrypoint to the `blepsis` CLI named below (no standalone QA-prompt file) and applies the library rules as rule-bound checks: re-score the selected angle's evidence against the scoring matrix, weighing the score as evidence for the campaign model's selection call, apply the kill rules as disqualifiers, audit the proof-ledger source hierarchy / tiers / red flags, and recalculate every number, denominator, ranking, formula, weight, and proxy boundary. The verdict is written to the merged `research-qa.md` template and schema verbatim (`templates/runtime-pack/research-qa.md`, `schemas/research-qa.schema.json`) — one `status` of `approved`/`revise`/`blocked`, rule-application evidence in `## Checks`, repairs in `issues_found[]` — with no new artifact, field, or version bump. Live blocking is operator checkpoint #3 plus handoff `PCC-DLPR-005` plus the writers' required `consumed_research_qa` frontmatter. Owner for a status-field gate is created by `03p-pr-skill-contracts`; promotion criterion: move this from prose to a blocking contract only after that owner can inspect the QA verdict artifact.
2. Press-release PDF styling must resolve before the final PDF is accepted. Owner for the concrete artifact shape is created by `02p-pr-artifact-contracts`; promotion criterion: move this from prose to a blocking contract only after the artifact contract exposes a deterministic checkable surface.
3. Framework browser work routes through the Tier-1 `connectors/browser-automation` lane to the `blepsis` CLI; no alternate browser MCP lane is used.
4. Browser-pack promotion is a later note for `12s-pr-pack-promotion`, not a phase or frontmatter pack entry in this manifest.
5. The source prompt is referenced as source material and future umbrella input, never embedded inline in the manifest body.
6. Hard client-facing outputs live under `seo/deliverables/pr/`; runtime state and evidence live under `.spec/workspaces/seo/`.
7. For ChatGPT-driving phases, while a ChatGPT response is generating, never interrupt the stream: do not click ChatGPT's Stop-generating control, press Escape in the compose box, navigate/reload/close the tab, or submit a new message that cancels the in-flight response. Observe generation state with wait_for_selector, snapshot, html, or eval polling only. Do not run the blepsis stop operation on the watched tab's daemon until the run is complete; stop ends observation and recording even though it does not halt ChatGPT. If the response stalls, type a resume instruction only after active generation has ceased, and keep watching. An `INV-N.md` operator invariant may restate this as optional hardening in a later integration pass, but it is not mandatory for this blueprint.

## Browser Run Recording Evidence

The `pr-blepsis-recording` phase names the evidence kinds and residency template. The runtime `PCC-DLPR-009` handoff supplies concrete resolved `.spec/workspaces/seo/browser-automation/runs/<run-id>/` paths for the deterministic final-review verifier.

The run manifest lives at `.spec/workspaces/seo/browser-automation/runs/<run-id>/manifest.json` and validates against `.claude/schemas/browser-run-manifest.schema.yaml`. It must include `workspace: "seo"`, `phase: "data-led-pr-campaign:pr-blepsis-recording"`, `pack_id: null`, `recipe_id: null`, `inputs`, `ops`, `outputs`, `started_at`, and `ended_at`.

The `inputs` object must include `chatgpt_target`, `model_selection`, `prompt_source`, and client or campaign reference fields. Include `workspace_selection_note` only when no active sentinel resolves the workspace. The `outputs` object must include `status`, `materialized_files`, `quality_check`, and `notes`, plus `conversation_url` when available. Include `selected_campaign` and `shortlist[]` only when the run captures angle-selection evidence. Every `outputs.materialized_files[]` entry points to a durable `seo/deliverables/pr/` path, never `.temp/`.

The `outputs.notes` member records the promotion ledger for the run. The ledger classifies stable setup actions as the pack-eligible seam, dynamic/non-pack actions as skill-local run evidence, and excluded actions with a blocked reason. It names the current ladder stage in promotion-ladder vocabulary (`exploratory dry run`, `project recipe`, `candidate pack`, `verified pack`) without reusing the pack `status:` enum (`candidate`, `verified`, `deprecated`), which applies only to a real `pack.yaml`. Until `11p-pr-browser-core-recording` produces repeat-run evidence, the current stage is `exploratory dry run` and every later promotion gate is unmet: selectors must survive the default two repeat runs, inputs must be typed and secret-free, conversation-URL capture must be deterministic, and promotion must receive non-author signoff plus one live smoke.

Each `ops[]` entry records a canonical operation name plus target identifiers, selectors, input references, or operation purpose as applicable. Operation entries use only `op` and `with`; they do not include control-flow keys such as `if`, `when`, `loop`, `retry`, `wait`, or `assert`. Prefer `wait_for_selector` for non-destructive completion checks when the connector exposes a stable selector.

The run log lives at `.spec/workspaces/seo/browser-automation/runs/<run-id>/log.md`. It records operator constraints, actions recorded, checkpoint or selection state, completion state, materialized files, verification notes, and a no-stop attestation stating whether generation was interrupted and, if interrupted, how the run recovered. The log references prompt and response provenance paths instead of embedding full private prompt text or transcript content. The run's `artifacts/` directory contains only purposeful evidence such as model/state confirmation, completion state, extraction proof, or materialization proof.

Clearly synthetic manifest floor example:

```json
{
  "workspace": "seo",
  "phase": "data-led-pr-campaign:pr-blepsis-recording",
  "pack_id": null,
  "recipe_id": null,
  "inputs": {
    "chatgpt_target": "https://chatgpt.com/",
    "model_selection": "operator-approved model label",
    "prompt_source": ".spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/prompt-source.md",
    "client_reference": ".spec/shared/business/client.md",
    "campaign_reference": ".spec/workspaces/seo/data-led-pr-campaign/<client-slug>/<run-id>/campaign-brief.md"
  },
  "ops": [
    {
      "op": "list_tabs",
      "with": {}
    },
    {
      "op": "open_tab",
      "with": {
        "url": "https://chatgpt.com/"
      }
    },
    {
      "op": "snapshot",
      "with": {
        "target": "<target-id>",
        "purpose": "Confirm ChatGPT state and selected model without exposing account data."
      }
    },
    {
      "op": "wait_for_selector",
      "with": {
        "target": "<target-id>",
        "selector": "<completion-selector>",
        "state": "present"
      }
    },
    {
      "op": "eval",
      "with": {
        "target": "<target-id>",
        "purpose": "Extract final response provenance and materialization-ready blocks after generation has ceased."
      }
    }
  ],
  "outputs": {
    "status": "complete_outputs_saved",
    "conversation_url": "https://chatgpt.com/c/<conversation-id>",
    "materialized_files": [
      "seo/deliverables/pr/<client-slug>-press-release-<mm-dd-yyyy>.md",
      "seo/deliverables/pr/<client-slug>-research-article-<mm-dd-yyyy>.md",
      "seo/deliverables/pr/<client-slug>-journalist-pitch-<mm-dd-yyyy>.md"
    ],
    "quality_check": {
      "placeholder_scan": "pass",
      "durable_files_verified": true,
      "no_stop_attestation_present": true
    },
    "notes": {
      "provenance": "Prompt and response content are referenced by provenance paths only.",
      "promotion_ledger": {
        "current_ladder_stage": "exploratory dry run",
        "pack_eligible_seam": [
          "open_tab",
          "navigate",
          "logged-in snapshot/eval probe",
          "optional model-select click",
          "conversation-url/page-state capture"
        ],
        "skill_local_run_evidence": [
          "prompt assembly",
          "no-stop submission and long-response monitoring",
          "angle checkpoint",
          "research-QA approve/revise/block",
          "format-dependent extraction"
        ],
        "blocked": [
          {
            "action": "login or credential entry",
            "reason": "credentials and account state are operator-owned and are never automated or recorded"
          }
        ],
        "unmet_future_gates": [
          "selectors survive the default two repeat runs",
          "inputs are typed and secret-free",
          "conversation-URL capture is deterministic",
          "non-author signoff plus one live smoke are recorded"
        ]
      }
    }
  },
  "started_at": "2026-06-13T10:00:00+02:00",
  "ended_at": "2026-06-13T10:15:00+02:00"
}
```

Clearly synthetic `log.md` skeleton:

```markdown
## Operator constraints

- Use `connectors/browser-automation` to drive ChatGPT through the `blepsis` CLI.
- Do not stop or cancel active ChatGPT generation.
- Reference prompt and response provenance paths; do not embed full private text.

## Actions recorded

- Listed or opened the ChatGPT tab.
- Confirmed model/state evidence.
- Submitted or observed the approved PR workflow.
- Watched completion with non-destructive polling.

## Completion

- ChatGPT generation completed.
- Durable files under `seo/deliverables/pr/` were materialized.

## Promotion notes

- Current ladder stage: exploratory dry run.
- Pack-eligible seam: `open_tab` -> `navigate` -> logged-in `snapshot`/`eval` probe -> optional model-select `click` -> conversation-URL/page-state capture.
- Skill-local/run-evidence actions: prompt assembly, no-stop submission, long-response monitoring, angle checkpoint, research-QA approve/revise/block, and format-dependent extraction.
- Blocked actions: login or credential entry; credentials and account state are operator-owned and never automated or recorded.
- The model-select node is optional and selector-brittle; no project recipe or candidate pack exists until repeat-run evidence satisfies the future promotion gates.

## Verification notes

- `manifest.json` validates against `.claude/schemas/browser-run-manifest.schema.yaml`.
- `outputs.materialized_files[]` resolve to durable PR deliverables.
- Purposeful evidence is stored under `artifacts/`.

## No-stop attestation

Generation was not interrupted. No Stop-generating control, Escape key, navigation, reload, tab close, new canceling prompt, or blepsis `stop` operation was used before completion.
```

## User Checkpoints

1. After `pr-campaign-preflight`: user approves campaign setup before prompt intake proceeds.
2. After `pr-angle-review`: user approves the selected campaign angle before research build.
3. After `pr-research-qa`: user approves research readiness before final copy phases.
4. After `pr-press-release`: user approves the press release deliverable.
5. After `pr-research-article`: user approves the research article deliverable.
6. After `pr-journalist-pitch`: user approves the journalist pitch deliverable.

## Skill Gap Analysis

### Sufficiency Assessment Table

| Phase | Referenced Skill | Status | Confidence | Required Inputs | Gap Type |
|---|---|---|---|---|---|
| pr-campaign-preflight | dev-create-public-relations-campaign (`preflight` route) | Exists | High | campaign prompt reference, output roots | None |
| pr-prompt-intake | dev-create-public-relations-campaign (`prompt-intake` route) | Exists | High | source prompt reference, business context | None |
| pr-angle-review | manual | Exists | High | candidate angles | None |
| pr-research-build | dev-create-public-relations-campaign (`research-build` route) | Exists | High | approved angle, source constraints | None |
| pr-research-qa | dev-create-public-relations-campaign (`research-qa` route) | Exists | High | research evidence | None |
| pr-press-release | dev-create-public-relations-campaign (`press-release` route) | Exists | High | QA-approved research | None |
| pr-research-article | dev-create-public-relations-campaign (`research-article` route) | Exists | High | QA-approved research | None |
| pr-journalist-pitch | dev-create-public-relations-campaign (`journalist-pitch` route) | Exists | High | QA-approved research, final copy context | None |
| pr-blepsis-recording | dev-create-public-relations-campaign (`recording` route) | Exists | High | stable PR workflow outputs | None |
| pr-final-review | manual | Exists | High | deliverable references, recording evidence | None |

### Gap Analysis Details

`manual` owns the two review phases. The eight work phases are owned by the registered skill `dev-create-public-relations-campaign`, one route per work phase plus `default`; each route drives ChatGPT through the `blepsis` CLI via `connectors/browser-automation` and reuses the scripts, templates, and schemas in `.claude/workspaces/seo/data-led-pr-campaign/`. The skill submits each prompt once, extracts only the completed reply, and saves or renders. It drafts no copy.
