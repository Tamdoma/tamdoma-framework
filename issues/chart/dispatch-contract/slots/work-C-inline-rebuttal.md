# Work C rebuttal evidence: inline-completion (option e audit)

Read-only inspection of live code/docs at HEAD, 2026-11-12. File + line/function cites.

## 1. SCRIPT_LANE_SKILLS and the 9=9 identity

`.claude/workflow/scripts/contracts-verify.ts:327-337` — audited set, exactly 9 names:

```
admin-factory-update, admin-apply-framework-update, admin-project-init,
admin-project-status, admin-schema-sync, admin-select-blueprint,
admin-select-extensions, dev-build-emdash, dev-build-redirects
```

Audit of all SKILL.md frontmatter (all 92 skills + _template):

- Exactly 9 skills carry `lane: script` — byte-identical set to SCRIPT_LANE_SKILLS.
- All 9 lack `context:` (i.e., inline). 7 admin are `argument-kind: positional`; dev-build-emdash and dev-build-redirects are `argument-kind: handoff`.
- Every other skill carries `context: fork`. Zero inline skills outside the script set; zero script-lane skills forked. Identity is exact in both directions today.
- Verifier enforcement: lane ≠ script/fork → finding (contracts-verify.ts:388-391); `lane: script` outside the set → finding (:392-397). BUT nothing in contracts-verify.ts pins context vs lane: a skill omitting BOTH `lane` and `context` (inline, not script) passes the verifier today. So "inline ⇔ lane:script" is a live invariant, not an enforced one.
- skill.schema.yaml:181-186 defines lane enum [script, fork], absent = fork, "script means the orchestrator runs the skill itself with no worker; reserved for skills whose work is one runnable script per route".

Registry exposure (question 5): `SkillInfo` (skill-registry.ts:26-48) has no `lane` field and no `context` field. `readSkillFrontmatter` (:408) reads raw fm only inside getSkillEffortPin (:452, checks `context === 'fork'`) and isInlineSkill (:464, `context !== 'fork'`). No hook parses `lane` today. e's selector would be fm.lane === 'script' read once in pretool/posttool (or a new registry helper); isInlineSkill() alone is too broad (covers hypothetical non-script inline).

## 2. invoke-contract.md script-lane paragraph (verbatim)

invoke-contract.md:129:

> "A `lane: script` skill is run by the orchestrator itself as two Bash calls: run the script, read the log. No `Skill` call, no forked worker. The script writes its log per [log-facts-contract.md](../../skills/_shared/log-facts-contract.md)."

skill-shape-contract.md:73 restates: "`script` means the orchestrator runs the skill itself as two Bash calls — run the script, read the log — with no `Skill` call and no worker... Script-lane skills omit `context` and `allowed-tools`."

It names NO completion/gate/step-commit owner for the Bash route. Nothing after the paragraph distinguishes script-lane in Steps 7-8 ("orchestrator reads the log, verifies deliverables on disk, runs verification gates when required, advances state"). orchestrator.md:7-9 routes everything through the Skill lane and does not mention lane: script at all — the two docs disagree on whether a Skill call even happens.

## 3. What completes a script-lane run invoked by Bash today

### 3a. log-facts.ts — .claude/hooks/infrastructure/log-facts.ts

Frontmatter facts parsed (parseLogFacts, :370-410): `skill`, `result` (DONE|PARTIAL|FAILED), `coverage` (complete | {residue: [...]}), `units[]`, `inventory[]`, `local_plans[]`. `status` is a legacy mirror checked against result (checkContradictions :152). Old-format Coverage-line logs convert (convertOldFormatLog :200+).

Consumers that read script-lane-relevant logs:

