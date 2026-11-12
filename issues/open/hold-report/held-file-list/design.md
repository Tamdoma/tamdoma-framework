# Design: held-file-list

## Binding decisions, verbatim

Source: chart dispatch-contract (issues/chart/dispatch-contract/). The fork was answered by slot A under full autopilot, and its `## Taken` says so. Operator words are marked as the operator's. Slot tags inside a copied text name the slots that hold that point.

**forks/signposts.md (original in issues/chart/form-delivery/forks/signposts.md), A's picks under autopilot 2026-11-12 and the operator's words that bind this leaf:**

- Operator, 2026-11-12, verbatim: "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."
- 1a. Remove a whole class of failures first, ranked by harm: silent production loss (forms, billable records), then failures that stop a run late, then run time, then tokens. Tie-break one: a fix other fixes depend on goes first. Tie-break two, the operator's 2026-11-12 words: of two fixes, the one that leaves fewer parts wins.
- 3a. Replace a fragile or duplicated part with one simpler part that does the same job. A doc, test or check that encodes the defect is changed with the fix, not kept as a proof. Removing an entry an operator types goes to the needs sheet first. Guards that existed only for a removed part go with it, and the leaf names what still catches the failure.
- 4a. Fix the producer so the bad output cannot be made. Every change to what blocks stays the operator's decision (2026-10-16, issues/chart/agent-latitude/forks/check-retirement.md Taken 2a) and goes to the needs sheet.
- 5a. A real reply or real platform behavior, recorded once and kept as a fixture; documented shapes alone never count. Every paid or model-judged proof names its run limit. N1 (paid budget) is pending, so this leaf makes no paid call and launches no model.
- 7a. For an internal fact, one named record wins and every other place derives from it.

**Operator decision this leaf keeps** (issues/chart/phase-lifecycle/forks/step-commit-ownership.md, `## Taken`, operator 2026-10-12): "overlapping files hold; unproven files never committed". This leaf changes no hold and no commit.

**forks/hold-report.md, `## Taken`, copied whole:**

A's pick, 2026-11-12, under full autopilot (round printed in A's terminal; not operator words): a.

