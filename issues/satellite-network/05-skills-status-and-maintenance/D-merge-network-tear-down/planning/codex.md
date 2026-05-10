# Position

The planning brief is directionally correct: this should be a net-new operator lifecycle skill that decommissions a whole satellite network through a deliberate two-stage flow, not a delete script and not a hidden maintenance side effect. The core shape should stay:

1. freeze the current network state into a complete archive,
2. push a deterministic link-removal build so the client-link footprint decays instead of vanishing,
3. enforce a cooldown window,
4. retire or record domain decisions and archive CF Pages projects,
5. leave a durable report and log that explain exactly what happened.

I recommend advancing with the plan after tightening several planning contracts before synthesis. The biggest corrections are not about adding scope; they are about making the existing scope less ambiguous and less likely to report success while cleanup work is still incomplete.

The first correction is the trigger model. The intent says "operator-triggered only" and the orchestrator planning slice in this worktree also models teardown as explicit lifecycle commands: `/pbn-teardown`, `/pbn-teardown-stage2`, and `/pbn-teardown-abort`. The planning brief should remove or narrow the "external scheduler" language. The skill can write a `stage_2_ready_at` marker into the report for a future scheduler to inspect, but v1 should not define scheduler execution as a supported trigger path. Stage 2 should run only from an explicit operator/orchestrator command with confirmation.

The second correction is stage-2 failure semantics. The current default says stage 2 continues past per-domain failures and still advances the ledger to `archived`. That creates a success-shaped state even when a domain retirement record or CF Pages archive action failed. The better v1 contract is: attempt every independent domain/project action so the report is complete, but only mark `tear_down_state = archived` when every required decision and archive action reached a terminal recorded outcome. If any required action fails, preserve the structured errors, keep the network in a retryable stage-2 failure/running state, and make the operator re-run stage 2 after fixing the cause. If the final synthesis wants to keep a single `archived` terminal state, then failed actions must be represented as explicit operator-approved residuals before that state is allowed.

The third correction is archive immutability. The brief currently places `tear-down-report.md`, `tear-down-report.json`, and `tear-down.log.jsonl` in the archive root while also requiring the archive content hash to remain identical between stage 1 and stage 2. Those two requirements conflict if the report/log are appended or finalized inside the hashed archive. Synthesis should define a clean hash boundary: either hash only the immutable snapshot subtree and keep mutable report/log files outside that manifest, or write reports/logs outside the archive root. I prefer `snapshot/` as the immutable subtree inside the archive root, with report/log siblings excluded from the snapshot manifest but still covered by their own schema validation.

The fourth correction is direct evidence for domain retirement. The Leaf 12 coordination addendum already says teardown should read `08-domain/purchase_log.json` to derive the Cloudflare Registrar workflow/domain record, assigned hosting account, and zone ids. That should become a first-class input and validation item, not just an addendum note. Stage 2 should not infer retirement targets from only a domain string in the ledger when the purchase log has the account and zone evidence needed to produce a debuggable CF action record.

The fifth correction is artifact paths. Status-report planning in this worktree confirms per-site maintenance output belongs under `09-maintenance/`, while the teardown plan still mentions `drip-suggestions.json` and drip history in places without a consistently pinned path. The teardown archive enumerator should be config/schema-driven, but the planning brief should still name the current known paths: per-site `08-domain/purchase_log.json`, per-site `09-deploy/deploy_log.json`, per-site `09-maintenance/` outputs, network `ledger.json`, network config, latest `STATUS.html`, and any network-level purchase/deploy indexes when present.

# Recommended Direction

Proceed with `admin-pbn-network-teardown` as the final skill name unless Claude surfaces a stronger naming argument. `admin-` is the right prefix because this is an operator lifecycle action with irreversible external side effects, not a development/build primitive.

Use `meta-create-skill` for the scaffold and keep the partitioned subroutine model. The current partition list is mostly sound, but I would adjust it before synthesis:

- Add `phases/cancel-pending` to the handoff list because the planning brief already commits to a distinct pending-network path.
- Add `prep/load-purchase-records` or fold that responsibility explicitly into `prep/resolve-network`; stage 2 needs purchase-log evidence before touching domain/project retirement.
- Add `validation/post-stage-2-failures` or strengthen `validation/post-stage-2` so failed domain/project actions cannot be hidden behind an `archived` ledger state.
- Keep link-removal patch logic in the deployer and invocation in this skill. That preserves DRY ownership: the deployer owns built-site mutation and CF Pages deployment mechanics; teardown owns lifecycle orchestration and audit/reporting.

