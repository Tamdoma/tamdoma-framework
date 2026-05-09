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

Pending rebuttal of Codex's independent planning position. Claude must read `planning/codex.md`'s independent position only — not Codex's rebuttal addendum — before writing this section.

# Addendum Log

- Independent planning position written from `planning/plan.md` plus the satellite-network seed (lines 365-374 + 581-590) and the SERIES.md Skill Creation Standard. Did not read `planning/codex.md` per the consult-issue protocol.
- Six binding corrections proposed, seven smaller missing primitives identified, nine risks logged, simpler v0.5 cut described.
- Key corrections: live-verify post-deploy via `browser-core`, CF Pages three-operation archive contract with per-op status, archive `README.md` for long-term operator inspection, `link-plan.json` schema versioning gate for surgical edit, `expected_ranking_impact_window_days` source field, `TAMDOMA_TEARDOWN_FIXTURE_MODE` env gate for `--now`.
