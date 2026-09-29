# Design: blueprint-route

## Binding decisions, verbatim

### Chart destination (satellite-network-simplify CHART.md)
A fresh satellite network goes from config to deploy-ready through fewer phases, where scripts do all deterministic work and agents only do judgment. A checked-in fixture network with real producers (every site type, a non-hvac geography, depth-2 pages) passes in framework:verify:core. The live satellite reports are resolved by that redesign or by named point fixes inside it. Core stays: operator-supplied identity, real frozen providers, individually built MPA sites, final-byte audit, one human gate, hash-bound deploy, resumable operations.

### process-shape Q1, amended by leaf-shape Q33
Q1 (2026-09-25, operator "1a"): adopt the 8-step network shape, migrated piece by piece behind the fixture network; running networks finish on their recorded contract. Reason: recommended option, simplest shape that keeps the core.

Target named in the question: "init (script) -> research (agent once: providers, niche/geography pools, authority citations) -> plan (script loop: persona, sitemap, JSON-LD, link allocation, token-independent image slots) -> content ... -> build ... -> human gate -> domain (existing route) -> deploy ..."

Q33 (below) amends Q1's domain step.

### leaf-shape Q32-Q34 (operator 2026-09-26: "Answer is all recommended. Lets go")
- Q32 A: Fable's proposed shape (review-fable D, 10 leaves: fixture-network, research-pools, plan-script, design-tokens, content-batch, satellite-build, satellite-review, blueprint-route, legacy-scoped-style, live-replay) plus B1-B8 from slots/leaf-review-rebuttal-B.md. All ledger writers use one existing atomic ledger-update primitive. The gate-owned C3 envelope carries a per-site review-results section with reviewed build, dist and capture hashes. Renderer version mismatch halts with two resolutions: run the pinned release, or approve and record an upgrade.
- Q33 A: amends Q1's domain step. The plan fixes each site's domain name, the operator approves it with the plan, purchase buys exactly that name or halts for that site, and nothing is rebuilt after the human gate.
- Q34 A: the renderer emits colour only through the checked token variables, including hover, focus and responsive rules and template-supplied CSS. A static test fails on any other colour value. The token script proves every pair, including hover and focus values.

Reason: the smaller split removes the cross-leaf interfaces that caused most gaps, and each B fix closes a failure shown in code.

### Content lane (forks/process-shape.md Taken)
Content lane (2026-09-25, operator "5b - parallelization counts in optimal context by batching. Check that first and challenge me if needed"): O2 batch lane, confirmed after the check (slots/lane-merged.md L1, all three): more than two concurrent writers need the batch lane; context is bounded per worker, not smaller; sessions rise and token cost is unmeasured; production content waits on C3 proof. Batch size moved to forks/content-batch.md.

### Q2 (forks/process-shape.md Taken)
Q2 (2026-09-25, operator "2a - the renderer will still remove Astro signs?"): satellite-owned script renderer, no anonymizer pass. Answer to the operator's question: the renderer does not use Astro, so it emits no Astro signs; the final-byte audit keeps failing any generator/Astro marker (audit-core.ts:739). The anonymizer evidence contract moves to the renderer's output with no fake summary (B D6: audit-core.ts:488,572, deploy preflight/index.ts:42-44). dev-anonymize-dom is referenced only by satellite-network.md, so it loses its last blueprint caller; retirement timing goes to the next round.

### Q10 (forks/quality-proof.md Taken)
Q10 (2026-09-26, operator "10a"): one rendered review session per up to 10 sites; script captures home, one page per emitted kind incl. depth-2 and error pages, desktop and mobile; per-site verdicts in the status report for the human gate; failed sites get targeted repair.

### Q12 (forks/legacy-retirement.md Taken)
Q12 (2026-09-26, operator "12 yes"): old-contract networks exist. dev-anonymize-dom stays until every resumable old-contract network is deployed; the new route drops it now. #53 stays open for legacy runs: point fix in the legacy satellite Astro build (scopedStyleStrategy 'class', seed 53:75) with a scoped-style fixture verifying styles and audited hashes. Deletion is a later leaf once the operator confirms none remain.

### Q24 (phase-completion completion-correlation fork, Taken)
Operator 2026-09-26: "24a". A completion advances only its own dispatched phase, checked before any side effect, and only when that phase is current and was entered before the dispatch opened (`phase_entered_at` against `opened_at`). Per-item phases declare `parallelizable` and close through one `advance-phase --from <phase>` command that checks the manifest's units. Execution phases close on generation, gate phases on their verdict, checkpoints on operator approval. The orchestrator stops hand-editing the counter.

