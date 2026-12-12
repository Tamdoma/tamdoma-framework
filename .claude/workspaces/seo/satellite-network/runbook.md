# Satellite Network Runbook

## Entry

1. Run `/admin-activate-workspace seo`.
2. Run `/admin-select-blueprint satellite-network-v2`.
3. Provide `satellite-network-config.json` when phase `foundation-init` asks for the network config. Every `partner_business` site must include complete operator-supplied `entity_intake` (NAP, geo, hours, relationship, authorization note). The framework does not invent business identity.

## Prerequisites

- Workspace: `seo`.
- Blueprint: `.claude/workspaces/seo/blueprints/satellite-network-v2.md`.
- Network config: `satellite-network-config.json` with `strategy.audit_evidence_ttl_days`, optional `network_concurrency_cap`, and `entity_intake` on each partner property. Each site may carry an optional `client_target_url` on the same origin as `client.primary_site` — it routes that site's planned and rendered client links to a location page. On a bound live network the same edit moves the link: an update run keeps the deployed link plan with only the URLs replaced, so no `PLAN_DRIFT` names the link plan, while moving a deployed site's link to another origin fails `PLAN_UPDATE_INPUT_REFUSED` naming the site and an identity-or-domain edit fails the same way; before any cycle, any config drift fails `CONFIG_HASH_MISMATCH`. Client identity stays on `client.primary_site`. On a new network, init freezes one distinct Cloudflare account per site by assigning accounts from the team hosting ledger (`tamdoma-hosting-ledger` D1) — refusing any account another network of the same repo holds in the ledger or resolves through its own config (`archived`/`aborted` sites free theirs), halting `INIT_HOSTING_CLIENT_COLLISION` with no rows when free accounts run short or a pin names a held account — and writing `per_site_overrides[].overrides.cf_hosting_label` plus the `infrastructure.cf_hosting_pool` entries itself. The ledger CLI is `bun .claude/skills/_shared/libraries/hosting-ledger/cli.ts <import-sheet <csv>|release <network_key> <site_id> --ref <evidence>|list [--network <network_key>]>`; `release legacy/<network_label> <website> --ref <evidence>` releases a sheet-imported row.
- Prerequisite skill-version convention: pin each upstream leaf skill version in the operator handoff notes; this convention is recorded here rather than enforced by the manifest.

## State Machine

```text
pending -> planning -> building -> audited -> awaiting_approval -> approved
approved -> deploying -> live -> tearing_down -> cooldown -> archived
any active state -> halted
halted -> building
tearing_down|cooldown -> aborted
```

The diagram above is the network machine. The site machine is defined by `SITE_STATE_TRANSITIONS` in `lib/site-state.ts`, which is the site-state authority; `domain_ready` precedes `deploying`.

## Commands

