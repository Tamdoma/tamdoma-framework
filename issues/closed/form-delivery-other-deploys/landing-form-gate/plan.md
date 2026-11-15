# Plan: landing-form-gate

## Decisions

- **D1**: Delete `workspaceIsWebsite` from `deploy-core.ts`; the gate runs on every non-dry-run static deploy through `runBringUp`, `runReviewDeploy` and confirmed `runGoLive` (design Q1=1a).
- **D2**: Add `development-build-verify` after `development-forms-declaration` in `advertising-landing-page` with the same skill, scope, route and three inputs as the website blueprints (design Q2=2a).
- **D3**: Keep the merged contract — the gate stays before any external mutation and nothing is reordered (design Q3=3a).
- **D4**: Next free `PCC-LAND-` id for the new contract row is `PCC-LAND-034` (used ids run -001..-033 plus 928-931).
- **D5**: Deployed output folder = `dist/`, confirmed: the one landing consumer (`Buffalo Exterminators/.spec/workspaces/landing-pages/infrastructure/deploy.yaml`) has `output_dir: landing-pages/dist` + `repo_subdirectory: landing-pages`, so `assetsDirectoryFor` yields `dist`, the same root `build-verify` writes (design's open-for-plan question, resolved).
- **D6**: `contracts:verify` runs during implementation as the consistency check for the contract rows; it is not a criterion proof (design).

Recorded limit (design correction 1, D G1): on a project whose `_headers` carries grants only an embed note supplies, `build-verify`'s restore keeps the previous header and drops the new form's grants; the deploy halt then names the blocked directive and URL and the remedy is the hand grant in `public/_headers`. This leaf adds no mechanism.

## Read-first paths

- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — the three gate call sites (`runReviewDeploy` ~2713, `runBringUp` ~3239, `runGoLive` ~4001) and `workspaceIsWebsite` (~448).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — `describe("form delivery gate")`, the landing fixture pattern (`cp` of the config into `.spec/workspaces/landing-pages/infrastructure/deploy.yaml`).
- `.claude/skills/dev-cf-workers-deploy/SKILL.md` (~line 290), `subroutines/phases/bring-up.md` (~35), `subroutines/phases/review-deploy.md` (~34), `subroutines/phases/go-live.md` (~44).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — frontmatter `phases:` (~181), Phase Index (~414), Phase Contracts (~1449).
- `.claude/workspaces/website/blueprints/local-business-website.md` — the `development-build-verify` entry to copy (~207) and the `local-business-forms-build-verify-handoff`/`local-business-page-render-handoff` rows as the row model.
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md` — inputs manifest (`forms_path`, `analytics_config_path`, `font_delivery_path`; compile runs only when `csp-policy.json` exists and `forms_path` is bound).
- `.claude/hooks/tests/validate-handoff-schema.test.ts` — "every non-manual shipped phase has a complete canonical handoff encoding" sweep.
- `learnings/LESSONS.md` — no lesson names this leaf's mechanism.

## Needed interfaces

- `runBringUp(handoffPath, deps)`, `runReviewDeploy(handoffPath, dependencies)`, `runGoLive(handoffPath, readiness, dependencies)` — `verifyFormDelivery` seam already exists.
- `runFormDeliveryGate` and halt codes `FORM_DELIVERY_DIST_MISSING`, `FORM_DELIVERY_FAILED` — unchanged.
- `parseBlueprintPhases` (`.claude/hooks/infrastructure/phase-actor.ts`) — used by the new phase-order test.

## Units and waves

| Unit | Owned paths | Lands after | Wave |
|---|---|---|---|
| U1 gate extension | `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` | — | 1 |
| U2 skill text | `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/phases/bring-up.md`, `subroutines/phases/review-deploy.md`, `subroutines/phases/go-live.md` | — | 1 |
| U3 blueprint phase | `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` | — | 1 |

Disjoint files, no shared test resource, no ordering dependency: one wave of three. Tests were committed on this branch at plan time (commit `346e701ee`); the three landing halt tests and case (g) turn green only after U1/U3 land.

### U1 detail

- Delete `workspaceIsWebsite` (lines ~448–449).
- `runReviewDeploy` line ~2713: condition becomes `!dryRun && (config.worker.runtime ?? "static") === "static"`.
- `runBringUp` line ~3239: condition becomes `!dryRun` (still after the join and emdash returns).
- `runGoLive` line ~4001: condition becomes `runtime === "static"` (still after the unconfirmed/dry-run return, after the DNS preview, before kit assertions and review-off).

### U2 detail

- `SKILL.md` ~290: replace the website-workspace scoping with the static non-dry-run condition (dry runs and non-static runtimes skip).
- `bring-up.md` ~35, `review-deploy.md` ~34, `go-live.md` ~44: same replacement; each sentence keeps its ordering claim (before Wrangler/remote, after config read before remote resolution and writes, after the unconfirmed/dry-run return before review-off and DNS mutation).

### U3 detail

- `phases:` list: insert the `development-build-verify` entry copied from `local-business-website.md` between `development-forms-declaration` and `development-render-verify`.
- Phase Index: insert `| \`development-build-verify\` | dev-build-astro | build-verify | No | No |` between the forms-declaration and render-verify rows.
- Phase Contracts (present at this base): add `landing-forms-build-verify-handoff` (`development-forms-declaration` → `development-build-verify`, handoff-schema, hook, validate-handoff-schema, `PCC-LAND-034`) and re-point `landing-page-render-handoff` produced_by to `development-build-verify`, matching `c2f542bcb8`'s change to `local-business-website.md`.

## Done-criteria proofs

| # | Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|---|
| 1 | Landing `bring_up`/`review_deploy`/confirmed `go_live` run the gate; failing report halts `FORM_DELIVERY_FAILED` before wrangler/remote/config-write (bring_up, review) and before review-off/DNS change after the DNS preview (go_live) | `verifyFormDelivery` seam spy records `verify` invocation; `calls`, `events`, `spawnedCmds`, `deletedIds` prove nothing mutated first; `dnsPreview` call before `verify` proves the preview-first ordering | `akrogon run-check --name gate -- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery gate"` | minutes | any deploy-core.ts or gate test change |
| 2 | Dry-run, unconfirmed go_live and EmDash deploys never run the check in any workspace | spy `calls` stays `[]` on website and landing dry/unconfirmed paths; emdash paths stay skipped | same `-t "form delivery gate"` run (covers `never invokes` and `emdash` cases) | minutes | same |
| 3 | No workspace condition on the form check; no skill text limits it to the website workspace | `deploy-core.ts` contains no `workspace` string; the four doc files contain no `website workspace` | `akrogon run-check --name c3 -- sh -c 'if grep -rn "workspace" .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts; then exit 1; fi; if grep -n "website workspace" .claude/skills/dev-cf-workers-deploy/SKILL.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/bring-up.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/review-deploy.md .claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md; then exit 1; fi'` | seconds | same |
| 4 | Landing blueprint dispatches `development-build-verify` after `development-forms-declaration` and before `development-render-verify` with the website inputs; handoff-schema admits it; list, Phase Index and contract rows agree | `parseBlueprintPhases` order and entry fields; Phase Index row and both contract rows present; shipped-blueprint dispatch sweep green | `akrogon run-check --name phase-split -- bun test ./.claude/hooks/tests/blueprint-phase-split.test.ts` and `akrogon run-check --name handoff-schema -- bun test ./.claude/hooks/tests/validate-handoff-schema.test.ts` | seconds / minutes | blueprint or phase-actor change |

Whole-describe `-t "form delivery gate"` is the criterion-1/2 proof: every case in the describe is this gate's boundary. `contracts:verify` (via `cheap`) is the implementation-time consistency check.

## Condition cases traced and shown red

D1 (gate reachable on landing): the three halt cases are red pre-change — `check plan-criteria-red` log `check-plan-criteria-red-1794604431320-582229.log` (3 fail: "Expected promise that rejects / Received promise that resolved"). Whole-gate baseline `check-plan-gate-baseline-1794604645570-683932.log`: 22 pass, only those 3 fail.

C1 ordering conditions (temp edits, each discarded after its run):

- `runBringUp` gate moved after `assertWranglerVersion`, unconditional `!dryRun`: `check-plan-bringup-order2-1794604472936-597474.log` — `spawnedCmds` contains `.../node_modules/.bin/wrangler` in both the website and landing FAILED cases.
- `runReviewDeploy` gate moved after remote resolution: `check-plan-review-order-1794604522946-623731.log` — `events` is `["remote"]` in both website and landing cases.
- `runGoLive` gate moved after the DNS deletion loop: `check-plan-golive-order-1794604592965-668228.log` — `deletedIds` is `["stale-a"]` in both website and landing cases (stale A record added to both fixtures so `deletedIds` observes mutation).

C2 avoidance conditions (temp edits, each discarded):

- `runBringUp` gate unconditional (no `!dryRun`): `check-plan-bringup-dry-1794604484341-601088.log` — `FORM_DELIVERY_DIST_MISSING` in both website and landing `bring_up` dry tests.
- `runReviewDeploy` gate unconditional: `check-plan-review-dry-1794604494841-606336.log` — `calls: ["verify"]` in both website and landing review dry tests.
- `runGoLive` gate moved before the `!confirmed || dryRun` return (all runtimes): `check-plan-golive-skip-1794604614703-671802.log` — `FORM_DELIVERY_DIST_MISSING` in website and landing go_live dry and unconfirmed tests.
- `runReviewDeploy` static operand dropped: `check-plan-review-emdash-1794604508747-613096.log` — `calls: ["verify"]` in the emdash review test.
- `runGoLive` static operand dropped: `check-plan-golive-emdash-1794604633498-674208.log` — `calls: ["verify"]` in the emdash go_live test.
- `runBringUp` EmDash exclusion: the emdash branch returns before the gate line by structure; the shared code path means the condition cannot be workspace-selective — traced reason, no separate case needed.

C3: `check-plan-c3-red-1794604437368-584362.log` — grep lists the 4 current `workspaceIsWebsite` sites (exit 1).

C4: `check-plan-blueprint-red-1794604434785-583870.log` — case (g) red: "development-build-verify must exist between forms-declaration and render-verify". The handoff-schema sweep already walks every shipped phase, so U3's phase gets dispatch-admission coverage from the existing test once it exists (no new machinery needed).

## Affected docs

- `.claude/skills/dev-cf-workers-deploy/SKILL.md`, `subroutines/phases/bring-up.md`, `subroutines/phases/review-deploy.md`, `subroutines/phases/go-live.md` — one line each (the four "website workspace" sentences).
- `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — phase entry, Phase Index row, two contract rows.
- No agent doc is affected.

## Notes for review

- The deploy-side red-check judgment rule is unused: every failing run above is an intended or temp-edit red recorded beside its condition.
- No grants, env vars, or paid operations are in scope (readiness `grants: []`, `env_names: []`); no count lines needed.
- `phase-contract-tables` leaf may delete the landing Phase Contracts table first; if it is gone at rebase base, U3 adds no contract rows and case (g)'s contract-row assertions are adapted to check `phases:` and Phase Index only — record the adaptation in `implementation/report.md`.
