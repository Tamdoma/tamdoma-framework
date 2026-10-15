# Intake: workers-deploy-run

## Scope
A website blueprint run goes from deployment-prep through bring-up to the client review deploy without a halt, crash or hand edit: prep and bring-up accept the same inputs and registry, bring-up knows the production source is on the remote before any Cloudflare change, and site-client-review can dispatch its review deploy.

Grouping approved by operator 2026-10-10 ("1a").

Fold-in approved by operator 2026-10-15 ("1a | 2a |"): #251, prep accepts a workers.dev-only project with no zone yet, and #254, preview noindex and security headers survive from prep through go-live.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#176
- GitHub: Tamdoma/tamdoma-framework#177
- GitHub: Tamdoma/tamdoma-framework#178
- GitHub: Tamdoma/tamdoma-framework#183
- GitHub: Tamdoma/tamdoma-framework#251
- GitHub: Tamdoma/tamdoma-framework#254
- Operator: 2026-10-10 chart-issues door, "Let's chart out the remaining issues that haven't been charted out yet."
- Operator: 2026-10-15 chart-issues door, "I want to chart all the pulled issues." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#176
# dev-cf-workers-deploy prep rejects subdirectory-relative output_dir that deployment-intake seeds

Source: Tamdoma/tamdoma-framework#176
URL: https://github.com/Tamdoma/tamdoma-framework/issues/176

Unverified intake.

## Observation
`dev-cf-workers-deploy` prep halted with `INVALID_CONFIG: output_dir must resolve inside repo_subdirectory` when the handoff had `output_dir: "dist"` and `repo_subdirectory: "website"`. Prep only accepts `output_dir` relative to the repo root (`"website/dist"`), and then writes `assets.directory: "dist"` relative to the subdirectory. The deployment-intake seed in `.spec/workspaces/website/infrastructure/deploy.yaml` had `output_dir: dist` beside `repo_subdirectory: website`, which is the form prep rejects. The input description ("static-assets directory inside the connected repo clone; prep emits wrangler assets.directory relative to repo_subdirectory") does not say which base is expected, and the quickref example uses `repo_subdirectory: /`, where both readings give the same answer.

## Location
Stopsol, blueprint local-business-website, phase deployment-prep, 2026-10-06. `dev-cf-workers-deploy` `subroutines/prep/emit-deploy-config.md` (`output_dir` input), `kit/quickref.md`, and the deployment-intake seed of deploy.yaml.

## Reproduction
Seed deploy.yaml with `repo_subdirectory: website` and `output_dir: dist`, then run prep with the same values in the handoff. Every time.

## Expected behavior
One documented base for `output_dir`, which intake seeds and prep accepts the same way, or prep accepts the subdirectory-relative form it then writes to wrangler.

## Urgency
Low. One halted prep run per project with a site subdirectory. Workaround: pass `output_dir` relative to the repo root (`website/dist`).

## Source: Tamdoma/tamdoma-framework#177
# Deploy registry missing workers_dev_subdomain passes prep and the checkpoint, then crashes bring-up untyped

Source: Tamdoma/tamdoma-framework#177
URL: https://github.com/Tamdoma/tamdoma-framework/issues/177

Unverified intake.

## Observation
`dev-cf-workers-deploy` bring-up crashed at preflight with an uncaught error: `deploy-accounts.yaml schema validation failed: data/accounts/0 must have required property 'workers_dev_subdomain'`. Three earlier steps used the same registry without complaint: deployment-intake, prep (which wrote `worker.workers_dev_url` into deploy.yaml) and a successful prep run. The first check of the required field happens one phase later, after the operator has already approved the deployment-prep checkpoint. The crash also left no typed `workers-deploy-error.json` evidence. The only error file in the log folder was the stale one from an earlier prep halt, which misleads diagnosis.

