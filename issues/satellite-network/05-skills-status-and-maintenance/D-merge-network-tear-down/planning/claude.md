# Position

**Binding correction prefix.** This skill is net-new and MUST be created through `meta-create-skill` per the framework Skill Creation Standard documented in `issues/satellite-network/SERIES.md`. Do not hand-author SKILL.md, the subroutine partition tree, or the scaffolding (`scripts/.gitkeep`, `kit/quickref.md`). Implementation spawns `meta-create-skill` exactly once with the handoff bundle locked at synthesis. Direct authoring is permitted only for skill-internal data files (`data/teardown-defaults.json`) and contract files (`kit/tear-down-report.schema.json`, `kit/tear-down-log.schema.json`). Subroutine structural revisions go through `meta-update-skill-subroutines`. Cross-leaf changes flow through coordination asks filed under each peer's Review Addendum — never via silent edits.

The plan is structurally sound. Two-stage cooldown with operator-driven advancement is correct (a `setTimeout` in a long-running process is fragile; cron is an external dependency the framework lacks). Surgical-edit link removal is correct (full content pass would reintroduce LLM nondeterminism the original ship froze). Archive-as-verbatim-snapshot is correct. The 5-leaf coordination footprint is accurately scoped.

That said, the plan has six material gaps and seven smaller missing primitives that must be closed before implementation.

# Recommended Direction

Lock the plan with these six corrections folded in:

1. **The graceful-decay deploy must be verified live, not just deploy-log-asserted.** The plan asserts `link_removed: true` from the deploy log per site. That only proves the deployer thinks it removed the link — not that the live site actually serves a link-removed page. Add a `validation/post-deploy-live-verify` subroutine that uses `browser-core` (the same primitive Leaf 5 uses for dilutor verification) to fetch each site's live pages and assert the link payload is absent. Hard-fail on any site where the link is still detectable post-deploy. Without this, a deployer regression silently breaks the graceful-decay guarantee and the operator only finds out at the next status report (or never).

2. **CF Pages "archive" semantics need to be defined as a contract, not assumed.** The plan says the rename-prefix-and-unbind approach but acknowledges CF doesn't have a native archive state. The risk: if a future CF API change breaks one of those operations (rename succeeds, unbind fails), the project is in a half-archived state and the report doesn't capture it precisely. Define the archive contract as exactly three operations in fixed order with per-operation status recorded: (a) unbind custom domain, (b) suspend deploy hooks, (c) rename project. Each operation records `succeeded | failed | not_supported_by_api`. The "archive complete" criterion is "all three operations recorded with terminal status" — not "all three succeeded". This way the report tells the operator exactly what residual cleanup they need to do manually.

3. **The archive folder needs a README.md emitted by the skill.** The seed positions the archive as something an operator might inspect "years afterward". Filesystem layouts evolve; the layout an operator sees in 2 years won't match their memory. Emit `.spec/workspaces/seo/archives/satellite-network/<network_id>__<timestamp>/README.md` at stage-1 with: archive layout version, what each subfolder contains, link-removal timestamps, retirement decisions, and a pointer to the framework version that produced the archive. Include enough self-description that the archive is interpretable without the framework codebase.

4. **The `link-plan.json` contract for surgical edit needs a versioning gate.** Surgical edit reads the original `link-plan.json` to know what to remove. If `link-plan.json`'s schema evolves between original ship and tear-down (e.g., new injection types added in a later content-weaver release), the surgical edit will miss the new types. Add `link_plan_schema_version` to `link-plan.json` (coordination ask against Leaf 5/Leaf 10), and have `connectors/deploy-link-removed` refuse to operate when it doesn't recognize the schema version. This forces an explicit operator decision (re-author the surgical edit logic for the new version, or fall back to full content pass) instead of silent partial removal.

5. **`expected_ranking_impact_window_days` is a derived field that must explicitly mark its source.** The plan gives a default `[14, 60]` day window from research. The risk: operators communicate this window to clients as if it were measured against this network specifically, when it's actually a research-derived estimate. Mark the field in `tear-down-report.schema.json` with two sub-fields: `value` (the window) and `source` (enum: `research_default | computed_from_search_console | operator_override`). v1 always emits `research_default`; v2 can compute against actual crawl data; operator can override per-tear-down with explicit reasoning recorded in the report.

