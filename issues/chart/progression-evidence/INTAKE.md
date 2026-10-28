# Intake: progression-evidence

## Scope

Workflow progression judges proxy evidence instead of the authoritative record: terminal evidence (handback only), verification verdict (DONE vs FAIL), dispatch identity (launcher vs worker skill), checkpoint skip (needs a completion gate), business record update (create-only lane). Destination: framework repo, one standalone issue.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#424
- GitHub: Tamdoma/tamdoma-framework#426
- GitHub: Tamdoma/tamdoma-framework#444
- GitHub: Tamdoma/tamdoma-framework#430
- GitHub: Tamdoma/tamdoma-framework#445
- Operator: chart-framework door pane wA:pMT, 2026-10-27T19:03Z (autopilot switch-on, handed list = the 29 freshly pulled framework seeds)

## Source: Tamdoma/tamdoma-framework#424

# recheck-completion pruned-child replay (#378/#394) rejects every fork child "transcript does not end on a successful handback" because it accepts only a SubagentHandback result, not a normal final assistant reply

Source: Tamdoma/tamdoma-framework#424
URL: https://github.com/Tamdoma/tamdoma-framework/issues/424

Origin repo: MDConsultingNY/dr-v-wellness

Unverified intake.

## Observation

After updating to release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967, which includes the #394 fix, the pruned-child replay now finds every child transcript. It then rejects all 8 children:

```
recheck-completion: unresolved: child a3b02dd010c6d6c9b transcript does not end on a successful handback; ...
```

The same message appears for each of the 8 pruned children of parent worker `aacdfe91ed949830e`: a3b02dd010c6d6c9b, a60f54c3300844ae4, ade49d78f69343285, a39747cae8597c77e, a8e5022c7b582ec61, aff12f256f4b879cf, ad830d1a276e31bec and a37ca20365a680ab2.

Each child's `.meta.json` shows `agentType: "fork"`, `isFork: true`, `spawnDepth: 2` and `requestShape: "background"`.

- 7 children never call `SubagentHandback` (0 mentions in their transcripts). Each ends on an assistant message with `stop_reason: end_turn` and a normal completion report. Example from a60f54c3300844ae4: "Site-8 is reviewed, edited and reassembled. All 33 pages print `ASSEMBLY_OK`."
- a37ca20365a680ab2 calls `SubagentHandback` earlier, keeps working, and ends on an assistant `end_turn` text: "Disclaimer fix for sites 1 to 5 is done: 50 edits on 49 pages...".

None of the children has an open launch.

## Location

Network `dr-v-wellness-2026-q4`, blueprint `satellite-network-v2`, step `content-review`.

`bun .claude/hooks/scripts/recheck-completion.ts --step content-review` reaches `proveAbsentChildTerminal` in `.claude/hooks/scripts/recheck-completion.ts`, around line 275.

## Reproduction

1. A parent worker launches background fork children.
2. The children finish with a plain final assistant reply instead of a `SubagentHandback` call.
3. Their `agent_lifecycle` entries were pruned under the pre-#361 rule.
4. The parent's latest stop is `suspended`.
5. Run `bun .claude/hooks/scripts/recheck-completion.ts --step content-review`.

Result: every child is rejected. It fails every time.

## Expected behavior

The replay should accept a child that finished normally with a final assistant `end_turn` reply, no open launches and a timestamp before the worker stop. It should not require a `SubagentHandback` result. Then the deferred content-review progression can close, which is what #361 and #378 were meant to make possible.

## Urgency

Blocks `content-review` for the network, and `content-verify` cannot start after it. There is no legitimate workaround, because hand-editing `.hook-state.json` or the transcripts would forge lifecycle evidence. This is the third gap in the #361 → #378 → #394 recovery chain. Linux.

## Suspected cause

`proveAbsentChildTerminal` (`.claude/hooks/scripts/recheck-completion.ts` ~243-296) returns `transcript does not end on a successful handback` whenever `inspectWorkerTranscript(...).handbackMessage === null` (~275-276). `inspectWorkerTranscript` (`.claude/hooks/infrastructure/effort-evidence.ts:402`) sets `handbackMessage` only from a successful `SubagentHandback` tool result (`isHandbackResult` / `isSuccessfulHandbackResult`, ~300-326).