Resolve the open forks this way:

1. Skill prefix: `admin-pbn-network-teardown`.
2. Cooldown advancement: explicit operator/orchestrator re-invocation only; record readiness timestamp for visibility, not scheduler execution.
3. Link-removal mode: surgical edit owned by deployer via `--mode=link-removal-only`.
4. Archive root: `.spec/workspaces/seo/archives/satellite-network/<network_id>__<timestamp>/`, with an immutable `snapshot/` subtree and mutable report/log siblings.
5. Archive hash: sorted file-list manifest over the immutable `snapshot/` subtree.
6. Retirement default: `let_expire`, with `transfer_out_pending` and `retain` as explicit operator-recorded decisions.
7. Stage-2 partial failure: attempt independent actions, record every error with structured context, but do not mark complete `archived` until failures are resolved or explicitly accepted as residuals.
8. Abort after stage 2 starts: refuse.
9. Restore link after abort: explicit `--restore-link` opt-in.
10. Link-removal implementation location: split ownership, patch in deployer, invocation in teardown.
11. Pending network: route to `phases/cancel-pending`, snapshot config/ledger evidence, do not invoke deployer.

# Risks

- **Success-shaped archival risk**: marking `archived` after partial stage-2 failures would make the operator think the network is fully retired while domains or CF Pages projects still have unresolved work.
- **Hash-boundary risk**: hashing an archive root that later receives report/log updates will either cause false immutability failures or pressure the implementation to exclude drift silently. The boundary must be explicit.
- **Trigger-drift risk**: any scheduler language weakens the "operator-triggered only" invariant and creates a path for irreversible cleanup without a visible operator decision.
- **Cross-leaf dependency risk**: this leaf depends on Leaf 11 deployer flags, Leaf 12 domain records, Leaf 13 status rendering, Leaf 15 drip refusal, and Leaf 1 schema additions. These asks need to be filed during synthesis, not left as implementation assumptions.
- **State-model risk**: the current enum does not clearly represent stage-2 failure with retry. Either reuse `stage_2_running` with a persisted failed-attempt report, or add a distinct retryable failure state during synthesis.
- **Ranking-window evidence risk**: the expected ranking-impact window is operator-facing. The implementation checklist correctly requires citations, but the plan should avoid presenting `[14, 60]` as authoritative until those sources are recorded.
- **Local-context risk**: the active worktree only contains this status/maintenance slice plus integration. Earlier referenced leaf plans are not all present locally, so any synthesis should treat the current plan's references to Leaves 1, 11, and 12 as inherited claims unless those files are available in the synthesis worktree.

# Simpler Alternative

The simplest acceptable version is narrower than the current brief but still satisfies the user's intent:

1. stage 1 snapshots a complete immutable `snapshot/` subtree,
2. invokes the deployer for link-removal-only redeploys,
3. writes a stage-1 report/log and ledger cooldown state,
4. stage 2 only records `let_expire` domain decisions and archives CF Pages projects after explicit confirmation,
5. abort only halts cooldown unless `--restore-link` is passed.

This simpler version should still include purchase-log evidence, hash-boundary clarity, retryable stage-2 failure handling, and the fixture clock. Do not simplify away the archive, graceful-decay deploy, cooldown enforcement, or structured report; those are the essence of the issue.

# Checklist