### Machinery fit and model policy (process-shape.md findings)
- "Deterministic network phases: one fork Skill call per phase, thin `run` route, the script loops all sites."
- "Model and effort stay on the approved policy (opus-effort-tiers effort-table.md:26-30), lowered only after a paired check (B D5)."

### Chart decision (satellite-update-loop, fork update-loop)
- Q40 A (operator 2026-09-26 "40a"): re-run satellite-network-v2 on the live network. The run derives the affected sites from ideas applied this cycle and only those are planned, written, built, reviewed and deployed. Peers are read-only comparison inputs. Handed-off sites are excluded before plan. Legacy 0.3.0 networks stay on their old path.
- Q41 A (operator "41a"): `--apply` applies every valid idea automatically, keyed by suggestion-run identity plus idea ID and bound to the source page hash. A dilutor idea resolves its source pages from current content and the judgment worker picks one pool replacement, or the idea is rejected. The operator reviews the finished pages at the gate.
- Q42 A (operator "42a"): every cycle passes `/admin-satellite-approve`, bound to that build's hashes. A changed candidate voids the approval.
- Q43 A (operator "43a"): every released renderer version ships frozen in the framework with its whole output-producing closure (templates, parser, token and image generators, assets). Rebuilds select by recorded version. Per-version fixture expectations are retained, and a test proves current-code changes leave an old pin's bytes unchanged. No checkout.
- Q44 A (operator "44a"): one scripted discard command restores the site's artifacts to the last deployed revision, reconciles only that site's ledger entry and voids candidate gate evidence. A failure after possible activation is left pending reconciliation, and retry checks the real deployment first.

### Operator constraints
- 2026-09-23: "Simplicity, clarity, elegance, not just bashing through every bug. Systemic fixes that make the framework work more elegant, cheaper, faster and overall with less bugs."
- 2026-09-25: "The machinery has to stay the way it is for the entire framework, so optimize around that. We're not moving over to api pricing."
- 2026-09-25 Q6: "6a - but if the bugs are a result of bad design, fix the core bad design. Discuss with consultants"
- 2026-09-25: subscription only, no API pricing. No phase may call the paid Anthropic API.

## Drafting finding for the parent
The approved tree says "satellite-network.md moves to the 8-step shape". This design ships the new shape as `satellite-network-v2.md` and leaves `satellite-network.md` unchanged. State records `blueprint` by name and a phase index, and a changed phase list only warns (validate-phase-sequence.ts:598-607). An in-place rewrite would put every resumable old network (Q12 "12 yes") on the wrong phase. The legacy manifest is deleted by the later retirement leaf.

## Excluded here
- (F) All producer code: init, plan, JSON-LD and #50.1 (plan-script), tokens (design-tokens), pools (research-pools), content routes and worker (content-batch), renderer, build record and audit branch (satellite-build), review prep, worker, gate and approval (satellite-review). Fixture network: fixture-network.
- `advance-phase`: phase-advance. Batch creation and repair: batch-lane-module and gate-repairs.
- The live run: live-replay. #53: legacy-scoped-style.
- Deleting the legacy manifest, dev-anonymize-dom or `admin-bootstrap-operator-ds`: a later leaf after the operator confirms no old network remains.
- (F) Per-site deploy forks, a deploy inventory manifest and `site-phase-handoffs.ts`.

## Standing design
The standing design lives at /home/ivan/.claude/skills/chart-issues/assets/standing-design.md.
- No auth or secret changes. (B) The v2 domain route takes its approval and spend caps from the human gate's recorded purchase approval, and legacy keeps its approval matrix. Deploy keeps its Cloudflare env resolution.
- Tests call the real phase-sequence and parallel-execution validators, `contracts-verify`, `test-satellite-network-blueprint.ts`, `advance-phase`, the purchase core with registrar fetch fixtures, and the deploy code with its test helpers.
- The negative cases are criteria 6, 9, 10 and 12.
- Verification is `framework:verify:core` running the fixture network through the new phase list. The live proof is live-replay's.

## Leaf architecture
Cites checked at origin/main 30eb2e894.

