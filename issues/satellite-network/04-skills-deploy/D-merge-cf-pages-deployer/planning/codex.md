# Position

The planning brief has the right product boundary: `dev-cf-pages-deploy` should be a net-new deploy skill, not a `dev-build-astro` extension, and it should own only the external Cloudflare Pages handoff after build/anonymize/audit/domain purchase have produced their artifacts. The key invariant is also correct: the first resolved hosting account assignment must become sticky, because any resume path that can re-pick a different account creates orphaned Pages projects and breaks the forensic trail.

I would approve the direction with several planning corrections before synthesis:

1. The deploy path must be fully non-interactive. Current Cloudflare docs support Direct Upload with `wrangler pages deploy`, and Wrangler exposes `pages project create`, `pages project list --json`, `pages deployment list --json`, and `pages deploy --project-name`. The plan should not rely on "deploy creates the project on first run" because that path can prompt for project name/production branch and use cached local state. The deployer should explicitly list/create the project, then deploy with `--project-name` and `--branch=main`.
2. Treat custom-domain attachment as a pinned operation, not a vague Wrangler-or-REST fallback. The current Wrangler Pages command docs do not list a `pages domain add` command, while the Pages custom-domain docs describe dashboard/custom-domain setup and zone requirements. The implementation plan should either prove the exact Wrangler version exposes a stable non-interactive domain command before using it, or choose the Cloudflare API for this operation from the start. For v1, I recommend: Wrangler for project/deploy/deployment-list, Cloudflare API for custom-domain attach/status.
3. Do not assume `wrangler pages deploy --json`. The documented JSON flags exist for project/deployment list, not for deploy. The durable parser should capture deploy stdout/stderr for the raw invocation record, then use `wrangler pages deployment list --project-name <name> --environment=production --json` to identify and verify the promoted production deployment.
4. The deploy artifact path should be `09-deploy/deploy_log.json`, not `07-build/deploy_log.json`. The deployer is a read-only consumer of `07-build/dist/`; writing deploy state into the build folder muddies ownership and makes later status/tear-down reads harder. This requires Leaf 1 filesystem-template coordination, but that is the correct cross-leaf change.
5. The skip-liveness option should not advance the ledger to `handoff`. The issue's decision trigger requires each custom domain to be reachable. If an operator needs a diagnostic mode, it should behave like dry-run or halt with a recorded `LIVENESS_SKIPPED` state; it should not produce a success-shaped deploy.
6. `random` rotation should not ship as a v1 strategy unless Leaf 1 has already made it non-negotiable. `round_robin` plus `sticky` covers the stated footprint and resume requirements with less state surprise. If `random` remains because the foundation schema already exposes it, it must be deterministic from the initial site/network seed and immediately recorded to the ledger before any Cloudflare mutation.
7. The account identity contract needs to be stronger than `cf_hosting_label`. The ledger and deploy log should record `cf_hosting_label`, resolved `cf_account_id`, `cf_account_id_env`, and `cf_api_token_env` names. Token values must never be logged. On resume, the deployer should resolve the current pool entry and halt on account drift unless an explicit operator-approved drift acceptance path is later designed.
8. The state transition should be explicit at both per-site and network levels. The deployer can advance a per-site state from `built` to `handoff` only after upload, custom-domain attach, production deployment verification, and liveness pass. The network-level `live` or `approved/deploying/live` aggregation belongs to Leaf 17.
9. The meta-skill creation route is binding. The implementation plan should not hand-author `SKILL.md`, the partition tree, or generated quickref scaffolding. It should compose a `meta-create-skill` handoff, run the meta-skill, verify the generated shape, then enrich allowed files: schemas, test harness, script bodies inside generated subroutine folders, and quickref content.
10. The deployer should be narrow about REST instead of broad. REST is not a fallback for every Wrangler problem; it is the chosen interface for operations Wrangler does not document or cannot perform non-interactively. Wrangler failures during upload should retry as specified and then halt with the last error plus command, account label, status/body excerpts, and retry history.