## Location
Stopsol, blueprint local-business-website, phase deployment-bringup, 2026-10-06. `.spec/shared/infrastructure/deploy-accounts.yaml` (owned by `dev-cf-workers-setup`), `dev-cf-workers-deploy/scripts/deploy-core.ts` preflight, and the prep handoff `workers_dev_url` input.

## Reproduction
Register an account without `workers_dev_subdomain`, run prep with a `workers_dev_url`, approve the checkpoint, then run bring-up. Every time.

## Expected behavior
Prep validates the registry with the same schema as bring-up, and checks that `workers_dev_url` matches `<worker>.<workers_dev_subdomain>.workers.dev`. Schema failures halt as typed `INVALID_CONFIG` evidence, which replaces any stale error file.

## Urgency
Medium. Costs one failed phase and a manual registry edit after the checkpoint. Workaround: add `workers_dev_subdomain` from `GET /accounts/{id}/workers/subdomain` and rerun bring-up.

## Source: Tamdoma/tamdoma-framework#178
# Static bring-up does not verify the production branch is pushed; fails late at build poll

Source: Tamdoma/tamdoma-framework#178
URL: https://github.com/Tamdoma/tamdoma-framework/issues/178

Unverified intake.

## Observation
Static bring-up assumes the operator already pushed (`builds-wiring.md`: "Do not create the repository or perform the first push"), but preflight never checks this. In Stopsol, origin `main` was 14 commits behind local `main` and had no `website/` directory. Bring-up created the Worker and the Builds triggers, and the run failed only at the first build poll with `BUILD_POLL_FAILED` ("root directory not found" in the Cloudflare build log). The blueprint's step commits are local, so in a blueprint run the remote is always behind unless someone pushes by hand. Nothing in deployment-prep or its checkpoint says a push is required.

## Location
Stopsol, blueprint local-business-website, phase deployment-bringup, 2026-10-06. `dev-cf-workers-deploy` `subroutines/validation/preflight.md` and `subroutines/connectors/builds-wiring.md`, and the static bring-up in `scripts/deploy-core.ts`.

## Reproduction
Run a blueprint through deployment-prep without pushing the step commits, then run bring-up. Every time the remote production branch does not contain `repo_subdirectory`.

## Expected behavior
Preflight checks that the remote production branch contains `repo_subdirectory` at the local HEAD commit and halts with a typed code before any Cloudflare change. Or bring-up pushes the production branch itself, as `review_deploy` and `go_live` already do through the configured `origin`.

## Urgency
Low to medium. One failed build and a half-wired Worker per project. Workaround: `git push origin main` before bring-up.

## Source: Tamdoma/tamdoma-framework#183
# dev-cf-workers-deploy has no route to phases/review-deploy, so site-client-review cannot dispatch its review deploy

Source: Tamdoma/tamdoma-framework#183
URL: https://github.com/Tamdoma/tamdoma-framework/issues/183

Unverified intake.

## Observation
`dev-cf-workers-deploy` declares the subroutine `phases/review-deploy` and the `review_deploy` deploy action, but its `routes:` block has no route that reaches it. Declared routes are `default` (prep, bring-up, go-live), `prep`, `bring-up` and `go-live`. The `local-business-website` blueprint, phase `site-client-review`, says to "dispatch `deployment-bringup` with `deploy_action: review_deploy`". A handoff with `route: review-deploy` is rejected by pretool-skill:

`phase-route-unknown: route review-deploy is not declared in dev-cf-workers-deploy routes (declared: default, prep, bring-up, go-live)`

The phase route `bring-up` would run `phases/bring-up`, not the review deploy.

Local fix applied in Stopsol: added `review-deploy: [phases/review-deploy]` to the routes block of `.claude/skills/dev-cf-workers-deploy/SKILL.md`.

## Location
Stopsol consumer repo, blueprint `local-business-website`, phase `site-client-review` (index 44), first pass, 2026-10-06. Skill `.claude/skills/dev-cf-workers-deploy/SKILL.md` routes block.

