# Intake: completion-records

## Scope

Chart 4 of 14 in the 2026-11-20 full-autopilot session (signposts Taken 1 in forks/signposts.md, original in issues/chart/verify-red-tests). Seeds #763, #765, #773: completion records (recheck honoring accepted verification problems, enter-blueprint refusing unfinished records, checkpoint approval writing the next record). Seed-decision forks, if any, are written by fresh A at its map.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#763
- GitHub: Tamdoma/tamdoma-framework#765
- GitHub: Tamdoma/tamdoma-framework#773
- Operator: door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#763

# recheck-completion still blocks VERIFICATION_FAILED after every deliverable-verification problem is accepted; only advance-phase honors the acceptance, skipping the step commit

Source: Tamdoma/tamdoma-framework#763
URL: https://github.com/Tamdoma/tamdoma-framework/issues/763

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

After the operator accepted all 3 `checker:deliverable-verification:*` problems of a dispatch as `good enough`, the printed `recheck_command` still ends in the same block. `record-residue-acceptance.ts` output: `recorded` lists all 3, `refused` and `open` are empty. Then `recheck-completion.ts --step development-page-assembly-finalize ...` prints `recheck-completion: unresolved: Skill dev-build-astro blocked: VERIFICATION_FAILED — file: /website//src/pages/thank-you.astro, ...`. Korvat, 2026-11-20, Linux. The step was closed with `advance-phase.ts --from development-page-assembly-finalize`, which honors acceptance. That route skipped the step commit (`held: outputs never frozen — 15 paths`).

## Location

- `.claude/workflow/orchestrator/residue-triage.md:35-41`: "Running that printed `recheck-completion.ts` command is the close".
- `.claude/hooks/posttool/posttool-core.ts` around `:224-246`: `evaluateVerificationDisposition` returns `disposition: 'blocked'` whenever `!verificationResult.passed`, without consulting `residueDisposition`.
- `.claude/hooks/posttool/skill-completion.ts:425-426`: `verificationFailedResult` on any failed verification.
- By contrast, `openDeliverableProblems` (`deliverable-verification.ts:547-563`) excludes accepted problems, but it is used only in `userprompt/userprompt-controls.ts:105-124` (checkpoint), and `advance-phase.ts` excuses accepted failures (`:332-339`).

## Reproduction

Get any deliverable-verification failure, for example the conditional-output case filed alongside this one. Accept every `checker:deliverable-verification` problem, then run the printed `recheck_command`. Every time.

## Expected behavior

Accepted-current deliverable-verification problems excuse the completion in recheck, as `gateExcused` does for gate findings (`skill-completion.ts:379-387`). The documented close then runs shared promotion and the step commit.

## Urgency

The documented close path cannot finish any step whose only residue is accepted deliverable-verification problems. The workaround `advance-phase.ts --from` advances but skips the step commit and shared promotion, which the runbook warns against.

## Suspected cause

Agent view. The acceptance check exists for gate findings and checkpoints, but not in the completion path's deliverable disposition.
Files read: the installed copies above in the consumer repo (not the destination source).
Not inspected: whether shared-output skills lose promotion through the advance-phase workaround.
Related reports: Tamdoma/tamdoma-framework#339 (closed), where accepted checker residue blocked the next phase's dispatches. That was a freshness issue, a different mechanism. Searches: "recheck-completion deliverable-verification", "openDeliverableProblems", "deliverable-verification accepted residue", all states, limit 8.

## Source: Tamdoma/tamdoma-framework#765

# enter-blueprint refuses "Unfinished blueprint-mode records remain open" for a forked network-deploy attempt superseded by a later passing attempt, and recheck-completion refuses to close it ("completion already passed")

Source: Tamdoma/tamdoma-framework#765
URL: https://github.com/Tamdoma/tamdoma-framework/issues/765

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

On network `sun-aesthetic-2026-q4` (blueprint `satellite-network-v2`), `network-deploy` took 3 runs.

