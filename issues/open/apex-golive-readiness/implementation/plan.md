# Implementation Brief

Status: Implemented — merge-ready, awaiting operator approval.

## Inherited Intent Snapshot

- Requested change: Upstream the three apex go-live fixes (connector record trimming, temp wrangler config placement/cleanup with failure diagnostics, placeholder-aware readiness) into `dev-cf-workers-deploy`, implementing the eight approved planning Decision items.
- Execution outcome sought: A `deploy_action: go_live` handoff for an apex custom domain completes end-to-end with schema-valid evidence; failed runs leave no temp-config residue and carry the redacted wrangler invocation in error evidence; placeholder-backed hostnames reach a live verdict without CNAME convergence.
- Why this implementation matters now: Consumer-side fix will be overwritten by the next upstream-preferred merge unless landed here.
- Constraints and exclusions: No consumer-app remediation; no weakening of any non-placeholder verdict path; no schema changes that admit provider metadata; no changes to secret handling — evidence artifacts stay secret-free, account credentials remain env-var-name references, failed-invocation stdout/stderr enter error evidence only in the runner's already-redacted form; no change to `wrangler-runner.ts`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Implementation synthesis approved by the operator.

## Implementation Scope

The four files named in the planning brief's Scope plus the test suite and the index rows: `cf-rest.ts`, `domain-readiness.ts`, `deploy-core.ts`, `contracts.ts`, `deploy-log.schema.json`, `deploy-error.schema.json`, `test/deploy-core.test.ts`, `reference-index.md`. Both consultants confirmed no new module, folder, or parallel evidence path is warranted: the connector, readiness classifier, go-live orchestrator, strict schemas, and single test file already own every affected responsibility (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`; `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts`).

## Non-Goals

Inherited unchanged from the planning brief: no consumer-app remediation; no weakening of `authoritative_dns_mismatch`, `resolver_stale`, or `dns_convergence_pending` for non-placeholder targets; no provider metadata admitted into evidence; secret handling untouched; `api_preserved` lane untouched beyond shared record trimming; `wrangler-runner.ts` untouched (the runner already records the redacted invocation before raising — the fix is retention in the caller).

## Deliverables

- Workstream A: shared placeholder primitives, the required `placeholder_backed` contract/schema propagation, the web-record-only authoritative-DNS observation, the placeholder-aware classifier and cert-pack gate, and the placeholder-preserving cutover planner — landed as one atomic semantic slice.
- Workstream B: project-root `.jsonc` temp-config lifecycle with guaranteed `finally` removal and single-point invocation capture; optional `wrangler_invocations` failure evidence through `DeployError`, `writeFailure`, and `deploy-error.schema.json`.
- Workstream C: connector-boundary `DnsRecord` trimming on both `cf-rest.ts` response paths, with direct dual-path unit assertions plus one end-to-end schema-validity case; `reference-index.md` row updates.
- Tests extended inside each workstream in `test/deploy-core.test.ts`; suite green plus `bun run hooks:typecheck` clean at every workstream boundary.

## Judge Synthesis

Both implementation positions converged on the planning Decision's substance; the debate was execution shape. Three forks closed:

