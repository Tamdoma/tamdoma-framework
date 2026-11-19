# Design: held-print-summary

## Binding decisions, verbatim

From issues/chart/held-files/forks/held-print-shape.md, Taken (A's picks under full autopilot, 2026-11-18, not operator words):

A's picks under full autopilot, not operator words: `1a 2a`.

- 1a: decided by signpost 2a (removal over adding: no new state, no threshold) and the operator value of simplicity: one form, size bounded by steps, lone paths named. Group key: reason, step, skill. Single-path group keeps today's line. Multi-path group: reason, count, deepest shared folder, step, skill. Closing reader-command line when any group is collapsed. No group cap. Reader command unchanged and full. Rejected 1b (two forms, unsourced byte number, hides reason), 1c (#580 failure). Standing dissent: B (full list under a byte budget).
- 2a: decided by one form at every automatic point and the binding's shared-helper line (H6). Rejected 2b. Standing dissent: B.
- Recorded for the operator: this amends the held-file-list readers wording ("print the live list") to a grouped live list at the automatic points; the purpose and the four points stay.
- Final-shape check, 2026-11-18 (slots/final-check-{B,C,D,E}.md): all accept with corrections, adopted as binding (peer findings, no new mechanism):
  - P1 (B, C, D, E): an entry marked missing never collapses into a group; it prints its own full line with ` (missing)` on the read that marks it, keeping the shown-once binding.
  - P2 (B, C, D, E): growth claim corrected. Output grows with the number of distinct (reason, step, skill) groups, not with paths inside a group. Reasons that carry error text (`freeze failed: <error>`, `<reason>; enumeration failed: <error>`) can make one group per distinct error; recorded as a named limit, no fixed ceiling claimed, no cap.
  - P3 (C, D): when a group's paths share no folder, the line prints the count with no folder.
  - P4 (B): the grouping reads the typed entries of the one pruning read; the returned entry type carries its path.
  - Standing dissent after the check: B keeps a project-owned byte budget with a reader pointer on overflow (F3).
- Leaf review, 2026-11-18 (slots/leaf-review-{B,C,D,E}.md), corrections adopted as binding (peer findings, no new mechanism):
  - L1 (B): the growth statement counts groups plus newly missing paths; no fixed ceiling is claimed.
  - L2 (D): the missing case is for untracked paths; a deleted tracked file shows as a change and stays listed, as today.
  - L3 (C, D, E): the helper is re-exported through `hook-state.ts`, the facade its callers import; existing single-path print assertions stay, new cases are added.

Chosen option's drawing:

```text
1a (363 holds)
held: changed since baseline: untracked — 318 paths under
  seo/satellite-network/<net>/ (step content-review, skill
  write-review-copy)
held: outputs never frozen — 43 paths under seo/<site>
  (step seo-spider-crawl, skill test-audit-technical-seo)
held: commit pending at phase close — <one path> (step ..)
held: changed since baseline: dirty-tracked — <one path> ..
full list: bun .claude/hooks/scripts/held-files.ts
```

Prior bindings kept (issues/closed/hold-report/held-file-list/design.md, Taken 2026-11-12): one list by path in hook state; liveness at read time with pruning; a missing untracked path shown once, then dropped; an ignored path stays listed; printed at advance-phase, the completion notice, the checkpoint result and the runnable reader; what holds, what commits, progression and every block unchanged. Amended here only: the automatic points print the grouped live list instead of one line per path.

Excluded binding decisions: forks/crawl-project-file.md belongs to leaf crawl-project-strip.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: a change to output form at four existing print points, proven through the existing hook tests at their real boundary (the emitted hook output and advance-phase stdout), not an internal field. Existing automatic print-point assertions in `.claude/hooks/tests/held-files.test.ts`, `checkpoint-skip.test.ts` and `step-commit-baseline.test.ts` each seed a single held path and stay unchanged; the multi-path, no-shared-folder and missing-pair cases for criteria 1 to 3 are added beside them. The 3-versus-318 comparison and the 319-line baseline are regression examples of the property, not size requirements. (C, D, B) The size property is shown by comparing the same output with 3 and 318 paths in one group, never by a byte or line cap. No model choice, no outside call.

## Leaf architecture

- Owned: `.claude/hooks/infrastructure/step-commit.ts` (the render helper, the returned entry type carrying its path); `.claude/hooks/infrastructure/hook-state.ts` (re-export of the render helper and the path-carrying entry type beside `readLiveHeldFiles`, the facade the checkpoint handlers and advance-phase import from) (C, D, E); `.claude/hooks/userprompt/userprompt-controls.ts` (`handleCheckpoint`, `handleCheckpointOverride`); `.claude/hooks/infrastructure/hook-state-tracking.ts` (`takeCompletionNotices`); `.claude/workflow/scripts/advance-phase.ts` (the print after an advance); `.claude/workflow/orchestrator/invoke-contract.md` (the held-line sentence); the hook tests above.
- Interfaces: `readLiveHeldFiles()` keeps its pruning and its `lines` for the reader script; the helper takes its `entries`, and both reach the checkpoint and advance callers through the `hook-state.ts` re-export. (E) `takeCompletionNotices` keeps returning the notice lines followed by the held print, and only when it drained a notice. `HeldFileEntry` in `hook-state-core.ts` is the stored shape and does not change.
- State changed and its consumers: the text appended to hook `additionalContext` and to advance-phase stdout. Consumers: `takeCompletionNotices` callers (`userprompt-controls.ts`, `pretool-skill.ts`, `posttool-skill.ts`, `posttool-failure-skill.ts`), which pass lines through; the `batch-complete` log entry in `drainCompletionNotices` (`userprompt-controls.ts`), which carries the same text (D); agents and people reading the text. No code parses `held:` lines (slots B to E, 2026-11-18).
- Named limit: reasons that carry error text (`freeze failed: <error>` from `step-baseline.ts` `commitSourcesFor`, `<reason>; enumeration failed: <error>` from `step-commit.ts`) can make one group per distinct error, and each newly missing path prints its own line on the read that marks it; output grows with distinct groups and newly missing paths, not with paths inside a group. (B)
- Open for the plan: where the deepest shared folder is computed (a pure function over the group's paths); whether the helper returns lines or one string; the exact wording of the reader-command line.
- Exclusions: the stored list, pruning, hold reasons and commit rules; `.claude/hooks/scripts/held-files.ts` output; `admin-project-status/SKILL.md` (it already names the reader); the unfrozen-record class and the hold cascade (Off route).