- `validate-phase-sequence.ts:currentPhaseDoneLogPath` (~line 288-325): scans `.spec/orchestrator/handoffs/*.json` for a handoff matching the current blueprint+phase, resolves outputs.log_path, calls readLogFacts(logPath, contextFromHandoff(handoff, handoff.skill)); accepts outcome !== FAILED with coverage not residue → the next Skill call's phase-sequence rule may advance one slot ("Valid: Advancing... on DONE log evidence", validateResolvedTarget ~:560-590). This is the ONLY checked mechanism that learns a script-lane run finished — and it needs (a) a handoff file on disk, (b) a log-facts log at outputs.log_path. Neither is produced by hooks for a Bash run; the orchestrator must write both.
- `validate-log-route.ts:validateLogRoute` (:83-150): PreToolUse Write/Edit gate on files under .spec/**/logs/. For a log write it requires `logFactsContextForLogPath` (log-facts.ts:424-447) to resolve — which reads ONLY state.active_declared_output_windows and state.skill_dispatches. A Bash-route run has neither, so an orchestrator Write of the script-lane log to the canonical logs path is BLOCKED ('log-facts-context-missing: log_path is not the declared output of a dispatched handoff'). A script-process write bypasses the Write hook but nothing validates it.
- `deliverable-verification.ts` / `posttool-core.ts:evaluateVerificationDisposition`: invoked only from skill-completion — Skill-lane only.
- `writeLogFacts` (log-facts.ts:458+): the one facts-format writer; self-checks against logFactsContextForLogPath, so it too cannot be used for a recordless script-lane log.

### 3b. Bash hooks — no completion exists

settings.json hook table:
- PreToolUse Bash → pretool-bash-lease.ts: refreshes session lease + refuses select-mockup.ts from forked callers. Nothing else.
- PostToolUse Bash → lifecycle-posttool.ts: records backgroundTaskId in the agent-lifecycle ledger (foreground Bash returns early), lease refresh. Always exits 0.

No Bash matcher runs completion, gates, progression, or step-commit. No hook anywhere reads SKILL.md `lane` (grep `lane` across .claude/hooks hits only unrelated 'batch lane'/'write lane' comments; skill-registry.ts has no lane field).

### 3c. Progression for script-lane phases

Non-parallelizable phase advance runs only via posttool processProgression (posttool-core.ts:416-437 arms checkpoint_gate; else advances) — Skill-lane only. advance-phase.ts closes only parallelizable/repairs_with phases, evidence = skill_dispatches records + frozen lists (advance-phase.ts:930-945); a recordless run gives it nothing. userprompt checkpoint resolution (resolveGateTransition, hook-state-checkpoint.ts ~:440-540) does advance+commit but needs a live checkpoint_gate, which only posttool progression arms — and armManualCheckpointGateForPhase (:219) only arms for skill: manual anyway.

Net for a dev-build-redirects checkpoint:true phase (redirect-map-review) or dev-build-emdash phases (emdash-launch-preflight, emdash-convert, emdash-first-boot, emdash-acceptance, emdash-go-live-ready all checkpoint:true in extensions/emdash-cms/extension.yaml): under Bash route today NOTHING arms the gate, NOTHING commits, phase close is entirely orchestrator-side via handoff scan + log read (or operator).

So the honest answer: nothing mechanically "completes" a script-lane Bash run. The consumer is validate-phase-sequence's lazy DONE-log scan at next dispatch; scripts write deliverables (they do not write log-facts logs — grep of dev-build-redirects/scripts/*.ts shows no log/coverage/result writes; step-record.ts writes telemetry only); the log is orchestrator-written and its canonical-path Write is itself blocked absent a window.

## 4. dev-build-emdash / dev-build-redirects specifics

