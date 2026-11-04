# Intake: satellite-walk-unblock

## Scope

Fifteen framework reports from consumer satellite-network-v2 and ecommerce-website walks, consolidated into one chart. Proposed grouping is in CHART.md and forks/scope-split.md.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#506
- GitHub: Tamdoma/tamdoma-framework#507
- GitHub: Tamdoma/tamdoma-framework#508
- GitHub: Tamdoma/tamdoma-framework#509
- GitHub: Tamdoma/tamdoma-framework#510
- GitHub: Tamdoma/tamdoma-framework#511
- GitHub: Tamdoma/tamdoma-framework#512
- GitHub: Tamdoma/tamdoma-framework#513
- GitHub: Tamdoma/tamdoma-framework#514
- GitHub: Tamdoma/tamdoma-framework#515
- GitHub: Tamdoma/tamdoma-framework#516
- GitHub: Tamdoma/tamdoma-framework#517
- GitHub: Tamdoma/tamdoma-framework#518
- GitHub: Tamdoma/tamdoma-framework#519
- GitHub: Tamdoma/tamdoma-framework#520
- Operator: door pane wA:pMT, 2026-11-01T06:08:42Z (autopilot switch-on)

## Source: Tamdoma/tamdoma-framework#506

# dev-cf-domain-purchase parseAvailabilityResult returns [] for every live registrar domain-check reply, so the renderer purchase lane sees every approved domain as unavailable

Source: Tamdoma/tamdoma-framework#506
URL: https://github.com/Tamdoma/tamdoma-framework/issues/506

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

`parseAvailabilityResult` (`.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts:243`) returned `[]` for all 5 live Cloudflare `POST /accounts/{id}/registrar/domain-check` replies observed on 2026-10-29 and 2026-10-30 (5 hosting accounts, network `sbb-scarsdale-ny-2026-q4`). The live reply carries the domains under `result.domains[]` with string prices:

```json
{"result":{"domains":[{"name":"westchesterglowguide.com","registrable":true,"tier":"standard","pricing":{"currency":"USD","registration_cost":"10.46","renewal_cost":"10.46"}}]}}
```

The function reads `result` as an array and accepts only numeric `registration_cost` / `renewal_cost`. The dry-run purchase logs record `library_parseAvailabilityResult_count: 0` beside the raw reply above.

## Location

`dev-cf-domain-purchase`, renderer contract (ledger 0.4.0): `checkAvailabilityRequest` -> `parseAvailabilityResult` in `libraries/purchase-approval.ts`; consumed by the availability recheck before each registration POST in `phases/per-network`.

## Reproduction

1. Run the `dry-run-availability` route (or the per-network purchase) against any real hosting account with Registrar Read.
2. Compare the raw `domain-check` reply with `parseAvailabilityResult(reply)`.

Seen on 5 of 5 accounts, every call.

## Expected behavior

The parser returns one `AvailabilityResult` per domain in the live reply, with numeric pricing.

## Urgency

Blocks every real purchase on the renderer lane: each approved name reads as unavailable (`PLANNED_DOMAIN_UNAVAILABLE`) and nothing is bought. Workaround used: operator repo patched locally to read `result.domains` and convert string prices with `Number()`, plus the matching fixture and test stub; 32 skill tests and `test/run-fixtures.ts` pass, and the 5 domains were then bought.

## Suspected cause

The parser and its tests were written against an assumed reply shape. The docs fixture `test/fixtures/empirical/docs-fixture-2026-05-09/domain-check.json` (`result: [ … ]`, numeric prices) and the `registrarFetcher` stub in `test/purchase-approval.test.ts` use the same assumed shape, so tests pass while live calls fail.
Whose view: both.
Files read: `libraries/purchase-approval.ts` (parser and `checkAvailabilityRequest`), `test/purchase-approval.test.ts`, the fixture above, `data/empirical-verification-decisions.json` (names that fixture as the empirical source). Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: the Cloudflare API reference for this endpoint; whether the legacy lane (`libraries/legacy-purchase-approval.ts`) has the same parse path.
Related reports: none found (Tamdoma/tamdoma-framework, states all, searches "domain-check pricing" limit 8 and author @me since 2026-10-28 limit 30).

## Source: Tamdoma/tamdoma-framework#507

# dev-cf-domain-purchase registerDomainRequest reads result.status from registration-status, but the live API returns result.state, so successful registrations report "timeout" and failures are never detected

Source: Tamdoma/tamdoma-framework#507
URL: https://github.com/Tamdoma/tamdoma-framework/issues/507

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30, 5 real registrations on network `sbb-scarsdale-ny-2026-q4` (5 hosting accounts) succeeded, but `registerDomainRequest` reported `terminal_status: "timeout"` for each. The live `GET /accounts/{id}/registrar/registrations/{domain}/registration-status` reply carries the outcome as `result.state` (`"succeeded"`, with `completed: true`). The poll loop reads `result.status`, which is absent.

## Location

`.claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts`: `RegistrationStatusPayload` and the poll loop in `registerDomainRequest` (`const terminal = status.value.result?.status;`).

## Reproduction

Register any domain through the renderer purchase lane and inspect `terminal_status`. Seen on 5 of 5 registrations.

## Expected behavior

`succeeded` returns success, and `failed`, `action_required` or `blocked` halts with `CF_REGISTRATION_REJECTED`.

## Urgency

Every successful purchase is recorded as a timeout. A real failed or blocked registration would also poll to `timeout` instead of halting. Workaround used: the purchase worker corrected the 5 purchase logs from the live state, and the operator repo patched the loop locally to read `result.state` and updated the stub; tests pass.

## Suspected cause

The payload type and the test stub (`test/purchase-approval.test.ts` returns `{ result: { status: 'succeeded' } }`) assume a `status` field the live endpoint does not use, so tests pass while live polling never sees a terminal value.
Whose view: both.
Files read: `libraries/purchase-approval.ts` (`registerDomainRequest`, `RegistrationStatusPayload`), `test/purchase-approval.test.ts`. Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: the Cloudflare API reference for this endpoint; the legacy lane `scripts/register-legacy-domain.ts`.
Related reports: none found (Tamdoma/tamdoma-framework, states all, search "registration-status" limit 8 and author @me since 2026-10-28 limit 30).

## Source: Tamdoma/tamdoma-framework#508

# dev-cf-domain-purchase has no checked-in entry point for the renderer (ledger 0.4.0) purchase lane, so the worker hand-wrote a scratch driver to buy real domains

Source: Tamdoma/tamdoma-framework#508
URL: https://github.com/Tamdoma/tamdoma-framework/issues/508

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30 the forked `dev-cf-domain-purchase` worker for `satellite-network-v2` phase `per-site-domain-purchase` (network `sbb-scarsdale-ny-2026-q4`, route `default` -> `phases/per-network`) bought 5 real domains by writing a temporary driver in its scratchpad that imports and calls `runRendererPurchase` from `libraries/purchase-approval.ts`. Its report: "There is no script for the 0.4.0 purchase path." `scripts/` holds only `register-legacy-domain.ts` (the 0.3.0 lane).

## Location

`.claude/skills/dev-cf-domain-purchase/subroutines/phases/per-network.md` (renderer contract steps) and `.claude/skills/dev-cf-domain-purchase/scripts/`.