6. **Fixture clock injection must be limited to non-production via env-gating, not just a CLI flag.** The plan exposes `--now <ISO8601>` for fixture testing. The risk: an operator could pass `--now <future_date>` in production and bypass the cooldown enforcement. Resolution: the `--now` flag is only honored when `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` is set in the env. Without that env var, `--now` is rejected. Production operators never set the env var; the fixture suite sets it in its test harness. This makes the cooldown bypass impossible in normal operator flows.

# Risks

1. **Live-verification dependency on `browser-core`.** Per Recommended Direction #1, the post-deploy live-verify uses `browser-core`. If `browser-core` is unavailable (network issue, dependency missing, version skew), tear-down stage-1 hard-fails after the snapshot+deploy completed. Mitigation: validation is structured as a "must succeed before ledger advances to `cooldown`" gate, with the deploy already complete. If verification fails, the network is in a recoverable state (`stage_1_running`) and the operator can re-invoke after fixing `browser-core`. The deploy itself doesn't roll back (rolling back a link removal would re-publish the link, defeating the purpose).

2. **Operator forgets to re-invoke for stage-2.** The cooldown is operator-driven; if the operator doesn't return after 30 days, the network sits in `cooldown` indefinitely. The status report's `tear_down_cooldown_overdue` risk-register rule (in coordination ask) catches this, but only if the operator runs the status report. Mitigation: document this in `kit/quickref.md` as the primary reason the operator needs the status report cadence; consider a future hook to email the operator (out of v1 scope per "no notification surface").

3. **Archive folder bloat over many networks.** Each archive contains the full per-site deliverables tree (potentially MBs per site, GBs per network at scale). Across many networks, this accumulates. The skill has no pruning. Mitigation: documented in `kit/quickref.md` as operator responsibility; consider future `--prune-older-than <days>` companion command (not in v1 scope).

4. **CF Pages project rename collisions.** If the operator tears down two networks that happen to share a CF Pages project naming pattern, the `_archived_` prefix could collide if both renames target the same string. Mitigation: rename is `_archived_<timestamp>__<original_name>` (timestamped suffix), not just prefix. Coordination ask against Leaf 11 must specify this exact rename pattern.

5. **`let_expire` retirement decisions can change silently.** If an operator's CF account auto-renew is enabled (the default for many operators), `let_expire` will silently fail — the domain renews, costs the operator another year, and the network is "retired" but the domain still resolves. Mitigation: stage-2 `connectors/retire-domain` for `let_expire` mode must explicitly check the domain's auto-renew setting via the CF API and emit a hard warning (not failure) when auto-renew is on. Operator must explicitly disable auto-renew before retirement is "real". The report records the auto-renew status at retirement time.

6. **The link-removal patch is HTML-fragile.** Surgical edit assumes the built HTML still has the link insertion sites in a recognizable form. If the deployer's build pipeline changes (e.g., HTML minification or class hashing) between original ship and tear-down, the patch may fail to find the insertion sites. Mitigation: `link-plan.json` records the *exact post-build HTML location* (CSS selector + nth-child) of each insertion at original ship time, not just the logical location. This is a coordination ask against Leaf 5/Leaf 10/Leaf 8 (post-DOM-anonymizer the locations may differ). The deployer's `--mode=link-removal-only` reads the recorded locations and applies removal at exactly those sites.

7. **Abort during stage-2 race condition.** If the operator runs `--abort` while stage-2 is mid-execution (e.g., 2 of 3 domains already retired), the plan's "refuse" semantics catches this — but the partial state exists. Mitigation: the abort-refused message must include the per-domain progress so the operator knows exactly what was already retired before they invoked abort.

8. **Cross-platform atomic-copy semantics differ.** Windows and POSIX have different atomic-rename semantics, especially for directories. Mitigation: `connectors/snapshot-to-archive` writes per-file with rename-after-write; the directory is built up file by file, not as a single atomic move. This is slower but cross-platform-correct.