- [ ] Keep the skill name `admin-pbn-network-teardown` unless synthesis chooses a better operator-lifecycle name.
- [ ] Remove scheduler execution from v1 scope; keep only explicit `/pbn-teardown`, `/pbn-teardown-stage2`, and `/pbn-teardown-abort` entrypoints.
- [ ] Add `--confirm` as mandatory for stage 1 and stage 2, matching the orchestrator lifecycle checkpoints.
- [ ] Add `phases/cancel-pending` to the handoff bundle or remove the pending-network commitment.
- [ ] Define the archive layout with an immutable `snapshot/` subtree and mutable report/log files outside the snapshot hash boundary.
- [ ] Define the content-hash manifest as sorted per-file SHA-256 entries over the immutable snapshot subtree.
- [ ] Make `08-domain/purchase_log.json` a required stage-2 input for deployed/purchased sites; use it to derive CF account, Registrar workflow record, and zone ids.
- [ ] Pin known archive inputs: network config, ledger, per-site folders, latest `STATUS.html`, purchase/deploy indexes when present, per-site `08-domain/`, `09-deploy/`, `08-audit/`, and `09-maintenance/` artifacts.
- [ ] Keep stage 1 read-only against CF except through the deployer-owned link-removal deploy.
- [ ] Keep link-removal surgical and deployer-owned; teardown should not reimplement built-site patching.
- [ ] Require post-deploy proof from deploy logs: `link_removed: true`, `link_removed_at`, deployed project name, live URL, and deployed tree hash.
- [ ] Clarify whether `halted` sites with an existing live deploy receive link-removal deploys; skip only truly undeployed/pending sites.
- [ ] Define stage-2 retry semantics so unresolved domain/project failures cannot be hidden by `tear_down_state = archived`.
- [ ] Keep `let_expire` as the default retirement mode and ensure it performs no CF Registrar cancellation call.
- [ ] Keep `transfer_out_pending` as report/operator instructions only for v1.
- [ ] Refuse abort after stage 2 starts.
- [ ] Make `--restore-link` explicit and require the original link-included build from the snapshot.
- [ ] Add fixture-clock support via `--now <ISO8601>` for cooldown tests.
- [ ] File cross-leaf asks during synthesis for Leaves 1, 11, 12, 13, and 15.
- [ ] Add smoke tests for stage-1 archive completeness, cooldown refusal, elapsed stage-2, abort, abort with restore, pending-network cancel, immutable snapshot hash, report schema validation, and retryable stage-2 failure.

## Rebuttal Addendum

Claude's independent position agrees with the core architecture and strengthens the plan in several places. I accept most of those additions because they make the existing tear-down intent more verifiable rather than widening the product surface. The synthesis should merge them with Codex's stricter state and trigger corrections.

Where I agree with Claude:

1. **Live verification after link-removal deploy should be added.** My initial position required deploy-log proof, tree hash proof, and `link_removed_at`. Claude is right that those prove the deployer produced and uploaded the intended artifact, but they do not prove the public URL is serving the link-removed page. Because graceful decay is about what crawlers see, a `validation/post-deploy-live-verify` gate using `browser-core` is justified. The implementation should still keep deploy-log/tree-hash validation as the deterministic first check, then use live verification as the final stage-1 gate before advancing to `cooldown`.
2. **CF Pages archive needs per-operation status.** Claude's fixed archive contract (`unbind_custom_domain`, `suspend_deploy_hooks`, `rename_project`) is better than a single "archive succeeded" flag. It pairs well with my stage-2 retryable-failure correction: each operation must reach a terminal recorded status, and unresolved failures must keep the network out of final `archived` unless the operator explicitly accepts the residual artifact.
3. **Archive self-description belongs in the snapshot.** A README inside the immutable snapshot is a low-cost way to make the archive interpretable years later. It should be generated at stage 1, included in the sorted snapshot manifest, and never mutated during stage 2. Mutable stage reports/logs remain sibling files outside the hashed snapshot boundary.
4. **`link-plan.json` needs a schema-version gate.** Surgical edit depends on old link-plan evidence being understandable at tear-down time. If the deployer does not recognize the recorded `link_plan_schema_version`, it should refuse link removal rather than silently miss an injection type. This should be a coordination ask against the link-plan producers and DOM/build pipeline owners.
5. **Ranking-impact provenance should be explicit.** My initial position flagged the evidence risk; Claude's `value` plus `source` shape is the right schema-level fix. v1 should emit `source: research_default` until real crawl data exists, and operator overrides should require recorded reasoning.
6. **Fixture clock override should be gated.** A bare `--now` flag is too easy to misuse against the cooldown invariant. `--now` should be accepted only when `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` is present; production runs should reject it with a specific error.

Where I would adjust Claude's additions before synthesis:

1. **Live verification must be scoped to the link payload and canonical live URLs.** The check should not become a broad crawl/audit pass. It should fetch the exact URLs/pages that previously carried the client link, assert the recorded link payload is absent, and stop there. This preserves the non-goal that tear-down does not re-run quality audit or content evaluation.
2. **`not_supported_by_api` is terminal only when the report gives the operator a manual follow-up.** For CF Pages archive operations, terminal recorded status should not mean "done enough." If an operation is not supported by API, the report must record the exact manual action, residual risk, and whether operator acceptance is required before `archived`.
3. **The README should describe state, not duplicate the whole report.** The immutable snapshot README can include layout version, framework/version evidence, artifact map, and stage-1 link-removal summary. Stage-2 retirement decisions are mutable and should live in the report/log siblings, otherwise the README conflicts with the snapshot immutability boundary.
4. **Schema-version refusal needs an operator escape hatch, but not an automatic fallback.** If `link_plan_schema_version` is unknown, the skill should refuse by default and tell the operator which version was found. It should not automatically run a full content pass; that would violate the plan's deterministic surgical-edit default. A future explicit `--allow-full-content-pass` could be designed separately, but v1 can simply stop.
5. **Auto-renew checks should be warnings only for the default `let_expire` path, not hidden CF mutations.** Claude's risk section is right that `let_expire` is meaningless if auto-renew remains on. The skill should read and report auto-renew status and emit a hard warning when renewal is enabled. It should not disable auto-renew unless a future plan explicitly adds that side effect.