| Command | Intent | Preconditions | Writes |
|---|---|---|---|
| `/satellite-status` | status | Active network exists | None |
| `/satellite-resume` | resume | Halted site | Phase log entry |
| [Approval command](#approval) | approve | Rollup pass, fresh audit, open gate with an operator prompt stamp or a matching recorded intent | `gate_opened_at`, `current_state: approved` |
| `/satellite-reject` | reject_or_halt | Checkpoint gate open | Per-site `halt_reason`, or stopped gate, or 0.4.0 intent plus discard receipt |
| `/satellite-discard` | discard_update | Open update entry, no pending deploy, no pre-gate v2 run | Restored artifacts, reconciled site entry |
| `/satellite-publish-cadence` | drip | At least one live or handed-off site | `drip_history` |
| `/satellite-decommission` | teardown stage1 | Network live, `--confirm` | `current_state: tearing_down` |
| `/satellite-decommission-stage2` | teardown stage2 | Cooldown elapsed | `current_state: archived` |
| `/satellite-decommission-abort` | teardown abort | Teardown before stage2 | Abort event |
| `/satellite-mark-handoff` | mark_handoff | Site live | Site `handed_off` |
| `/satellite-republish` | republish | Site live, `--confirm` | Open update-cycle entry (deployed snapshot baseline), republish phase-log event; site stays live. Refresh pairs append pending refresh ideas to the opened or already-open entry. A live site with no deployed snapshot halts REPUBLISH_BASELINE_MISSING; an open cycle already holding a deployed/discarded entry for the site halts REPUBLISH_CYCLE_BUSY |
| `/satellite-help` | documentation | None | None |

Alias-smoke-check status: the integration runner verifies that `getSkillByName('satellite-status')` resolves through the live skill registry alias map. Canonical commands are `/admin-satellite-*`. Deprecated `/pbn-*` aliases still resolve during the migration window.

`predeploy_dilutor_swap` has no `/command`: run `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <network_id> <failed_url>` on a recorded network whose failed URL is bound in `00-network/dilutor-eligibility.json` or still cited on a configured page. The withdrawal is permanent network-wide: after every read-only refusal (stale fit, missing eligibility rows, and each live citing site's placement checks) the run records `failed_url` in the ledger's `withdrawn_dilutors` list (deduplicated by `url`, `cycle_id` set to the open cycle or `null`), so rerunning for an already withdrawn URL is accepted and the record survives every later halt including `PREDEPLOY_NO_CANDIDATES` and no-idea runs. It opens or extends an `update_cycles` entry: never-deployed sites get a `baseline: 'none'` open row, live citing sites get an open row carrying their deployed snapshot baseline (or ideas appended into the open entry they already hold), and every citing site carries a pending `dilutor_refresh` idea per citing-page group (the idea's `slugs` name its group members). On a live network the resume order is `/satellite-republish` every live upgrade target, then the swap (appends into those entries), then re-enter `--at content-review`, then rerun the upgrade. Every run also rewrites a pending `dilutor_refresh` holding a withdrawn URL without it (invalidating its old choice files), and an idea drained to no candidate is replanned on remaining eligibility or halts `PREDEPLOY_NO_CANDIDATES` naming the lost URLs. An exhausted candidate set on the withdrawn URL records the idea with `candidate_urls: []` and the run continues — the withdrawal is permanent and the idea resolves as the drop at verify or finalize; only a non-withdrawn pending idea exhausting to nothing still halts `PREDEPLOY_NO_CANDIDATES` naming the group's `pages=` slugs and its counts, with the withdrawal entry added to the ledger either way. On a recorded network the order is the citations refresh (`discovery/search-pools-citations` then `finalize/build-pools-file`), `finalize/dilutor-fit`, `finalize/topic-facts`, then rerun the swap. A human-gate reject halts no-baseline sites instead of discarding them. An existing network records a known dead URL by rerunning the command for it.

`attest_dilutor` has no `/command`: run `bun .claude/skills/write-satellite-content/scripts/attest-dilutor.ts <network_id> <url> <note>` for a cited URL the liveness check reports as `challenge` or `unverified` (`DILUTOR_LIVENESS_UNVERIFIED`), after you open the page yourself and see it live. A `DILUTOR_LIVENESS_FAILED` (dead) URL goes to `predeploy_dilutor_swap` instead, and an attestation never covers a dead URL. The script never probes the URL. It writes one `{url, attested_at, note}` row to the ledger's `dilutor_attestations` list under the ledger lock and prints the row. The row covers the URL for `strategy.audit_evidence_ttl_days` from `attested_at`, measured against `frozen_time_iso` or now, so a deployed network asks you again after that window. A second attestation for the same URL replaces its row. The run refuses a URL no site's `04-content/dilutors.json` cites (`DILUTOR_ATTEST_NOT_CITED`), a URL in `withdrawn_dilutors` (`DILUTOR_ATTEST_WITHDRAWN`) and a blank note (`DILUTOR_ATTEST_NOTE_BLANK`), each before any write. When `predeploy_dilutor_swap` withdraws a URL it removes that URL's attestation row. The row records the operator's claim: nothing proves a person rather than an agent ran the script.

`verify-network` reads the ledger's `withdrawn_dilutors` and compares the current body links of every site's written pages (peers read-only) against it, after applying dilutor resolutions and update findings. A withdrawn dilutor with no fitting replacement drops at verify/finalize: a pending `dilutor_refresh` whose candidate list holds no non-withdrawn entry, or a stored `NO_REPLACEMENT_CHOSEN` reject on the withdrawn URL, resolves as `{status: 'applied', slugs, dilutor_url: null}` in the same run — the URL leaves every `dilutors.json` row carrying it (the row survives empty), the manifest links and `placed_dilutor_urls`, and the drop is expressed as a swap with `dilutor_url: null`. The pages still linking it arrive in the links repair lane carrying `outbound_link_unplanned: <url>`; after the repair the page ships with one dilutor fewer and verify passes. A page still linking a withdrawn URL is exempt only when this run emits an actionable `dilutor_choice_stale` (clean non-empty candidate list, page in the idea's group) or `dilutor_swap_pending` (healthy non-withdrawn replacement) for it; choice or swap repairs that cannot act emit nothing. Uncovered hits are listed as `dilutor_withdrawn:` rows in the run log while repair findings remain and halt `VERIFY_WITHDRAWN_DILUTOR_LINK` once none do, naming URL, site, pages and remedy — `predeploy-dilutor-swap.ts <network_id> <url>` on a never-deployed site, the same command on a deployed one. When a withdrawal SHOULD have a replacement, the operator remedy is rerunning `predeploy-dilutor-swap.ts` so the refresh ideas carry candidates again, then re-entering at `/satellite-republish` for a live network or `--at content-review`.

`rebalance_dilutors` has no `/command`: run `bun .claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts <network_id>` on a network whose `verify-network` run halts `DILUTOR_SITE_OVERLAP`, or whenever a dilutor URL sits on more than three sites. It measures carriers from saved `dilutors.json`, keeps the URL on deployed carriers then the first three in config order, and opens or extends an `update_cycles` entry with a `baseline: 'none'` open row per never-deployed site plus one pending `dilutor_refresh` idea per citing-page group (the idea's `slugs`) per never-deployed non-keeper per over-cap URL; the network then re-enters at `--at content-review`. The same withdrawn-URL rewrite applies on its runs: a pending `dilutor_refresh` holding a withdrawn URL is rewritten without it (invalidating its old choice files), and an idea drained to no candidate is replanned on remaining eligibility or halts `REBALANCE_NO_CANDIDATES` naming the lost URLs. A pending `dilutor_refresh` on a never-deployed site holding no valid recorded choice re-enters candidate selection each run and has its `candidate_urls` rewritten in place; a recorded choice, a picked URL or a null one, fixes the list. Empty candidate sets halt `REBALANCE_NO_CANDIDATES` naming the group's `pages=` slugs and counts (`eligible_on_citing_pages`, `after_linked`, `after_cap`, `after_reserved`), and a repeat of a rejected idea's identical list halts `REBALANCE_SAME_CANDIDATES` — rerun arch-discover-providers `finalize/dilutor-fit` (network-research citations step first when the citation pool is short) only when `eligible_on_citing_pages` is 0, a page-level shortage; an empty `after_cap` or `after_reserved` with positive eligibility is a capacity or reservation question, not a fit one. On a recorded network the order is the citations refresh (`discovery/search-pools-citations` then `finalize/build-pools-file`), `finalize/dilutor-fit`, `finalize/topic-facts`, then rerun `rebalance-dilutors.ts`. Deployed carriers stay uncovered: publish cadence is their only swap path.

## Publish Cadence

`/satellite-publish-cadence` dispatches `write-satellite-publish-cadence` for the active network, then runs `write-satellite-publish-cadence/scripts/run-drip-cadence.ts` with `--network-id <network_id> --apply`. The producer writes `<networkControlRoot>/drip-proposal.json` bound to the run's `config_hash` and `ledger_updated_at`; the engine consumes that file and validates it before anything else. The engine resolves every input through `lib/network-paths.ts`: the control-root `.spec/workspaces/seo/satellite-network/<network_id>/satellite-network-config.json`, the sibling `ledger.json`, and each cycle member's deployed snapshot set under `deployed/<site_id>/` in that same control root. `drip_cadence` supplies cadence caps, recency windows, and the `banned_outbound_domains` policy; authority and dilutor candidates come from that network's `00-network/citations.json`. Sibling exclusion derives from the ledger's site domains. A missing proposal, a stale binding, or an open cycle refuses the run with a named code and no fallback.

## Resume

Resume re-enters a halted site after its upstream prerequisites validate. Live sites re-enter the deploy lane through `/satellite-republish` (open-cycle entry), not through resume.

## Rework

Rework is blueprint entry, not a repair command: run `/admin-select-blueprint satellite-network-v2 --at <phase>` (which asks for the `network_id` binding) or `bun .claude/workflow/scripts/enter-blueprint.ts satellite-network-v2 --bind network_id=<id> --at <phase>`. Entry clears the checkpoint and the walk runs forward from `<phase>`, passing `network-human-gate` a second time. A stopped gate (operator answered `D`/`Stop`) needs `RESUME` first: `RESUME` clears the stopped gate, then the entry runs. A provider or pool change upstream of `network-plan` first reruns the network-research finalize steps under `--pages plan` — the fit binds the pages the replan will emit — then re-enters at `network-plan`; recorded-network maintenance keeps the default recorded-page binding. A planned network (plan recorded, never deployed) whose topic pages drifted off theme gets themed stock this way, with no config, seed, domain or hosting change: append sourced topical entries to `pool-observations.json`, run `arch-discover-providers` `discovery/topic-ownership` with `build-pools.ts --pages plan` (plain build prints the binding, judge, owned build with `--ownership`), rerun `finalize/dilutor-fit` and `finalize/topic-facts` with `--pages plan`, then take the replan route below. A live network keeps citations-only research.

The replan route runs `network-plan.ts --preview` (the run command in `arch-plan-satellite-network`) and reads its redo lines — `route:`, the per-site `name:`/`address:`/`pages:` diffs, the `content redo:` emit/delete lists, and `dropped records:` — then enters at `--at network-plan` through the entry commands above, and the walk reruns the later steps from there. Finish an interrupted replan per `arch-plan-satellite-network` SKILL.md's recovery rule: rerun the plan; a leftover `ledger.json.lock` is removed by the operator only after confirming no writer is active, then the plan reruns.

| Defect | Entry phase |
|---|---|
| Copy, body or claim defects | `content-review` |
| Operator-requested refresh rewrites of named live pages | On a recorded network, optionally refresh citations and topic-facts first. Run `/satellite-republish <network_id> <site_id> --confirm --refresh <slug> --angle "<text>"` with one pair per page, then use plain blueprint entry with no `--at`. The angle adds no facts. |
| `NETWORK_TEXT_REPEAT` halt (cross-site text repeat or word-producing CSS `content`) | the entry phase the carrier line names — `content-review`, `network-photo-gate` (via corrected placements reply) or `network-homepage-design`; a `cycle-pages` carrier re-enters through `/satellite-republish` |
| Photo or placement defects; bodies changed by a content-review rerun leaving `_content_hashes` stale | `network-photo-gate` |
| Homepage design or variety defects; exhausted design repair (the site already spent its repair allowance this walk, so prep ignores the request) | `network-homepage-design` — to redesign named sites, write `00-network/homepage-design-request.json` with `operator_named_sites` (the site ids to redesign) and `operator_reasons` (one non-blank reason per named site, keyed by site id, required until the request is consumed for that site; prep refuses `DESIGN_REQUEST_INVALID` otherwise); prep emits `00-network/renderer-upgrade.json` (`{to_version, site_ids[]}` over designed sites pinned below the floor; members stay listed until their build record reaches the target); pass it to `run-sites.ts --upgrade`/`photo-gate.ts --upgrade` when the build or photo gate reruns so below-`DESIGN_MIN_RENDERER` sites upgrade instead of halting |
| Render or section defects | `network-build` |
| Audit or deploy-readiness evidence defects | `review-prep` |

At `content-review` the handoff's `previous_phase_handoff_path` names the last writer batch handoff under `.spec/workspaces/seo/satellite-network/<id>/content-handoffs/round-<n>/content-<id>-r<n>-b<k>.json`; no fresh finalize dispatch is needed. At `network-photo-gate`, `--reply keep` re-validates existing placements and re-records `_content_hashes` for non-inline placements, but halts `PHOTO_BODY_CHANGED` when an inline-placed page's body changed or is unrecorded; the operator re-places through `--reply done --placements`. `network-build` and the photo gate take `renderer_upgrade_path`, a JSON `{to_version, site_ids[]}` pin consumed by `run-sites.ts --upgrade <json>`; renderer fixes ride that pin, never a rebuild-only rerun.

## Moving a live network's client link

1. Change `client_target_url` in `satellite-network-config.json` for every site being moved. The new address must stay on the deployed link's origin (the recorded link plan's `client_url` origin); another origin refuses `PLAN_UPDATE_INPUT_REFUSED` naming the site before any write.
2. Republish each site (`/satellite-republish`) so every site holds an open update entry, if it does not already.
3. Run the blueprint. The update plan keeps each site's deployed link plan, replaces `client_url` and every client link's `url`, and carries each body-placed page's published snapshot words into `anchor_text` and `suggested_anchor`, so the links repair brief content verify writes carries the snapshot words beside the new URL; footer words stay as recorded. The update run also removes top-level keys the evidence schema no longer lists from retained evidence files in its commit phase, so finalize does not halt on a retired key. Content verify then reports `client_link_missing` (a links repair) for the homepage of a home site or the ranked page of a rank site that still links the old address: reassemble that page from its repair brief, keeping the copy and pointing the same link at the new address. A page already linking the new address and every footer site get no such repair.

The next dilutor swap then asks for the fit step again: the fit binding hashes the whole live config, so this edit makes the swap halt `PLAN_FIT_STALE` until `finalize/dilutor-fit` reruns.

## Cooldown Recovery

If teardown cooldown is overdue, run `/satellite-decommission-stage2` after confirming the cooldown window. If the operator aborts before stage 2, run `/satellite-decommission-abort`; do not re-enter build phases from teardown commands.

## Status Refresh

`cast-satellite-status-report` remains deterministic when called directly.

## Approval

Approval requires `09-network/network-deploy-readiness.json` to report `overall_status: pass`. `network_audit_completed_at` must be within `strategy.audit_evidence_ttl_days`. After the operator approves in a prompt while the gate awaits, run the command printed by the checkpoint refusal in the main session:

```sh
bun .claude/skills/admin-satellite-approve/scripts/resolve-gate.ts <network_id>
```

The script requires the prompt stamp. When approval covers new domains that still need purchase, run it once without caps: the script reads the Registrar tokens and prints each domain's registration and yearly renewal quote, the prior spend and the per-account totals before halting `PURCHASE_CAPS_MISSING`; show the operator the figures, then rerun with `--max-network-spend` and `--max-account-spend`. A cap below either total refuses `NETWORK_TOTAL_SPEND_CAP_EXCEEDED` naming the failed total. To approve against a recorded intent that matches the current cycle, pass `--from-recorded-intent <network_id>` to the same script; a cycle with a pending new domain is approved through this normal run, never the intent path.

`/satellite-reject` writes per-site halt reasons and delegates to the same framework checkpoint gate.

## Domain Purchase

`dev-cf-domain-purchase` runs after approval. The orchestrator uses the sequential default purchase order unless the network config supplies a concurrency-safe account plan.

## Fixture Replay

Run the fixture suite with:

```bash
bun run test:satellite-network-blueprint
```

## Update-Loop Replay

The update-loop proof builds a fixture network in a disposable consumer, runs two quarterly cadence cycles, a reject and a re-entered approve, then redeploys. Run it with:

```bash
bun run replay:satellite-update
```

Evidence lands under `.temp/satellite-update-replay/<revision>/` (consumer tree, checkpoints, receipt, e2e traces).

One optional live step publishes and redeploys a single site on a real, already-owned hostname and saves a Playwright trace of the changed page. It takes `--hosting-config <path>` and `--hosting-label <label>` naming an existing `cf_hosting_pool[]` entry, and `--hostname <zone>` for an active zone in that account with delegated name servers. The credentials resolve through that entry's `account_id_env` and `api_token_env` names; the values live in the consumer's gitignored `.env` and the hostname itself is not a secret.

## Satellite Network v2 Route

`.claude/workspaces/seo/blueprints/satellite-network-v2.md` (`version: "2.0.0"`) is the route for satellite networks. Select it with `/admin-select-blueprint satellite-network-v2` and enter through `enter-blueprint.ts --bind network_id=<id>`; declared `entry_phases` allow re-entry at `content-review`, `network-photo-gate`, `network-homepage-design`, `network-build` or `review-prep` for an existing network.

Networks already live on a recorded 0.3.0 ledger are frozen: they take only the shutdown commands (`/satellite-decommission`, `/satellite-decommission-stage2`, `/satellite-decommission-abort`). Resume cannot act on them (no halted site, no force-reset mode); republish, drip `--apply`, approve, audit, and content generation refuse a 0.3.0 ledger. Status refresh and shutdown run in direct mode for these networks.

In the v2 route, after `content-verify` and before `network-build`, the `network-photo-gate` phase (skill `dev-render-satellite`, route `photo-gate`) collects operator photos. For every affected site it creates one drop folder per sitemap slug at `<site-root>/06-images/pages/<slug>/` (no folders for `thank_you`, `not_found`, or `/404`, and none on read-only sites outside the affected set). The gate sends one message listing every folder with a warning that layouts look better and more varied when photos are supplied. Drop JPEG or WebP photos into the folders, then reply `done` while the phase waits; reply `skip` instead to proceed without photos, or `keep` to re-validate existing placements and re-record `_content_hashes` from current page bodies for non-inline placements, refusing a changed or unrecorded inline-placed body with `PHOTO_BODY_CHANGED` and routing the operator to `--reply done --placements`. Skipping, or leaving folders empty, is a valid answer: the build proceeds with no placeholder imagery and no failure.

In the v2 route the pre-gate STATUS (written by `network-review-verify`) shows each site's planned domain name and its assigned account. The operator approves those names and accounts together with the purchase spend caps at the human gate: `/satellite-approve` takes `--max-network-spend` and `--max-account-spend`, and the approval prints the sites and caps before recording them. `per-site-domain-purchase` buys exactly the approved names or halts, and nothing is rebuilt after the gate. Final STATUS is written by `network-deploy`.

Live replay of this route (fixture network, halt at pending `network-human-gate`):

```bash
bun .claude/workflow/scripts/run-satellite-live-replay.ts
```

`--fixture-root <dir>` seeds a different case network (a fixture tree with `control/satellite-network-config.json` and `00-network/`); without it the plumbing fixture seeds as before.

Evidence lands under `.temp/satellite-live-replay/<revision>/` (consumer tree, receipt.json, trap.log, sites.json, e2e traces). The run's E2E leg invokes `test:e2e:satellite-live-replay`, which serves each site dist plus STATUS.html headless and retains Playwright traces under `<evidence>/e2e`.
