# Manual Dry-Run Contract

Status: pending operator live run.

This contract defines the operator-driven live ChatGPT smoke path for `data-led-pr-campaign`. It is not a CI gate because login state, model availability, generation behavior, and no-stop observation are operator-owned.

## Preconditions

- Operator has access to the intended ChatGPT account and model.
- The campaign run has a resolved client slug and run id.
- Runtime handoff root is available at `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- Browser evidence root is available at `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- The source prompt, business context, selected angle, research bundle, and research QA artifacts are present before final-copy phases run.

## Smoke Path

1. Confirm the active workspace is `seo` and the selected blueprint is `data-led-pr-campaign`.
2. Start the browser workflow through `connectors/browser-automation` backed by `browser-core`; do not use a second browser lane.
3. Capture or confirm model/account state as purposeful evidence under the browser run `artifacts/` directory.
4. Run the campaign flow through the ten-phase spine:
   - `pr-campaign-preflight`
   - `pr-prompt-intake`
   - `pr-angle-review`
   - `pr-research-build`
   - `pr-research-qa`
   - `pr-press-release`
   - `pr-research-article`
   - `pr-journalist-pitch`
   - `pr-browser-core-recording`
   - `pr-final-review`
5. At each operator checkpoint, record proceed/revise/block state in the runtime handoff notes.
6. During ChatGPT generation, do not click Stop-generating, press Escape in the compose box, navigate, reload, close the tab, submit a canceling prompt, or run `browser-core stop` on the watched tab before completion.
7. Observe generation with snapshots, HTML/eval polling, or selector waits. If generation stalls, type a resume instruction only after active generation has ceased.
8. Verify `research-qa.md` reaches `status: approved` before any final-copy draft or deliverable script runs.
9. Run the press-release, research-article, and journalist-pitch draft and deliverable paths so they consume `research-qa.md` and stamp `consumed_research_qa`.
10. Materialize hard deliverables under `seo/deliverables/pr/` and record each path in `outputs.materialized_files[]`.
11. Write `manifest.json` and `log.md` under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
12. Validate `manifest.json` against `.claude/schemas/browser-run-manifest.schema.yaml`.

## Required Run Evidence

- `manifest.json` with `workspace: "seo"` and `phase: "data-led-pr-campaign:pr-browser-core-recording"`.
- `manifest.json` with `pack_id: null`, `recipe_id: null`, `inputs`, `ops`, `outputs`, `started_at`, and `ended_at`.
- `ops[]` entries without control-flow keys such as `if`, `when`, `loop`, `retry`, `wait`, or `assert`.
- `outputs.materialized_files[]` pointing only to durable `seo/deliverables/pr/` paths.
- `outputs.notes` containing the promotion ledger and current ladder stage.
- `log.md` recording operator constraints, actions, checkpoint state, materialized files, verification notes, and no-stop attestation.
- Purposeful `artifacts/` evidence only; no full private prompt transcript is embedded when a provenance path is enough.

## Pass Criteria

- The run completes the ten-phase spine and reaches `pr-final-review`.
- `research-qa.md` is approved before final-copy drafting/export.
- Press release, research article, and journalist pitch deliverables exist under `seo/deliverables/pr/`.
- Browser evidence validates against the run-manifest schema.
- The run log states whether generation was interrupted; a clean smoke has no interruption.

## Fail Criteria

- Any final-copy script runs without approved `research-qa.md`.
- Any hard deliverable is written outside `seo/deliverables/pr/`.
- The run uses an alternate browser lane.
- `manifest.json` carries control-flow keys inside `ops[]`.
- ChatGPT generation is interrupted before completion without the log recording the interruption and recovery.
- Credential, account secret, or private transcript text is copied into the issue artifacts.