# Recommended Direction

Proceed with a new partitioned skill generated through `meta-create-skill`, but refine the planning brief into a stricter, non-interactive execution contract:

- Generate `.claude/skills/dev-cf-pages-deploy/` through `meta-create-skill` with partitions:
  - `phases/per-site`
  - `prep/resolve-site-context`
  - `prep/pick-hosting-account`
  - `validation/preflight`
  - `connectors/wrangler-project`
  - `connectors/wrangler-deploy`
  - `connectors/cf-custom-domain`
  - `validation/liveness`
  - `finalize/write-deploy-state`
  - `validation/post-deploy`
- Keep one success mode: per-site deploy. Defer rollback unless tear-down/maintenance synthesis makes it an explicit v1 requirement. Rollback is valuable, but it is a separate side-effecting mode and should not slip into this issue unless the acceptance criteria are expanded around it.
- Use a two-interface Cloudflare connector:
  - Wrangler for `pages project list --json`, `pages project create <project> --production-branch=main`, `pages deploy <dist> --project-name <project> --branch=main --commit-dirty=true`, and `pages deployment list --json`.
  - Cloudflare API for Pages custom-domain creation/status when no documented Wrangler Pages command exists in the pinned Wrangler version.
- Store all deploy-side artifacts under `09-deploy/`:
  - `09-deploy/deploy_log.json`
  - `09-deploy/deploy_error.json` on halt
  - optional failed-run archive folders only if the implementation has to preserve multiple attempts without overwriting evidence.
- Store the network aggregate at `09-network/deploy-index.json` only if Leaf 17 agrees to consume it. Otherwise, keep it as a coordination ask, not an unconditional deliverable.
- Keep liveness as a hard gate for success. Use Bun HTTP fetch first, because static Astro output should not require browser automation. Record response status, final URL, content-type, title, attempt count, and duration. Browser-core should not be a v1 requirement unless a sibling brief already makes rendered DOM verification mandatory.
- Make dry-run exact but non-mutating: resolve inputs, pick the account, compute project name, build the intended command/API call log, validate local artifacts, and write a dry-run deploy log. It must not create projects, attach domains, call Wrangler/API, or advance the ledger.
- Define project-name resolution as a pure function with tests. It should normalize to Cloudflare's accepted name shape, enforce the current length limit discovered during implementation, and include a deterministic hash suffix when truncation is needed so different long `(network_id, site_id)` pairs cannot collide.
- Treat config/schema changes as coordination with Leaf 1, not silent ownership by this leaf. This leaf can implement against the fields once the planning synthesis records the coordination ask.

# Risks

1. **Interactive Wrangler behavior could stall automation.** If the implementation relies on cached project state or prompts, a production deploy can hang in a long-running orchestration. Explicit list/create/deploy avoids that class of failure.
2. **Undocumented custom-domain commands could break on Wrangler upgrades.** If the plan says "Wrangler domain add" without pinning proof, the implementation may build around a command that is absent in the installed version. Choosing the API for domain attach/status is less magical and easier to test.
3. **Success-shaped liveness bypass would violate the issue trigger.** A deployed-but-unreachable site should be a halt, not `handoff`.
4. **Pool-label-only stickiness is too weak.** Labels are operator-editable config. The actual Cloudflare account ID must be recorded and checked on resume.
5. **`random` rotation can make operator reasoning harder.** Even deterministic random spreads sites, but it does not give the operator the easy visual audit that round-robin does. It also adds one more strategy to test around sticky resume.
6. **Plan drift around `07-build/` vs `09-deploy/` can create consumer confusion.** Status, tear-down, and orchestrator briefs already point toward deploy-specific artifacts. Synthesis should lock this once.
7. **Real Cloudflare verification is expensive and stateful.** The acceptance suite should separate deterministic mocked Wrangler/API tests from an opt-in smoke test against a disposable test account. The issue's true done state still needs at least one real-account proof before merge if external credentials are available.
8. **Ledger concurrency can corrupt state if only per-site files are atomic.** The deployer must update the ledger and any deploy index with a single lock/atomic-write discipline shared with the orchestrator's concurrency model.