Net rebuttal position: synthesize both positions together. Claude's safety gates should be added, while Codex's state model corrections should remain binding: no scheduler execution in v1, immutable `snapshot/` hash boundary, purchase-log first-class stage-2 evidence, mandatory `--confirm`, pending-network `cancel-pending`, deployed-halted sites still receive link removal, and no final `archived` state while required stage-2 work is unresolved. With those merged, the planning forks are resolvable without asking the user for another decision.

## Rebuttal-of-Rebuttal Addendum

Claude's rebuttal largely resolves the debate rather than opening a new fork. I agree with the synthesis direction: merge Codex's stricter lifecycle/state model with Claude's verification and provenance gates. The remaining points are small but important because they decide whether the synthesized plan is an execution contract or a friendly description.

1. **"Terminal status" must not be confused with "safe to archive."** Claude's CF Pages archive contract correctly records `succeeded | failed | not_supported_by_api` per operation. The synthesis should state that `failed` and `not_supported_by_api` are terminal observations, not completed cleanup. They can support a final `archived` state only if the report records a residual artifact and the operator explicitly accepts that residual. Otherwise the network remains in a retryable stage-2 state.
2. **The immutable README cannot contain stage-2 retirement decisions.** Claude's rebuttal places the README inside `snapshot/`, which I support, but also says it can include retirement decisions. That conflicts with the hash boundary because stage-2 decisions happen after the stage-1 snapshot is frozen. The immutable README should describe the archive layout, framework version, snapshot timestamp, artifact map, and stage-1 link-removal summary. Stage-2 retirement decisions belong in the mutable report/log siblings.
3. **Live verification is a scoped crawl, not a new audit.** Claude's `browser-core` gate should be adopted, but it must fetch only canonical live URLs that previously carried the client link and assert the recorded link payload is absent. It must not evaluate content quality, layout, indexability, page performance, or unrelated links.
4. **Unknown link-plan versions should hard-stop v1.** Claude mentions an operator choice between re-authoring surgical logic or falling back to a full content pass. The synthesized v1 plan should not include automatic or flag-driven full content pass behavior. Unknown `link_plan_schema_version` means refuse with exact evidence and leave a coordination/repair task. Adding a full content pass is a separate future decision because it violates the deterministic surgical-edit posture.
5. **Auto-renew-on is not just informational.** I agree the skill should not silently disable auto-renew. But if `let_expire` is selected and CF reports auto-renew enabled, the domain has not actually been put on a path to expire. The report should record this as a residual requiring operator action or explicit operator acceptance before the issue can reach final `archived`.
6. **The v0.5 fallback should not enter the synthesized contract.** Claude's v0.5 cut is useful as a pressure-release note, but the actual planning brief should target the full v1. Deferring archive immutability, abort/cancel-pending, and post-stage-2 validation would remove protections that are central to this issue's user intent. If a future scope cut is needed, it should be a separate user decision, not an implied implementation option.
7. **Prefer a distinct retryable state over overloading `stage_2_running`.** Claude allows either `stage_2_failed` or reused `stage_2_running`. I recommend adding a distinct `stage_2_failed` enum value during synthesis. It makes illegal states easier to see in the ledger, status report, and orchestrator: running means currently executing; failed means stopped with retryable residual work.

Net second-round position: no user decision is needed. The synthesis should accept Claude's safety additions, apply the constraints above, and produce one tightened plan that is ready for approval.

## Addendum Log

- 2026-05-09: Initial independent planning position written from `planning/plan.md` and local repo context only. Claude's consultant file was not read for this pass.
- 2026-05-09: Rebuttal addendum written against Claude's independent planning position.
- 2026-05-09: Rebuttal-of-rebuttal addendum written against Claude's rebuttal addendum at the user's explicit request.