**Owned:**
- The new manifest, its Phase Contracts table and Workflow block, the runbook's new-route section, and `test-satellite-network-blueprint.ts` coverage of both manifests.
- The Q33 candidate rule in dev-cf-domain-purchase.
- (B) The purchase approval record below, its ledger schema field, and the call that writes it from admin-satellite-approve's renderer branch (satellite-review's).
- The `satellite-network` deploy variant and `scripts/run-network.ts` in dev-cf-pages-deploy.
- The `live -> deploying` edge in `.claude/workspaces/seo/satellite-network/lib/site-state.ts`, the dev-cf-pages-deploy preflight, post-deploy and deploy-core changes in "Redeploy and reconciliation", and the call to plan-script's `publishSnapshot`.
- The v2 manifest's `bindings` and `entry_phases` declarations (phase-advance) and the `network_id` input on every v2 phase.
- The offline Cloudflare seam below, under `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/`, and the transport lookup in `.claude/skills/_shared/libraries/cf-transport.ts`.
- Legacy kept until the retirement leaf: `satellite-network.md`, `phase-input-map.json`, `orchestrator-wrapper.ts` and its per-site CLIs (orchestrator-wrapper.ts:85-93). The v2 route uses none of them.

**Phase list of `satellite-network-v2.md`.** Close branches are phase-advance's.

| # | Phase | Skill, route (owner leaf) | Flags | Closes on |
|---|---|---|---|---|
| 1 | foundation-init | arch-plan-satellite-network, `init` (plan-script) | actor: system | completion |
| 2 | network-research | arch-discover-providers (research-pools) | | completion |
| 3 | network-plan | arch-plan-satellite-network, `plan` (plan-script) | | completion |
| 4 | content-prep | write-satellite-content, `prep` (content-batch) | | completion |
| 5 | content-writing | write-satellite-batch (content-batch) | parallelizable | `advance-phase --from content-writing --manifest` |
| 6 | content-finalize | write-satellite-content, `finalize` (content-batch) | | completion |
| 7 | content-verify | write-satellite-content, `verify` (content-batch) | repairs_with: write-satellite-batch | `advance-phase --from content-verify --gate-handoff` |
| 8 | network-build | dev-render-satellite, `run` (satellite-build) | | completion, after every site's audit and the network comparison pass. (B) Per-site `site-render` receipts are not completion. |
| 9 | review-prep | test-audit-satellite-network, `rendered-review-prep` (satellite-review) | | completion |
| 10 | network-rendered-review | test-rendered-satellite-batch (satellite-review) | parallelizable | `advance-phase --from network-rendered-review --manifest` |
| 11 | network-review-verify | test-audit-satellite-network, `rendered-review-verify` (satellite-review) | repairs_with: test-rendered-satellite-batch | `advance-phase --from network-review-verify --gate-handoff`. Writes the pre-gate STATUS. |
| 12 | network-human-gate | manual | checkpoint, actor: user | operator approval (admin-satellite-approve) |
| 13 | per-site-domain-purchase | dev-cf-domain-purchase, `default` | | completion, (B) only when every site's domain is ready |
| 14 | network-deploy | dev-cf-pages-deploy, `deploy_mode: satellite-network` | | completion, (B) only when every site is deployed at its current dist hash. Writes the final STATUS. |

- Tokens and image assets are made inside `network-build`. There is no separate audit phase.
- A repair round runs inside its gate phase: `batch-lane.ts repair` dispatches the worker, then the gate route runs again. content-verify reruns finalize first.
- (F) Pre-gate STATUS is part of phase 11 and final STATUS is part of phase 14, both by script import. There is no status phase.
- The v2 frontmatter declares `bindings: [network_id]` and `entry_phases: [review-prep]` (phase-advance). Every v2 phase handoff carries `network_id` from the state's `blueprint_bindings`, and each phase derives `network_config_path`, `ledger_path` and `network_root` from it through network-paths.ts (:4-25). A test with two networks on disk enters with each binding and shows every drafted handoff names only the bound network.

