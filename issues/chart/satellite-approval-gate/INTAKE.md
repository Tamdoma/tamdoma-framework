# Intake: satellite-approval-gate

## Scope
Owns #100 (gate never armed) and #92 (stale halts, wrong next action). Two parallel leaves: manual-gate-entry, status-current-state.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#100
- GitHub: Tamdoma/tamdoma-framework#92
- Operator: 2026-09-28 "go seeds, make sure that the fixes aren't already in, and consolidate them properly."

## Source: Tamdoma/tamdoma-framework#100
# satellite-network: network-human-gate checkpoint is never armed, so /admin-satellite-approve always halts with SATELLITE_APPROVAL_GATE_MISSING

Source: Tamdoma/tamdoma-framework#100
URL: https://github.com/Tamdoma/tamdoma-framework/issues/100

Unverified intake.

## Observation
A satellite network that passes all audits cannot be approved through the documented command. Running `/admin-satellite-approve hoboken-nj-aesthetics-2026-q3` makes `resolve-gate.ts` exit 1 with:

```
SATELLITE_APPROVAL_GATE_MISSING: network_id=hoboken-nj-aesthetics-2026-q3
```

`getCheckpointGate()` returns nothing: `.spec/orchestrator/.hook-state.json` has no `checkpoint_gate` entry. Nothing is written, and the network is not marked approved.

State at the time:
- Workspace at phase `network-human-gate` (index 15).
- `network-deploy-readiness.json` `overall_status: pass`.
- Audit evidence fresh: `network_audit_completed_at` 2026-09-28T10:44:35Z, `audit_evidence_ttl_days` 30.

Reporter's reading of the code:
- The only production call site that arms a checkpoint gate is `setProgressionCheckpoint` in `.claude/hooks/posttool/posttool-core.ts`. That is line ~333 on release 44612466; on 281a0cd640b9df8510d4ef00a27d11b9dab2c395 the equivalent is the `state.checkpoint_gate = gate` block around line 411.
- It fires only after a skill completes, and only when `getMatchedPhaseIndex` matches a phase whose `skill` equals the completing skill's name and whose `checkpoint` is true.
- In `.claude/workspaces/seo/blueprints/satellite-network.md` the only checkpoint phase is `network-human-gate`, with `skill: manual`, `checkpoint: true` and `actor: user`. No skill named `manual` exists.
- The preceding phase, `network-preapproval-status` (`cast-satellite-status-report`), has `checkpoint: false`.
- So no skill completion ever arms the gate, whether or not the status phase runs.
- Meanwhile:
  - the `user-phase-gate` rule refuses every skill dispatch while the workspace is in `network-human-gate`;
  - the `admin-satellite-approve` skill is forbidden to call `setCheckpointGate`.
- As a result, no supported path reaches `per-site-domain-purchase`.

## Location
- Project on Tamdoma release 44612466; the same logic was also checked in 281a0cd640b9df8510d4ef00a27d11b9dab2c395.
- Workflow: satellite-network blueprint, `network-human-gate` → `/admin-satellite-approve` (`.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts`).
- Code: `.claude/hooks/posttool/posttool-core.ts`.
- Blueprint: `.claude/workspaces/seo/blueprints/satellite-network.md`.

## Reproduction
1. Run a satellite-network blueprint to `network-human-gate`, with a passing and fresh `network-deploy-readiness.json`.
2. Run `/admin-satellite-approve <network_id>`.
3. It halts with `SATELLITE_APPROVAL_GATE_MISSING`.

Frequency: reported as deterministic for every satellite-network run.

In this run the operator had skipped `network-preapproval-status` because of open issue #62. By the reporter's reading of the code above, that does not affect whether the gate is armed.

## Expected behavior
The documented approval command should be able to approve a network whose evidence is passing and fresh. The reporter suggests one of two ways:
- entering (or advancing into) a manual, `actor: user` checkpoint phase arms the checkpoint gate; or
- `resolve-gate.ts` arms and resolves the gate itself when the workspace is at that phase with passing, fresh evidence.

## Urgency
The network cannot be approved, which blocks domain purchase and deployment.

Workaround: none supported. The operator would have to hand-write `checkpoint_gate` into `.hook-state.json`.

Related but distinct: #99 (an in-flight run cannot be adopted after a framework update).

## Source: Tamdoma/tamdoma-framework#92
# cast-satellite-status-report shows superseded halts and "Continue build sequence" for audited sites at the approval gate

Source: Tamdoma/tamdoma-framework#92
URL: https://github.com/Tamdoma/tamdoma-framework/issues/92

Unverified intake.

## Observation
`cast-satellite-status-report` misreports site state at the pre-approval gate:

1. **Stale halts.** `scripts/gather-network-state.ts` takes a site's first `failed` `phase_log` entry (`ledger.phase_log.find(... status === 'failed')`), even when a later entry for the same site and phase completed. Two sites whose audits later passed were shown with `LIGHTHOUSE_RUN_FAILED` / `LLM_TIC_DETECTED` and "Resolve halt reason".
2. **Wrong next action.** `nextAction` has no case for `audited`, `awaiting_approval` or `approved`, so every audited, passing site says "Continue build sequence" at the approval gate.

A local fix (latest entry per site and phase; audited + pass → "Await operator approval") passes `bun run test:cast-satellite-status-report` with an added regression case.

## Location
`cast-satellite-status-report/scripts/gather-network-state.ts` (`gatherSite`, `nextAction`); satellite-network phase `network-preapproval-status`.

## Reproduction
Put one failed and one later completed `08-audit` entry for a site in the ledger, then render STATUS.html.

## Expected behavior
The report shows only current halts, and the approval step as the next action.

## Urgency
Misleads the operator on the page used for the human gate.

## Source: operator 2026-09-28
Round 1: "1a | 2a | 3a | 4 - When did this happen? Explain to me the issue that triggered this. I need to know and figure out why there would be a website that has no index at all. I'm asking because we have the landing pages workspace in the framework, which is built exclusively for landing pages. | 5a | 6 - But do we have any committing mechanism? How does it work? We need to commit fast and often. If you have something better, lease tell me and consult with B and C if needed. | 7a"

Round 2: "1a | 2a | 3a | 4a |"

## Agent findings
- #100 holds on v2: `satellite-network-v2.md:61-64` has `skill: manual, checkpoint: true`. `posttool-core.ts:399-411` arms a gate only when a completing skill matches a checkpoint phase. `resolve-gate.ts:187-189` halts without it. `advance-phase.ts` and `enter-blueprint.ts` never write `checkpoint_gate`. The fixture arms it by hand at `run-fixture-network.ts:803-806`, which hides the defect (A, B, C).
- #92 holds on v2: `gather-network-state.ts:204` takes the first failed entry, `:289-294` has no audited or approval case. `render-sites.ts:548-558` appends a failed entry per audit halt, so a repaired site keeps its old halt (B, C).
- live-replay criterion 2 stops at a pending `network-human-gate`, a phase position, and does not approve, so it is not blocked by this chart (A).