# Simpler Alternative

The smallest safe v1 is:

- Generate `dev-cf-pages-deploy` with only per-site deploy mode.
- Support only `round_robin` and `sticky` rotation.
- Use Wrangler for project create/deploy/deployment verification.
- Use Cloudflare API for custom-domain attach/status.
- Write only `09-deploy/deploy_log.json` and the ledger update; leave `09-network/deploy-index.json` as a Leaf 17 coordination ask unless the orchestrator explicitly depends on it.
- Require liveness for success and provide no success-producing skip flag.
- Defer rollback, Pages preview hardening, account quota forecasting, and bulk network progress indexing to later leaves unless synthesis decides they are essential to the deploy contract.

This still satisfies the core user outcome: correct account assignment, direct upload, custom-domain reachability, forensic deploy log, and `built` to `handoff` transition.

# Checklist

- [ ] Rewrite the planning decision to pin `09-deploy/deploy_log.json` as the deploy artifact path.
- [ ] Replace "Wrangler creates project on first deploy" with explicit non-interactive project list/create/deploy steps.
- [ ] Remove any required dependency on `wrangler pages deploy --json`; verify production deployment through `pages deployment list --json`.
- [ ] Decide custom-domain attach/status as API-primary unless implementation proves a documented pinned Wrangler command exists.
- [ ] Record `cf_hosting_label`, `cf_account_id`, `cf_account_id_env`, and `cf_api_token_env` names in deploy log and ledger; never log token values.
- [ ] Define resume drift behavior: halt on pool/account mismatch with enough context to debug.
- [ ] Decide whether `random` remains in v1; if it remains, require deterministic seed + immediate ledger stickiness.
- [ ] Remove success-producing `skip_liveness_check`; keep liveness as required for `handoff`.
- [ ] Keep dry-run non-mutating and prevent ledger advancement.
- [ ] Add pure project-name resolution tests, including long names and collision resistance.
- [ ] Add mocked Wrangler/API harness cases for missing env vars, stale build, account drift, rate-limit exhaustion, quota-like hard failure, domain attach timeout, liveness timeout, and concurrent ledger writes.
- [ ] Add one opt-in real Cloudflare smoke path that proves direct upload + custom domain + liveness when credentials are present.
- [ ] Keep implementation routed through `meta-create-skill` before any enrichment edits.
- [ ] File Leaf 1 coordination asks for config/schema fields and per-site `09-deploy/` folder ownership.
- [ ] File Leaf 17 coordination asks for scheduler ownership, concurrency limits, and whether it consumes `09-network/deploy-index.json`.

## Rebuttal Addendum

Claude's independent position is strong on the core safety primitives, and I would merge most of it into synthesis. In particular, I agree with:

- account-fingerprint preflight against the resolved Cloudflare account
- recording literal `cf_account_id` plus env-var names, never token values
- halting on pool/account drift during resume
- verifying production deployment after upload instead of trusting deploy stdout alone
- reading Leaf 8's idempotency exclusions for the build-freshness recompute
- recording `_deployed_dist_tree_hash`
- pinning deterministic project-name truncation
- using `09-deploy/deploy_log.json`
- keeping Bun fetch primary for liveness
- adding per-account concurrency guidance for Leaf 17
- creating the skill through `meta-create-skill`, not hand-authored scaffolding

The remaining disagreements are about v1 scope and which component owns which state.

First, I do not think rollback belongs in this issue's v1 success contract. Claude is right that rollback is operationally useful, but it is a second side-effecting mode with its own acceptance criteria: target deployment resolution, production promotion, ledger semantics, deploy-log append shape, and post-rollback liveness. Adding it here turns a deployer planning issue into deploy-plus-maintenance. The safer synthesis is to record rollback as a follow-up or Leaf 16/maintenance coordination ask, unless the user explicitly expands this leaf's acceptance criteria. A half-specified rollback path is worse than no rollback path because operators will trust it during an emergency.