- Run 2 (handoff `.spec/workspaces/seo/orchestrator/handoffs/20261106T031000__network-deploy.json`, forked `dev-cf-pages-deploy` agent `a1540dc0902427859`) stopped while waiting on its own background work. It later delivered its report through SubagentHandback, with log `result: FAILED` (2 sites `LIVENESS_SETTLE_TIMEOUT`, then `NETWORK_INCOMPLETE`).
- Its `skill_dispatches` record in `.spec/workspaces/seo/orchestrator/.hook-state.json` was never claimed: `claimed_at`, `completed_at` and `completion_outcome` were all absent.
- Run 3 (`20261106T060000__network-deploy.json`) reconciled the pending deploys and passed, and the walk reached `phase: completed`.

Two weeks later, `bun .claude/workflow/scripts/enter-blueprint.ts technical-seo-audit` refused:

```
enter-blueprint: refused: Unfinished blueprint-mode records remain open: .spec/workspaces/seo/orchestrator/handoffs/20261106T031000__network-deploy.json
```

`bun .claude/hooks/scripts/recheck-completion.ts --step network-deploy --session 6f5894bd-7a15-41a6-b03f-6a55f1bc72ba --window .spec/workspaces/seo/orchestrator/handoffs/20261106T031000__network-deploy.json --opened_at 1793827397848` refused:

```
recheck-completion: refused: completion already passed (step 'network-deploy')
```

## Location

- `.claude/hooks/infrastructure/hook-state-checkpoint.ts:984-989` (the enter-blueprint refusal)
- `.claude/hooks/scripts/recheck-completion.ts:688-691` (`eligibility()`)
- Workflow: entering a new blueprint in a workspace whose previous walk completed.

Framework release `b47623a0343819b99223740f501c739aa2b1e5a2`. Linux, not Windows.

## Reproduction

1. Dispatch a forked phase worker that stops while its own background work is still running, then reports through SubagentHandback. Its record stays unclaimed.
2. Run a later attempt of the same phase that passes, then let the walk move on (here to `completed`).
3. Run `enter-blueprint.ts <other blueprint>`. It refuses on the old record.
4. Run `recheck-completion.ts` against that record. It refuses with "completion already passed".

Seen once.

## Expected behavior

Once a later attempt of the same phase has passed and the walk has moved on, the earlier unclaimed attempt does not block entering a blueprint, or `recheck-completion` can close it.

## Urgency

This blocks starting any new blueprint in the workspace, and no supported script retires the record. Workaround: the operator approved deleting that one record from `.hook-state.json` by hand, with a backup kept. After that, `enter-blueprint` succeeded.

## Suspected cause

The two checks disagree about the same record:
- `hook-state-checkpoint.ts:984-986` counts every record whose handoff is a blueprint handoff and whose `completed_at` is undefined as unfinished, whatever the current phase or any later attempt says.
- `recheck-completion.ts:690` returns `completion already passed` when `completion_outcome === 'passed'` or when `phaseNow !== phase`, so a record whose phase is already behind the walk is never eligible for replay.

The main condition is a record with no `completed_at` whose phase the walk has left. The contributing condition is the forked worker's late hand-back, which left the record unclaimed.