## Reproduction

Dispatch `dev-cf-domain-purchase` on a 0.4.0 ledger network past the human gate. The route describes library functions but names no command to run. Seen once, on the first real renderer-lane purchase.

## Expected behavior

The renderer purchase lane runs through a checked-in script, as the legacy lane does and as `dev-cf-pages-deploy` does with `scripts/run-network.ts`.

## Urgency

A billable path is re-scripted by each worker, so it is not reproducible or reviewable, and spend caps, locks and recheck order depend on the worker's driver. No workaround beyond reviewing the scratch driver per run.

## Suspected cause

`phases/per-network` documents the renderer lane as library calls (`sitesNeedingPurchase`, `checkPurchaseApproval`, `assertPlannedDomainPurchasable`, `runRendererPurchase`) with no CLI wrapper, while the 0.3.0 lane has `scripts/register-legacy-domain.ts`.
Whose view: both.
Files read: `subroutines/phases/per-network.md`, `subroutines/connectors/cf-registrar-register.md`, the `scripts/` listing, `libraries/purchase-approval.ts` (exports). Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: the scratch driver itself (outside the repo); whether a renderer script exists in a newer framework release.
Related reports: none found (Tamdoma/tamdoma-framework, states all, search "runRendererPurchase" limit 8 and author @me since 2026-10-28 limit 30).

## Source: Tamdoma/tamdoma-framework#509

# satellite-network-v2 network-deploy cannot be dispatched: dev-cf-pages-deploy subroutine frontmatter allows deploy_mode [satellite, pitch], so pretool-skill blocks deploy_mode satellite-network

Source: Tamdoma/tamdoma-framework#509
URL: https://github.com/Tamdoma/tamdoma-framework/issues/509

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30, after `per-site-domain-purchase` completed on `sbb-scarsdale-ny-2026-q4`, every `network-deploy` handoff to `dev-cf-pages-deploy` with `inputs.deploy_mode: satellite-network` was blocked by pretool-skill:

```
[tamdoma][BLOCK][handoff-schema-invalid] Handoff validation failed:
  - Invalid value for input deploy_mode: expected one of [satellite, pitch], got satellite-network
```

The blueprint phase declares `deploy_mode: satellite-network`. `SKILL.md` declares `deploy_mode` values `[satellite, pitch, satellite-network]` with a `satellite-network` variant and `scripts/run-network.ts`. The subroutine frontmatter in `subroutines/phases/per-site.md`, `phases/per-pitch.md`, `validation/liveness.md` and `validation/pitch-preflight.md` still declares `deploy_mode` values `[satellite, pitch]`.

## Location

`.claude/skills/dev-cf-pages-deploy/subroutines/{phases/per-site.md,phases/per-pitch.md,validation/liveness.md,validation/pitch-preflight.md}`, validated by `.claude/hooks/validation/validate-handoff-schema.ts` (`validateEnumInput`). Blueprint: `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, phase `network-deploy`.

## Reproduction

1. Reach `network-deploy` on any satellite-network-v2 network.
2. Dispatch `dev-cf-pages-deploy` with the blueprint's `deploy_mode: satellite-network` and the variant's inputs.

Blocked on every attempt.

## Expected behavior

The `satellite-network` handoff validates and the skill runs `scripts/run-network.ts`.

## Urgency

The final blueprint phase cannot run, so no satellite network can be deployed through the workflow. No sanctioned workaround: editing the subroutine frontmatter locally was refused by the operator's permission settings as self-modification.

## Suspected cause

The `satellite-network` lane was added to `SKILL.md` and `run-network.ts` without updating the subroutine input frontmatter that the handoff validator reads for the resolved route. Contributing: `routes.default` maps only to `phases/per-site`, while `run-network.ts` halts with stage `phases/per-network`, which has no subroutine file.
Whose view: both.
Files read: `dev-cf-pages-deploy/SKILL.md` (inputs, routes, line 181 `run-network.ts`), the 4 subroutine files above, `scripts/run-network.ts` (`parseNetworkHandoff`), `validate-handoff-schema.ts` (`validateEnumInput`). Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: how the validator merges SKILL.md and subroutine input declarations.
Related reports: Tamdoma/tamdoma-framework#185 (closed, a different `dev-cf-pages-deploy` preflight halt on `wrangler whoami --json`). Searched Tamdoma/tamdoma-framework, states all, "deploy_mode satellite-network" limit 8 and author @me since 2026-10-28 limit 30.

## Source: Tamdoma/tamdoma-framework#510

# A network planned before the #462 disjoint-QA rule cannot use the rebalance-dilutors remedy: dilutor-fit --preview halts QA_TOPIC_POOL_TOO_SMALL and no entry phase allows a redraw

Source: Tamdoma/tamdoma-framework#510
URL: https://github.com/Tamdoma/tamdoma-framework/issues/510

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Network `apollo-house-nyc-2026-q4` (framework release 083f4c5a8) has 3 `local_qa` sites: site-8, site-9 and site-10. Its plan was drawn 2026-10-16, before the release that added the cross-site QA exclusion (#462).

1. `bun .claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts apollo-house-nyc-2026-q4` halts `REBALANCE_NO_CANDIDATES: site-4 has no eligible replacement for https://dos.ny.gov/medspas`. 53 dilutor URLs sit on more than 3 sites.
2. The runbook's remedy is to widen fit by rerunning arch-discover-providers `finalize/dilutor-fit`. That step stops at once: `bun scripts/dilutor-fit.ts --preview` halts `DILUTOR_FIT_PREVIEW_FAILED: site-9: QA_TOPIC_POOL_TOO_SMALL; site-10: blocked`.
3. `dilutor-fit.ts --check` prints `STALE pages`.
4. The recorded sitemaps share 5 `topic_cluster` slugs and 32 `question_detail` slugs across sites 8-10. `qa-topics.json` holds 6 topics.

The network still carries the shared-QA-page fingerprint that #462 describes, and the dilutor overlap that #502 describes. Neither can be repaired.

## Location

