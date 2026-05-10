# Position

**Binding correction prefix.** This artifact is a blueprint manifest and MUST be created through `meta-create-blueprint` per the framework Skill Creation Standard documented in `issues/satellite-network/SERIES.md`. Do not hand-author `.claude/workspaces/seo/blueprints/satellite-network.md`. Implementation spawns `meta-create-blueprint` exactly once with the handoff bundle locked at synthesis. Direct authoring is permitted for the slash commands under `.claude/commands/pbn/*.md`, the operator runbook at `.claude/workspaces/seo/blueprints/satellite-network.runbook.md`, and the integration-test fixture under `.spec/workspaces/seo/fixtures/satellite-network/blueprint-integration-fixture/` — these are not skills, not subroutines, not blueprints. Cross-leaf changes (state machine enum, halt_reason field, lifecycle hooks) flow through coordination asks filed under each peer's Review Addendum — never via silent edits to leaves already in `D-merge`.

The plan is structurally sound and accurately reflects the integration boundary. The choice to lock slash commands as the operator surface is correct (matches existing framework UX, deterministic, testable). Phase parallelization decisions are correct. The idempotency contract (artifact-existence-plus-content-hash) is correct — that's the only semantic that makes "re-running on `live` is a no-op unless inputs changed" actually hold.

That said, the plan has six material gaps and seven smaller missing primitives. As the final integration leaf, this is the last chance to catch contract drift across the series, so the bar for completeness is higher than a typical leaf.

# Recommended Direction

Lock the plan with these six corrections folded in:

1. **The integration-test fixture must verify every upstream leaf's coordination ask was actually honored, not just that the blueprint runs.** The plan's Workstream F runs the fixture end-to-end and asserts artifacts exist. That doesn't catch the case where, for example, Leaf 13's `cast-pbn-status-report/data/risk-register-defaults.json` exists but doesn't actually contain the rule registered by Leaf 15's coordination ask. Add an explicit `validation/coordination-ask-audit` step in the integration test that walks every coordination ask filed across leaves 1-16, locates the target artifact in the merged framework, and asserts the asked-for change is present. Hard-fail with a precise list of unhonored asks. This makes Leaf 17 the audit point in practice, not just in principle.

2. **Phase 12 (network-human-gate) needs a defined timeout-and-stale path, not just "wait forever".** The plan describes the gate as a one-way operator action with no timeout. What happens if the operator walks away for 6 months and the CF API tokens in the prerequisites expire, or the audit's `deploy-readiness.json` becomes stale (e.g., a source data dependency rotated)? Resolution: the gate records `gate_opened_at` in the ledger; `/pbn-approve` refuses if `now - gate_opened_at > stale_after_days` (default 30) and forces the operator to re-run audit phase 11 first. This prevents the system from silently approving deploys against stale audit results.

3. **The runbook's "common failure modes per phase + recovery steps" section is the single most valuable thing the operator gets, and it needs concrete content, not bullet placeholders.** The plan checklist says "Author runbook" but doesn't specify what failure modes get documented. List them explicitly in the plan: per-leaf failure modes already known from each leaf's Risk sections (e.g., Leaf 12's `clientHold/serverHold` block, Leaf 5's dilutor verification timeout, Leaf 9's audit threshold drift, Leaf 11's CF rate-limit, Leaf 13's atomic-write race, Leaf 14's persona schema version mismatch, Leaf 15's calendar horizon overflow, Leaf 16's link-removal verification miss). Add a checklist line item in Workstream C: "Compile the per-phase failure mode table from each upstream leaf's Risks section into the runbook's recovery section."