Second, I agree that a network-level `09-network/deploy-index.json` may be valuable, but I would not make it an unconditional deployer deliverable until Leaf 17 confirms it is the scheduler contract. The deployer must write per-site deploy truth and update the ledger. A deploy index is a derived network aggregate. If the orchestrator owns scheduler polling, it may be cleaner for Leaf 17 to maintain or regenerate the index from ledger transitions. If synthesis keeps the deployer-owned index, it should be framed as a cross-leaf contract accepted by Leaf 17, not as a unilateral output that every consumer must now honor.

Third, I disagree with allowing `--skip-liveness-check` to produce `handoff`. Claude recommends the flag because it helps operators debug broken DNS. That need is real, but the issue's decision trigger says each site must be reachable on its custom domain before the ledger advances. A skip flag should either be dry-run/diagnostic only or write a failed/skipped liveness record without advancing state. Otherwise we create exactly the success-shaped error the workflow tries to avoid: a site marked handoff while the custom domain may not serve the built site.

Fourth, I am wary of an operator `--accept-pool-drift` path in the deployer. Pool drift can mean the operator intentionally changed labels, but it can also mean tokens/accounts are crossed in a way that defeats the account-rotation mitigation. For v1, halting with full context is enough. If drift acceptance is needed later, it should be an orchestrator or operator-command action with an explicit ledger event, not a deployer convenience flag hidden inside a per-site run.

Fifth, Claude's proactive quota checks are directionally good, but the plan should not depend on quota endpoints unless implementation verifies they expose the needed values for the token scopes this skill requires. The hard requirement should be: preflight counts existing Pages projects where available, warn at configured thresholds, and handle Cloudflare's actual failure responses with structured retry/halt behavior. "Remaining build quota for the month" should be written as an implementation-discovered enhancement, not a mandatory v1 invariant if the API surface is unavailable or plan-dependent.

Sixth, the `_headers`/`noindex` preview mitigation is sensible, but ownership needs care. The deployer should verify the built `dist/` contains the agreed header rules and record the preview URL without linking it in status surfaces. It should not modify `dist/`, and it should not silently add `_headers` at deploy time. The build/anonymize side owns emitted bytes; the deployer is the gatekeeper that refuses to ship them if required preview-indexing protections are absent.

Finally, Claude's `--json` recommendation needs tightening. I agree with using JSON wherever Wrangler documents it, especially project/deployment list. But `pages deploy` itself should not be treated as having a stable JSON output unless the pinned Wrangler version proves it. The deployer can record deploy stdout/stderr for forensics, then verify the authoritative deployment through `pages deployment list --json` or Cloudflare API. That avoids building the success path on terminal text.

My synthesis recommendation: merge Claude's account identity, deployment verification, freshness, project-name, preview-protection, concurrency, and hash-recording corrections; reject rollback as a v1 requirement; reject success-producing liveness skip; keep deploy-index as a Leaf 17 contract decision; and keep REST/API usage narrow but primary for custom-domain operations that Wrangler does not document non-interactively.

### Rebuttal Of Claude's Rebuttal

Claude's rebuttal usefully narrows several disagreements. I accept its A1/A2/A3 corrections outright: project list/create must be explicit and non-interactive, Cloudflare API should be primary for custom-domain attach/status, and promotion verification should use documented JSON surfaces such as deployment list rather than assuming `pages deploy --json`.

On `--skip-liveness-check`, Claude's second position is effectively the right synthesis: keep a diagnostic escape hatch, but never let it produce `handoff`. I would phrase the contract as: `skip_liveness_check` is allowed only when the operator wants the upload/domain-attach work to land while DNS or SSL catches up; the ledger records `deployed_unverified` or a halt-like `LIVENESS_SKIPPED` state; a later liveness-only resume advances to `handoff`. That resolves my original objection. The important invariant is not "no flag exists"; it is "no unreachable custom domain is recorded as handoff."

