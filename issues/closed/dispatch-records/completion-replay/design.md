# Design: completion-replay

## Binding decisions, verbatim

### Terminal evidence, Q2 replay (Q2: When a blocking verdict on a record no longer matches the evidence on disk, what re-reads it?)
2026-10-17, A's pick in autopilot (not an operator answer), after [merged](../../../chart/dispatch-records/slots/forks-merged.md), [B's rebuttal](../../../chart/dispatch-records/slots/forks-rebuttal-B.md) and probes p11 to p14 run after it ([EVIDENCE](../../../chart/dispatch-records/probes/EVIDENCE.md)). Every change B's rebuttal asked for is adopted. Lines tagged (A) alone after the rebuttal go to B's leaf review.

Q2 replay:
8. `recheck-completion.ts` stays the one replay (A,B):
   1. An exact-attempt selector (session and window key) replaces latest-claim-by-phase (`recheck-completion.ts:59-81`).
   2. It also takes an unclaimed suspended record and re-evaluates its retained stop against the current ledger by the Q1 rule (B X4). It completes through the shared completer only when the rule passes, else it reports unresolved and names what is still live or missing. Elapsed time and absence from the task list never count.
   3. It rebuilds every check the first completion runs. Effort is rebuilt from the worker transcript under item 5, a mismatch still refuses, and context delivery gets its fork context (`skill-completion.ts:199`, `:213`) (B).
   4. A deferral clears only on verified effort. The report separates "attempt verified, phase still waiting on other work" from failed verification (`recheck-completion.ts:130`) (A,B).
   5. Refusals name it with the selector: a failed or deferred record at phase close, the DONE-log collision, the killed-run triage problem and a suspended record (A,B).
   6. The parent agent or the operator may run it. It changes no check, so check-retirement 2a is not engaged (B F3).
   7. The DONE-log collision guard stays (A,B).
9. Rejected (A,B): stop tokens, the first stop, elapsed time, log arrival as terminal authority, all-foreground batches and a replay that skips effort. Also rejected: the meta `finished` flag (A, H4), absence from `background_tasks` as proof for agent children (B F1), a handback-only rule (A, H5) and a child-to-parent cascade (A, p11).
10. Dependency: none on walk-resume/residue-verdicts. The replay calls the shared completer with main's current rules, and no criterion promises residue-verdicts' disposition (A,B, B X1).

Dissent: none open.