4. **`/pbn-resume` semantics need a force-reset escape.** The plan says resume re-validates upstream prerequisites before re-running. What happens if the upstream artifact is *intentionally* invalidated (e.g., operator re-generated persona for site-3 manually because the original tone didn't fit)? Resume currently refuses, which is correct in the default case but blocks the legitimate reset. Add `/pbn-resume site-N --force-from-phase <N>` that explicitly drops downstream artifacts for that site and re-runs from phase N. The operator must pass the phase number explicitly (no auto-detect), so the action is deliberate. Document the data-loss implications in the runbook.

5. **The integration test for idempotency-with-input-change needs to assert the *correct* downstream phases re-run, not just "some downstream phases re-run".** The plan's checklist says "Modify the persona of site-2... assert phase 2 re-runs for site-2 and downstream phases re-run for site-2 only". That's correct in spirit, but the actual dependency graph is non-trivial: persona feeds into phase 5 (schema), phase 6 (dilutors), phase 7 (images), phase 8 (content). Phase 4 (DS pick) and phase 3 (IA) read persona but only persona's `brand_archetype` field; if only `voice_seed` changed, phases 3 and 4 should *not* re-run. Make the input-hash granularity per-field, not per-file. The integration test asserts the correct subset of phases re-runs based on which persona field changed.

6. **The status-report regeneration debounce is wrong at 5 seconds.** A 5-second window is too tight for a 10-site network: phase 11 (audit) of all 10 sites running in parallel produces 10 transitions in well under 5 seconds, but the *next* phase's transitions arrive 30-60 seconds later when the build phase completes. The 5-second window will fire 2-3 regenerations during what is logically one "audit complete" event. Resolution: replace the time-based debounce with a transition-class-based debounce — collect transitions until either the network reaches a stable state (no in-flight phase transitions for ≥ 2 seconds) OR a 30-second hard cap elapses, then emit one regeneration. This produces one regeneration per logical phase boundary, not per arbitrary time slice.

# Risks

1. **Coordination ask drift between leaves and integration time.** Leaves 1-16 each filed coordination asks against peers; over time, peers may complete and merge before the asks are honored, leaving stale references. This leaf's coordination-ask audit (per Recommended Direction #1) catches this at integration time, but the catch is late — the audit failure means the integration test fails on what should be a green path. Mitigation: run the coordination-ask audit as a standalone PR check on every leaf merge, not just on this leaf's integration test. (Out of v1 scope to wire that PR check; document as v2 follow-up.)

2. **Per-site parallelization can hit framework runtime limits.** A 10-site network with 4 parallel phases (2/3/4 + 5/6 + 9/10 + per-site phase 11) can spawn dozens of concurrent Task subagents. The framework's runtime may have undocumented concurrency limits (process count, file-handle count, Bun runtime memory). Mitigation: the integration test must run the 5-site fixture (in scope) to verify; for production-scale 10-20 site networks, add a `network_concurrency_cap` config field (coordination ask against Leaf 1) and document the operational impact in the runbook.

3. **The fixture deployer is not the real deployer.** The integration test uses a fixture deployer that records invocations without calling CF. This catches orchestration logic but doesn't catch CF API contract drift. Mitigation: pair the fixture-based integration test with a smaller `live-deploy-smoke-test` (1-site real deploy + immediate teardown) that runs nightly against the operator's own CF account. Out of v1 scope to wire automatically; document in the runbook.

4. **Slash command discoverability is poor by default.** Operators won't know what `/pbn-*` commands exist unless they read the runbook. The framework doesn't have built-in slash-command-listing UX in arbitrary contexts. Mitigation: add `/pbn` (no subcommand) that prints the command reference. Add the command list to the STATUS.html header (Leaf 13 coordination ask).

5. **Halt-on-failure has a partial-failure footgun.** When phase 14 (deploy) parallelizes across hosting accounts and one account hits rate-limit, that site fails. The other sites may have *succeeded* in deploying before the orchestrator notices the halt. The result: some sites are deployed, some aren't, and the network is in a half-deployed state. Mitigation: phase 14's per-site failure handler must record `deployed_at` for the partial successes; resume re-targets only the failed sites; the runbook documents that partial-deploy halt is a recoverable state.

6. **The lifecycle phase L2 (tear-down) trigger is operator-only, but Leaf 16's Risk #2 highlights "operator forgets to re-invoke for stage-2".** The orchestrator has no auto-recovery for a network in `cooldown` past its `tear_down_initiated_at + cooldown_days`. Mitigation: the status report's risk register (per Leaf 16 + Leaf 13 coordination) surfaces `tear_down_cooldown_overdue`; the runbook documents the recovery path (operator runs `/pbn-teardown-stage2` or `/pbn-teardown-abort`).

7. **The integration test's frozen seeds need to be stable across framework upgrades.** If a framework dependency (e.g., the LLM model used by persona generation) changes its tokenization or sampling, the same seed will produce different outputs and the integration test will fail spuriously. Mitigation: the integration test asserts artifact *shape* and *invariants* (e.g., "persona.json has valid JSON, contains brand_archetype, contains voice_seed"), not byte-for-byte content. The byte-for-byte determinism that Leaf 15 enforces is in the cadence engine, not the upstream LLM-driven content.

8. **The blueprint manifest is one file, but its prerequisites span 16 leaves + several existing skills.** Any breaking change to any prerequisite (e.g., `dev-build-astro` ships a v2 with incompatible CLI) breaks this blueprint silently — `bun run skills:scan` may not catch a CLI-flag-level change. Mitigation: document the prerequisite skill versions in the manifest (coordination ask against `meta-create-blueprint` to support per-prerequisite version constraints — out of v1 scope; document as v2 follow-up; for v1, pin via the runbook).

9. **The `/pbn-mark-handoff` v1 mode is a hidden mode-switch.** Per the seed, in v1 deploy may be operator-managed; this command marks completion. But the orchestrator's `live` state is reached via phase 14 (deploy), so a network "handed off" without phase 14 is not actually `live` per the state machine. Mitigation: `/pbn-mark-handoff` transitions the per-site state to a distinct `handed_off` value (not `live`), and the network state aggregates per-site states (network is `live` only when every site is `live`; mixed states get a `mixed_handoff` aggregate state). This is a coordination ask against Leaf 1 for the per-site state enum to include `handed_off`.

# Simpler Alternative

If implementation pressure forces a v0.5 cut:

- Ship the blueprint manifest with all 15 build-sequence phases but only 1 lifecycle phase (drop tear-down from the manifest in v0.5; it remains operator-callable directly via the Leaf 16 wrapper script).
- Ship 6 slash commands instead of 10: `/pbn-init`, `/pbn-status`, `/pbn-resume`, `/pbn-approve`, `/pbn-reject`, `/pbn-drip`. Defer `/pbn-teardown*` and `/pbn-mark-handoff`.
- Ship the runbook with the lifecycle diagram, command reference, and halt/resume documentation but defer the per-phase failure-mode table.
- Ship the integration test fixture with the build-sequence happy path + one halt-and-resume scenario + one human-gate scenario. Defer the idempotency-with-input-change test, the per-site rejection test, the lifecycle hook tests.
- Defer the coordination-ask audit (Recommended Direction #1).
- Keep the slash-commands-as-operator-surface lock. Keep the artifact-existence-plus-content-hash idempotency contract. Keep the human gate as mandatory.

This still gives operators the core network-build flow with halt/resume safety. The deferred items add safety nets, lifecycle automation, and audit discipline — important for v1 but not blocking for v0.5.

What I do NOT recommend cutting: the meta-create-blueprint route (without it, the manifest violates the framework Skill Creation Standard), the human gate (without it, deploy fires automatically and the operator loses control), the halt-on-failure semantics (without them, a per-site failure poisons the network silently), or the cross-leaf coordination asks (without them, the integration test fails at first run).

# Checklist

Items prefixed `+` are additions; `~` are corrections to existing items.

Workstream A — Blueprint manifest creation:

- [ ] (locked from plan) Lock blueprint name, lock handoff JSON, spawn `meta-create-blueprint`, verify manifest existence and validation.
- [+] Verify the handoff's `description` field passes the `≥ 20 chars` minimum required by the meta-skill.
- [+] Verify every `phases[*].skill` reference resolves to a skill in `D-merge` state at handoff-construction time (precondition; not just at meta-skill execution time).

Workstream B — Direct-authored slash commands:

- [+] Author `.claude/commands/pbn.md` (no subcommand) that prints the full command reference for discoverability per Risk #4.
- [+] Add `--force-from-phase <N>` flag handling to `.claude/commands/pbn/resume.md` per Recommended Direction #4.
- [+] Coordinate with Leaf 13 to add the slash command reference to the STATUS.html header (per Risk #4).

Workstream C — Direct-authored runbook:

- [+] Compile the per-phase failure-mode table from each upstream leaf's Risks section (Recommended Direction #3).
- [+] Document the partial-deploy halt recovery pattern (per Risk #5).
- [+] Document the cooldown-overdue recovery pattern (per Risk #6).
- [+] Document the prerequisite skill version pinning convention (per Risk #8).
- [+] Document the `/pbn-mark-handoff` v1-mode semantic and the `handed_off` per-site state distinction (per Risk #9).

Workstream D — Integration-test fixture:

- [~] Replace "assert phase 2 re-runs for site-2 and downstream phases re-run for site-2 only" with field-granular hash assertion: assert the correct subset of downstream phases re-runs based on which persona field changed (Recommended Direction #5).
- [+] Add fixture invocation for the coordination-ask audit (Recommended Direction #1).
- [+] Add fixture invocation for the timeout-and-stale gate (Recommended Direction #2).
- [+] Add fixture invocation for `--force-from-phase` resume (Recommended Direction #4).
- [+] Document fixture limitation: real `dev-build-astro` is in scope; real CF deploy is mocked. The `live-deploy-smoke-test` is a separate manual nightly path (Risk #3).

Workstream E — Cross-leaf coordination asks:

- [~] Expand the Leaf 1 ask to include: `gate_opened_at` field on network ledger (per Recommended Direction #2); `network_concurrency_cap` config field (per Risk #2); per-site `handed_off` state (per Risk #9).
- [+] File coordination ask against Leaf 13: STATUS.html header includes the slash command reference + a `/pbn` link (per Risk #4).
- [~] Replace the 5-second debounce coordination ask with a transition-class-based debounce contract per Recommended Direction #6.

Workstream F — End-to-end integration test:

- [+] Add coordination-ask audit step that walks every coordination ask filed across leaves 1-16 and asserts each is honored in the merged framework (Recommended Direction #1).
- [+] Add timeout-and-stale gate test: gate held open beyond stale window; assert `/pbn-approve` refuses with the precise reason; assert audit phase 11 re-runs after operator resolves.
- [+] Add `--force-from-phase` resume test: assert downstream artifacts dropped; assert phases re-run from the specified phase; assert no other site affected.
- [+] Add field-granular idempotency test: change only `voice_seed` (not `brand_archetype`) on persona for site-2; assert phases that don't depend on `voice_seed` (3, 4) do not re-run; assert phases that do (8) re-run.
- [+] Add discoverability test: invoke `/pbn` (no subcommand); assert command reference printed.
- [+] Add transition-class debounce test: simulate burst of 10 transitions in 1 second followed by no transitions; assert exactly 1 regeneration fires after the stable-state window elapses.

# Rebuttal Addendum

Pending rebuttal of Codex's independent planning position. Claude must read `planning/codex.md`'s independent position only — not Codex's rebuttal addendum — before writing this section.

# Addendum Log

- Independent planning position written from `planning/plan.md` plus the satellite-network seed (lines 394-398, 594-603, 605-625) plus the SERIES.md Skill Creation Standard plus the `meta-create-blueprint` SKILL.md inputs.required contract. Did not read `planning/codex.md` per the consult-issue protocol.
- Six binding corrections proposed, seven smaller missing primitives identified, nine risks logged, simpler v0.5 cut described.
- Key corrections: coordination-ask audit step in integration test (Leaf 17 is the framework's audit point in practice), human-gate timeout-and-stale path, runbook concrete failure-mode table compiled from upstream Risks sections, `--force-from-phase` resume escape, field-granular idempotency hashing (not file-granular), transition-class status-report regeneration debounce (not 5-second time-based).
- This is the final consultant position in the series — every cross-leaf coordination concern that surfaced across leaves 1-16 funnels through this leaf's integration test for verification.
