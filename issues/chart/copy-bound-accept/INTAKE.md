# Intake: copy-bound-accept

## Scope

Destination framework. The documented accept / repair_again decision for a VERIFY_COPY_BOUND finding applies on the rerun of the unchanged verdict, and the closed gate advances (#535).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#535
- Operator: door pane t5 (herdr-app session infra), 2026-11-03T12:45Z, autopilot switch-on

## Source: Tamdoma/tamdoma-framework#535

# content-verify: accepting a VERIFY_COPY_BOUND residual halts VERIFY_COPY_VERDICT_INVALID "new finding names no changed page", so the operator decision path cannot close the gate

Source: Tamdoma/tamdoma-framework#535
URL: https://github.com/Tamdoma/tamdoma-framework/issues/535

Origin repo: MDConsultingNY/metro-pain-centers

Unverified intake.

## Observation

On 2026-11-03, content-verify for network `metro-pain-clifton-2-2026-q4` (blueprint satellite-network-v2) routed copy repairs in rounds 1 and 2. The next recheck verdict (gate handoff `2026-11-03T12-45-00Z__content-verify`) carried one new finding with no `reference`. It named the changed page site-3/home plus site-5/home. The run halted `VERIFY_COPY_BOUND` and recorded awaiting ref `f0`.

The operator answered with a decisions file `{"decisions":[{"reference":"f0","choice":"accept","reason":"..."}]}` and reran the same command with no page or verdict change:

```
bun .claude/skills/write-satellite-content/scripts/verify-network.ts metro-pain-clifton-2-2026-q4 .spec/workspaces/seo/orchestrator/handoffs/2026-11-03T12-45-00Z__content-verify.json <decisions.json>
```

It exited 1 with `VERIFY_COPY_VERDICT_INVALID: new finding names no changed page: "<finding text>"`. No `repairs.json` was written.

## Location

`write-satellite-content` route `verify` (`subroutines/phases/verify.md` sections 4–5), script `.claude/skills/write-satellite-content/scripts/verify-network.ts`.

## Reproduction

1. Run a content-verify copy cycle until round 2 has routed repairs.
2. Write a recheck verdict with one new finding (no `reference`) naming a page changed by the round-2 repair. The run halts `VERIFY_COPY_BOUND`.
3. Write an `accept` decision for the awaiting ref and rerun `verify-network.ts` with the decisions file as the third argument, changing nothing else.

Observed once. Frequency otherwise not provided.

## Expected behavior

Per `verify.md` section 5, an `accept` (or `repair_again`) decision for a bound or residual finding applies on the rerun of the unchanged verdict and closes the gate with `repairs: []` plus the operator disposition, without the verdict file being edited.

## Urgency

Every network whose copy cycle reaches the round bound gets stuck at content-verify. The documented operator decision cannot be applied.

Workaround used: set `findings[0].reference = 0` in `00-network/copy-verdict.json` (the finding's index in the stored snapshot) and rerun with the same decisions file. It then wrote `repairs: []` with the disposition. A further closing verify dispatch was also needed, because `advance-phase.ts --from content-verify --gate-handoff` refused the halted gate record ("carries failure_evidence and is neither superseded nor accepted") even after `recheck-completion.ts` reported the step completed.

## Suspected cause

Supported hypothesis:

1. The `COPY_BOUND` halt path in `verify-network.ts` (around lines 2505–2512) calls `persist()`.
2. `persistedCycle` (around lines 2470–2480) stores this run's verdict as `verdict_snapshot` and the collected judged entries as the new `baseline`.
3. On the decision rerun, the unchanged verdict still has no `reference`, so `copyFindingReferences` (around line 1916) returns null for it.
4. The accept skip in `routeCopyVerdict` (around line 2046) matches consumed decisions only by snapshot reference, so it does not fire.
5. The new-finding branch (around lines 2060–2069) then compares the named pages against the baseline the halt just advanced. It finds no changed page and throws `COPY_VERDICT_INVALID`.

Contributing condition: the halt advances the baseline while leaving the verdict in its "new finding" form. That makes the halting verdict invalid for its own decision rerun.

View: agent, from reading the code. The workaround result (adding `reference: 0` lets the accept apply) is consistent with this.

Files read: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (lines 1916–1933 and 2020–2075 around `routeCopyVerdict`, 2440–2515) and `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (sections 4–5). These are the copies installed in the consumer repo at release 047c52241a74d8b79293160460a2a2f3998854d7.

Not inspected: whether the `VERIFY_COPY_RESIDUAL` halt path has the same problem, and the `advance-phase.ts` / `recheck-completion.ts` interaction for halted gate records beyond the refusal text.

Related reports: Tamdoma/tamdoma-framework#505 (closed). It covers copy judgment not converging, which is where the round bound comes from. Different defect. Searched Tamdoma/tamdoma-framework: the filing account's reports since 2026-11-01 (state all, limit 30), plus "verify-network copy decision" and "copy-verdict" (state all, limit 10). No covering report found.

## Source: operator door pane t5 2026-11-03T12:45Z

I've pulled the latest batch of issues. Spawn slot b (codex) and slot c (pi) consultants,  according to the new herdr-app issue (using you in the new environment), consolidate all of them and then chart them all out. Autopilot mode.

Mid-turn, same pane: Read ~/.config/herdr-app/AGENTS.md <- this is the new herdr-app instructions file.

## Agent findings