The live judging path accepts a second way to close a run. `lastEntryClosesRun` (`effort-evidence.ts:333-349`) also accepts a final assistant entry whose text equals the stop's `lastAssistantMessage`. A pruned child has no stored `lastAssistantMessage`, and the replay never added another rule for a plain final reply. So background fork children, which normally end on an assistant `end_turn` reply, cannot pass the replay.

Main condition: the replay accepts only a handback result. Contributing condition: the pruned children have no stored final-message record to compare against.

View: agent, confirmed by reporter.

Files read:
- `.claude/hooks/scripts/recheck-completion.ts`
- `.claude/hooks/infrastructure/effort-evidence.ts`
- the child transcripts and `.meta.json` under `~/.claude/projects/<project>/<session>/subagents/`

These are the copies installed in the consumer repo by `framework:update` (commit 8981a1dbe), not the upstream source checkout.

Not inspected: whether any other offer-state path inside `resolveHandbackOffer` would refuse these children. The offer check passed here, since the error comes after it.

Related reports:
- Tamdoma/tamdoma-framework#394 (closed): the previous gap in this replay, wrong child path. That fix enabled this one to surface.
- Tamdoma/tamdoma-framework#378: pruned-child replay introduced.
- Tamdoma/tamdoma-framework#361 (closed): forward-only pruning fix.
- Tamdoma/tamdoma-framework#305 (closed): different mechanism, SubagentHandback not offered.
- Tamdoma/tamdoma-framework#303 and #341 (closed): different mechanisms.

Searched Tamdoma/tamdoma-framework, state all, limit 10, with the queries "proveAbsentChildTerminal" and "successful handback", plus the filing account's reports from the last 2 days (limit 20). No report covers this failure.

## Source: Tamdoma/tamdoma-framework#426

# Blueprint advances past mockups-content-verify after test-verify logs a FAIL verdict, because the log says result: DONE and the phase has no repairs_with

Source: Tamdoma/tamdoma-framework#426
URL: https://github.com/Tamdoma/tamdoma-framework/issues/426

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

In blueprint `national-brand-website`, phase `mockups-content-verify` (test-verify, route `mockup-content`) wrote its log with a `FAIL` final verdict. Two of three mockup variants were missing writer paragraphs (no spaces around a `·` separator in 3 link rows each, so the coverage script did not match them).

The posttool hook still advanced the workflow to `mockups-impeccable-audit`. Nothing stopped or routed the FAIL. The operator only noticed by reading the log, fixed the HTML by hand, and reran the coverage script (pass, matched=168, missing=0). The phase log still records FAIL.

## Location

- Blueprint `.claude/workspaces/website/blueprints/national-brand-website.md`, phase entry lines 85-88 (`mockups-content-verify`, `skill: test-verify`, `route: mockup-content`, no `repairs_with`)
- Log `.spec/workspaces/website/logs/testing/test-verify/2026-10-27-klobuk-mockup-content.md`: frontmatter `result: DONE`, `## Final Verdict` → `FAIL`
- Hook `.claude/hooks/posttool/skill-completion.ts`

## Reproduction

1. Run the mockups batch so at least one variant leaves out a writer paragraph.
2. Run `mockups-content-verify` through test-verify.
3. The log ends `FAIL` with `result: DONE`, and the phase advances to `mockups-impeccable-audit`.

Seen once, 2026-10-27.

## Expected behavior

A FAIL verdict from a verification phase stops progression or opens a repair, instead of advancing like a PASS.

## Urgency

Missing client copy can reach later phases and the client review without any gate noticing. Workaround: read every test-verify log by hand and rerun the check after fixing.

## Suspected cause

