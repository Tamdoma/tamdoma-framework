# Stop recovery: consumer-path and doubled stop lines

## Question

1. When a release adds a path the consumer already tracks and the installed release did not ship, how does the consumer take the release version? (1a fold it into the local-edit stop that `--overwrite` takes; 1b keep the refusal and name the manual step; 1c a separate flag)
2. When that consumer file is byte-identical to the release, what happens? (2a nothing, no stop; 2b an exit-2 stop)
3. Which single stream carries stop text? (3a stderr for non-zero exits, stdout for exit 0; 3b split by exit code; 3c stdout only; 3d TTY gating)

### Carries

- Seed decision #932 (lock): forks/seed-decision-932.md.
- Signposts 1a, 2b (Q36's bar is re-decided here; Q3 and #781 stand), 3a, 4a, 5a; hard limit: scripts/ folder, node builtins only (forks/signposts.md).
- update-ownership Q36 "36a" (2026-09-26), in issues/closed/update-ownership/file-ownership/design.md: "a release adding a path the consumer already tracks that the installed release did not ship (`--overwrite` cannot take it)".
- framework-update-snapshot Q3 "3a": stop-and-list with the seed-issue pointer, `--overwrite` records the list in the commit body; silent overwrite foreclosed.

## Findings

Merged notes: slots/map-merged.md (A, B). B's blind notes: slots/map-B.md F1-F3. Rebuttal: slots/stop-recovery-rebuttal-B.md.

Research:
- better-than-training · run-factory-update.ts `planUpdate`, `failBoth`, top-level catch, `runReleaseRunner` (HEAD 5c6a01bc14, read 2026-11-26) · the refusal row sits before the equality test and exit 1 precedes the `--overwrite` path; `failBoth` writes both streams; the release runner re-executes the incoming release's scripts folder, so the fix reaches consumers with an old installed updater · decided that 1a reaches yale with no bootstrap step.
- better-than-training · fixture-harness repro and `bun run test:factory-update` (2026-11-26) · refusal reproduced with and without `--overwrite`, on both streams; suite green, 65 passed · confirmed the defect and the baseline proof.
- practitioner · Command Line Interface Guidelines, clig.dev (Prasad, Firshman, Tashian, Parish; read from training, no newer source searched for this narrow point) · "send messaging to stderr: log messages, errors"; primary output to stdout · backs 3a.
- better-than-training · sibling scripts `schema-producer-gate.ts`, `print-framework-block.ts` (B, map-B F3) · they report failures on stderr · repository style backs 3a.

Pitfalls: listed in slots/map-merged.md "Pitfalls and what removes each".

## Taken

A's pick under full autopilot, 2026-11-26, not operator words: 1a, 2a, 3a.

- 1a. Reason: it deletes the dead end at its cause (signpost 1a, remove over add) and makes the seed decision's consumer action one `--overwrite` run. Q3 stop-and-list still holds, so nothing is overwritten silently, and the replaced consumer file stays in git history because the row requires a committed HEAD entry. Supersedes update-ownership Q36's clause "(`--overwrite` cannot take it)" and the file-ownership design row "refusal `consumer-path`, equal or different", as A's pick on #932's new evidence (signpost 2b). The operator may correct this. Rejected: 1b (keeps two manual steps and a second stop), 1c (a flag per refusal kind).
- 2a. Reason: equal bytes need no stop; matches markerless `planUpdate` and root-files `planPackage` (B). Rejected 2b: a commit-body entry for zero changed bytes.
- 3a. Reason: CLI convention (clig.dev) and the skill's sibling scripts; keeps stderr failure diagnostics in fixtures (B rebuttal 1). Rejected: 3b (two rules), 3c (blank diagnostics, A's earlier lean, withdrawn), 3d (agent shells have no TTY).
- Binding avoidance mechanisms: uncommitted changes at a newly writable path stay refused by the existing `dirty` check (a done-criterion proves it); only the marked branch of `planUpdate` changes, and markerless `unmatched-overlap` and `file-dir-clash` behavior stays (existing fixtures stay green); changes stay in `.claude/skills/admin-factory-update/scripts/` with node builtins; `replay-consumer.ts` `runAdoption` moves its exit-2 stop-list read to stderr, and the reviewer reads that change because no check runs that file (B rebuttal 2).
- One uniform exit-2 list, with no separate marker for newly claimed paths (B open question 2, A's pick: simplicity).
- Standing consultant dissent: none.