- One strict-owned top-level hook-state field holding the open hold list, one entry per normalized path (unproven roots and failed-enumeration facts kept distinct from files), each with reason, blueprint step, skill, commit key and first held time; a later hold replaces the reason, and updating one commit never clears other paths (A,B,C,D).
- Writers through one helper: `commitStepOutputs` on every attempt, every hold reason and unproven root, including before its git-failure exits; a failed enumeration never replaces existing entries with an empty result (B F3). The sweeping mutations in `advance-phase.ts` `decide` and checkpoint `resolveGateTransition` write their `commitFiles` and `commitUnproven` paths into the list in the same mutation that deletes the records (D R5, C D3, B F2); no resolve step: liveness drops each path the commit lands.
- Liveness derived at read time: an entry leaves when git shows the path tracked in HEAD and clean in index and worktree (B F1, D R3). A path gone from disk and not tracked is shown once marked missing, then dropped (D R2, one flag). An ignored path is not tracked, so it stays listed.
- Readers print the live list, silent when empty: `advance-phase.ts` stdout after advance, the completion notice and the checkpoint result (so a skill no longer reads only "passed" while files are held), and `admin-project-status` after a restart. The orchestrator docs name the relay where those outputs are read today. stderr-only `printHolds` goes.
- Unchanged: what holds, what commits, progression and every block (operator 2026-10-12 1a, 2a; signpost 4a).
- Reason: signpost 1a (silent loss of billable records first), 7a (one record per internal fact), 4a (no new block); 3a: one writer helper at the existing funnel.
- Rejected: b release on overlap end (the operator's 2026-10-12 decision; no authorship proof); c phase close refuses (new block, N4; deadlocks on reasons with no remedy); stores on the dispatch record, phase log, a `.spec` report or git status alone; a commit-attempt or path-plus-hash key (B, C withdrew); a dismiss command for missing files (B: needs a new command, nags on "content drift (file deleted)"); a remedy split (C asked; the reason is shown); print-before-`clean:state` (D withdrew).
- Binding pitfall removers, carried into the leaf: (1) one fixture per hold reason class, unproven sources and git failure included, each lands in the list; (2) a test races a stale snapshot write against a hold write; (3) a test reloads state between the record sweep and the commit at advance and at checkpoint and sees the paths listed; (4) the exit test is tracked-in-HEAD-and-clean, shown by manual commit, staged-only change, untracked deletion (missing once, then gone), ignored file and changed bytes; (5) a checkpoint phase with two completed records, the earlier unfrozen, shows both records' holds after the sweep; (6) nothing prints when the live list is empty.
- Final-shape check, 2026-11-12 (slots/hold-report-final-check-{B,C,D}.md): B, C, D accept with corrections, adopted as binding (peer-proposed, no further check):
  - H1 (B): the checkpoint sweep's `commitFiles` and `commitUnproven` describe only the latest record, so both sweeping writers list reporting evidence from every record they delete (each record's frozen files and unproven roots, as `commitSourcesFor` gives them); the commit candidate set is unchanged. Entries seeded this way carry the reason "commit pending at phase close", never an ownership hold reason the classifier did not make; `commitStepOutputs` replaces the reason when it holds.
  - H2 (B,C): the writer is one pure state transform. The sweeping callbacks apply it to the state they already hold inside `withProgression` (no second lock, no git there); `commitStepOutputs` wraps it in its own strict mutation, as `tryMarkStepCommitted` already does from inside the funnel.
  - H3 (B,D): when step commit is disabled, `commitStepOutputs` returns `disabled`; both writers skip under the same check, shown by a fixture.
  - H4 (C): liveness prunes the stored entry (readers mutate), never only hides it at print, so a file committed at close and edited later does not come back as a stale hold; test: commit through advance, read, edit, read, not listed.
  - H5 (D): an unproven root leaves when `git status --porcelain -uall -- <root>` is empty (the form `step-baseline.ts` uses) and is shown once as missing when the root is gone; a root case joins remover (4).
  - H6 (D): `admin-project-status` has no script, so the reader helper ships as one runnable command that prints and prunes the live list; the skill's Process names it, and advance-phase and the completion notice call the same helper.
  - H7 (B,D): the checkpoint result reaches the operator through the UserPromptSubmit hook output (`userprompt-controls.ts` `handleCheckpoint`, `handleCheckpointOverride`, `resolveCheckpointGate`), not commit-code stderr; the done-criterion checks the emitted hook output and advance-phase stdout, not an internal field.
- Named limit: deliberate `clean:state` deletes hook state and the list with it, as for every hook-state map (B,C,D).
- Recorded only: committing held files after overlap ends is the operator's question under the 2026-10-12 decision, with #580 as evidence; whether the ten Soris dispatches were open together cannot be re-read (D Q-a).
- Dissent standing at pick: B keeps a missing untracked file listed until an explicit disposition (rebuttal F1, kept at final check); C would keep porcelain listing as the whole liveness rule (rebuttal D2).

- Leaf review, 2026-11-12 (slots/leaf-review-{B,C,D}.md), corrections adopted as binding (peer findings, no new mechanism):
  - L1 (C): H2's sweep writer lives in `deleteBlueprintPhaseRecords`, the one function that deletes phase records, so it covers `decide`, `resolveGateTransition` and posttool's auto-advance and every swept phase. The step comes from the record's `work_identity` or handoff.
  - L2 (D): the completion notice's list is read once at drain time (`takeCompletionNotices`), never stored on the record, so it is current at delivery (H4).
  - L3 (C,D): `commitStepOutputs` writes before its outer catch exit too; `printHolds` stderr assertions in `step-commit-baseline.test.ts` move to the reader output; criterion 1 keeps what commits and the returned outcome, not stderr.
  - L4 (D): the sweep's disabled check is `loadGitConfig().enabled`.
  - L5 (C): the ignored case is a held untracked file that is then ignored.
```text
1a
commit (any route) --holds--> hook state: held list (by path)
advance/checkpoint: write commit files -> delete records -> commit
read: git says tracked+clean? drop : show
shown at: phase advance, completion, checkpoint, project status
```