## Reproduction
1. Reach phase `site-client-review`.
2. Write a handoff for skill `dev-cf-workers-deploy`, phase `deployment-bringup`, `inputs.deploy_action: review_deploy`, `route: review-deploy`.
3. Invoke the skill. pretool-skill blocks with `phase-route-unknown`. Every time.

## Expected behavior
The blueprint's review deploy dispatch resolves to `phases/review-deploy` through a declared route.

## Urgency
Blocks the first pass and every fix-loop round of `site-client-review`. Workaround: add the route locally as above.

## Source: Tamdoma/tamdoma-framework#251
# dev-cf-workers-deploy requires a string zone_id, so a workers.dev-only prep cannot represent "no zone yet"

Source: Tamdoma/tamdoma-framework#251
URL: https://github.com/Tamdoma/tamdoma-framework/issues/251

Unverified intake.

## Observation
A workers.dev-only preview deploy has no Cloudflare zone and no custom domain yet. Both are go-live inputs. The deploy contracts still require `zone_id` as a non-null string:

- `scripts/libraries/contracts.ts`: `ProjectDeployConfig.worker.zone_id: string` and `PrepHandoff.inputs.zone_id: string`
- `data/project-deploy.schema.json`: `"zone_id": { "type": "string" }`, listed in `required`
- `data/deploy-handoff.schema.json`: `"zone_id": { "type": "string" }`
- `scripts/deploy-core.ts` `projectConfigFromPrep` copies `handoff.inputs.zone_id` straight into the persisted project config

Callers therefore pass a placeholder (an `UNSET_...` sentinel or empty string) that gets persisted as if it were a real zone id. A consumer patched it locally: `zone_id: string | null` in the types and `["string", "null"]` in both schemas, with prep normalizing undefined, null, empty and `UNSET_*` values to `null`.

Still present in release 54fb57865e2dd475e487320456f73af47f2a7e2b.

## Location
`.claude/skills/dev-cf-workers-deploy/` prep step: `scripts/libraries/contracts.ts`, `scripts/deploy-core.ts`, `data/project-deploy.schema.json`, `data/deploy-handoff.schema.json`.

## Reproduction
Run dev-cf-workers-deploy prep for a site that deploys to workers.dev first, with no zone or custom domain yet. Prep needs a `zone_id` string, so a fake value is supplied and written to the project deploy config.

## Expected behavior
Prep accepts and persists "no zone yet" (for example `null`). Go-live is the step that requires a real zone id.

## Urgency
Every workers.dev-first deploy has this problem. A placeholder zone id in the persisted config can reach go-live DNS calls. Workaround: patch the contracts locally, which then shows up as a local edit on each framework update.

## Source: Tamdoma/tamdoma-framework#254
# dev-cf-workers-deploy prep drops preview noindex and security headers, and write-policy.ts leaves _headers no slot for them

Source: Tamdoma/tamdoma-framework#254
URL: https://github.com/Tamdoma/tamdoma-framework/issues/254

Unverified intake.

## Observation
The project's `src/worker.ts`, deployed with `run_worker_first`, set:
- `X-Robots-Tag: noindex` on every host except the canonical one.
- `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `X-Frame-Options`.

`prep/emit-deploy-config` rewrote `website/wrangler.jsonc` to an assets-only config with no `main`. Review and go-live re-render the same file. Pushing it as emitted would serve 14 indexable pages on the workers.dev and staging hosts.

`public/_headers` could carry these headers, because Cloudflare supports host-scoped rules such as `https://<worker>.<sub>.workers.dev/*` with `X-Robots-Tag: noindex`. But `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts` overwrites the whole file with only the `/*` CSP block.

Two more problems from the same prep run:
- With `repo_subdirectory` set, `output_dir` must be repo-relative (`website/dist`). The blueprint intake seed and the input description suggest `dist`, so the first run halted with `INVALID_CONFIG`.
- The kit's YAML writer strips the operator comments from `deploy.yaml`.

