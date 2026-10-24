# Intake: repair-batch-phase

## Scope

Destination: a repair batch for a `repairs_with` gate is no longer refused by phase-sequence for the repairing skill (#317). Part of the autopilot handed list (#313-#341); grouping recorded in issues/chart/resumed-agent-completion/CHART.md mode record.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#317
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

A new set of issues was pulled. Give me the overview of all of them and What they are all about and if we already tackled them, remove all the issues that were already tackled in the recent merges. Then I will decide whether we go to autopilot mode.

Let's do everything. Continue using slot b and slot c consultants. Do it all on autopilot.

bring them back
it's a must

And consult with them across all charts.

## Source: Tamdoma/tamdoma-framework#317

# Repair batch for a repairs_with gate is blocked by phase-sequence: "Unknown phase content-verify for skill write-satellite-batch"

Source: Tamdoma/tamdoma-framework#317
URL: https://github.com/Tamdoma/tamdoma-framework/issues/317

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

Blueprint `seo/satellite-network-v2` declares phase `content-verify` (skill `write-satellite-content`, route `verify`) with `repairs_with: write-satellite-batch`.

- Verify wrote `seo/satellite-network/metro-pain-clifton-2026-q4/_variant-review/repairs.json` with 2 `paragraphs` repairs (`site-2/about`, `site-9/about`, `cross_site_sentence_repeat`).
- `bun .claude/skills/_shared/scripts/batch-lane.ts repair <repairs> <handoff-dir> content-metro-pain-clifton-2026-q4 3 <objective-file> /.spec/writing/logs/write-satellite-batch content-verify write-satellite-batch .spec/workspaces/seo/orchestrator/handoffs/2026-10-20T10-45-00Z__content-verify.json` wrote 2 handoffs with `mode: blueprint`, `phase: content-verify`.
- Dispatching them with `Skill(meta-batch-slot-6)` and `Skill(meta-batch-slot-7)` is blocked:

```
[tamdoma][BLOCK][phase-sequence] Unknown phase "content-verify" for skill write-satellite-batch in blueprint satellite-network-v2
```

Platform: Linux, Claude Code 2.1.304. Not Windows-related.

## Location

- `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts` `skillPhaseDeclarationError` (~line 56)
- `.claude/hooks/validation/validate-phase-sequence.ts` `resolveNamedPhase` (~line 239, `phase-skill-mismatch`)
- Repair handoffs: `.spec/workspaces/seo/satellite-network/metro-pain-clifton-2026-q4/content-handoffs/round-3/content-metro-pain-clifton-2026-q4-r3-b1.json`, `-r3-b2.json`
- Gate handoff: `.spec/workspaces/seo/orchestrator/handoffs/2026-10-20T10-45-00Z__content-verify.json`

## Reproduction

1. Run a `repairs_with` gate phase that emits non-empty `repairs.json`.
2. Run `batch-lane.ts repair ... <gate-phase> <repairs_with skill> <gate-handoff>` as `.claude/workflow/orchestrator/parallel.md` Repair Lane step 2 prescribes.
3. Dispatch a generated handoff through a `meta-batch-slot-<n>`.

Frequency: 2 of 2 dispatches.

## Expected behavior

The phase-sequence guard accepts a phase's `repairs_with` skill for that phase, so the repair batch runs and the gate can be rerun and closed with `advance-phase.ts --from <phase> --gate-handoff <path>`.

## Urgency

Any `repairs_with` gate with findings cannot dispatch its repair batch through the documented lane, so the gate phase cannot close. Workaround: not yet chosen.

## Suspected cause

Both phase-sequence checks match only `phase.skill`. `skillPhaseDeclarationError` requires `phase.name === handoff.phase && phase.skill === skillName`. `resolveNamedPhase` returns `phase-skill-mismatch` when `phase.skill !== requestedSkill`. Neither consults `phase.repairs_with`. By contrast, `.claude/hooks/validation/validate-handoff-schema.ts` line 245 accepts `candidate.skill === h.skill || candidate.repairs_with === h.skill`, so the handoff schema check and the phase-sequence guard disagree.
Whose view: agent.
Files read: `.claude/hooks/infrastructure/enforcement/rules/phase-sequence.ts`, `.claude/hooks/validation/validate-phase-sequence.ts` (lines 225-250), `.claude/hooks/validation/validate-handoff-schema.ts` (lines 240-248), `.claude/hooks/infrastructure/phase-actor.ts` (`repairs_with` field), `.claude/workflow/orchestrator/parallel.md` Repair Lane.
Not inspected: whether a `repairs_with` gate ever dispatched repairs successfully after commit 969d8c8de (slot-pool-dispatch), or whether posttool attribution would accept the repair completion once past the guard.
Related reports: none found covering this. Tamdoma/tamdoma-framework#314 and #315 are other phase-close blockers on the same network with different mechanisms. Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-18 (limit 30), "phase-sequence repairs_with" (limit 10).

## Agent findings

None yet; opening map pending.