**Domain rule.** (F) Q33. In dev-cf-domain-purchase, the per-network route reads the ledger version through `ledgerBuildContract` (satellite-build design.md, "Build record").
- Renderer contract, mode `new`: the candidate list is `[site.domain.name]`. `generateSlugCandidates` (domain-purchase-core.ts:561) is not called.
- Renderer contract, mode `existing`: `adoptExistingZone` (:697) runs for the planned name only.
- An unavailable, premium or over-cap planned name adds `PLANNED_DOMAIN_UNAVAILABLE` to `HALT_CODES` (:173) for that site. Other sites continue.
- (B) Renderer contract: the human gate is the only approval. The per-network route presents no approval matrix and asks for no selection. It reads the purchase approval below and halts the whole run before any registration POST with `PURCHASE_APPROVAL_MISSING` when there is none, or `PURCHASE_APPROVAL_STALE` naming the site when a recorded name or account differs from the ledger's planned name or the config's assigned account.
- (B) Immediately before each POST it rechecks availability (`assertAvailabilityStillRegistrable`, :592) and price, then runs `enforceSpendCaps` (:614) over the priced sites with the approved caps. A name that is unavailable, premium or priced above the caps halts `PLANNED_DOMAIN_UNAVAILABLE` for that site. It never picks another name or asks for a second selection.
- Legacy contract: unchanged, including the approval matrix (prep/operator-approve.md).
- (G7) When every site in `affectedSites` has a ready domain, purchase completes with no POST and reads no `purchase_approval`.

**Purchase approval.** (B) Single producer. admin-satellite-approve's renderer branch writes it through `updateNetworkLedger` when the operator approves the gate. The operator passes the network and per-account caps as approval arguments. The pre-gate STATUS shows each site's planned name and assigned account, and the approval prints them with the caps before it records.

```ts
// .claude/skills/dev-cf-domain-purchase/libraries/purchase-approval.ts
export interface PurchaseApproval {
  gate_handoff_id: string;
  approved_at: string;
  currency: 'USD';
  max_network_spend: number;
  max_account_spend: number;
  sites: { site_id: string; name: string; mode: 'new' | 'existing'; account_id: string }[];
}
export function purchaseApprovalFor(ledger: NetworkLedger, config: SatelliteNetworkConfig, gateHandoffId: string, caps: { max_network_spend: number; max_account_spend: number }): PurchaseApproval;
export function checkPurchaseApproval(approval: PurchaseApproval | null, ledger: NetworkLedger, config: SatelliteNetworkConfig): Result<PurchaseApproval, DomainPurchaseHalt>;  // PURCHASE_APPROVAL_MISSING or PURCHASE_APPROVAL_STALE
// stored as the ledger's top-level `purchase_approval`, added to ledger.schema.json for 0.4.0
```

- (G7) admin-satellite-approve takes the caps arguments only when some affected site with domain mode `new` is not ready. Otherwise it records approval without caps and writes no `purchase_approval`, and existing-mode sites are adopted through `adoptExistingZone` (:697). Caps missing when needed halts `PURCHASE_CAPS_MISSING`.

**Deploy route.** (F) A new `inputs.variants` entry `when: {deploy_mode: satellite-network}` (dev-cf-pages-deploy SKILL.md:21-37 shape) requires `network_config_path`, `ledger_path` and `network_root`. `scripts/run-network.ts <handoff>`:
1. Reads the ledger and config. Sites whose domain status is not ready are listed as not deployed.
2. (G9, D1) For each site in `affectedSites` whose domain is ready, in config order, calls the per-site deploy code `run-per-site.ts` runs today, which includes the preflight branch satellite-build owns, and then checks the live URL. A site in `handed_off` is never deployed. Peers are not listed as not deployed.
3. Appends each site's deploy entry through `updateNetworkLedger`.
4. After the loop, renders the final STATUS through `runPerNetwork`.
5. (B) If any site is not ready or not deployed at its current dist hash, it exits non-zero with `NETWORK_INCOMPLETE` naming each such site and its reason, and the phase stays pending. A rerun skips sites whose ledger shows a completed deploy of their current dist hash and resumes the rest.

**Redeploy and reconciliation.** (G1, D5, D6, Q44)
- (G1) Redeploy. site-state.ts:26 gains `deploying` in `live`'s edges. For a 0.4.0 ledger, preflight accepts `live` when the site has an open cycle entry (plan-script design.md, "Update cycle record"). subroutines/validation/preflight/index.ts:101 accepts only `domain_ready` today. A failure before the pending record is written (below) returns the site to the state it held before `deploying`. `recordDeployFailure` resets to `domain_ready` today (subroutines/validation/post-deploy/index.ts:215-223).
- Hash-identical update. When an affected site's approved dist tree hash equals its open entry's `baseline_dist_tree_hash`, deploy makes no wrangler call. It publishes the snapshot and closes the entry as below.
- Pending record, written before any wrangler call that can activate code. `09-deploy/deploy_pending.json`:

```ts
interface DeployPending {
  attempt_id: string;                 // randomUUID, also the version tag
  prior_state: 'domain_ready' | 'live';
  previous_version_id: string | null; // null on first publication
  attempted_dist_tree_hash: string;
  attempted_build_record_hash: string;
  worker_name: string;
  started_at: string;
  uploaded_version_id: string | null; // set as soon as versions upload, or deploy on first publication, returns
}
```

- Commands, verified in the wrangler 4.54.0 package (`wrangler-dist/cli.js`):
  - Redeploy uses two steps, because `wrangler deploy` in 4.54.0 takes no `--tag` (its arguments, cli.js:212883-213078). `wrangler versions upload --config <path> --tag <attempt_id> --message <attempt_id>` prints `Worker Version ID: <id>` (cli.js:269129), which is written to `uploaded_version_id`. Then `wrangler versions deploy <id>@100% --name <worker> --yes --message <attempt_id>` (arguments at cli.js:267474-267532). The Worker's custom domain was attached by first publication and is unchanged.
  - First publication keeps `wrangler deploy --config <path>` (deploy-core.ts:235), which attaches the custom domain (cli.js:279194-279198). Its pending record has `previous_version_id: null`.
  - Reconciliation reads `wrangler deployments status --name <worker> --json`, which prints the raw latest deployment (cli.js:267894-267937), taking `versions[].version_id` and `versions[].percentage`. It then reads `wrangler versions view <version_id> --name <worker> --json` (cli.js:269566-269613), taking `annotations["workers/tag"]` and `metadata.created_on`.
- Before the per-site loop, the deploy route reconciles every site that holds `deploy_pending.json`, in config order, whether or not the site is in `affectedSites`. This follows the way `existingSkippedDeployLog` follows up a skipped liveness today (preflight/index.ts:113-124, deploy-core.ts:333-334). A closed cycle entry therefore never hides a pending attempt.
  - One version at 100% whose tag equals `attempt_id` means this attempt activated, and the finishing steps below run.
  - First publication: `wrangler deploy` carries no attempt tag, so identity comes from the version id it prints (`Current Version ID:`, cli.js:279199), recorded in `uploaded_version_id`. A Worker with no deployment (cli.js:267933) means the attempt never activated. An active version equal to the recorded `uploaded_version_id` means activated. An active version with no recorded id halts `DEPLOY_RECONCILE_UNRESOLVED` naming the Worker and version, because nothing remote shows which actor published it.
  - An active version equal to `previous_version_id` means the attempt never activated. The site returns to `prior_state` and deploys normally.
  - Any other active version halts `DEPLOY_RECONCILE_UNRELATED_VERSION` naming both ids. It never takes this attempt's hash.
  - A current dist or build record different from the attempted hashes halts `DEPLOY_RECONCILE_DIST_CHANGED`.
- Finishing steps, shared by the normal path and reconciliation, keyed by `attempt_id`. Each checks before it writes, so a rerun after a crash at any point finishes with no second deploy or transition:
  1. Deploy log: liveness runs and the log is written only when `deploy_log.json` does not already record this active `version_id` and `attempted_build_record_hash`. The log records both.
  2. State: `deploying -> live` only when the site is `deploying`. A `live` site gets no transition.
  3. Snapshot: `publishSnapshot` (plan-script design.md, "Deployed snapshot") only when the current snapshot revision differs from `attempted_build_record_hash`.
  4. Cycle: `closeCycleSite(..., 'deployed')` only when `openCycleSite` returns an entry.
  5. The pending file is removed last.
- (D5, Q44) Any halt after the pending record is written leaves the site `deploying` and appends a `failed` `09-deploy` entry with error `DEPLOY_PENDING_RECONCILIATION`. It keeps the previous `deploy_log.json`.
- (D6, Q44) Snapshot and close are finishing steps 3 and 4, for every successful site, first publication included. A hash-identical update runs steps 3 and 4 only. A first build has no cycle entry and closes nothing.
- A `live` site with no open cycle entry whose last completed deploy `output_hash` equals its current dist tree hash is already deployed. The loop skips it with no preflight, so an interrupted first build resumes with only its unfinished sites.
- A rerun that finds a site live at its current dist hash with no snapshot for its current build record rebuilds the snapshot only when `staleBuildInputs` is empty, the dist hash equals the last completed deploy's `output_hash`, and the build record hash equals the deploy log's. Otherwise it halts `SNAPSHOT_SOURCE_CHANGED` naming the changed input and publishes nothing.