### 4a. What their scripts write
- dev-build-redirects/scripts/{propose-map,review-and-freeze,emit-map}.ts: JSON deliverables (mapping-decisions.json, proposed/approved-redirect-map.json) + public/_redirects. No log-facts writes. Subroutine docs name exact bun commands + inputs.
- dev-build-emdash/scripts/*: receipts (conversion-receipt.json, import-receipt.json, launch.json, acceptance.json...), .emdash/steps.jsonl telemetry, project tree edits. No log-facts writes. convert.md:148 instructs run-gates.ts; SKILL.md:195 instructs 'Last step, run gates: bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS'.

### 4b. Gates today
- dev-build-emdash has verification-gates.json (blocking gates incl. default-404, markdown-leak-dist, h1-meta-content). dev-build-redirects has NO verification-gates.json; the other 7 have none either.
- Two gate executors exist: scripts/run-gates.ts (skill-local runner, runs every blocking gate verbatim — used by the convert route in a Bash-run) and hooks/scripts/run-verification-gates.ts (attempt-bound GateRun stamper the Skill-lane completer consumes). run-verification-gates.ts --handoff REFUSES without a live skill_dispatches record (:143 "no live dispatch record") — it is unusable on a true Bash route.
- Under a Skill call TODAY: gates are never reached — completion finalizes blocked NO_LOG at launch and gateConsume is skipped (skill-completion.ts:343 gateSkipReason fires first). Confirmed by merged notes + code path (dispatch record claimed, closeSkillDeclaredOutputWindow, killed-run branch :270-290).
- So the pitfall-remover sentence ("show ... that it covers dev-build-emdash and dev-build-redirects") is only half-true: emdash gates DO run on the Bash route through run-gates.ts (convert route step 6); redirects has no gates to lose, and NO skill's attempt-bound gate_runs/GATE_UNRUN bookkeeping exists on Bash route.

### 4c. Step-commit
commitStepOutputs callers: skill-completion.ts:483 commitVerifiedStepOutputs (verified Skill completion only); advance-phase.ts:992 (checked close, needs completed records' frozen lists); hook-state-checkpoint.ts:518 (checkpoint approval, needs latestCompletedPhaseRecord). All three need a skill_dispatches record — none exists under Bash route. Under a Skill call today: NO_LOG blocked → no commit. Under a hypothetical fixed c: commit runs at verified completion/reconcile. Under e: Skill call never commits; operator/git status is the fallback.
Net: e gives up vs today: nothing live (no commit path fires for these skills either way). Vs c: loses record-bound freeze+commit that a fixed c would deliver at reconcile.

### 4d. Declared-output window / write authority
validate-orchestrator-work.ts:371: a Write to a skill-output path is allowed only when caller.agentId non-empty AND matchDeclaredOutputWindow. An inline Skill call's Write has agentId null → orchestrator Write to deliverables is blocked even WITH a window open. Bash subprocess writes bypass all hooks (no Bash write gate exists). So the window never authorized script-lane writes anyway; Bash needs no declared-output authority. e loses nothing here.

## 5. Feasibility of e — full state-write inventory

Selection point: pretool-skill.ts runAdmission (:289) — after reconcile + guards, before openDeclaredOutputAuthority; or earlier at main (:640) isLeaseScoped check. posttool-skill.ts main (:70) — exit before resolveDispatchByWindowKey when fm.lane === 'script' (or simply let it run: with no window open there's no record and, if e also skips print, an early exit is still needed since dispatch===null currently prints recordless NO_LOG via completeDispatch(null)).

State writes in runAdmission today for a handoff Skill call (the e skip-list):

1. reconcilePendingInline (sessionId, :298) — completes pending inline completions for OTHER calls. MUST KEEP (it also drains to other skills).
2. reconcileDeniedDispatches (:301) — retires host-denied attempts. Keep.
3. refreshLease + lease admission (isLeaseScoped: handoff+handoff → true, session-lease.ts:186) — script-lane handoff calls are lease-scoped today; e may keep or drop; dropping changes cross-session orchestration exclusion for these calls.
4. claimSlotDispatch — only isSlotSkillName; never fires for the 9. N/A.
5. appendGuardDecision → .spec/orchestrator/effort-guard-decisions.jsonl (always when guard non-null, both block and allow :472). Decision: keep (call-level audit) or skip; harmless either way.
6. openDeclaredOutputAuthority (:515-535) → writes BOTH state.active_declared_output_windows[key] AND state.skill_dispatches[key] with {session_id, skill, log_path, tool_use_id, caller ids, transcript_path, admission_position, baseline (captureStepBaseline — git scan, only when loadGitConfig().enabled), work_identity} (hook-state-tracking.ts:261-285; declared-output-window.ts:38-74). SKIP under e.
7. fs.mkdirSync declared output dirs (:525-530) — SKIP.
8. storeExpectedPin (:536) — only when guard.expectedPin !== null; always null for the 9 (no effort). N/A.
9. runEnforcement (:479) — read-only validators (verification-gate-failure reads state only; all rules confirmed no writes). Validation e keeps: checkpoint-gate, user-phase-gate, verification-gate-failure, handoff-schema, phase-sequence, manifest-enforcement, context-embed, parallel-execution.
10. Other pretool checks kept: effort guard (:308-330, allows unpinned inline), host-version floor (:333-360), resume-dispatch (:363), retired-dispatch (:375), log-collision (:381-440 — reads DONE log on disk + records for replay hint; works recordless).

Posttool writes skipped under e (completeDispatch on these calls): claimDispatch; closeSkillDeclaredOutputWindow; recordEffortEvidence (unclassifiable record, expected null); evaluateAttempt; recordDispatchFailure NO_LOG + recordSkippedUnknowns triage (redirects/emdash: emdash gates recorded 'unrun' unknowns); clearKilledSkillRun; captureTerminalSnapshot; finalizeDispatch (completed blocked record + notice line). Also posttool-side writes that never fire today but would under a fixed c: gate_runs consume, checkpoint_gate arm, processProgression, commitVerifiedStepOutputs, recordLeftoverProblems, putDeferredProgression.

Test fixtures: no test Skill-invokes a script-lane skill and asserts records/windows. pretool-skill.test.ts:1620-1645 dispatches dev-build-redirects handoffs through real pretool and asserts allow only (no record assertion). No posttool test names any of the 9. effort-evidence.test.ts:589 'lane: script' refers to a transcript-entry field, unrelated.

## 6. Contradictions / caveats vs merged notes

- F1 (no contradiction): "the 9 inline skills are exactly the 9 lane: script skills" — verified exact at HEAD in both directions.
- F2 (refinement): "those come from the script route today" (e's cost line). TRUE for: log/DONE-read (validate-phase-sequence handoff scan), emdash's verification-gates.json (scripts/run-gates.ts runs all blocking gates on the Bash route), deliverable writes (Bash subprocess, unhooked). NOT TRUE for: dev-build-redirects (zero gates exist on either route); the Skill-lane attempt-bound gate machinery (run-verification-gates.ts refuses recordless); checkpoint-gate arming (checkpoint:true script-lane phases exist in shipped extensions — never armed on Bash route); step-commit (no commit path on Bash route at all — nothing commits deliverables, operator does). So "must be checked to cover it" resolves to: gates/step-commit/phase-commit are orchestrator-owned or absent on the Bash route today; e loses nothing the Bash route had, and loses nothing the broken Skill route delivered either.
- F3 (new contradiction, minor): invoke-contract.md claims "the script writes its log" but no script in the 9 writes a log-facts log; and validate-log-route blocks the orchestrator from writing one at the canonical path without a window. The Bash route's own log-creation step is under-specified — e's "prints nothing, no record" makes this gap no worse but does not solve it.
- F4: e is lane-keyed, not context-keyed. contracts-verify does not enforce lane:script ⇒ no context:fork (or the inverse). e must pick fm.lane === 'script' precisely; isInlineSkill() would also strip records from a hypothetical non-script inline skill — out of scope for e.
- F5: positional script-lane calls under e still run reconcilePendingInline + guard-decision JSONL (they do today; they open no record). Only handoff-kind script-lane calls see a delta (window+record).
- F6 (future non-script inline positional): e alone does NOT cover it. A future operator-entry inline positional with lane absent/fork-default and context absent passes contracts-verify today, isInlineSkill=true, and a Skill call on it still opens nothing (positional → no window) yet posttool still prints recordless NO_LOG. So e covers today's 9 only; the broader class needs the context!==fork predicate or an effort-pin-dependent deferral (option c territory).
- F7: orchestrator.md (lines 7-9) routes all skills through the Skill lane and never mentions lane:script — a doc-level inconsistency with invoke-contract.md:129, not code.

## 7. Bottom line for the e-vs-c check

e is feasible: one fm.lane==='script' predicate in pretool (skip openDeclaredOutputAuthority+mkdir, keep everything up to and including runEnforcement) and one early-exit in posttool before record resolution. The Bash-route "consumer" to cite in the pitfall remover is validate-phase-sequence.ts:currentPhaseDoneLogPath (handoff-scan + readLogFacts), which covers emdash and redirects ONLY when the orchestrator wrote both a handoff JSON (phase field) and a log-facts log — a contract requirement that today has no hook help and one active block (log-facts-context-missing) against the obvious Write path.