Agent's view. `.claude/skills/test-verify/SKILL.md:235` says a completed run is `result: DONE` "whatever the verdict" and the PASS/FAIL verdict lives only in the Final Verdict section. `skill-completion.ts` (outcome comment near line 255-262) blocks only on a missing log, residue coverage, `HALT:`, `status: failed`, or a failed verification gate. So a FAIL verdict with `result: DONE` reads as success. Phases with `repairs_with` route a FAIL through `repairs.json`, but `mockups-content-verify` has no `repairs_with`, so the verdict is not consumed anywhere.

Files read: `.claude/skills/test-verify/SKILL.md`, `.claude/skills/test-verify/subroutines/verify/mockup-content-coverage.md`, the blueprint phase list, `skill-completion.ts` outcome comment. This is the consumer's installed copy (framework last updated 2026-10-24), not the upstream source.

Not inspected: whether a later verification gate in `skill-completion.ts` reads the Final Verdict for some routes, and whether other `test-verify` phases without `repairs_with` behave the same.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states, limit 8, queries "test-verify FAIL", "verdict FAIL result DONE", "verify phase advances", "FAIL verdict progression", "content coverage FAIL", plus own reports since 2026-10-25.

## Source: Tamdoma/tamdoma-framework#444

# network-rendered-review cannot close: an old pooled-slot execution hard-break is never replaced by a later clean test-rendered-satellite-batch run of the same units

Source: Tamdoma/tamdoma-framework#444
URL: https://github.com/Tamdoma/tamdoma-framework/issues/444

Origin repo: MDConsultingNY/albert-yang-facial-plastic-surgery

Unverified intake.

## Observation

`bun .claude/workflow/scripts/advance-phase.ts --from network-rendered-review --manifest seo/satellite-network/ayang-pbn-2026-q4/08-review/review-manifest.yaml` refuses with `triage hard-break e57cbd66ced0d151 (execution-failure) for phase network-rendered-review (disposition: hard-break)`.

The hard-break fact (`hard_breaks["23f4b4bfa2520564"]`, recorded 2026-10-19) is from an earlier round's dispatch `08-review/handoffs/rendered-review-r2-b1.json`. That dispatch ran through pooled slot `meta-batch-slot-1` and failed: `inject-context: handoff file missing: /seo/…/rendered-review-r2-b1.json`. Its attempt record has `skill: "meta-batch-slot-1"`. The r2-b1 handoff file exists on disk today.

The current round's `rendered-review-r4-b1.json` covers the same 10 units (site-1 to site-10) in the same phase and blueprint. It ran via `test-rendered-satellite-batch`, with `completion_outcome: "passed"` and no failure_evidence. The break stays live anyway.

A re-dispatch of r4-b1 through `meta-batch-slot-1`, to match the break's skill, is refused by pretool-skill with `log-collision` (the declared log already holds a DONE log). The r2-b1 log also exists. Hard-breaks are never acceptable, so `record-residue-acceptance.ts` cannot clear it either.

## Location

`.claude/hooks/infrastructure/residue-triage.ts` `hardBreakReplaced` (~line 640) and `factDispatchSkill`, read by `.claude/workflow/scripts/advance-phase.ts` (blocking triage problems, ~line 741). Phase `network-rendered-review`, blueprint `satellite-network-v2`, framework release 8e87f3ad9b7ebaea7f81d44e797eda0889e08967, Linux.

## Reproduction

1. Have a rendered-review batch dispatched through a pooled slot (`meta-batch-slot-N`) fail at context delivery, which records an execution hard-break.
2. In a later round, run a batch covering the same units through `test-rendered-satellite-batch` to a clean pass.
3. Run `advance-phase --from network-rendered-review --manifest …`. It refuses on the old hard-break.

Seen once, on network ayang-pbn-2026-q4.

## Expected behavior

A later clean run of the same phase, blueprint and unit scope replaces the break, whichever entry skill (pooled slot or worker skill) launched either run, so the phase can close.

## Urgency

The network cannot leave network-rendered-review by the documented close. No workaround found: the matching-skill re-dispatch is blocked by log-collision, and hard-breaks cannot be accepted.

## Suspected cause