**Held disagreements, carried from the fork:** slot B keeps a missing untracked file listed until an explicit disposition; the Taken shows it once marked missing, then drops it. Slot C would use porcelain listing as the whole liveness rule; the Taken uses tracked-in-HEAD-and-clean for files and porcelain for roots.

**Excluded binding decisions:** the "Recorded only" line (committing held files after overlap ends; the ten Soris dispatches) belongs to no leaf; it is on the chart's Off route for the operator. N5 (commit the Soris purchase records by hand) is the operator's step; this leaf never touches a consumer repo.

Standing design: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`. How its rules apply here:

- No auth, backend, secret or outside call is involved. Those lines do not apply.
- Criteria 1, 2 and 6 fix the proven bug (holds lost at phase close, stderr only): each shows its test red at the base and green after. Criteria 3 to 5 are new behavior: each shows one deliberate break turning its test red (the strict-owned registration removed, the liveness rule reduced to "exists on disk", the disabled check removed), shown once and reverted.
- Cheapest sufficient proof at the real boundary: temporary git repos and hook state in the existing step-commit, phase-advance and checkpoint test files, driving `commitStepOutputs`, `advance-phase.ts`, the checkpoint transition and the UserPromptSubmit hook as their tests already do. Criterion 6 checks the emitted stdout and hook output, not an internal field. No model session runs.
- Recorded-output rule: `admin-project-status/SKILL.md` and the orchestrator docs gain one command reference each. No recording reads them. The leaf claims the command's output, not what a model does with it.
- Tests keep independent expected results: each fixture states the paths it expects listed, never a copy of the classifier's reason list.
- Removed with the fix: `printHolds` (stderr only). What still shows a hold: the reader at the four print points.
- No machinery is built.

## Leaf architecture

Owned surfaces:

- `.claude/hooks/infrastructure/hook-state-core.ts`: the new field in `HookStateData` and `preserveStrictOwnedState`.
- `.claude/hooks/infrastructure/step-commit.ts`: the pure transform, its call in `commitStepOutputs` (lines 366 to 490 at aeb0b7f825, every exit after enumeration, the outer catch included), the reader helper with pruning, `printHolds` removed. (C)
- `.claude/hooks/infrastructure/hook-state-checkpoint.ts`: `deleteBlueprintPhaseRecords` applies the transform to every record it deletes (`commitSourcesFor` per record, not only the latest record's `commitFiles` and `commitUnproven`), which covers its three callers. (C)
- `.claude/workflow/scripts/advance-phase.ts`: stdout prints the live list after an advance.
- `.claude/hooks/infrastructure/hook-state-tracking.ts`: `takeCompletionNotices` (or one helper beside it every emitter uses) appends the live list when it drains notices. (D)
- `.claude/hooks/userprompt/userprompt-controls.ts`: the checkpoint hook output prints the live list.
- One runnable reader command beside the hook scripts, named by the plan; `.claude/skills/admin-project-status/SKILL.md` Process names it.
- The orchestrator doc that tells the agent where it reads advance and checkpoint output, named by the plan.
- Tests: `step-commit.test.ts`, `step-commit-disposition.test.ts`, `phase-advance-decisions.test.ts`, `checkpoint-skip.test.ts` or the files the plan names for each criterion, and `step-commit-baseline.test.ts`, whose assertions on the stderr hold lines move to the reader's output (C,D).

Literal interfaces, unchanged:

- `StepCommitOutcome` and `commitStepOutputs`' return.
- What `classifyFrozen` (`step-baseline.ts`) holds and commits, the commit message, the baseline. (D)
- Every refusal of `advance-phase.ts` and the checkpoint.

State the change alters, and who relies on it:

- One new strict-owned hook-state field. Every whole-state writer goes through `preserveStrictOwnedState`, so a stale snapshot cannot drop it (criterion 3). `clean:state` deletes it with the rest of hook state (named limit).
- The four print points' output gains lines only when holds are open.

Named limit: deliberate `clean:state` deletes the list, as for every hook-state map.

Exclusions, with their owners:

- Committing held files after an overlap ends: the operator's question, Off route.
- Single-writer purchase files: domain-lane.
- Consumer repos, the Soris network included: read-only, never written; N5 is the operator's step.

Dependencies: none. No `blocked-by`, no input, no grant.