## Location
- Skill: dev-cf-workers-deploy, `prep/emit-deploy-config`.
- Script: `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts`.
- Project: archival-aesthetics, observed 2026-10-14.
- Log: `.spec/workspaces/website/logs/development/dev-cf-workers-deploy/2026-10-14-archival-aesthetics-deployment-prep.md`

## Reproduction
1. Use a project whose Worker sets preview noindex and security headers.
2. Run deployment-prep.
3. Inspect the emitted `wrangler.jsonc`, then run `write-policy.ts` and inspect `public/_headers`.

## Expected behavior
The deploy kit carries preview noindex for non-canonical hosts, and `write-policy.ts` keeps or emits non-CSP header rules.

## Urgency
Without a workaround, preview hosts are indexable after bring-up, and the security headers are gone.

Workaround: `website/headers-host-rules.txt` is appended to `public/_headers` after every `write-policy.ts` run.

## Source: operator 2026-10-10
1a | 2a | 3b | 4a - seed it in blepsis and move the issue there. | My comments, you need to take the systems thinking approach to all of these problems. We want to fix these issues from a systemic level, even if it reuires a deeper die or dive or a bigger rewrite to make sure that everything works. Look at the stock and flow analysis of every problem and see whether the reinforcing loops are reinforcing bad behavior if we continue like this with the current system, or if the balancing loops are balancing from for wrong targets and are not optimizing the system. Consult with slot B and C both are active in this herdr tab.

## Source: operator 2026-10-15
I want to chart all the pulled issues. Consolidate them and use slot B and C, they're already active agents, codex and anti-gravity. Find the simplest, easiest solution to implement that don't harm the system, that make it more efficient and faster.

Grouping answer: "1a | 2a |" (eight new charts with #257 in its own chart, four fold-ins into open charts, #244 closed as already delivered).

## Agent findings
Opening map by A, B and C at abf845de2, 2026-10-10: [map-merged](slots/map-merged.md), [map-A](slots/map-A.md), [map-B](slots/map-B.md), [map-C](slots/map-C.md), rebuttals [B](slots/map-rebuttal-B.md) and [C](slots/map-rebuttal-C.md) (C arrived late, read 2026-10-10 after the systems round).
Systems pass A, B, C 2026-10-10: [merged](../shared-contracts/slots/systems-merged.md), rebuttals [B](../shared-contracts/slots/systems-rebuttal-B.md) and [C](../shared-contracts/slots/systems-rebuttal-C.md). Cross-chart decision: [systemic structure](../shared-contracts/forks/systemic-structure.md).

Opening map by A, B and C at 176e96f2d, 2026-10-15, covering seeds #232 to #259: [map-merged](../walk-resume/slots/map-merged.md), [map-A](../walk-resume/slots/map-A.md), [map-B](../walk-resume/slots/map-B.md), [map-C](../walk-resume/slots/map-C.md), rebuttals [B](../walk-resume/slots/map-rebuttal-B.md) and [C](../walk-resume/slots/map-rebuttal-C.md).
- #251 (A,B,C): `contracts.ts:101,269`, `project-deploy.schema.json` and `deploy-handoff.schema.json` require a string zone_id, and `deploy-core.ts:401` copies it at prep, though only runGoLive reads it (`:3080`) (B,C). Direction agreed: zone_id nullable at prep, required before the first DNS change, no sentinel strings (B,C). Existing bad persisted values may need a narrow migration (B).
- #254 (A,B,C): `csp/scripts/write-policy.ts:380` overwrites `_headers` with a CSP-only block, and the static wrangler config is assets-only (`deploy-core.ts:626-639`), so the custom Worker's noindex and security headers are lost (B,C). loadAnalyticsHeaders (`deploy-core.ts:1222-1235`) is dead code (C). Part C (output_dir) is already off route here (B,C).
- Cloudflare applies `_headers` to asset responses, not Worker-generated ones (B, https://developers.cloudflare.com/workers/static-assets/headers/, checked 2026-10-15).