Agent view. `hardBreakReplaced` admits a candidate from another window only when `record.skill === factSkill`. `factSkill` is resolved from the break's attempt record as `meta-batch-slot-1`, the pooled slot. The replacement run's record skill is the worker skill `test-rendered-satellite-batch`, so it never qualifies, even though the handoff phase, blueprint and unit coverage all match. Contributing: pooled-slot and direct worker dispatches record different skill names for the same work.
Files read: residue-triage.ts (`hardBreakReplaced`, `attributedProblems`, `attemptEvidenceClear`), advance-phase.ts (triage blocking loop, `dispatchBreakBlocking`), `.hook-state.json` (`hard_breaks`, `attempt_records`, `skill_dispatches` for r2-b1 and r4-b1), and the r2-b1, r4-b1 and r4-b2 handoffs. All are installed framework copies in the consumer repo.
Not inspected: `factDispatchSkill` precedence beyond its live-record/handoff/attempt order, and whether the slot skill maps to its worker anywhere else.
Related reports: Tamdoma/tamdoma-framework#295 (closed) is a different false killed-run record at phase close. Searched Tamdoma/tamdoma-framework, all states, for "hard-break meta-batch-slot", "hardBreakReplaced", "hard-break never replaced", "pooled slot hard break", "execution-failure advance-phase refused" and "triage hard-break rendered-review" (limit 8 each). No match.

## Source: Tamdoma/tamdoma-framework#430

# CHECKPOINT OVERRIDE: SKIP is refused "no live checkpoint gate to skip" on a checkpoint phase whose skill never ran, so an unreachable lens-client-review cannot be skipped

Source: Tamdoma/tamdoma-framework#430
URL: https://github.com/Tamdoma/tamdoma-framework/issues/430

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Workspace `website`, blueprint `national-brand-website`, current phase `lens-client-review` (index 20, `skill: dev-lens-connector`, `checkpoint: true`). The operator is the client and had already approved the chosen mockup, so they asked to skip the Lens review.

- Typing `CHECKPOINT OVERRIDE: SKIP` returns `CHECKPOINT OVERRIDE: SKIP refused: no live checkpoint gate to skip.` (`.claude/hooks/userprompt/userprompt-controls.ts:205-213`).
- `checkpoint_gate` is null because the gate for a non-manual checkpoint phase only arms when its skill completes. `dev-lens-connector` never ran because Lens is not set up (`.spec/shared/infrastructure/partner.yaml` is missing, so even the doctor route would halt with `MISSING_PARTNER_IDENTITY`).
- A `mockups-refine` run made with `skipped_phases: ["lens-client-review"]` on the handoff was allowed to dispatch, but its completion was refused as `stale-phase-completion`, and the phase did not move.
- The only way left is to hand-edit `phase` in state.md, and the framework forbids that.

## Location

`.claude/hooks/userprompt/userprompt-controls.ts` `handleCheckpointOverride`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (`armManualCheckpointGateForPhase`, `resolveGateTransition`), blueprint `national-brand-website` phase `lens-client-review`.

## Reproduction

1. Reach `lens-client-review` in `national-brand-website` without a Lens partner identity.
2. Type `CHECKPOINT OVERRIDE: SKIP`.
3. It is refused with "no live checkpoint gate to skip." This happens every time.

## Expected behavior

The operator can skip a checkpoint phase whose skill never ran, using the same checked transition as a normal skip, which already checks phase match, entry time and `approval_required`.

## Urgency

The walk is blocked at `lens-client-review` for any project that does not use Lens or where the operator is the client. No sanctioned workaround is known. A local hook patch is the only way past it.

## Suspected cause