- Whose view: agent.
- Files read: `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (960-990 and 1264-1273), `.claude/hooks/scripts/recheck-completion.ts` (1-30, 166-191, 686-691). Both are the operator repo's vendored framework snapshot, not the destination source.
- Not inspected: why the run-2 record was never claimed by the PostToolUse or SubagentStop path, and `.claude/workflow/scripts/stop-excluded-worker.ts`, which might cover this case. A supported retire path there would disprove "no supported script".
- Related reports, all different in mechanism. Searched `Tamdoma/tamdoma-framework`, all states:
  - Query "unfinished blueprint-mode records", limit 10:
    - #534 (closed): a dispatch killed mid-run after a restart.
    - #291 (closed): a host-denied slot dispatch.
    - #124 (closed): abandoned mockup variants.
  - Query "unclaimed dispatch record superseded", limit 10: none.
  - Not found by these searches: #522 (closed), a forked batch that lost its PostToolUse lock.

## Source: Tamdoma/tamdoma-framework#773

# Checkpoint approval writes the next phase into the first nested "phase:" key in state.md frontmatter, so the real phase line keeps the old name and the next Approve is refused as a gate/phase mismatch

Source: Tamdoma/tamdoma-framework#773
URL: https://github.com/Tamdoma/tamdoma-framework/issues/773

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

On 2026-11-20, `technical-seo-fix` was entered in the `website` workspace with `enter-blueprint.ts technical-seo-fix`. The operator typed `Approve` at the `deliverable-discovery` checkpoint and the hook said "Checkpoint approved". After that, `.spec/workspaces/website/orchestrator/state.md` read:

- top-level `phase: deliverable-discovery` (unchanged) and `current_phase_index: 1`
- `url_indexing_status.phase: review-and-plan` (a nested key left from a July walk, earlier value `url-indexing`)

The next `Approve` (at review-and-plan) was refused:

```
Checkpoint gate technical-seo-fix:1:review-and-plan does not match current effective phase technical-seo-fix:1:deliverable-discovery; run .claude/workflow/scripts/reconcile-phase.ts to realign the saved phase
```

`reconcile-phase.ts` realigns by the saved phase name, so it moved `current_phase_index` 1 -> 0, back to `deliverable-discovery`, which would have repeated the loop.

## Location

`.claude/hooks/infrastructure/hook-state-checkpoint.ts:908-911`, in the checkpoint advance write:

```ts
.replace(/current_phase_index:\s*\d+/, `current_phase_index: ${nextIdx}`)
.replace(/phase:\s*\S+/, `phase: ${nextPhase}`);
```

Framework release `b47623a0343819b99223740f501c739aa2b1e5a2`. Linux, not Windows.

## Reproduction

1. A workspace state.md whose frontmatter has an indented `phase:` key inside a mapping (here `url_indexing_status:` at line 14) above the top-level `phase:` line (line 33).
2. Enter a blueprint whose first phase is a checkpoint, and approve it.
3. Observe that the nested key gets the next phase name and the top-level `phase:` does not change. The next approval is refused as a mismatch.

Seen once. It repeats on every checkpoint advance while the nested key sits above the top-level one.

## Expected behavior

A checkpoint advance rewrites only the top-level `phase:` field of the frontmatter, and nested `phase:` keys keep their values.

## Urgency

This blocks every checkpoint advance in a workspace whose state.md has an earlier nested `phase:` key, and it silently corrupts that nested record. Workaround used, with operator approval: back up state.md, restore the nested value to `url-indexing`, move the `url_indexing_status` block below the top-level `phase:` line, run `reconcile-phase.ts`, and approve again.

## Suspected cause

The `phase:` replace in `hook-state-checkpoint.ts:911` has no `^` anchor and no `m` flag, so it hits the first `phase:` substring anywhere in the frontmatter, including indented keys of nested mappings. The `current_phase_index` replace on the line above has the same shape, but no nested key of that name existed here. Other writers in the repo anchor the pattern, for example `.claude/workflow/scripts/run-variant-count-proofs.ts:541` uses `/^phase: .*$/m`.

- Whose view: agent.
- Files read: `.claude/hooks/infrastructure/hook-state-checkpoint.ts` (895-915), `.claude/workflow/scripts/reconcile-phase.ts` (header), `.spec/workspaces/website/orchestrator/state.md` (before and after). These are the operator repo's vendored framework copy, not the destination source.
- Not inspected: other progression writers (`upsertProgressionField`, `advance-phase.ts`) for the same unanchored pattern.
- Related reports: none found. Searched `Tamdoma/tamdoma-framework`, all states, limit 10 each: "phase regex nested frontmatter" returned none, "checkpoint approve wrong phase line" found nothing related, and "reconcile-phase" found #678 (closed, no rewind protocol), which is related but a different mechanism.

## Source: operator door message 2026-11-20 (A's terminal t1xr, /chart-issues args)

I need you to take a look at all the pulled issues.I need you to consolidate them and categorize them into their own charts. You will use the following consultants to resolve them: codex astra 6.2 high, agy neon high and claude code fable 5.2 high  You and the consultants will take a look at every issue from the systems perspective. Figure out how to resolve every problem without adding additional complexity by making everything elegant and smooth. Look at all the stock and flow analysis flows, all of the reinforcing and balancing loops in the system, and see where something is stuck. Anticipate potential breakages so nothing breaks. Full autopilot mode Even the signposts. The solutions that I marked as complete in the consumer repos should go like that, unless you find a mistake. Then you can fix it yourself in the chart. When you're done with every individual chart, nudge the w-framework to start the new "akrogon next".
