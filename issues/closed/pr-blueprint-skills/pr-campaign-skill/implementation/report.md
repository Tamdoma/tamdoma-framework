# Implementation report: pr-campaign-skill

Base: `a3650fb276f2681f70acedfbb1b4632df95eb476` (AKROGON_BASE, origin/main at pass start and end; fetch at implement start and end moved nothing, so no rebase was needed and no prior/new head pair arises).
Head: `8252d0140dc29dec2a29ecf415e0a18f34c891c0` on branch `pr-campaign-skill`.

Commits:

- `0a524b093d` test: enumerate data-led-pr-campaign and move PCC-DLPR-003 cases to the new owner (planning-era test commit, already on the branch at pass start)
- `96de88b44e` feat: add dev-create-public-relations-campaign skill for the data-led PR blueprint
- `8252d0140d` config: test-census reason for the pr-campaign-skill test growth

## Changed files and reasons

- `.claude/skills/dev-create-public-relations-campaign/SKILL.md` (new): registered owner skill, `output-type: artifact`, routes `default` plus one route per work phase. The registry derives category `development` from the `dev` prefix; no category field is written.
- `subroutines/prep/preflight.md`, `prep/prompt-intake.md`, `research/research-build.md`, `validation/research-qa.md`, `deliverables/press-release.md`, `deliverables/research-article.md`, `deliverables/journalist-pitch.md`, `recording/browser-run-recording.md` (new): one procedure per route. Each first subroutine declares the runtime-pack inputs the previous phase writes. The research-build procedure is the single subroutine `research/research-build`, included only in the `research-build` route and `default`; it reads `selected-angle.md` before any submission and stops on a missing option or a recorded revision/skip. It declares no `outputs_written` (see plan `## Implementation notes`). ChatGPT-driving procedures confirm conversation and composer, submit once with `click` or `press_key` through `connectors/browser-automation`, wait under the no-interrupt rule, and extract only the completed reply; `prompt_sent` after `blepsis type` is never read as submitted.
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`: eight `skill: blepsis` lines become `dev-create-public-relations-campaign` with a `route:` per work phase; Angle Review -> Research Build handoff states the orchestrator saves the user's pick to `selected-angle.md`; Skill Gap Analysis table and details updated. Phase names, scopes, checkpoints, and the two manual phases unchanged; `blepsis` stays the browser tool in Constraints and recording sections.
- `.claude/hooks/validation/validate-handoff-schema.ts`: `validateDataLedPrResearchBuildHandoff` now takes the resolved phase and route, keys identity on `sameBlueprintIdentity` against the blueprint file path, requires skill `dev-create-public-relations-campaign`, and fires when the resolved phase is `pr-research-build` or `resolveRouteEntries` for the resolved route includes `research/research-build`. Messages and the four required inputs unchanged.
- `.claude/test-growth/pr-campaign-skill.md` (new): census reason for the +11-line test growth, required by `check:test-census` in the cheap check.

## Criterion proofs

Criterion 1 (kept test (c), `seo/data-led-pr-campaign` in `ENUMERATED_BLUEPRINTS`):
- Command: `bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` on the implementation content later committed as `96de88b44e`. Result: 9 pass, 0 fail. Log: `check criteria-green-1: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pr-blueprint-skills/pr-campaign-skill/implementation/check-criteria-green-1-1797150905325-1028237.log`
- Deliberate break: blueprint `route: recording` renamed to `recording-typo`, then reverted before commit. Result: test (c) failed, exit 1; all other tests in the file passed. Log: `check criterion1-break: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/pr-blueprint-skills/pr-campaign-skill/implementation/check-criterion1-break-1797150928214-1030754.log`

Criterion 2 (kept moved PCC-DLPR-003 cases, file-path identity, all four omission keys):
- Command: `bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts -t "data-led PR"` on implementation content `96de88b44e`. Result: 3 pass, 0 fail (positive case plus omission loop over all four inputs). Log: same `check-criteria-green-1` log above.
- Identity forms through the real pre-hook: `bun .../prehook-pr-campaign.ts`. Result: `identity-file-path`, `identity-qualified`, and `identity-bare` each exit 2 naming `Missing required PCC-DLPR-003 input: selected_angle_path`. Log: `check criteria-green-3: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/pr-blueprint-skills/pr-campaign-skill/implementation/check-criteria-green-3-1797150924048-1030153.log`

Criterion 3 (recorded pre-hook run):
- Same command and log as above. Result: `override-research` (route `research-build` on `pr-prompt-intake`) exit 2 naming `angle_options_path`; `default-route` exit 2 naming `ideation_evidence_path`; `non-research-route` carries no PCC-DLPR-003 refusal. `prehook probe: PASS`.

Criterion 4 (recorded offline walk):
- Command: `bun .../walk-pr-campaign.ts` through `akrogon run-check`, same log. Result: all ten phases print (eight on `dev-create-public-relations-campaign` with their routes, two `manual`), `summary phases=10 skillDispatches=8 checkpointStops=7`, every skill record `completion=passed`, `finalState={"phase":"completed","index":10}`. The probe's pass condition was corrected during implement (manual-checkpoint completion is `null` in the driver); see plan `## Implementation notes`.

Verify (committed head):
- `akrogon verify` on `8252d0140d`: `verify cheap: 0 .../implementation/check-cheap-1797151004985-1038428.log`, `verify leaf 8252d0140dc29dec2a29ecf415e0a18f34c891c0: green`. The earlier red verify on `96de88b44e` was `check:test-census` only; the census reason commit cleared it. The census commit touches no proof input (skill routes, validator, blueprint, tests), so the criterion proofs above stand on the final head; the cheap suite re-ran green on `8252d0140d` including typecheck, lint, skills scan (new skill COMPLIANT), and contracts.
- Wall time: each `akrogon verify` run (setup + cheap) took seconds by log timestamps (about 9s); each run-check proof above took seconds. No slow or live runs, no paid calls.

## Known limitations

- Live ChatGPT submission is unproven by design: no live session or browser run is part of this leaf. The offline walk proves dispatch, stops, and closing, not ChatGPT output quality. The reviewing seat reads the procedures for the submit-once wording.
- Without active blueprint context the route resolves null, so criterion 3's override case is claimed only with active context, per the design's stated limit.
- `research/research-build` declares no `outputs_written`; its output path is named in prose from the `selected_angle_path` directory.
- Removing both the owner skill and every phase route would evade enumerated test (c), per the design's stated limit.

Unverified criteria: none. All four criteria have the proof above.