1. **Atomic placeholder semantics beat a carrier-first stub (Codex's correction adopted, Claude's mechanism retained).** Claude proposed a suite-green first step that adds required `placeholder_backed` with a producer hardcoding `false`, deferring semantics. Codex objected that a durable checkpoint would then record `placeholder_backed: false` for the exact zones this issue repairs — type-correct but factually wrong evidence. The objection wins: the field's contract meaning is a fact about the zone, not about the collector's capability, and no checkpoint should misstate it. Claude's underlying constraint remains binding and is why the slice is wide: schema strictness is enforced only at runtime by `writeJsonAtomic` (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `writeFailure` and the go-live evidence writer), so the contracts, both schemas, the shared predicate, the real collector computation, the classifier branch, the cert-pack gate, the planner extension, and every fixture must land together as Workstream A. Ordered workstreams with suite-green boundaries replace "four independently deployable commits"; the lost bisect granularity between mechanical fixture churn and behavior is the accepted price of never checkpointing false evidence.
2. **Connector trimming is proven at the unit level and landed last (Codex's verification, Claude's ordering).** Codex is right that an end-to-end decorated-record test alone does not prove `createDnsRecord()` trims its response — rollback awaits that call without persisting the result (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `restoreDeletedRecords`) — so the existing REST test neighborhood gains provider-only fields on the mocked responses with exact six-field equality assertions for both `dnsRecords()` and `createDnsRecord()`. With unit proofs primary, ordering is genuinely free; trimming lands last so its single integration case (decorated records surviving evidence + snapshot validation through `runGoLive`) is written once against the settled go-live lane.
3. **Cleanup failure propagates, with the tradeoff named rather than inherited silently (both agreed; Claude's sharpening recorded).** The outer catch is `instanceof`-guarded: `ReadinessHalt` and `DeployHalt` get `writeFailure`, and only `DeployHalt` gates `restoreDeletedRecords`; any other error type writes no artifact and restores nothing (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `runGoLive` catch). A raw filesystem error thrown from the cleanup `finally` while a `DeployHalt` is in flight therefore replaces the halt and loses its error evidence and DNS restore. Decision: propagate anyway — suppression is forbidden fallback behavior and a failed removal is itself a real defect — and pin the ordinary failure path (cleanup succeeds, artifact written with redacted invocation, restore runs) with a test. The invocation flush precedes the `rm` inside the `finally` so the hoisted array is populated for the outer catch regardless of how the `finally` exits.

Mutually adopted refinements: reuse `isApexWebRecord` for the observation's web-record filter (its name-match is redundant for a name-scoped query but self-defending — `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `isApexWebRecord`); create the wrangler runner *before* entering the guarded body, since `assertWranglerVersion` currently runs between the temp write and runner creation and its failure must still reach a `finally` that can see the runner; hoist the run-level invocation array above the outer `try` — it is declared inside it today, invisible to the catch (`.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`, `runGoLive`).

## Risks

- **Runtime schema/code skew inside Workstream A.** Required `placeholder_backed` fails at runtime, not typecheck, until the producer and every non-skipped fixture carry it. Mitigation: the slice is atomic by design and its gate is the full suite, which exercises both `writeJsonAtomic` call sites.
- **Invocation double-counting.** A `finally` flush plus the existing success-only push would duplicate entries. Mitigation: the `finally` flush is the single capture point; the success-path push is removed; a test asserts exactly one invocation record on success.
- **Cleanup failure displacing the deploy halt.** Accepted and documented in Judge Synthesis item 3; the ordinary failure path is pinned by test; no suppression.
- **Planner/observation drift.** Both `recordAlreadyCorrectForWorker` and the observation's `matches_expected` accept placeholders; both must consume the one predicate exported from `domain-readiness.ts` — any local re-definition in `deploy-core.ts` recreates the drift the planning brief forbids. Verified by grep at the Workstream A boundary.
- **Mixed placeholder + Worker-target sets.** The all-placeholder helper returns false for a set containing a direct Worker CNAME, so such hostnames keep the normal resolver-convergence lane; pinned by test.
- **Fixture churn masking regressions.** Workstream A touches many fixtures; its classifier tests re-assert both `placeholder_backed: true` and `false` behavior explicitly rather than trusting fixtures.

## Ordered Execution Structure

Each workstream ends with the skill's `bun test` green and `bun run hooks:typecheck` clean.

### Workstream A — placeholder contract and semantics (atomic slice)

1. `domain-readiness.ts`: export `isPlaceholderRecordContent(content: string): boolean` (normalized `100::`/`192.0.2.1`, value-only per the operator-locked decision) and `allPlaceholderBacked(contents: string[]): boolean` (non-empty ∧ every-placeholder), beside the existing `normalizeReadinessTarget` export.
2. `contracts.ts`: add required `placeholder_backed: boolean` to the non-skipped `CustomDomainReadiness.authoritative_dns` object.
3. Both `deploy-log.schema.json` and `deploy-error.schema.json`: add `placeholder_backed` to `$defs.authoritativeDnsReadiness` properties **and** `required`.
4. `deploy-core.ts` `createGoLiveReadinessDependencies`: filter the name-scoped response with `isApexWebRecord`; compute `observed_target` and `placeholder_backed` (via `allPlaceholderBacked`) from that same filtered set; `matches_expected` = direct Worker-target match ∨ `placeholder_backed`.
5. `deploy-core.ts` `recordAlreadyCorrectForWorker`: extend to Worker-target match ∨ `isPlaceholderRecordContent(record.content)`; snapshot, rollback, and `restoreDeletedRecords` stay correct automatically because they derive from `deleted_records`.
6. `domain-readiness.ts` `classifyReadiness`: skip only the `resolverConvergenceProven` requirement when `placeholder_backed` is true; `authoritative_dns_mismatch` stays first, `resolver_stale` unconditional, SNI/cert and route checks mandatory. `collectCustomDomainReadiness`: `dnsConverged` becomes `matches_expected && (placeholder_backed || resolverConvergenceProven(...))`. Neither re-parses `observed_target`.
7. Update every readiness fixture and the `readinessDependencies()` helper in `test/deploy-core.test.ts`; add tests: placeholder apex reaches `ready` via SNI + routes without CNAME proof; placeholder zone with extra TXT record still detected (web-record filter); mixed placeholder + conflict previewed unaccepted (`placeholder_backed: false`) and planner deletes the conflict while preserving the placeholder; placeholder-backed hostname with failed SNI still collects cert-pack evidence; stale resolver still halts on a placeholder domain; non-placeholder CNAME regressions unchanged; evidence carrying `placeholder_backed` validates against both schemas.
8. Gate: full suite green; grep confirms no placeholder constant or normalization exists outside `domain-readiness.ts`.

### Workstream B — temp-config lifecycle and failure diagnostics

1. `deploy-core.ts`: add `rm` to the existing `fs/promises` import; hoist the run-level invocation array above the outer `try` so the catch can see it.
2. `runGoLive` config-declared lane: write the temp config to `path.join(handoff.inputs.project_root, "wrangler.go-live.<runId>.jsonc")` (extension last for wrangler's format inference; name disjoint from `WRANGLER_CONFIG_NAME`). Create the runner before entering the guarded body; wrap everything from the temp write through the durable-config rewrite in `try/finally`; in the `finally`, flush `wrangler.invocations` into the hoisted array (single capture point — remove the success-only push), then `rm(tempPath, { force: true })`. Durable `wrangler.jsonc` rewrite stays success-only.
3. `contracts.ts`: add `wrangler_invocations?: WranglerInvocation[]` to `DeployError`. `deploy-error.schema.json`: add a local `$defs.wranglerInvocation` mirroring the deploy-log definition plus optional top-level `wrangler_invocations` (top-level `additionalProperties: false` requires the explicit property).
4. `writeFailure`: optional invocations parameter, spread into the payload only when non-empty; passed at both catch call sites (`ReadinessHalt` and `DeployHalt`) so a post-deploy readiness failure also retains the performed invocation.
5. Tests: temp config under project root with `.jsonc` extension and absent after success and after deploy failure (extend the existing `WRANGLER_DEPLOY_FAILED` case); failed run's `workers-deploy-error.json` validates against the updated schema and carries the redacted invocation; exactly one invocation record on success.

### Workstream C — connector trimming and index rows

1. `cf-rest.ts`: one pure `toDnsRecordContract` mapper picking exactly `id`, `name`, `type`, `content`, `proxied`, `ttl`; applied per item in `dnsRecords()` and to the `createDnsRecord()` response (dry-run path already returns the contract-shaped input, so live and dry-run shapes unify).
2. Tests: extend the existing REST DNS tests with provider-only fields (`meta`, `created_on`, …) on the mocked responses and exact six-field equality assertions for both methods; one end-to-end case where decorated records survive `dns_preview`/`cutover_summary`/snapshot validation through `runGoLive`; grep confirms no other provider-shaped `DnsRecord[]` producer.
3. `reference-index.md`: update the `precutover-snapshot.schema.json` row wording ("exact deleted apex web records" → exact restorable contract fields) and spot-check the touched deploy-skill and `domain-readiness.ts` rows.

## Review Addendum

### Review - Codex

- Last review date: 2026-07-11
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex
- Addendum authored by: Codex
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check confirms every Codex and Claude required-fix item is verified and closed; implementation, grounding records, and regression coverage are merge-ready.

#### Fix Checklist

- [x] Refresh the post-implementation grounding record in both canonical plans.
  - [x] Update `planning/plan.md` `## Grounding Anchors` and `## Doc/Code Tensions` to describe the implemented connector trimming, placeholder semantics, temp-config lifecycle, failure invocation schema, and resolved index wording.
  - [x] Update `implementation/plan.md` `## Grounding Anchors` and `## Doc/Code Tensions` to the same current live truth; remove pre-implementation claims such as raw DNS returns, success-only invocation capture, and the missing error-schema invocation definition.
- [x] Add the missing mixed placeholder-plus-conflict observation regression proof in `test/deploy-core.test.ts`.
  - [x] Assert the pre-deletion A/AAAA/CNAME set reports `placeholder_backed: false` and `matches_expected: false` when it contains a recognized placeholder plus a genuine conflicting web record.
  - [x] Rerun the focused deploy suite and `bun run hooks:typecheck` after the test change.

### Review - Claude

- Last review date: 2026-07-11
- Checked by agent: Claude
- Checker LLM: Claude Fable 5 (claude-fable-5)
- Addendum authored by: Claude
- Issue state: C-ready
- Merge readiness: merge-ready, awaiting operator approval
- Summary: Re-check verifies all four repairs landed (Status line, tension 3 closure, grounding refresh in both plans, mixed placeholder-plus-conflict observation asserting `placeholder_backed: false` and `matches_expected: false`) and independently re-ran the suites green (68/68 deploy, 139/139 repo, typecheck exit 0); no open items remain in either subsection.

#### Fix Checklist
- [x] Refresh this plan's post-execution bookkeeping alongside the grounding refresh Codex requires.
  - [x] Update the top-of-file `Status:` line — it still reads "Synthesized — awaiting operator approval to become execution-ready" although execution is complete and the issue is in checking.
  - [x] Close `## Doc/Code Tensions` item 3 — it still says "(still open until Workstream C)" although the `reference-index.md` row is updated in the implementation diff.

Concurrence: Codex's stale-anchor item and its mixed placeholder-plus-conflict observation assertion item are both confirmed independently — the observation-level tests cover placeholder+TXT and placeholder+Worker-CNAME but never a placeholder plus a genuine conflicting web record, which plan Workstream A step 7 requires ("mixed placeholder + conflict previewed unaccepted (`placeholder_backed: false`)"). No duplicate checklist items are added for them; Codex's subsection carries them.

Verified clean this pass: connector trimming with exact six-field equality on both `dnsRecords()` and `createDnsRecord()` plus the decorated end-to-end case; placeholder predicate confined to `domain-readiness.ts` (grep gate); `resolver_stale` unconditional and only CNAME convergence skipped when placeholder-backed; both schemas carry required `placeholder_backed` and `deploy-error.schema.json`'s `$defs.wranglerInvocation` mirrors deploy-log's exactly; temp config at project root with `.jsonc` extension, runner created before the guarded body, single flush-then-`rm` `finally`, success-only durable rewrite, invocations passed at both catch sites; secret-redaction assertions retained; `wrangler-runner.ts` untouched. The sole scope addition — exporting `createGoLiveReadinessDependencies` — is justified by the planned observation-level unit tests.

Status: QA complete — ready to finalize.

- [x] Contract compliance: all three workstreams are implemented at the planned ownership seams, with no missed target file.
- [x] Regression review: placeholder, non-placeholder, rollback, durability, invocation, schema, connector, and secret-redaction paths are covered by live-code inspection and the focused 68-test deploy suite.
- [x] Scope review: changes are confined to the eight planned files; no parallel abstraction or redundant placeholder rule was introduced.
- [x] Placement and naming review: the connector mapper, readiness helpers, evidence fields, and temp-config lifecycle follow the existing module ownership and contract vocabulary.
- [x] Verification: focused deploy suite passes (68/68), repository suite passes (139/139), `bun run hooks:typecheck` passes, and `git diff --check` passes.
- [ ] Per-workstream boundary gates cannot be independently verified from the final uncommitted working-tree state. The combined final state is green; no functional gap was found.

Findings: no blocking or functional findings. The only residual verification gap is the absence of independently inspectable test/typecheck evidence at each intermediate workstream boundary; this does not block finalization because the atomic final diff and both relevant suites are green.

## Regression Checklist

- [x] Non-placeholder CNAME-target domains still yield `dns_convergence_pending`, `resolver_stale`, and `authoritative_dns_mismatch` exactly where they do today.
- [x] A direct Worker-target record mixed with placeholders keeps `placeholder_backed: false` and the normal CNAME convergence lane.
- [x] Mixed placeholder-plus-conflict zones stay unaccepted until the conflict is removed; the planner still deletes genuine conflicting web records.
- [x] Snapshot/rollback round-trip unchanged: preserved placeholders never enter `deleted_records`; restored records remain contract-shaped.
- [x] Durable `wrangler.jsonc` unchanged on failed deploy; rewritten only after success.
- [x] Exactly one wrangler invocation record in success evidence (no double capture).
- [x] `api_preserved` lane behavior unchanged beyond record trimming.
- [x] Evidence artifacts remain secret-free; invocation stdout/stderr appear only in the runner's already-redacted form.
- [x] No change to `wrangler-runner.ts`.
- [ ] Full skill suite green and `bun run hooks:typecheck` clean at every workstream boundary.

## Rollout Notes

- The `placeholder_backed` field is required in both readiness schemas from Workstream A onward; any external consumer of go-live evidence artifacts sees the new field immediately. No migration is needed — artifacts are per-run outputs, not stored state.
- Known accepted tradeoff: a cleanup (`rm`) failure in the go-live `finally` propagates and, because the outer catch is `instanceof`-guarded, displaces the in-flight halt's error artifact and DNS restore. This is deliberate (no suppression); the ordinary failure path is test-pinned.

## Done Means

An apex custom-domain `go_live` run driven purely by the framework's own scripts reaches a healthy, evidence-backed cutover; failed runs leave no temp-config residue while their error evidence carries the redacted wrangler invocation; placeholder-backed hostnames reach a live verdict without CNAME convergence while every non-placeholder verdict path is regression-pinned; the extended suite and typecheck are green.

## Grounding Anchors

- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/cf-rest.ts` — `toDnsRecordContract` trims `dnsRecords()` and `createDnsRecord()` responses to the exact six-field contract.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/domain-readiness.ts` — shared normalized placeholder predicates, unchanged verdict order, placeholder-aware convergence, and matching cert-pack gating.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — placeholder-preserving planner and web-record observation; hoisted invocation capture; project-root `.jsonc` temp config with flush-then-remove `finally`; optional invocation propagation through both failure catches.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` — `DnsRecord`, required readiness `placeholder_backed`, optional error `wrangler_invocations`, and `WranglerInvocation` shapes.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json` — strict readiness schema with required `placeholder_backed` and the canonical `$defs.wranglerInvocation` shape.
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json` — strict readiness schema with required `placeholder_backed`, optional `wrangler_invocations`, and a mirrored local `$defs.wranglerInvocation`.
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/paths.ts` — `WRANGLER_CONFIG_NAME` durable naming convention.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — dependency-injected readiness and go-live regressions for placeholder, mixed-zone, temp lifecycle, failure evidence, and connector trimming behavior.
- `.claude/docs/reference-index.md` — current deploy rows, including exact restorable contract-field wording for the precutover snapshot.

## Doc/Code Tensions

- The planning brief's temp-config decision ("wrap everything after the write in `try/finally`") did not surface that the live catch is `instanceof`-guarded, so a propagating cleanup error bypasses `writeFailure` and `restoreDeletedRecords` entirely (`deploy-core.ts`, `runGoLive` catch). Resolved in Judge Synthesis item 3: propagate deliberately, flush invocations before `rm`, pin the ordinary failure path.
- The planning brief's contract-propagation decision did not state that schema strictness is runtime-enforced (`writeJsonAtomic`), which forbids splitting the schema edit from the producer and fixtures. Resolved by the atomic Workstream A.
- The inherited snapshot index mismatch is resolved: connector trimming emits the schema's exact restorable contract fields, and `reference-index.md` now describes that current contract.

## Addendum Log

- 2026-07-11: Contract re-check by Claude (Claude Fable 5, claude-fable-5; addendum authored by Claude) — verified all four repaired items across both subsections against the live diff (grounding refresh in both plans, Status line, tension 3, mixed placeholder-plus-conflict observation test in commit `2f66b56f`); independently re-ran deploy suite 68/68, repo suite 139/139, typecheck clean; recorded `merge-ready, awaiting operator approval`; issue already `C-ready`, held without transition.
- 2026-07-11: Contract re-check by Codex (GPT-5 Codex; addendum authored by Codex) verified every required-fix checkbox across both reviewer subsections closed, re-ran the focused deploy suite (68/68, 304 assertions), typecheck, and diff check successfully, found no new issue, and recorded `merge-ready, awaiting operator approval` at `C-ready`.
- 2026-07-11: Implementation QA by Codex (GPT-5 Codex) verified both reviewers' C-fix repairs: both canonical plans now describe current live grounding truth, the implementation status and snapshot-index tension are current, and the mixed placeholder-plus-conflict observation asserts `placeholder_backed: false` and `matches_expected: false` before cutover; focused deploy suite 68/68 (304 assertions), `bun run hooks:typecheck`, and `git diff --check` pass; no new functional, scope, duplication, naming, or placement finding; intermediate per-workstream boundary evidence remains unchecked.
- 2026-07-11: Contract review by Claude (Claude Fable 5, claude-fable-5; addendum authored by Claude) — implementation verified compliant and green end-to-end (68/68 deploy suite, 139/139 repo suite, typecheck clean, grep gates clean); required fixes limited to plan bookkeeping staleness (`Status:` line, tension 3 closure); concurs with both open Codex items; issue already `C-fix`, held without transition.
- 2026-07-11: Contract review by Codex (GPT-5 Codex; addendum authored by Codex) found the runtime implementation and final suites green, but requires current-state grounding anchors/tensions in both plans and an explicit mixed placeholder-plus-conflict observation assertion; target state `C-fix`.

- 2026-07-11: Scaffold created at issue import.
- 2026-07-11: Implementation synthesis — brief rewritten as the merged execution plan from both independent positions and both rebuttals: three atomic workstreams (placeholder semantics as one slice per Codex's correction; temp-config/failure diagnostics with Claude's cleanup-failure tradeoff named; connector trimming last with Codex's dual-path unit proofs), suite-green boundaries. Awaiting operator approval.