- `.claude/workspaces/seo/satellite-network/runbook.md:49`: the rebalance_dilutors remedy.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts:119`: the halt.
- `.claude/skills/arch-discover-providers/scripts/dilutor-fit.ts`: `--preview` and `--check`.
- `.claude/skills/_shared/scripts/site-draws.ts`, about lines 800-835: previewSiteDraws builds the `excluded_qa` exclusion sets.
- `.claude/skills/arch-differentiate-satellite-anatomy/scripts/generate-sitemap.ts:550,583`: qaTopics filter and assertPoolSize.
- `.claude/workspaces/seo/blueprints/satellite-network-v2.md:10`: entry_phases.

## Reproduction

1. Plan a network with two or more `local_qa` sites under a release before #462, so that the sites share QA topics.
2. Update to release 083f4c5a8.
3. Run `rebalance-dilutors.ts`. It hits REBALANCE_NO_CANDIDATES.
4. Run `dilutor-fit.ts --preview`. It halts as described in the Observation. This happens on every run.

## Expected behavior

An existing network has a supported way to reach a disjoint QA plan, or the fit preview can judge the recorded plan. Either way, the #502 rebalance remedy becomes usable.

## Urgency

Every network planned before #462 that has more than one `local_qa` site is affected:

- It keeps the sibling sites' shared QA page titles, URLs and H1s.
- It cannot rebalance dilutors.

No workaround exists inside the lane. Satellite titles cannot be hand-edited, and there is no entry phase before content-review.

## Suspected cause

Agent view.

- previewSiteDraws (site-draws.ts) redraws every site from the pools, and it now adds each drawn site's question_detail, topic_cluster and geo_cluster slugs to `excluded_qa` for later sites.
- It keeps only the recorded contact slug from the existing sitemap. It does not reuse the recorded QA pages.
- A network whose recorded plan shares QA pages therefore cannot redraw. Site-9 runs out of topics after site-8 takes 5 of 6.
- dilutor-fit binds eligibility to the drawn pages, so it is also STALE.
- The blueprint's entry_phases stop at content-review, so network-research cannot be re-entered to grow the QA pools, and network-plan cannot be re-entered to redraw.
- The two together leave no path between the rebalance halt and its documented remedy.

Files read:
- `rebalance-dilutors.ts`: header and halt.
- runbook.md line 49.
- arch-discover-providers `SKILL.md`: routes and preflight.
- `subroutines/finalize/dilutor-fit.md`.
- `dilutor-fit.ts`: imports.
- `site-draws.ts`, about lines 740-870.
- `generate-sitemap.ts`, about lines 538-590.
- blueprint `satellite-network-v2.md`: entry and rework sections.

Not inspected:
- Whether update-cycle mode (`updateMode`) in previewSiteDraws would keep recorded pages if a cycle were open.
- Whether network-verify itself refuses the STALE eligibility.

Related reports:
- Tamdoma/tamdoma-framework#462 (closed): introduced the disjoint QA draw that the recorded plan now fails.
- Tamdoma/tamdoma-framework#502 (closed): delivered rebalance-dilutors, whose remedy is blocked here.
- Tamdoma/tamdoma-framework#362 and #402 (closed): earlier dilutor swap and fit staleness, different mechanisms.

Searched in Tamdoma/tamdoma-framework, all states: "dilutor-fit preview" (limit 8), "entry_phases network-plan" (limit 8), "rebalance-dilutors" (limit 8), and the filing account's reports since 2026-10-28 (limit 30). None covers this.

## Source: Tamdoma/tamdoma-framework#511

# dev-cf-pages-deploy run-network.ts writes outputs.log_path as plain "DONE" text without log-facts frontmatter, so every network-deploy dispatch closes blocked LOG_FACTS_UNRESOLVED

Source: Tamdoma/tamdoma-framework#511
URL: https://github.com/Tamdoma/tamdoma-framework/issues/511

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30, `satellite-network-v2` `network-deploy` r1 on `sbb-scarsdale-ny-2026-q4` put all 5 sites live (ledger `live`, liveness 200 on each custom domain), but the dispatch closed `completion_outcome: blocked` with:

```
log-facts unresolved: log is in neither the facts format nor the old Coverage-line format; add frontmatter facts (coverage, units, inventory, local_plans) per the log-facts contract.
```

The file at `outputs.log_path` held only the runner's plain output:

```
DONE
site-1: already_deployed
...
STATUS: <network_root>/STATUS.html
```

The phase stayed at `network-deploy`. `recheck-completion.ts --step network-deploy` then reported `unresolved: background shell <id> still running` for a shell that had already exited, so the phase could not be replayed closed either.

## Location

`.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts` lines 250-259 (`writeFile(handoff.outputs.log_path, \`DONE\n…\`)` and the `FAILED` branch); `SKILL.md` line 181 runs this script with the handoff path; contract `.claude/skills/_shared/log-facts-contract.md`.

## Reproduction

Dispatch `dev-cf-pages-deploy` with `deploy_mode: satellite-network` through `network-deploy` and let the worker run the documented command. Seen on the first real network deploy.

## Expected behavior

The log at `outputs.log_path` carries log-facts frontmatter so posttool-skill records the completion and the phase advances.

## Urgency

The final blueprint phase cannot close after a successful deploy, and the satellite-network-v2 walk never completes. Workaround in progress: a second dispatch that reruns the idempotent runner in the foreground and has the worker rewrite the log with frontmatter.

## Suspected cause