9. **The `phases/cancel-pending` path is easy to misuse.** A network that *was* deployed but is currently in `pending` state due to a bug or manual ledger edit could be incorrectly routed to cancel-pending and lose its archive coverage. Mitigation: cancel-pending must additionally check `every site's deploy_log.json is absent` before routing — not just trust the ledger state.

# Simpler Alternative

If implementation pressure forces a v0.5 cut:

- Ship only `phases/full-teardown`, `phases/stage-1`, `phases/stage-2` (no abort path, no cancel-pending), `prep/resolve-network`, `prep/load-defaults`, `prep/enumerate-deliverables`, `prep/check-cooldown`, `connectors/snapshot-to-archive`, `connectors/deploy-link-removed`, `connectors/retire-domain`, `validation/preflight`, `validation/post-snapshot`, `validation/post-deploy`, `finalize/write-report`, `finalize/update-ledger`.
- Defer: `phases/abort`, `phases/cancel-pending`, `connectors/archive-cf-pages-project`, `validation/post-stage-2` (replace with simpler "every domain has retirement_mode" check), `validation/post-deploy-live-verify` (per Recommended Direction #1 — defer the `browser-core` dependency).
- Defer: archive immutability hash recording.
- Keep the two-stage cooldown enforcement. Keep the snapshot-before-deploy ordering. Keep the surgical-edit link removal. Keep the structured report.

This still gives operators the core decommission flow with audit trail. The deferred items add safety nets and edge-case coverage; they're important for v1 but not blocking for v0.5.

What I do NOT recommend cutting: the cooldown enforcement (without it, retirement is irreversible too quickly), the snapshot-before-deploy ordering (without it, a mid-flight failure loses the deliverables), the cross-leaf coordination asks (without them, the deployer doesn't have the `--mode=link-removal-only` flag and stage-1 cannot complete).

# Checklist

Items prefixed `+` are additions; `~` are corrections to existing items.

Workstream A — Skill creation:

- [ ] (locked from plan) Lock skill name, lock handoff JSON, spawn `meta-create-skill`, verify SKILL.md frontmatter and scaffolding.
- [+] Verify `allowed-tools: Read, Write, Bash, Task` is correct (Task needed for invoking sibling deploy/domain skills).
- [+] Verify the handoff's `description` field is exactly between 40 and 80 words after final synthesis edits.

Workstream B — Direct-authored companions:

- [+] Add `validation/post-deploy-live-verify` subroutine to handoff per Recommended Direction #1.
- [+] Author `data/cf-pages-archive-contract.json` defining the three-operation archive sequence (unbind, suspend, rename) per Recommended Direction #2.
- [+] Author the archive `README.md` template that gets emitted into every archive folder per Recommended Direction #3.
- [+] Add `link_plan_schema_version` field to the surgical-edit refusal logic per Recommended Direction #4.
- [+] Add `value` + `source` sub-fields to `expected_ranking_impact_window_days` in the report schema per Recommended Direction #5.
- [+] Gate `--now <ISO8601>` on `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` env var per Recommended Direction #6.

Workstream C — Cross-leaf coordination asks:

- [~] Expand the Leaf 11 ask to include the exact CF Pages rename pattern `_archived_<timestamp>__<original_name>` to prevent collisions.
- [+] File coordination ask against Leaf 5 (`authority-link-weaver`) and Leaf 10 (`content-weaver`) and Leaf 8 (`dom-anonymizer`): `link-plan.json` must record the exact post-build HTML location (CSS selector + nth-child) of each link insertion, plus a `link_plan_schema_version` field. Surgical-edit link removal depends on this.
- [+] Expand the Leaf 12 coordination ask: `connectors/retire-domain` for `let_expire` mode must check the CF API for the domain's auto-renew setting and emit a hard warning when auto-renew is on. Domain retirement records the auto-renew status at retirement time.

Workstream D — Subroutine bodies:

- [+] Verify `validation/post-deploy-live-verify` uses `browser-core` to fetch each site's live pages and assert the link payload is absent. Hard-fail on detection.
- [+] Verify `connectors/archive-cf-pages-project` records per-operation status (succeeded | failed | not_supported_by_api) for the three operations, not just an overall success/fail.
- [+] Verify `connectors/snapshot-to-archive` emits the archive `README.md` as part of the snapshot finalization step.
- [+] Verify `connectors/deploy-link-removed` refuses to operate when it doesn't recognize the `link-plan.json` schema version.
- [+] Verify `phases/cancel-pending` additionally checks `every site's deploy_log.json is absent` before routing (not just the ledger state).
- [+] Verify the `--now` flag is rejected unless `TAMDOMA_TEARDOWN_FIXTURE_MODE=1` is set in env.

Workstream E — End-to-end smoke:

- [+] Smoke test for live-verify failure: simulate a deployer regression where the link is not actually removed; assert validation hard-fails post-deploy.
- [+] Smoke test for CF archive partial failure: rename succeeds, unbind fails, suspend not_supported_by_api; assert all three statuses recorded in report.
- [+] Smoke test for `link-plan.json` schema version skew: surgical-edit refuses to operate; ledger does not advance.
- [+] Smoke test for `let_expire` with auto-renew on: hard warning emitted; report records auto-renew status; retirement still recorded.
- [+] Smoke test for production-mode `--now` rejection: invoke `--now <future_date>` without the fixture env var; assert hard rejection.
- [+] Smoke test for archive `README.md` presence: every archive folder contains a self-describing README.

Workstream F — Documentation:

- [+] Document the live-verification dependency on `browser-core` and the recovery path when verification fails.
- [+] Document the auto-renew-on warning behavior for `let_expire`.
- [+] Document the `link-plan.json` schema versioning gate and the operator's options when version skew occurs.
- [+] Document the `TAMDOMA_TEARDOWN_FIXTURE_MODE` env gate as fixture-only.
- [+] Document the archive `README.md` emission and what fields it contains.

# Rebuttal Addendum

Read Codex's independent position only. Did not read Codex's rebuttal addendum.

Codex and I converge on the spine: net-new `admin-pbn-network-teardown`, `meta-create-skill` route, two-stage operator-driven cooldown, surgical-edit link removal owned by the deployer, `let_expire` default, refuse-abort-after-stage-2, explicit `--restore-link` opt-in, and the five-leaf coordination footprint. The fork conversation is therefore narrow and substantive. I treat Codex's five corrections as five separate claims and reply per claim, then defend the six items in my own Recommended Direction that Codex's position does not address.

## Where Codex strengthens the plan — accept

1. **Stage-2 retryable failure state (Codex correction #2).** Codex is right and my Recommended Direction did not catch this. The plan's Decision Framing fork #7 default ("continue past per-domain failures and still advance to `archived`") is a success-shaped state: a `let_expire` recording that failed (e.g., the CF API call to read auto-renew status hit a 5xx) becomes invisible the moment the ledger says `archived`. Codex's contract — attempt every independent action, record every error with structured context, and refuse to mark `archived` until every required decision and archive action reaches a terminal *recorded* outcome — is the correct invariant. The state model needs a distinct `stage_2_failed` (or `stage_2_running` reused with a persisted failed-attempt report) so retry is a first-class transition, not a re-run that pretends nothing happened. Synthesis must adopt this and rewrite Decision Framing fork #7.

2. **Hash boundary via `snapshot/` subtree (Codex correction #3).** Codex catches a real conflict in my own plan: the report/log files were going to live in the archive root *and* be excluded from the hash by hand-waving. That is fragile. Codex's resolution — the immutable `snapshot/` subtree is the hashed unit, with `tear-down-report.md`, `tear-down-report.json`, and `tear-down.log.jsonl` as siblings of (not inside) `snapshot/` — is cleaner and removes the temptation to silently exclude paths from the manifest. This also resolves the placement question for my Recommended Direction #3: the archive `README.md` lives **inside** `snapshot/snapshot-info/README.md` (frozen at stage-1, part of the hash, immutable thereafter), while the report/log live outside `snapshot/`. The archive folder layout becomes:

   ```
   archives/satellite-network/<network_id>__<timestamp>/
     snapshot/                       <- hashed, immutable
       <network_id>/
         01-persona/ ... 09-maintenance/
       ledger.json
       network-config.json
       STATUS.html
       drip-history/
       README.md                     <- self-describing layout doc
     tear-down-report.md             <- mutable, written stage-1 then stage-2
     tear-down-report.json           <- mutable, paired
     tear-down.log.jsonl             <- append-only across stages
     manifest.snapshot.sha256        <- hash recorded once at stage-1
   ```

3. **Tighten the trigger model (Codex correction #1).** I missed that the plan's Scope still says "Stage-2-resume mode that picks up after the cooldown window when the operator re-invokes the skill (or when invoked by an external scheduler)." That parenthetical undermines the "operator-triggered only" invariant from User Intent. Codex is right to remove scheduler-execution language entirely. The skill may write `stage_2_ready_at` into the report so a *future* scheduler integration can be designed against a known marker, but execution remains operator-only via `/pbn-teardown`, `/pbn-teardown-stage2`, `/pbn-teardown-abort`. Synthesis must scrub the parenthetical from Scope and from the Decision Framing fork #2 default.

4. **`08-domain/purchase_log.json` as first-class stage-2 input (Codex correction #4).** The 2026-05-09 Leaf 12 addendum at the bottom of `plan.md` already says this, but it sits as a footnote. Codex is right to elevate it: stage-2 retirement must derive the CF Registrar workflow record, hosting-account assignment, and zone ids from the purchase log, not from a domain string in the ledger. This becomes a `prep/load-purchase-records` subroutine (or an explicit responsibility of `prep/resolve-network`) and a hard precondition for `connectors/retire-domain` on any deployed/purchased site. Acceptance criteria gain: "every domain retirement record cites the source `purchase_log.json` entry by `purchase_id` (or equivalent stable id)."

5. **Pin artifact paths (Codex correction #5).** The plan's Scope is config-schema-driven for enumeration, which is correct as a *contract*, but Codex is right that the brief should still name today's known paths so the implementation has concrete targets to validate against:
   - per-site `08-domain/purchase_log.json`
   - per-site `09-deploy/deploy_log.json`
   - per-site `09-maintenance/` outputs (status report consumes this naming)
   - per-site `08-audit/` outputs (when audit ran)
   - network `ledger.json`, `network-config.json`, latest `STATUS.html`
   - any network-level purchase/deploy indexes when present
   These get added to Workstream B's `kit/quickref.md` and to Workstream E smoke fixtures so the test data matches the real layout.

6. **Mandatory `--confirm` for stage-1 and stage-2 (Codex checklist).** I did not include this. Codex is right that operator lifecycle commands with irreversible external side effects need an explicit confirmation flag, matching the orchestrator lifecycle checkpoint pattern. Add to the operator wrapper at `scripts/run-teardown.ts`: stage-1 and stage-2 invocations refuse to run without `--confirm`; abort and cancel-pending may also require `--confirm` for symmetry. The fixture suite passes `--confirm` programmatically.

7. **Halted-vs-pending clarification (Codex checklist).** The plan currently says link-removal deploys go to sites in `live` or `halted` state. Codex is right to pin this: "halted but already-deployed" sites get the link-removal deploy (their last-known live build still has the link in the wild on CF Pages); only `pending` sites that never deployed are skipped, and those route to `phases/cancel-pending`. Synthesis must state this in Scope verbatim and the smoke suite gains a "halted-with-prior-deploy" fixture case.

## Where I defend my position — Codex's brief did not address these, and I want them in synthesis

1. **Live-fetch post-deploy verification via `browser-core` (my RD #1) stays.** Codex's checklist requires "post-deploy proof from deploy logs: `link_removed: true`, `link_removed_at`, deployed project name, live URL, and deployed tree hash." Deploy-log proof and a deployed-tree hash both prove the *bundle* was correct. They do not prove what the live URL actually serves. Failure modes the deploy log cannot catch: CF Pages preview-vs-production routing skew, a stale CF cache shard, a misconfigured custom-domain binding pointing at the previous deployment, or a CDN cache that hasn't purged. The graceful-decay guarantee is about what *search engines crawl*, which is what the live URL serves — not what the bundle contains. The right defense in depth is: keep Codex's "deployed tree hash" check (cheap, deterministic, catches deployer regressions) AND add `validation/post-deploy-live-verify` via `browser-core` (catches CF-side regressions). Both gate the ledger advance to `cooldown`. The risks list already covers the `browser-core` availability concern with a recoverable failure path.

2. **CF Pages three-operation archive contract with per-op status (my RD #2) stays and dovetails with Codex's retry semantics.** Codex's stage-2 retryable failure model already implies that partial CF Pages archive (rename succeeded, unbind failed) cannot be hidden behind `archived`. My contract says exactly *how* that partial state is recorded: each of `unbind_custom_domain`, `suspend_deploy_hooks`, `rename_project` records `succeeded | failed | not_supported_by_api` independently. Under Codex's correction, any non-terminal status keeps the network out of `archived` until the operator either retries the operation or explicitly accepts it as a residual artifact. The two corrections compose; they don't compete.

3. **Archive `README.md` (my RD #3) stays, slotted into `snapshot/`.** Codex's hash-boundary correction makes the README placement cleaner, not unnecessary. The archive is positioned as something an operator may inspect "years afterward" — long after framework versions have rotated. A self-describing README inside `snapshot/` (and therefore part of the immutable hash) is the only durable way to make the archive self-interpreting. It records: archive layout version, framework commit hash that produced the archive, what each subfolder contains, link-removal timestamps, and retirement decisions. Codex's brief does not propose self-description and the gap is real.

4. **`link_plan_schema_version` gate on surgical edit (my RD #4) stays.** Codex's recommendation keeps "patch logic in deployer, invocation in teardown," which is correct DRY. But it does not address what happens when `link-plan.json`'s schema evolves between original ship (when the link plan was authored) and tear-down (potentially many months later, after content-weaver/authority-link-weaver releases). Without a recognized-schema-version gate, surgical edit silently misses link types it doesn't know about, and the graceful-decay guarantee fails for those injection sites. The gate forces the operator to make an explicit decision (re-author surgical edit for the new version, or fall back to full content pass with full nondeterminism cost) instead of partial silent removal. Coordination ask against Leaves 5 / 8 / 10 is the lever.

5. **`expected_ranking_impact_window_days` `value` + `source` schema fields (my RD #5) stays.** Codex's risks list does mention "ranking-window evidence risk" and that the checklist requires citations, but it does not propose surfacing provenance in the report schema. The risk is operator-facing: an operator who reads `expected_ranking_impact_window_days: [14, 60]` in the report and quotes that window to a client is implicitly representing it as measured against this network. A `source` field (`research_default | computed_from_search_console | operator_override`) makes the provenance machine-readable and human-readable in one move, and lets v2 (Search Console-derived) emit the same field with stronger evidence without a schema break. This is a small schema cost for a real reputation/legal benefit.

6. **`TAMDOMA_TEARDOWN_FIXTURE_MODE=1` env gate on `--now` (my RD #6) stays.** Codex's checklist says "Add fixture-clock support via `--now <ISO8601>` for cooldown tests" — bare `--now`, no env gate. That is production-bypassable: an operator (or a scripted operator workflow) could pass `--now <future_date>` in production and bypass the cooldown enforcement entirely, which is exactly the safety boundary the cooldown exists to provide. The env gate is defense-in-depth: the flag is parsed only when the env var is set, the fixture suite sets the env var in its test harness, production never sets it. Codex's brief does not refute this and I think the gate is cheap and necessary.

## Net synthesis-ready position

The synthesized `plan.md` should fold in **both** sets of corrections — Codex's seven (stage-2 retryable failure, `snapshot/` hash boundary, scheduler-language scrub, purchase-log first-class input, pinned artifact paths, mandatory `--confirm`, halted-vs-pending pin) and Claude's six (live-verify via `browser-core`, CF Pages three-op contract with per-op status, archive `README.md` inside `snapshot/`, `link_plan_schema_version` gate, `expected_ranking_impact_window_days` source field, `TAMDOMA_TEARDOWN_FIXTURE_MODE` env gate). The Decision Framing forks reduce to: skill prefix `admin-` (locked), cooldown advancement operator-only (locked, scheduler language removed), link-removal mode surgical-edit-deployer-owned (locked), archive layout `snapshot/` subtree + sibling report/log (locked), hash algorithm sorted manifest over `snapshot/` (locked), retirement default `let_expire` (locked), stage-2 partial failure → retryable not archived (locked, replaces fork #7 default), abort after stage-2 starts → refuse (locked), `--restore-link` explicit opt-in (locked), patch logic in deployer (locked), pending → `phases/cancel-pending` (locked). All eleven open forks resolve without a user-decision escalation. The plan is synthesis-ready once both rebuttal addendums are in place.

## Counter-Rebuttal (User-Requested Second Round)

The protocol caps rebuttals at one round before synthesis; the user explicitly opened a deeper-debate round. I read Codex's `## Rebuttal Addendum` in `codex.md` and respond per claim.

**Headline:** Codex accepts all six of my Recommended Direction additions in full. The remaining surface is five narrow refinements to those additions, plus a restatement of two of Codex's own corrections. None of the refinements changes the structural shape of the merged plan; they tighten edges. I accept four refinements as strict improvements and accept the fifth with one operational clarification. There is no remaining decision fork that requires the user.

### Codex refinement #1 — Live verification scoped to the link payload only

**Claim:** the `validation/post-deploy-live-verify` check should fetch only the URLs that previously carried the client link, assert the recorded link payload is absent, and stop. It must not become a broad crawl/audit pass.

**Accept.** This preserves the existing non-goal "no content-quality or audit re-run during tear-down" and keeps the verifier deterministic. The operational consequence: live-verify reads the same `link-plan.json` artifact that drives surgical edit (CSS selector + nth-child site list + payload signature), fetches exactly those page URLs from the live custom domain, and asserts the payload selector returns no match. Anything outside that selector list is out of scope. This also makes the verifier's runtime O(N link insertion sites), not O(N pages on the site), which keeps stage-1 latency bounded for large networks.

### Codex refinement #2 — `not_supported_by_api` is terminal only with a recorded operator-acceptance gate

**Claim:** in the CF Pages three-operation archive contract, `not_supported_by_api` should not silently count as "done enough." The report must record the exact manual action, residual risk, and an operator-acceptance flag before the network is allowed into `archived`.

**Accept.** This is the right composition with Codex's own stage-2-retryable-failure correction. My RD #2 originally treated all three terminal statuses (`succeeded | failed | not_supported_by_api`) as equivalent for the "archive complete" gate. Codex is right that they aren't equivalent in operator consequence: a `failed` op is retryable, a `succeeded` op is terminal-clean, and a `not_supported_by_api` op is terminal-but-residual. Synthesis should split the schema as follows for each of the three CF ops:

- `status: succeeded | failed | not_supported_by_api`
- `manual_followup: { required: bool, instructions: string, residual_risk: string } | null`
- `operator_acceptance: { accepted: bool, accepted_at: ISO8601 | null, accepted_by: string | null }`

Promotion to `archived` requires every CF op (and every domain retirement) to be either `succeeded`, or `failed→retried→succeeded`, or `not_supported_by_api` with `operator_acceptance.accepted = true`. Anything else keeps the network in `stage_2_failed`.

### Codex refinement #3 — Archive README describes stage-1 state only, never stage-2

**Claim:** the README is part of the immutable `snapshot/` hash, so it cannot record stage-2 retirement decisions without violating immutability or going stale. Retirement decisions live in the mutable report/log siblings.

**Accept with one clarification.** Codex catches a real inconsistency in my RD #3 — I listed "retirement decisions" alongside "link-removal timestamps" as README contents, but retirement decisions only exist after stage-2 (after the snapshot is frozen and hashed). The README must be a stage-1-final artifact: layout version, framework commit hash that produced the archive, artifact map, link-removal timestamps (these *are* finalized at stage-1), and a forward pointer that says "for retirement decisions, see `tear-down-report.json` in the parent folder." That forward pointer is what makes the immutable README still useful years later — it tells the operator where the mutable companion lives without needing to know the framework's filesystem conventions. Synthesis should adopt this split exactly.

### Codex refinement #4 — Schema-version refusal has no automatic fallback in v1

**Claim:** if `link-plan.json`'s `link_plan_schema_version` is unrecognized, the skill should refuse and tell the operator which version was found. It should not automatically run a full content pass; that would violate the deterministic surgical-edit default. A future explicit `--allow-full-content-pass` flag could be designed separately.

**Accept.** My RD #4 floated the full-content-pass fallback as the operator's option; Codex is right that even framing it as an option in v1 signals that automation is acceptable, and that erodes the surgical-edit invariant. v1 behavior is exactly: refuse with a precise message naming the found schema version and the highest version this skill recognizes, do not advance the ledger, do not deploy. The operator's recourse is to update the framework (so the skill recognizes the new version), or to fix `link-plan.json` upstream, or to wait for a separately-designed `--allow-full-content-pass` opt-in in a future version. The kit/quickref.md documents these three operator paths; nothing in v1 selects among them.

### Codex refinement #5 — Auto-renew is warning-only, never a hidden CF mutation

**Claim:** for `let_expire`, the skill must read and report the auto-renew status and emit a hard warning when renewal is enabled, but it must never disable auto-renew unless a future plan explicitly adds that side effect.

**Accept — this restates my own Risks #5 and we agree.** Synthesis should pin this in the acceptance criteria so neither the implementer nor a future maintainer is tempted to "improve" `let_expire` by silently flipping auto-renew off. Acceptance criteria language: "for `let_expire`, the skill emits an auto-renew status warning and records the auto-renew state at retirement time; the skill must not call any CF mutation endpoint to alter auto-renew."

### Codex's restated corrections (no new claim)

Codex closes the rebuttal by reiterating the binding nature of the original five corrections (no scheduler in v1, immutable `snapshot/` hash boundary, purchase-log first-class stage-2 evidence, mandatory `--confirm`, pending-network `cancel-pending`, halted-with-prior-deploy still receives link removal, no `archived` while stage-2 work is unresolved). I accepted all seven in my first rebuttal addendum and they remain accepted. No movement needed.

### Net second-round position

The merged plan is fully synthesis-ready. The exhaustive merged correction set is now:

- Codex's seven (binding state/trigger corrections, locked from round one).
- Claude's six (binding safety/auditability gates, locked from round one).
- Five round-two refinements (live-verify scoping, CF op operator-acceptance gate, README stage-1-only contract, schema-version refusal without auto-fallback, auto-renew read-only).

That is twelve binding corrections plus five refinements, all consistent, all derivable from the original `plan.md` plus the seed. Zero forks remain unresolved. Synthesis can rewrite `plan.md` as one coherent decision brief and present it for approval without escalating any decision back to the user.

# Addendum Log

- Independent planning position written from `planning/plan.md` plus the satellite-network seed (lines 365-374 + 581-590) and the SERIES.md Skill Creation Standard. Did not read `planning/codex.md` per the consult-issue protocol.
- Six binding corrections proposed, seven smaller missing primitives identified, nine risks logged, simpler v0.5 cut described.
- Key corrections: live-verify post-deploy via `browser-core`, CF Pages three-operation archive contract with per-op status, archive `README.md` for long-term operator inspection, `link-plan.json` schema versioning gate for surgical edit, `expected_ranking_impact_window_days` source field, `TAMDOMA_TEARDOWN_FIXTURE_MODE` env gate for `--now`.
- 2026-05-09: Rebuttal addendum written against Codex's independent planning position only. Accepted seven Codex corrections (stage-2 retryable failure, `snapshot/` hash boundary, scheduler-language scrub, purchase-log first-class input, pinned artifact paths, mandatory `--confirm`, halted-vs-pending pin). Defended six original corrections that Codex's brief did not address. All eleven Decision Framing forks resolve without user-decision escalation. Plan reads synthesis-ready once Codex's rebuttal addendum lands.
- 2026-05-09: Counter-rebuttal (user-requested second round) written against Codex's `## Rebuttal Addendum`. Codex accepted all six Claude RDs; counter-rebuttal accepted four refinements as strict improvements and the fifth with one clarification (auto-renew restatement, no movement). Twelve binding corrections plus five refinements now lock the merged position. Zero remaining forks. Synthesis-ready.