Leaf review amendments, 2026-10-17, from [B's leaf review](../../../chart/dispatch-records/slots/leaf-review-B.md), each adopted by A after checking the cited lines:
- R1 (B LR1): The replay completes or clears a record only on current terminal evidence for the selected worker. Either the worker's latest recorded stop passes the Q1 rule, counting only child terminal stops recorded before that stop, with no SubagentStart of the worker after it, or, for a record made before the ledger existed, the worker's complete attributed transcript records no async Agent launch and no background Bash launch and ends on the result of its own successful handback. A legacy transcript with such a launch is reported unresolved, because in p12 the fork's handback succeeded (row 32) while its resumed child stopped only at row 35 (B final-shape check). A retained stop superseded by the worker's SubagentStart is never used, and a child's later terminal stop never makes an earlier worker stop terminal (p11 rows 9, 16 and 17). An old `completed_at` and a later log are never terminal authority. Otherwise the replay reports unresolved. Ledger events keep their write order under the state lock. This replaces item 7.3: a `-p` fork's only stop comes before its children end, so the replay reports it unresolved.
- R2 (B LR2): The exact-attempt selector is session, window key and the attempt's admission time `opened_at` (`hook-state-tracking.ts:219-225`, `recheck-completion.ts:97-99`). The replay checks it again under the lock before any write, never acts on a later attempt that replaced the named one, and refuses a named attempt whose archived record lacks the inputs a replay needs. `--step <phase>` stays unchanged.
- R3 (B LR4): Proofs keep the recordings unchanged. A receipt payload keeps the fields its log row recorded intact and omits those the logger cut, because the hooks read only the fields named in item 2. A handback's full input comes from the same recorded transcript. A field no recording holds is left out where the real boundary permits it (`effort-guard.ts:178` accepts absent hook effort). Cases built from other material are labelled synthetic and kept apart from the recorded sequences. The p6 and p10 fork transcripts end on a handback result with `stop_reason: null`, and the p12 fork transcript ends on a resumed `end_turn` text (line 38).
- R4 (B LR5): Item 4's handback message is the `tool_input.message` of the worker's SubagentHandback call whose result succeeded, correlated by session, worker and `tool_use_id`. The result's own `message` is only the host acknowledgement "Report delivered to your caller." (p12 fork transcript lines 32 and 33). A later refused handback (p12 row 31) does not replace it. The held-stop drain and the replay pass that same report to the shared completer, so a replay keeps a handback HALT or failed refusal with its reason.

### Terminal evidence, Q1 terminal stop and effort
Excluded: owned by the sibling leaf fork-terminal-stop. This leaf consumes its terminal rule, ledger, suspended-stop evidence and effort completeness rule ("item 5" above).

### Never-started dispatch
Excluded: owned by the sibling leaf denied-dispatch.

### Retry ownership
Excluded: owned by the sibling leaf retry-ownership.

### Typed skill entry
Excluded: owned by the sibling leaf typed-entry-refusal.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof runs the real `recheck-completion.ts`, `advance-phase.ts` and pretool hook on temporary state files, extending the existing replay and phase-advance tests (`phase-advance-replays.test.ts`, `effort-evidence-reconcile.test.ts`). No new runner.
- Criterion 1's verified case reads the unmodified p6 child or p12 grandchild transcript in `issues/chart/dispatch-records/probes/transcripts/`: no launch, ending on a successful handback result with `stop_reason: null`, the shape #290 reported. Its unresolved case reads the unmodified p6 fork (async Agent child) and p10 fork (background shell) transcripts, which end the same way but record a launch. The mismatch case is labelled synthetic. (A,B)
- Criterion 3's refusals replay the recorded p11 sequence through fork-terminal-stop's own code: the waiting stop (row 9), the child's terminal stop (row 16) and the worker's SubagentStart (row 17). Its completing case is a worker whose final stop was recorded as passing the rule while its live completion did not run, the state the replay exists for, labelled as built. (A,B)
- Recordings stay unchanged, under the same extraction rules as fork-terminal-stop (amendment R3).
- No auth, secret, browser or live call is involved.

## Leaf architecture
Owned surfaces: `.claude/hooks/scripts/recheck-completion.ts` (`matchingRecord`, `eligibility`, `refreshedRecord`, `main`), the replay context passed to `completeDispatch` in `.claude/hooks/posttool/skill-completion.ts` (effort and fork context for a replay), the refusal texts in `.claude/workflow/scripts/advance-phase.ts` (failed, deferred and unfinished-record refusals), the DONE-log collision refusal in `.claude/hooks/pretool/pretool-skill.ts`, the killed-run triage problem text, and their existing tests.

Literal interfaces: `bun .claude/hooks/scripts/recheck-completion.ts --step <phase>` keeps its name and argument (also stated by walk-resume/residue-verdicts). The exact-attempt selector is an added argument naming session, window key and `opened_at`, checked again under the lock before any write, and every refusal prints the full command with it (A,B).

States and their consumers:
- Reads: fork-terminal-stop's ledger (the worker's latest recorded stop, its children's terminal stops in write order, the worker's SubagentStart events and the successful handback report), the suspended stop kept on the record, the worker transcript, `attempt_records` and `deferred_progressions` (A,B).
- Writes: only through the shared completer and the existing deferral clear. A replay that cannot prove terminality or verify effort writes nothing and reports why.
- A record suspended on its own running shell stays unresolved under the replay, because the retained `background_tasks` cannot change and no hook reports a shell's end. Its worker's later stop clears it (A, B agreed LA3).
- A record made before the ledger existed has terminal evidence only when its complete attributed worker transcript records no async Agent or background Bash launch and ends on the result of its own successful handback (amendment R1, narrowed by B's final-shape check). Others, including a successful handback with an unresolved child, are reported unresolved. (A,B)

Exclusions: the terminal rule, ledger and effort completeness rule belong to fork-terminal-stop. Whether a finding or hard break is still live belongs to walk-resume/residue-verdicts, which also edits `recheck-completion.ts`; no ordering between the two, and each keeps the other's behavior when rebasing. No check is removed or demoted, and the DONE-log guard is unchanged.

Dependencies: blocked by fork-terminal-stop. It consumes the shared terminal rule function, the lifecycle ledger with its write order and handback report, the suspended-stop fields with the failed condition (fork-terminal-stop criterion 6), and the effort completeness rule (fork-terminal-stop criterion 7).

Open for the plan:
- What `--step <phase>` alone does when more than one attempt matches. One recommendation (A): act on none and list each candidate with its selector.
- The selector's spelling on the command line.