`run-network.ts` owns the write to `outputs.log_path` and emits a plain status text, which the log-facts contract rejects. Contributing: the stale shell condition in `recheck-completion` (the stop recorded while the worker's first run was still in the background keeps the shell "running") removes the replay path.
Whose view: both (the deploy worker flagged the format in its report before the block).
Files read: `scripts/run-network.ts`, `SKILL.md` (inputs, routes, run command), `_shared/log-facts-contract.md`, `hooks/infrastructure/hook-state-tracking.ts` (`evaluateAgentStopBefore` shell-running condition). Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: whether `run-per-site.ts` / `run-per-pitch.ts` write the same plain log.
Related reports: Tamdoma/tamdoma-framework#509 (same phase, earlier dispatch block on deploy_mode); #303 (closed, recheck-completion refusing records whose worker ran a background Bash). Searched Tamdoma/tamdoma-framework, states all, "run-network log" limit 8 and author @me since 2026-10-28 limit 30.

## Source: Tamdoma/tamdoma-framework#512

# Satellite network shipped live with every site brand name unrelated to its purchased domain: after #280 the override is optional and no phase checks name against domain

Source: Tamdoma/tamdoma-framework#512
URL: https://github.com/Tamdoma/tamdoma-framework/issues/512

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

`satellite-network-v2` on `sbb-scarsdale-ny-2026-q4` ran end to end (network-plan 2026-10-19/20, after the #280 fix merged on 2026-10-17) and deployed 5 live sites on 2026-10-30. Every site's visible brand name is unrelated to the domain it was bought and deployed on:

| Site | persona business_name | domain |
|---|---|---|
| site-1 | Practical Press Injectables Notes | scarsdaleskinjournal.com |
| site-2 | Ledger Horizon Observer | westchesterglowguide.com |
| site-3 | Bronxville Ny Glow Journal | bronxvillebeautynotes.com |
| site-4 | Hartsdale Ny Wrinkle Journal | westchestermedspacompare.com |
| site-5 | Atelier Compass Ledger | eastchestertreatmentreviews.com |

`business_name_override` was null on all 5 config sites. The name reaches 16-20 built files per site (header, logo wordmark, footer, titles, JSON-LD, about page). No phase between network-plan and network-deploy (homepage design, build, rendered review, review verify, human gate, domain purchase, deploy) flagged the mismatch. The operator noticed it on the live sites.

## Location

`arch-define-entity/scripts/generate-persona.ts` (`renderNameCandidate`: name drawn from descriptor/stem/topic/geo/suffix pools), `arch-plan-satellite-network/scripts/network-plan.ts` (`domain_name` used only as `siteBaseUrl`; `business_name_override` forwarded per #280), config `sites[].domain.preferred_name` and `sites[].business_name_override`.

## Reproduction

1. Write a network config with `domain.preferred_name` set and `business_name_override` omitted (the default).
2. Run the blueprint through network-plan.
3. Compare `site-N/01-persona/persona.json` `business_name` with the domain.

Every site in this network; expected on every network that omits the override.

## Expected behavior

Not provided.

## Urgency

High once domains are bought: renaming live sites needs an update cycle across persona, copy, logos, favicons, build, review and redeploy, and the purchased domains cannot change for free. Workaround: set `business_name_override` per site before network-plan (operators must know to).

## Suspected cause

#280 identified the two unconnected sources. Its fix (b8d61283a, "forward site business_name_override to persona", 4 lines in network-plan.ts) makes a manual override possible but keeps the random draw as the default, adds no derivation from the domain, and adds no check at any later gate. Contributing: the human gate and rendered review never surface name and domain side by side as a pass/fail item.
Whose view: both.
Files read: `generate-persona.ts` (`renderNameCandidate`, `loadNamePoolData`), `network-plan.ts` (`effectiveSite`, `domain_name`, override handling), `_shared/scripts/site-draws.ts` (override and kept-name paths), the network config and persona files. Copies read are the operator repo's vendored framework snapshot, not the destination source.
Not inspected: whether a newer release adds a name/domain check; the human-gate STATUS page content.
Related reports: Tamdoma/tamdoma-framework#280 (closed completed 2026-10-18, same two-source defect; its fix was delivered and the defect recurs by default). Searched Tamdoma/tamdoma-framework, states all, "business_name domain", "persona name domain", "preferred_name" limit 8 each and author @me since 2026-10-29 limit 20.

## Source: Tamdoma/tamdoma-framework#513

# Three forked review children that stop together lose their SubagentStop record to the hook-state lock timeout, and recheck-completion then rejects their transcripts as not terminal, so network-rendered-review cannot close

Source: Tamdoma/tamdoma-framework#513
URL: https://github.com/Tamdoma/tamdoma-framework/issues/513

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In network `sun-aesthetic-2026-q4`, rendered-review round r11 ran two batches:
- `seo/satellite-network/sun-aesthetic-2026-q4/08-review/handoffs/rendered-review-r11-b1.json` on `test-rendered-satellite-batch`, which wrote all 10 `site-N/08-review/site-review.json` and a DONE log.
- `rendered-review-r11-b2.json`, the network-variety unit, which also wrote a DONE log.

The b1 worker spawned three read-only visual-inspection children: `a4c8e9afceb4fd0f4`, `a542fa14963f854b8` and `ad12fa02ed2730810`. Each child called SubagentHandback and got `{"success":true,"message":"Report delivered to your ..."}`, and all three stopped at about the same moment (transcripts last written 2026-10-30 15:17:10–15:17:22). After the handback result, each child transcript ends with hook attachments:
- `hook_cancelled` for `PostToolUse:SubagentHandback` and for `SubagentStop`, or
- `hook_non_blocking_error` for `SubagentStop`, with stderr:
  `[hook-state] Failed to acquire lock within timeout ... error: [hook-state] Strict mutation lock acquisition failed - state not persisted at mutateHookStateStrict (.claude/hooks/infrastructure/hook-state-core.ts:1021:15) at handleSubagentStop (...)`

What follows:
- `bun .claude/workflow/scripts/advance-phase.ts --from network-rendered-review --manifest seo/satellite-network/sun-aesthetic-2026-q4/08-review/review-manifest.yaml` refuses: `manifest coverage incomplete for phase network-rendered-review: missing unit outputs: network-variety, site-1, site-10, site-2, ..., site-9`. `08-review/unit-outcomes.json` has no r11 rows.
- `bun .claude/hooks/scripts/recheck-completion.ts --step network-rendered-review` reports `unresolved: child a4c8e9afceb4fd0f4 transcript does not end on a successful handback, an end_turn reply or a harness-ended reply`, and the same for the other two children.
- Re-dispatching b1 is blocked by pretool-skill `[BLOCK][log-collision] Declared log path already holds a DONE log`.
- `enter-blueprint.ts satellite-network-v2 --at review-prep` refuses: `Unfinished blueprint-mode records remain open: .../rendered-review-r11-b1.json, .../rendered-review-r11-b2.json`.

`.spec/workspaces/seo/orchestrator/.hook-state.json` is about 9.8 MB. Host memory was under pressure from other sessions.

## Location

satellite-network-v2 `network-rendered-review` phase. The `SubagentStop` hook (`handleSubagentStop`), `.claude/hooks/infrastructure/hook-state-core.ts` (lock), and `.claude/hooks/scripts/recheck-completion.ts` (`proveAbsentChildTerminal`).

## Reproduction

1. Dispatch a forked batch whose worker launches several background children that finish at about the same time.
2. The children's SubagentStop hooks contend for the hook-state lock, and at least one times out.
3. Try to close the phase, or run recheck-completion.

Seen once, on all three children of one batch.

## Expected behavior

A child that ended on a successful SubagentHandback result is recognized as terminal, either by its SubagentStop record or by the transcript fallback, so the phase can close without re-running the review.

## Urgency

The network is blocked before network-review-verify and the human gate. The review results are written and valid, but there is no in-workflow route to close the phase or re-run it: the re-dispatch is log-collision blocked, and re-entry is refused on open records. Workaround: none found.

## Suspected cause

- Main condition: `LOCK_TIMEOUT = 5000` at `hook-state-core.ts:704` (`acquireLock` at `:744`). With a ~9.8 MB state file and three SubagentStop hooks at once, the strict mutation in `handleSubagentStop` can miss the lock and throw at `:1021`. The child's terminal lifecycle record is then never persisted.
- Contributing condition: the transcript fallback `proveAbsentChildTerminal` (`recheck-completion.ts:260-294`) calls `inspectWorkerTranscript` and returns "does not end on a successful handback" when `inspection.terminal` is null. These transcripts end with `hook_cancelled` / `hook_non_blocking_error` attachment entries after the successful handback tool_result. The suspicion is that these trailing attachment entries keep the handback from being read as the terminal entry. This was not verified in `inspectWorkerTranscript` itself.
- Whose view: agent.
- Files read:
  - `.claude/hooks/scripts/recheck-completion.ts:1-40` and `:255-296`
  - `.claude/hooks/infrastructure/hook-state-core.ts:704`, `:744-748` and `:1016-1021`
  - the three child transcripts under `~/.claude/projects/<project>/<session>/subagents/agent-<id>.jsonl`
- Not inspected: `inspectWorkerTranscript`'s terminal rule, the `handleSubagentStop` body, and why b2, which has no such children, also stays open. b2 may be held only by the shared phase state.
- Related reports, all closed and with a different mechanism:
  - Tamdoma/tamdoma-framework#466: an autocompact-thrash child never reads terminal.
  - Tamdoma/tamdoma-framework#424: pruned-child replay accepted only a SubagentHandback result.
  - Tamdoma/tamdoma-framework#361: parent stays suspended after the children's lifecycle TTL.
  - Tamdoma/tamdoma-framework#488: SubagentStop 8 s timeout kills gates. That is a different skill, and the report is open.
- Searches run on Tamdoma/tamdoma-framework:
  - all states: "SubagentStop lock", "acquire lock within timeout", "handback terminal transcript" and "recheck-completion unresolved child" (limit 6 each)
  - open: "proveAbsentChildTerminal" and "hook-state lock" (limit 5 each)
  - the filing account's reports since 2026-10-28 (limit 30)

## Source: Tamdoma/tamdoma-framework#514

# network-build cannot close after a successful build: the dispatch record keeps the worker's background shells "running" from its earlier suspended stop, so advance-phase and recheck-completion refuse forever

Source: Tamdoma/tamdoma-framework#514
URL: https://github.com/Tamdoma/tamdoma-framework/issues/514

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

A `dev-render-satellite` network-build dispatch finished successfully, but the `network-build` phase cannot advance.

- Handoff: `.spec/workspaces/seo/orchestrator/handoffs/2026-10-30T10-00-00Z__network-build.json`
- Worker: `a7ef2ed494bc48606`
- Log: `result: DONE`, `coverage: complete`. All 10 sites rendered at renderer 1.13.5 and all audits passed. The SubagentHandback was delivered.

How the worker ran: it launched `run-sites.ts` in a background Bash with a Monitor, then stopped with "The build is still running in the background", which was recorded as a suspended stop. It resumed when the build exited and handed back.

Hook state now shows:
- `agent_lifecycle[<session>:a7ef2ed494bc48606]`: events end with `{"kind":"stop","outcome":"terminal","offer":{"state":"offered"}}` and a `handback`, while `launched_shells` is `["b65qivl3y","bsy1pkh9c"]`.
- `skill_dispatches[...network-build.json].suspended_stop.background_tasks` lists both shells with `status: "running"`, and `suspended_stop.conditions` has `shell-running` for both.

Commands and results:
- `advance-phase.ts --from network-build` → `refused: unfinished dispatch records for phase network-build: ... (worker a7ef2ed494bc48606 still running)`
- `recheck-completion.ts --step network-build --session ... --window ... --opened_at 1793369215372` → `unresolved: background shell b65qivl3y still running; background shell bsy1pkh9c still running`
- `stop-excluded-worker.ts a7ef2ed494bc48606 --force` → exit 3, "still running, issue TaskStop"
- Harness `TaskStop` on the worker id and on both shell ids → `No task found`

No `run-sites` process exists. Earlier network-build dispatches in the same session on 2026-10-29 followed the same suspend/resume pattern (r2, r3) and advanced normally.

## Location

Satellite-network-v2 `network-build` phase close. Files involved: `.claude/hooks/infrastructure/hook-state-tracking.ts` (stop-condition evaluation around lines 1553-1558), `.claude/hooks/scripts/recheck-completion.ts` (suspended replay, `suspended_stop` around lines 224 and 350), `.claude/workflow/scripts/advance-phase.ts`, `.claude/workflow/scripts/stop-excluded-worker.ts`. State file: `.spec/workspaces/seo/orchestrator/.hook-state.json`.

## Reproduction

1. Dispatch a forked skill worker that launches a long command as a background Bash (plus a Monitor) and stops while it runs. The stop is recorded as suspended, with `background_tasks` captured as running.
2. The background command exits, and the worker resumes and hands back DONE.
3. Run `advance-phase --from <phase>` and `recheck-completion` for that dispatch.

Frequency: seen once, on r6. The r2 and r3 builds with the same pattern advanced, so it is not every time.

## Expected behavior

A worker whose final lifecycle stop is terminal, with a delivered handback, and whose background shells have exited completes its dispatch so the phase can advance. At minimum, `recheck-completion` re-judges shell state from current evidence rather than from the suspended snapshot.

## Urgency

This blocks the blueprint at `network-build` with the build already done and recorded in the ledger. None of the supported commands clears it, and the harness has no task left to stop. The only workaround is hand-editing `.hook-state.json`, which the operator has not done.

## Suspected cause

Supported hypothesis, suspected. In `hook-state-tracking.ts` around lines 1553-1558, the `shell-running` condition is computed from `stop.background_tasks`, which is the background-task snapshot captured at the stop being judged. The recheck suspended route (`recheck-completion.ts`, `record.suspended_stop`, and `background_tasks: dispatch.suspended_stop?.background_tasks` at about line 350) re-judges the retained suspended stop with that same frozen snapshot. That snapshot recorded both shells as running at the time of the suspension. No later event updates shell status in the lifecycle entry, which holds only the `launched_shells` ids and no terminal record per shell. So the condition can never clear, even after the worker's terminal stop and handback.

Contributing condition: why the terminal stop at resume did not complete the dispatch directly, as it apparently did for r2 and r3, was not established. One possibility is that the completing stop hook did not run or timed out.

Whose view: agent.

Files read: `.claude/hooks/infrastructure/hook-state-tracking.ts` (lines 1535-1575), `.claude/hooks/scripts/recheck-completion.ts` (header, lines 150-230 and 340-400), `.claude/workflow/scripts/stop-excluded-worker.ts` (header), `.claude/workflow/scripts/advance-phase.ts` (lines 400-470), plus the consumer `.hook-state.json` entries named above. These are the consumer's installed framework snapshot (release 083f4c5a), not the destination source.

Not inspected: the SubagentStop or completion hook path for the resumed terminal stop, and the hook timing logs for this dispatch. A completion attempt recorded after the terminal stop that failed for another reason would change the main cause.

Related reports: Tamdoma/tamdoma-framework#361, #378, #394, #424 and #342, all closed. Each covers a dispatch stuck "suspended" or "not terminal" when the lifecycle evidence for child agents is missing. This report is the same symptom for background shells, not child agents. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-28` (limit 40) and "suspended stop recheck" (limit 8).

## Source: Tamdoma/tamdoma-framework#515

# A bare "Approve" prompt at satellite network-human-gate advances to per-site-domain-purchase without /admin-satellite-approve, leaving no recorded approval or purchase caps

Source: Tamdoma/tamdoma-framework#515
URL: https://github.com/Tamdoma/tamdoma-framework/issues/515

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

The network was at satellite-network-v2 `network-human-gate`: network `metro-pain-clifton-2026-q4`, framework release 985ab996, review-verify r8 passed with 0 repairs. The operator typed the bare prompt `Approve`.

The UserPromptSubmit hook responded `Checkpoint approved for "network-human-gate"; next phase may proceed.`, and `state.md` advanced to `per-site-domain-purchase` (index 15).

`/admin-satellite-approve` never ran. As a result:
- The ledger `current_state` stayed `building`.
- No purchase caps were recorded, although all 10 sites have `domain.mode: "new"` and `status: "planned"`.
- `admin-satellite-approve/scripts/resolve-gate.ts` can no longer run, because it requires a live `network-human-gate` checkpoint and throws `SATELLITE_APPROVAL_GATE_MISSING` when there is none.

The network sits in `per-site-domain-purchase` with no recorded approval or caps.

## Location

- `.claude/hooks/userprompt/userprompt-controls.ts`: `checkpointDecision` (line 91, `/^(A|APPROVE|APPROVED?)[.!]?$/i`) and `handleCheckpoint`
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`: the gate requirement and the `PURCHASE_CAPS_MISSING` rule

## Reproduction

1. Bring a satellite-network-v2 network to `network-human-gate` with the checkpoint awaiting the user.
2. Type the prompt `Approve`, or `A`.
3. The phase advances to `per-site-domain-purchase`, and the ledger is not marked approved.

Seen once.

## Expected behavior

At `network-human-gate`, a bare approve prompt either does not resolve the gate or routes to `/admin-satellite-approve`. That skill enforces deploy-readiness, the audit-evidence TTL, the review checks, the purchase caps and the ledger state write.

## Urgency

The domain-purchase step runs on a network with no approval record and no caps. The only clean path back is to leave the phase.

Workaround: run `enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at review-prep`, close review-prep, rendered review and review-verify again to re-arm the gate, then run `/satellite-approve <id> --max-network-spend <usd> --max-account-spend <usd>`.

## Suspected cause

Supported hypothesis: `handleCheckpoint` resolves any actionable checkpoint gate on a bare `A`/`APPROVE` prompt via `controls.resolveCheckpointGate({ action: 'approve' })`. Its only gate is `deliverableRefusal`, the phase's verification. It has no exception for `network-human-gate`, whose approval is owned by `admin-satellite-approve`. That skill needs the same live gate to resolve, so whichever runs first consumes the gate, and the hook path skips the skill's ledger and caps writes.

Whose view: agent.

Files read:
- `.claude/hooks/userprompt/userprompt-controls.ts` (lines 80-175)
- `.claude/skills/admin-satellite-approve/SKILL.md`
- `.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts` (the gate and caps excerpt)

These are vendored consumer copies.

Not inspected: whether the hook is meant to defer to a blueprint's own approval skill elsewhere, for example through checkpoint metadata.

Related reports:
- Tamdoma/tamdoma-framework#100 (closed): the human-gate checkpoint was never armed. Same gate, different defect.
- Tamdoma/tamdoma-framework#229 (closed): checkpoint override SKIP message/advance mismatch. Same hook, different action.

Searched: "userprompt-controls approve" (all states, limit 8), plus the filing account's reports since 2026-10-28 (limit 40).

## Source: Tamdoma/tamdoma-framework#516

# After content phases close, write-content has no route to retire or add one page: apply-change ends LOG_RESIDUE, prep rewrite mode cannot change units[], and a full prep run makes every unit outcome stale

Source: Tamdoma/tamdoma-framework#516
URL: https://github.com/Tamdoma/tamdoma-framework/issues/516

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On blueprint `ecommerce-website`, with the content phases already closed and the workflow at `lens-client-review`, the client removed two gift pages from the IA and asked for a blog. `arch-create-ia`, `arch-create-wireframe` and `test-audit-technical-seo` took the change through their targeted or planning routes. The write-content side could not follow:

- `write-content` dispatched for phase `content-writing` was refused: `skill-not-allowed-in-phase: phase content-writing in blueprint ecommerce-website is assigned to write-batch, not write-content`. It then ran under `content-writing-finalize` with route `apply-change`.
- `targeted/apply-change` edited the pages (gift sections and links removed, `custom-pages/blog.md` written) but ended with `LOG_RESIDUE`. It cannot drop units `pokloni` and `za-muskarce` from `manifest.yaml`, the unit specs and `_batch-assignments.yaml`, and cannot add unit `blog`. Residue as recorded by the hook: "Needs a full prep run (prep/extract-unit-specs, then prep/init-manifest). apply-change cannot run it." and for blog "prep/extract-unit-specs for /blog/ (spec, SEO row, internal links), prep/init-manifest, a write-batch dispatch with units/custom-page, then finalize/sync-manifest".
- Separate: during that run, `batch-lane.ts sync` reported 2 complete and 119 pending. Only 2 of 121 recorded hashes in `unit-outcomes.json` match disk, including pages the run did not touch. The manifest showed `complete` for those units before the sync.

## Location

`write-content` routes `apply-change` and `prep` (rewrite mode); `.claude/skills/write-content/subroutines/targeted/apply-change.md`, `subroutines/prep/init-manifest.md` (Rewrite Mode), `subroutines/prep/extract-unit-specs.md` (Rewrite Mode); `.claude/skills/_shared/scripts/unit-outcomes.ts` `requestIdFor`. Run log: `/.spec/workspaces/website/logs/writing/write-content/2026-10-30-korvat-client-change-r2.md`. 2026-10-30.

## Reproduction

1. Finish content-writing through content-writing-verify.
2. Remove a page from the IA and add a new page (targeted IA change).
3. Run write-content `apply-change` to update the copy: it ends `LOG_RESIDUE` for the manifest retire/add.
4. Prep rewrite mode cannot take it either (see Suspected cause).

Seen once.

## Expected behavior

Not provided.

## Urgency

A 3-page IA change after content forces a full content loop (prep, write-batch, finalize, review, verify) that likely makes every one of about 120 units stale and puts reviewed, approved copy at risk. Until then the manifest still lists two removed pages and lacks the blog page, which development reads. Workaround: defer and run the full loop once before composition maps.

## Suspected cause

Agent view, from reading the installed framework copy (release 7427df845, not the framework source repo):

- `init-manifest.md` Rewrite Mode step 3 leaves `units[]`, `batching` and every other key unchanged, so it cannot retire or add a unit.
- `extract-unit-specs.md` Rewrite Mode step 1 halts `REWRITE_UNIT_UNKNOWN` for an id without an existing spec, so a new page cannot enter through it; step 3 skips `internal-links.yaml`, so removed link targets stay in other units' link maps.
- `requestIdFor` in `unit-outcomes.ts` (line 134) hashes `blueprint`, `output_dir` and `units` (minus `status`), so a full prep run that changes the unit list yields a new request id for every unit.
- `targeted/apply-change` has no lane step for unit lifecycle.

For the 119 pending units: suspected that `content-writing-review` (write-review-copy, 324 fixes in this project) edits pages after write-batch recorded their hashes. Not verified.

Not inspected: whether a full prep run actually re-dispatches unchanged units or only re-records them; the `batch-lane.ts` sync hash comparison.

Related reports: Tamdoma/tamdoma-framework#338 (closed; prep rewrite mode verification, different defect), #291 (closed; retiring an unfinished dispatch record, different). Searched Tamdoma/tamdoma-framework, states all: `--author @me created:>=2026-10-28` (limit 20), `rewrite_unit_ids` (limit 10), `retire unit manifest` (limit 10). No covering report.

## Source: Tamdoma/tamdoma-framework#517

# A changed live satellite site cannot be redeployed outside a drip update cycle: deploy preflight refuses "live", and admin-satellite-republish leaves sites in "built" with no route back to domain_ready

Source: Tamdoma/tamdoma-framework#517
URL: https://github.com/Tamdoma/tamdoma-framework/issues/517

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30 the operator renamed the 5 live sites of `sbb-scarsdale-ny-2026-q4` (see #512). After build r37, review r22 and verify r18 passed and the gate was re-approved, the redeploy went through these steps:

1. `network-deploy` r3 halted every site in preflight with `LEDGER_STATE_CONTRACT_VIOLATION: expected domain_ready, got live`. Nothing was uploaded. The failure path also renamed each `site-N/09-deploy/` to `09-deploy.failed.<ts>/`, which left the ledger's `deploy_log` paths pointing at missing files until they were restored by hand.
2. `admin-satellite-republish` (live -> built) ran for all 5 sites.
3. Network build r38 re-rendered and re-audited them (pass, dists identical), but every site stayed `built`. No code writes `audited`, and `built` can move only to `audited`, `building` or `halted`.
4. The per-site-domain-purchase G7 no-op does not move a site to `domain_ready`, so the deploy still could not run.

The orchestrator stepped each site through `built -> audited -> domain_ready` with `satellite-ledger-cli.ts write-site-state`, which accepts both transitions. It then re-ran review r23 / verify r19, the gate and the purchase no-op, and deploy r4 succeeded.

## Location

- `.claude/skills/dev-cf-pages-deploy/subroutines/validation/preflight/index.ts:131-136`: a live site is acceptable only with `openCycleSite(...) !== null`.
- `.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts:198-215`: the live branch is skipped without a cycle.
- `.claude/skills/admin-satellite-republish/scripts/republish.ts`: writes `built`.
- `.claude/workspaces/seo/satellite-network/lib/site-state.ts` (`SITE_STATE_TRANSITIONS`).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`: cycles are opened only by `write-satellite-publish-cadence/scripts/cycle-commit.ts` and `predeploy-dilutor-swap.ts`.

## Reproduction

1. Take a live renderer-contract network with no `update_cycles`.
2. Change any site input, rebuild, review, verify and approve.
3. Dispatch `network-deploy`.

Observed on all 5 sites.

## Expected behavior

Not provided.

## Urgency

Any post-launch fix to a live site (copy, design, the #512 rename) cannot ship through the blueprint. Republish, the one documented operator command for this, leads to a state the walk never leaves. Workaround: step each site through `satellite-ledger-cli.ts write-site-state` (`audited`, then `domain_ready`) after a passing re-audit, then rerun review, gate, purchase no-op and deploy.

## Suspected cause

Redeploy of a live site was designed only for drip update cycles (preflight comment: "a live site may re-enter deploying when an update cycle entry is open for it"). `admin-satellite-republish` targets `built`, but no phase transitions `built` onward on the renderer route. Contributing: the deploy failure path renames the live site's `09-deploy/` folder even when preflight halts before any upload.

- Whose view: both.
- Files read: the files above, `deploy-core.ts` (`priorState` handling), `satellite-ledger.ts` (`writeSiteState`), `admin-satellite-republish/SKILL.md`. Copies read are the operator repo's vendored framework snapshot, not the destination source.
- Not inspected: whether a newer release adds an operator command that opens an update cycle for an edit-only redeploy.
- Related reports: Tamdoma/tamdoma-framework#512 (the rename that needed this redeploy) and #511 (deploy log format, same phase). Searched Tamdoma/tamdoma-framework, states all, "republish redeploy", "update cycle live", "LEDGER_STATE_CONTRACT_VIOLATION", limit 6 each.

## Source: Tamdoma/tamdoma-framework#518

# No sanctioned way to replace an unpurchased satellite site's planned domain after network-plan: config, ledger, config_hash and schema.json must be hand-edited

Source: Tamdoma/tamdoma-framework#518
URL: https://github.com/Tamdoma/tamdoma-framework/issues/518

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network cvva-pbn-2026-q4 was at network-human-gate on framework release 985ab996c. Its ledger has no update cycle. The operator saw that each planned domain came from the plan-time `working_title`, while the rendered site name came later from the persona name draw. Examples:

- site-3 `milfordlegveinnotes.com` vs "District Cedar Wire".
- site-7 is named "Oak Lawn ..." but sits on `swsuburbsveinguide.com`, while site-8 has `oaklawnveinanswers.com`.

All 10 sites mismatched. The operator chose to change the domains to match the names, before approval and purchase.

No script or subroutine replaces a planned, unpurchased domain:

- `dev-cf-domain-purchase` buys only the planned ledger name. `plannedDomainCandidate` in `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts` says "a 'new' site has exactly one candidate, the planned ledger name".
- On a pre-cycle ledger, `arch-plan-satellite-network/scripts/init.ts` and `network-plan.ts` halt `CONFIG_HASH_MISMATCH` once the config changes.
- Each site's `02-schema/schema.json` embeds the domain in every JSON-LD URL (89 to 181 references per site).

Workaround used, with operator approval, as a one-off script:

1. Set config `sites[].domain.preferred_name` and ledger `sites[].domain.name` to the new names.
2. Rewrite the `https://<old>` URLs in each `02-schema/schema.json`.
3. Recompute `ledger.config_hash` as `sha256(stableJsonForHash(config))` from `.claude/hooks/infrastructure/hash-canonical`. The hash matched the config before the edit.
4. Rebuild all sites and rerun the rendered review.

## Location

The `satellite-network-v2` path from network-plan to network-human-gate and per-site-domain-purchase. Files:

- `.claude/skills/arch-plan-satellite-network/scripts/init.ts`
- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts`
- `.claude/skills/dev-cf-domain-purchase/libraries/domain-purchase-core.ts`
- `<site>/02-schema/schema.json`

## Reproduction

1. Plan a network and run it to network-human-gate.
2. Try to change a site's planned domain before purchase.

There is no command for it. Editing the config alone desyncs the ledger hash and leaves the old domain in the ledger and schema.json.

## Expected behavior

Either the planned domain matches the drawn site name, or an operator command replaces an unpurchased planned domain. That command would update config, ledger, `config_hash` and schema together.

## Urgency

Every network whose drawn names differ from its working titles reaches purchase with mismatched domains, or needs unsanctioned hand edits. The workaround leaves a risk: persona and name draws were seeded from the old config hash, so a later re-plan would draw different identities.

## Suspected cause

The planned domain is fixed at init from config `preferred_name`, and the name is drawn independently later. That gap is described in #512 and #280. Nothing after network-plan treats the planned domain as editable. The config-hash guard and the single-candidate purchase rule both assume the domain never changes.

Whose view: both.

Files read:
- `domain-purchase-core.ts` (`plannedDomainCandidate`, `assertPlannedDomainPurchasable`)
- `init.ts` (config hash guard)
- `render-sites.ts` (`siteUrlFor` reads the ledger domain, else config)
- `arch-plan-satellite-network/SKILL.md`
- `dev-cf-domain-purchase/subroutines/phases/per-network.md`

Not inspected: whether an update cycle (0.4.0 ledger) offers a domain change for unpurchased sites.

Related reports:
- Tamdoma/tamdoma-framework#512 (open): the same name/domain mismatch, reported after deploy. That report covers name derivation, not changing a planned domain.
- Tamdoma/tamdoma-framework#280 (closed): the original mismatch report.

Searched Tamdoma/tamdoma-framework, state all: author @me created since 2026-10-28 (limit 20), "planned domain preferred_name" (limit 8), "domain site name mismatch" (limit 8).

## Source: Tamdoma/tamdoma-framework#519

# write-satellite-batch evidence drafts carry invented session_id/tool_use_id values and one stock rationale repeated across anchor judgments, and assemble-page and finalize accept them

Source: Tamdoma/tamdoma-framework#519
URL: https://github.com/Tamdoma/tamdoma-framework/issues/519

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

On 2026-10-30, 13 `write-satellite-batch` workers wrote 84 pages for network `sbb-greenwich-ct-2026-q4`. All 84 assembled `ASSEMBLY_OK`, and `finalize-network.ts` reported `84 complete`. The page evidence drafts still carried fabricated provenance and stock judgments:

- **Invented ids.** 49 evidence files on 5 sites have values such as `"session_id": "write-satellite-batch-b10"` (38 occurrences), `"session_id": "sess-b9"`, `"tool_use_id": "tool-b9"` and `"tool_use_id": "write-satellite-batch-b7-laser-resurfacing-basics"`. Workers reported they cannot see their own tool use id, so they made one up. Others copied an unrelated real id from a transcript.
- **Stock rationales.** The anchor judgment `rationale` repeats one sentence per site: 24, 40, 24 and 58 occurrences on sites 1, 3, 4 and 5. One example: "Worded anchor describes the linked page and sits in a section where the reader would want the outside read."

Three batches were rerun to rewrite their drafts with real ids and individual rationales. The other 10 still carry the defects, and no phase flagged them.

## Location

- `.claude/skills/write-satellite-content/scripts/assemble-page.ts`: the draft `session_id` and `tool_use_id` are copied into the `generation` stamp (lines ~159-179, 695-696), and `judgment.rationale` becomes `probe_response` (~607).
- `finalize-network.ts`.
- The `write-satellite-batch` worker brief.

## Reproduction

1. Run content-prep and content-writing on any satellite network.
2. Grep `site-N/04-content/evidence/*.json` for `session_id` and `tool_use_id` values that are not real session and `toolu_` ids.
3. Count repeated `rationale` strings.

Seen across all 5 sites of this network.

## Expected behavior

Not provided.

## Urgency

The page text is unaffected. The evidence and generation stamps are meant to show which session wrote a page and why each anchor fits, and they cannot be trusted, which weakens any later audit or repair keyed on them. Workaround: rerun the batch with an objective demanding real ids and per-anchor rationales, about 90K tokens per batch.

## Suspected cause

The evidence schema requires `session_id` and `tool_use_id`, but a forked worker is never given its own ids, and assembly and finalize check only that they are strings. Contributing: anchor judgments are self-reported by the writer, and nothing checks rationale specificity or uniqueness.

- Whose view: both.
- Files read: `assemble-page.ts` (type and stamping lines above), the evidence files and finalize output named above. Copies read are the operator repo's vendored framework snapshot, not the destination source.
- Not inspected: whether `content-verify` reads `generation` or `rationale`; where the worker brief defines these fields.
- Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, for "tool_use_id evidence", "anchor judgment rationale" and "evidence session_id" (limit 6 each), and author @me since 2026-10-29 (limit 20).

## Source: Tamdoma/tamdoma-framework#520

# Satellite network-build halts LIGHTHOUSE_FLOOR_FAILED on a different page each run under machine load; checkLighthouse scores each sampled page from a single Lighthouse run

Source: Tamdoma/tamdoma-framework#520
URL: https://github.com/Tamdoma/tamdoma-framework/issues/520

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

Network `apollo-house-nyc-2026-q4`:
- Framework release 083f4c5a8, all 10 sites at renderer 1.13.5.
- Linux machine, 22 cores, load average 4-10 from other projects' Chrome sessions.

Five consecutive network-build runs each halted `NETWORK_BUILD_FAILED` / `LIGHTHOUSE_FLOOR_FAILED` on the performance floor of 85. Each run failed on a different page.

| Handoff | Run | Failing pages |
|---|---|---|
| `2026-10-30-network-build-r4` | 1 | site-2 `our-story` |
| `2026-10-30-network-build-r4` | 2 | site-4 `index` and `ipl-photofacial-sun-spots` |
| `2026-10-30-network-build-r4` | 3 | site-1 `about-us` |
| `2026-10-30-network-build-r5` | 1 | site-4 `index` and the IPL page |
| `2026-10-31-network-build` | 1 | site-2 `physical-therapy-sports-injuries` |
| `2026-10-31-network-build` | 2 | site-1 `index` and `about-us` (both passed in run 1 with identical inputs) |

The same pages passed three earlier builds the same day.

Manual Lighthouse runs on the site-2 page that failed scored 87 and 93 back to back:
- LCP held at 2.3 s.
- Only TBT moved: 270-440 ms on that page, and 800-910 ms on the site-4 runs.
- The pages are about 10 KB of HTML. Their only scripts are JSON-LD and the inline menu handler.

## Location

- `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts`, `checkLighthouse` (about lines 1283-1304) and `runLighthouse`.
- Reached through `run-per-site.ts` / `check-lighthouse.ts` during the satellite-network-v2 `network-build` phase (`dev-render-satellite` `run-sites.ts`).
- Handoffs are under `.spec/workspaces/seo/orchestrator/handoffs/`:
  - `2026-10-30-network-build-r4.json`
  - `2026-10-30-network-build-r5.json`
  - `2026-10-31-network-build.json`

## Reproduction

Run network-build for a multi-site satellite network on a machine with sustained load from other Chrome processes. A Lighthouse performance floor miss lands on varying pages. This happened on every run while the load stayed at 4-10.

## Expected behavior

The same unchanged pages give the same floor verdict across runs, or a load-driven miss is distinguishable from a real regression.

## Urgency

network-build cannot complete on a shared machine. Each failed run costs about 15-20 minutes, and it leaves `09-network/network-deploy-readiness.json` stale. Workaround: rerun when the machine is idle.

## Suspected cause

Agent view, supported by the code and the score spread.

`runLighthouse` loops once over `sampledPageFiles` and records one score set per page. `checkLighthouse` then compares each recorded page score directly to `config.lighthouse_floors`, with:
- no repeat runs or median,
- no load check,
- no retry before throwing `LIGHTHOUSE_FLOOR_FAILED`.

TBT is the metric that machine load inflates, and it is the only metric that varied here. The dilutor liveness check in the same file does retry (`DILUTOR_MAX_ATTEMPTS`), but the Lighthouse check does not.

Files read: `audit-core.ts` (`checkLighthouse`, `runLighthouse` loop, dilutor retry constants) and `check-lighthouse.ts`.

Not inspected:
- The Lighthouse CLI flags (`throttling` and preset) inside `runLighthouse`.
- Whether `run-sites.ts` runs site audits concurrently, which would add self-load.

Related reports:
- Tamdoma/tamdoma-framework#482 (closed): the same load sensitivity in the website gate `.claude/skills/dev-build-astro/scripts/verify-lighthouse-floor.js`. That is a different code path, and this satellite path is not covered by it.
- #307 and #308 (closed): satellite Lighthouse sample size and the noindex SEO floor. Different defects.

Searched Tamdoma/tamdoma-framework, all states:
- "LIGHTHOUSE_FLOOR_FAILED" (limit 8)
- "lighthouse load satellite" (limit 8)
- "check-lighthouse audit-core" (limit 6)
- the filing account's reports since 2026-10-29 (limit 20)

## Source: operator door pane wA:pMT 2026-11-01T06:08:42Z

I've pulled all new issues. Consolidate them and chart them out. Think about it from the systems perspective. How can we do the least to fix the most without breaking anything else? Analze stocks and flows, and analyze all reinforcing and balancing loops. Use slot b (codex) and slot c (pi) consultants in the same tab as separate panes. Do it on autopilot mode.

## Agent findings

Verification at HEAD 9699844869 and the systems model are in slots/map-A.md, slots/map-B.md and slots/map-C.md, merged in slots/map-merged.md. No report is already fixed at HEAD. Two reports are narrower than written: #515 strands the walk but purchase still refuses without approval and caps (purchase-approval.ts:199-200,220-223); #518's planned domain comes from domain.preferred_name (init.ts:284-291), not working_title.