On rollback, I still disagree with keeping a `phases/rollback` partition slot if the body and acceptance criteria are deferred. In this framework, generated partitions are part of the advertised skill surface. A declared but unimplemented rollback mode is a footgun: operators will see it and reasonably assume it is supported during an emergency. If rollback is out of v1, leave it out of the generated handoff and file it as a follow-up/Leaf 16 coordination ask. If synthesis decides rollback is in v1, then it must land fully: target selection, production promotion, ledger update, deploy-log append shape, liveness, and tests. No placeholder mode.

On `09-network/deploy-index.json`, I still want synthesis to treat ownership as a real fork instead of assuming the deployer must own it. Claude is right that a network snapshot is useful for status, tear-down, and operator forensics. The question is whether the per-site deployer should maintain that aggregate while multiple site deploys may run concurrently, or whether Leaf 17 should maintain it from ledger transitions as the orchestrator of network state. If the deployer owns it, the plan needs schema, atomic-update semantics, corruption handling, and tests as first-class acceptance items. That cost may be worth it, but it is not "one cheap file write" once concurrent deploys and Windows locking are included.

On quota checks, I accept the v1 requirement in a narrower form. Preflight should count existing Pages projects where the Cloudflare API exposes that with the selected token scope, warn at `cf_account_quota_warn_threshold_pct`, and halt when a hard project limit is clearly exceeded before mutation. I would not require a "remaining monthly build quota" invariant unless implementation proves a stable endpoint and token scope can supply it. So: project-count quota in v1; build-quota forecasting as implementation-discovered if available; reactive structured handling remains mandatory for actual Cloudflare failures.

On account fingerprinting, Claude is right that first deploy and resume cover different windows. Keep both. Preflight fingerprinting catches crossed env vars before the first mutation; resume drift detection catches later config/account changes after a successful assignment was recorded. These should not be collapsed.

On `_headers`/preview `noindex`, I accept it as a binding coordination ask and deploy-time gate. The deployer should verify the agreed `_headers` rule exists in `dist/` and, when feasible, verify the served preview response carries the intended noindex signal. It must not add or repair headers itself because that would mutate the audited build artifact. The build/anonymize side owns bytes; deploy owns refusal to ship unsafe bytes.

On partition shape, I still prefer `prep/resolve-site-context` and `finalize/write-deploy-state` as explicit partitions if the generated skill is already partitioned. They are not merely stylistic: resolving site context is where config, ledger, domain, artifact paths, prior assignment, and dry-run inputs become one typed execution object; finalizing deploy state is where atomic ledger/deploy-log/deploy-index writes and failure recording live. Those are testable contracts, especially in a side-effecting deployer. I agree with Claude that `connectors/wrangler-project` should be split from `connectors/wrangler-deploy`; that split is non-negotiable after the non-interactive project-create correction.

Net: the merged plan should now have only a small number of real forks left. I would settle them as follows: keep diagnostic liveness skip but no handoff; exclude rollback unless fully implemented in this issue; decide deploy-index ownership explicitly with Leaf 17/status/tear-down consumers named; include project-count quota checks but not unproven monthly build-quota forecasting; keep both account fingerprinting and resume drift detection; keep preview noindex as a build-owned requirement with deploy-time verification.

## Addendum Log

- 2026-05-08: Initial independent planning position written from the planning brief, `issues/satellite-network/SERIES.md`, local framework conventions, and current Cloudflare Pages/Wrangler documentation.
- 2026-05-08: Rebuttal addendum written after reading Claude's independent planning position only, not Claude's rebuttal addendum.
- 2026-05-08: Second-order rebuttal written after the user explicitly requested a rebuttal of Claude's rebuttal.
