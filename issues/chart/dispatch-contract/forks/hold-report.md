# Hold report

## Question

Q1: Where are the files a step commit holds reported, so that the operator learns of every held file even after the phase's dispatch records are deleted, and which hold reasons does the report cover?

Today `step-commit.ts` `commitStepOutputs` skips every file in `state: 'hold'` and `printHolds` writes the reasons and paths only to stderr. The same frozen list is replayed by the completion commit (`skill-completion.ts`), the checkpoint commit (`hook-state-checkpoint.ts`, latest completed record only) and the phase-advance commit (`advance-phase.ts`, all records). Hold reasons at HEAD: `overlapping dispatch` (`step-baseline.ts` `applyOverlap`, roots stamped at admission by `hook-state-tracking.ts` `stampOverlapRoots` and never cleared), the claim and predecessor reasons in `step-commit.ts` (claimed by multiple attempts, predecessor has no terminal snapshot, different work identity, predecessor baseline missing, page not clean at predecessor admission, changed since predecessor terminal snapshot, outside the retry declared outputs, not covered by the retry verified result), content drift, and the unproven sources in `commitSourcesFor` (baseline-missing, freeze failed, outputs never frozen). Phase advance deletes the dispatch records; the next admission baseline then sees a held file as old dirt, so the hold vanishes silently (#580: ten billable domain-purchase records of a consumer repo stayed untracked).

Options on the table from the opening map (slots/map-merged.md, Forks and picks):
- a: a durable hold report written when a commit holds, covering every hold reason and unproven source, outliving record deletion, shown at phase close and read after restart (A,B,C,D).
- b: a plus committing shared files once the overlap ends (release): B rejects (violates the 2026-10-12 operator decision, cannot prove authorship); C picks it; D only as a group commit with operator approval and real evidence; A picked release plus report at the map.
- c: phase close refuses while holds exist: a change to what blocks (signpost 4a, N4).

### Carries

- Operator decision 2026-10-12, issues/chart/phase-lifecycle/forks/step-commit-ownership.md Taken: 1a (overlap with another registered dispatch on intersecting roots holds the overlapping files; capture failure holds, never downgrades) and 2a (a hold skips only the affected files, prints the reason and paths, leaves worktree and index untouched, does not consume the commit key; phase progression is unchanged; never commit unproven files with a warning). Changing what holds or committing held files is the operator's.
- inline-completion Taken (forks/inline-completion.md, f, final check K9): an inline handoff dispatch now stays open through its run, which can widen overlap holds if another skill is admitted mid-run.
- Signposts 1a (silent loss of billable records ranks first), 3a, 4a (no new block; every change to what blocks is the operator's, N4), 7a (one named record per internal fact).
- Off route: single-writer domain purchase files belong to domain-lane; the Soris case cannot be re-read.
- The hook-state durability and pruning rules (`hook-state-core.ts`, `hook-state-tracking.ts`) and what `admin-project-status` already prints are unchecked for this question.

## Findings

Blind notes slots/hold-report-{A,B,C,D}.md, merged in slots/hold-report-merged.md, rebuttals slots/hold-report-rebuttal-{B,C,D}.md, all read 2026-11-12.

- better-than-training, `step-commit.ts` `printHolds` writes stderr only; `commitStepOutputs` returns holds and all three callers ignore them (`skill-completion.ts` `commitVerifiedStepOutputs`, `hook-state-checkpoint.ts` checkpoint resolve, `advance-phase.ts` `main`) (A,B,C,D). Git-status, stage and commit failure exits call `failure('git-failure')` with empty holds after holds were found (B F3); an unchanged file under an unproven root never prints (C).
- better-than-training, `latestCompletedPhaseRecord` sources one record at checkpoint; advance loops all; each record's own completion commit runs `commitStepOutputs`, so writing at every commit covers earlier records (B,C,D).
- better-than-training, `advance-phase.ts` `decide` and `hook-state-checkpoint.ts` `resolveGateTransition` delete records inside the persisted mutation and commit after it returns; both compute `commitFiles` and `commitUnproven` before the delete; a crash or a throw in between loses the commit and its holds (B F2, C D3, D R5, R6).
- better-than-training, hook state (`.spec/orchestrator/.hook-state.json`) is local, gitignored, blocklisted from step commits, atomically replaced with backup, survives restart; sweeps and pruners touch named keys only; `triage_problems`, `hard_breaks`, `residue_acceptances` already outlive records; the field must be strict-owned (`mutateHookStateStrict`, `preserveStrictOwnedState`) (B,C,D). `clean:state` in package.json deletes the file directly (B,C,D).
- better-than-training, B scratch git probe 2026-11-12 (scratch removed): an untracked file prints `??`; after deletion, and after recreation plus ignoring, normal `git status` prints nothing; so an empty status line does not prove a commit (B F1; D R3 agrees).
- better-than-training, `admin-project-status` reads `config.md` and `state.md` only and prints Blockers; no SessionStart hook (B,C,D). model-knowledge, hook stderr on exit 0 does not reach the agent (D).
- operator 2026-10-12, step-commit-ownership Taken 1a, 2a.

### Observations (free, local, 2026-11-12)

- O1 base tests: `bun test ./.claude/hooks/tests/{step-commit,step-commit-baseline,phase-advance-decisions,checkpoint-skip}.test.ts`, local user (A), repo aeb0b7f825, bun 1.4.4: 14, 12, 125, 15 pass, 0 fail (step-commit files run from /tmp, the others from the repo root); cleanup none needed; limits: run alone.
- O2 git status probe (B, slots/hold-report-rebuttal-B.md F1): disposable git repo: an untracked `purchase-record.json` printed `??`; after deletion, and after recreation plus a `.gitignore` entry, normal `git status --porcelain` printed nothing, `--ignored` printed `!!`, tracked membership failed; scratch removed; limits: one file.

## Taken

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