**Offline Cloudflare seam.**

```ts
// .claude/skills/_shared/libraries/cf-transport.ts
export interface CloudflareTransport {
  fetch: typeof fetch;
  lookup: (hostname: string) => Promise<unknown[]>;   // shape of LivenessDeps.lookup (validation/liveness/index.ts:15-16)
  resolveNs: (domain: string) => Promise<string[]>;   // shape of ResolveNs (dev-cf-domain-purchase/libraries/domain-purchase-core.ts:229)
}
export function cloudflareTransport(): CloudflareTransport;
// global fetch, node:dns lookup (all records) and resolveNs, unless the offline preload registered a transport
// under Symbol.for('tamdoma.cloudflare.transport')
// Callers: requestCloudflareWorkersApi (_shared/libraries/cf-workers-deploy/index.ts:27, :40), checkLiveness through its
// LivenessDeps (validation/liveness/index.ts:25-29, deploy-core.ts:346 passes none today), and the per-network purchase
// route's registrar requests and its adoptExistingZone call (domain-purchase-core.ts:697, no caller yet, "Domain rule")

// .claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts
export interface OfflineWorld {       // initial remote state, written once
  account_id: string;
  zones: { name: string; name_servers: string[] }[];              // active zones answered on the zones API and NS lookups
  workers: { name: string; deployed_version_id: string | null }[];
}
export interface OfflineControls {    // failure and liveness controls, replaceable between runs
  liveness: Record<string, { status: number; html: string }>;     // by hostname
  kill_parent_after: 'deploy' | 'versions upload' | 'versions deploy' | null;  // the stub kills its parent after that command succeeds
}
export interface OfflineCloudflare { bin_dir: string; preload_path: string; calls_path: string; state_path: string; controls_path: string }
export async function installOfflineCloudflare(root: string, world: OfflineWorld, controls: OfflineControls): Promise<OfflineCloudflare>;  // refuses when state_path exists
export async function setOfflineControls(install: OfflineCloudflare, controls: OfflineControls): Promise<void>;  // rewrites controls_path only
export async function readOfflineWorkers(install: OfflineCloudflare): Promise<{ name: string; versions: { id: string; tag: string | null; created_on: string }[]; deployments: { id: string; version_id: string; created_on: string }[] }[]>;
// writes an executable `wrangler` stub into bin_dir and a Bun preload, both with state_path and controls_path written in literally.
// The stub answers --version (4.54.0), whoami --json, deploy, versions upload, versions deploy, deployments status --json,
// versions view --json and delete. Worker versions and deployments persist in state_path across runs, and the stub and
// preload read controls_path on every call. The preload registers the
// transport: the Workers scripts and zones endpoints of api.cloudflare.com, each world hostname and each zone's NS lookup
// are answered, and any other non-local request is recorded as unmatched and fails. Every argv and request goes to calls_path.
export async function readOfflineCalls(install: OfflineCloudflare): Promise<{ kind: 'wrangler' | 'fetch' | 'dns'; detail: string; unmatched: boolean }[]>;
```

- A caller puts `bin_dir` first on PATH, which the runner spawns (wrangler-runner.ts:24-29), and loads the preload with `BUN_OPTIONS=--preload <preload_path>`. Failures come from the controls: a liveness status other than 200, or `kill_parent_after`, which ends the deploy process as a real crash would. A retry changes only the controls through `setOfflineControls`, so the remote state being reconciled survives. No env flag switches behaviour.
- Production code has no test branch. With no preload loaded, `cloudflareTransport` is the real transport, and live runs use it.

**Terminal rule.** (B) It applies to `affectedSites`, not every site. Purchase and deploy both attempt every eligible site, keep each success in the ledger, and complete only when no site remains halted, unready or undeployed. Otherwise both exit `NETWORK_INCOMPLETE`. Purchase reruns skip sites whose domain is ready. Partial network completion does not exist.

**Dependencies:** blocked by research-pools, content-batch, satellite-review and phase-advance. plan-script, design-tokens, satellite-build, fixture-network, gate-repairs and batch-lane-module come in through those.