`handleCheckpointOverride` reads `getCheckpointGate()` and refuses when it is null. Gates arm on phase entry only for `skill: manual` phases (`armManualCheckpointGateForPhase` returns null unless `entered.skill === 'manual'`). For other `checkpoint: true` phases the gate arms only when the skill completes. So a checkpoint phase whose skill cannot run has no gate, and SKIP has nothing to resolve. `skipped_phases` on a later handoff only lets the dispatch pass the phase-sequence hook and does not advance state.
Whose view: agent.
Files read: `.claude/hooks/userprompt/userprompt-controls.ts`, `.claude/hooks/infrastructure/hook-state-checkpoint.ts`, `.claude/workspaces/website/blueprints/national-brand-website.md`. These are the installed framework copy in the consumer repo (last updated 2026-10-24), not the destination source.
Not inspected: whether upstream already arms gates on entry for non-manual checkpoint phases after 2026-10-24.
Related reports: Tamdoma/tamdoma-framework#229 (SKIP accepted but did not advance, a different failure that is now closed). Searched Tamdoma/tamdoma-framework, all states, queries "CHECKPOINT OVERRIDE SKIP", "lens-client-review skip", "no live checkpoint gate", "skip checkpoint never ran", "Lens not configured skip", limit 8-10, plus my reports since 2026-10-25.

## Source: Tamdoma/tamdoma-framework#445

# An operator decision made after info-gathering cannot update an existing business record: integrations/google-analytics.yaml is outside every skill produces list, and the business record lane is create-only

Source: Tamdoma/tamdoma-framework#445
URL: https://github.com/Tamdoma/tamdoma-framework/issues/445

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-data-extraction-prep`, release 8e87f3ad. At info-gathering the operator declined analytics, so `.spec/shared/business/integrations/google-analytics.yaml` holds `measurement_id: null`. Later the operator chose GA4, and a property was created (measurement ID known). Recording the IDs was refused three ways:

1. A direct Write: `[tamdoma][BLOCK][user-phase-write] Phase development-data-extraction-prep does not allow business writes. Business writes open only during info-gathering`.
2. `arch-create-analytics-config` with `outputs.business_paths: [.spec/shared/business/integrations/google-analytics.yaml]`: `handoff-business-path-undeclared: ... is not in arch-create-analytics-config produces`. No SKILL.md `produces` lists that file.
3. `admin-add-business-records`: create-only. `decideRecordLaneWrite` refuses because "the record file already exists".

The operator had to edit the file by hand outside the agent.

## Location

`.claude/hooks/validation/business-write-gate.ts` (`decideBusinessWrite`, `decideRecordLaneWrite` lines 302-319), `admin-add-business-records`, `arch-create-analytics-config` produces, and `dev-build-astro/subroutines/analytics/apply-config.md`, which reads the IDs from that file and halts `MISSING_ANALYTICS_ID`.

## Reproduction

1. Finish info-gathering with analytics declined (IDs null).
2. Later in the walk, try to record real GA4/GTM IDs through any agent path.
3. Every path is refused. This happens every time.

## Expected behavior

Not provided. The reporter needs a sanctioned agent path to change an existing business record after an operator decision, for at least the integrations file, which the build reads.

## Urgency

Medium. The build cannot get analytics IDs without a manual operator edit. Workaround: the operator edits the file by hand.

## Suspected cause

Business writes outside info-gathering are allowed only for declared outputs. The integrations file is in no skill's `produces`, and the record lane added for missing records is create-only by design (`decideRecordLaneWrite`). An existing record that an operator decision must change has no lane.
Whose view: agent.
Files read: `business-write-gate.ts`, `admin-add-business-records/SKILL.md`, `arch-create-analytics-config/SKILL.md`, `dev-build-astro/subroutines/analytics/apply-config.md`. These are the installed release in the consumer repo, not the destination source.
Not inspected: whether `enter-blueprint.ts --at info-gathering` could be used without resetting later approvals.
Related reports: Tamdoma/tamdoma-framework#179 (same file, but there it was absent at preflight; closed with merge ef896529), Tamdoma/tamdoma-framework#333 (missing records, closed by the create-only business-record lane, which does not cover updates). Searched Tamdoma/tamdoma-framework, all states, queries "google-analytics.yaml", "business-write-gate integrations", "user-phase-write business records", limit 8.

## Source: operator 2026-10-27T19:03Z

I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process.

## Agent findings

Opening map (A and B blind, merged): [map-merged.md](../satellite-design-lane/slots/map-merged.md). Chart-specific findings live in forks/.
