# Wrong-stops merged notes (A, B, C, D), 2026-12-04

Sources: wrong-stops-A.md, -B.md, -C.md, -D.md.

## Q1 Checkout guard

- Origin (A,B,C,D): leaf `root-influence`, operator 2026-10-10 1a in `issues/chart/worktree-isolation/forks/outside-inputs.md` `## Taken`: "detectRepoRoot refuses when CLAUDE_PROJECT_DIR differs from cwd's git toplevel." Hazard: an inherited env points a process at the wrong repo. Recorded case framework#221 was a test run, not a hook (B F1).
- Runtime right stops: 0 (B F3, C, D searched). 131 fleet stops, 76 framework: shell moved to akrogon, blepsis, a client repo or the main checkout from a worktree (B F3, C).
- Hooks do not inherit the value: every hook command is `bun "$CLAUDE_PROJECT_DIR/.claude/hooks/..."` (B F2). A write into another checkout already passes whenever the shell sits in the project, so no validator depends on the comparison (B F4).
- Operator choice (D): the fix narrows an operator sentence of 2026-10-10, so it is shown as a question (B also asks for one line). A,B,C: the mechanism is leaf design.
- Options: (a, rec A,B,C; D's (b) compatible) hook entries bind the session project root (`setRepoRootOverride`, already exempt from the guard); scripts and tests keep the env-versus-shell refusal; hook-created `.spec` state lands only in the session project (C, D); forks keep `worker-write-scope` before any early exit (C). (b) keep as decided: 131 stops continue. Rejected by all: judge the target file's checkout (refuses real cross-repo work, B O2; git spawn per write, C 1b); drop the guard everywhere (#221 class returns for scripts, B O3, C 1c, D c).
- Pitfalls: hook code reading `process.cwd()` (5 uses) or spawning git without `cwd` now runs with a moved shell; done-criterion lists each and binds it (B R1, R2). `ensureSpecExists()` runs before stdin; moved after parsing and limited to the project (C, D).
- Proof (A,B,C,D): spawned hook entry, two disposable checkouts, shell in B, project in A: a plain write passes (was exit 2); a cross-workspace `.spec` write still refuses; neither tree gains unexpected `.spec` state; `repo-paths.test.ts` keeps the script refusal; targetless entries (Skill, Agent, Chrome) repeat their allow and deny probes with a moved shell (D). No headless walk.

## Q2 fork-scratch

- Origin (A,B,C,D): leaf `dispatch-scratch`; framework#51, two forks wrote the same name at the shared scratch root, second clobbered the first, recovered (B).
- Labelled sample 4 right of 30 (`mixed-read.md`): 3 new files in another fork's folder, 1 edit of a shared brief (B F7, C, D). 26 wrong: unique root files, parent-named outputs `out/b0*.md` (C). Local 64 rows: 38 root, 18 parent-named folders, 8 agent-like folders (B F6). Bash writes not covered (B F8, C).
- N3: not a row (B, C); candidate for operator (D).
- Options:
  - (a, rec C) delete the stop. Catcher for real deliverables: `worker-write-scope`, `declared-output-window` (C). A: also tell each fork its own folder at start, so #51 is prevented by steering (B O1's notice, D a); probe first whether the host shows `SubagentStart` text to the fork (B R4).
  - (b, rec A's notes, B) refuse only a change to an existing file outside the caller's own folder; new files pass. Trap: a fork that creates `out/b01.md` then edits it is refused (C, "turn-2 self-edit"); a new file in a sibling's folder passes (D).
  - (c, rec D) keep the refusal and give each fork its folder before the first write; if the host cannot show it, keep the refusal as is. Cost: parent-named shared outputs keep being refused (3 of 26, C).
- A after merge: C's self-edit trap breaks (b); A moves to (a) with the start notice when the probe passes.
- Proof: `tests/fork-scratch.test.ts` replays through `index.ts` (B). Notice needs one short headless dispatch run, because only the host shows whether a fork sees the text (B, D).

## Q3 spec-path malformed lane

- Branch: `protectedCoreViolation` `structuredFamily && workspaceLayout.length === 0` (B F9). Lanes: context 23, logs 8, qa 2, deliverables 2, orchestrator 1, root 3 (B). Refused files are working notes and data (B F10). Right stops found: 0 (B, C, D).
- Readers by pattern: `logs/` only (`validate-log-route.ts`, `parseCanonicalLogPath`, `batch-lane.ts` `laneCheck`, `outputs.log_path` at Skill admission) (C). `context/` and `qa/` are passed by explicit path (C).
- N3: traversal, cross-workspace, no-active-workspace, framework-owned stay (A,B,C,D).
- Options: (a, rec A,B,C,D) accept unmatched paths inside the active workspace under `context/`, `qa/`, `deliverables/`; `logs/` keeps its pattern until lean-walk-control (B; 8 of 38 stops continue). Difference: typo and category-first branches stay blocking as fixed classifications naming the right path (B) or become advice (C). (b) record only: a new warn-only check on the day classes 1a deleted seven (B). (c) keep.
- Catcher: a declared output in the wrong place is absent at its declared path, `deliverable-verification.ts` (B).
- Pitfall: `batch-lane.ts` calls `decideSpecPath(...).allowed` and expects unregistered log categories to fail; keep that for logs (C). The leaf traces each folder reader before relaxing it (B R6, D).
- Proof: recorded refused input `.spec/workspaces/website/context/writing/<project>/writing-objective.txt` passes after; the four protection codes refuse before and after; unit run through `index.ts` (B, C, D).

## Q4 selection-writer

- Match: any forked Bash command whose text names `select-mockup.ts` or `approve-checkpoint.ts` (`pretool-bash-lease.ts`). Recorded right stops: 0. Local 17 rows, 10 after the lock (D); 12 with consumer rows (C). All read or git (B, C, D).
- `approve-checkpoint.ts` refuses without an operator prompt stamp; `select-mockup.ts` has no such check, so the hook is its only guard (B F11, F12). The Bash hook has no `onFailure`, so it passes on a crash (B F13).
- Lock: operator 2026-11-13 "1a | 2b", message only; "the guard stops accidents, not a bypassing helper". `named-removals.md` Findings (2026-11-13): a launcher-word rule (K1) passed a `run-ts` wrapper, `install` copies and extensionless runs; "No text rule seen so far keeps every known launch refused (A,B,C,D)."
- Options:
  - (a) keep as decided (D's lowest cost; about 3 false stops a week).
  - (b, rec B; A's notes) match a launch only. Openings found 2026-11-13 stay open (B accepts them as bypasses).
  - (c, rec C) pass only when every segment naming the script uses a read or git verb (`git status|diff|log|show|blame|add|commit`, `grep`, `rg`, `cat`, `head`, `tail`, `wc`, `ls`, `stat`, `sed` without `-i`), using the existing `lexWorkerCommand`; redirections and substitutions refuse; everything else refuses. Ends 16 of 17 recorded stops with no K1 opening (C). D: no growing allowlist; the lexer does not read every shell form.
  - B's added line (B): lean-walk-control gives `select-mockup.ts` the same operator-stamp proof as `approve-checkpoint.ts`, then this hook branch goes with its part.
- A after merge: (b) repeats K1, which all four rejected on 2026-11-13 under the lock's own test. A moves to (a) plus B's walk-control line: the script protects itself, the hook branch is deleted there, no new parser here.
- Proof: spawned `pretool-bash-lease.ts` with a fork payload; the recorded read and git commands, each launch form from skill text and the 2026-11-13 bypass forms (C, D).

## Research added

- D: Ian Derrington, anthropics/claude-code #95820 (2026-09-21), a worktree dispatch kept resolving a removed checkout: do not cache an unverified root across worktree lifetimes. kutlayhanli, #101546 (2026-10-12): env scrubbing blocked linked-worktree commits because git writes outside the visible directory: probe the effect, not a path string. First-hand reports, not rates.
- C: CVE-2026-55607 (Claude Code before 2.1.163): the OS sandbox covers Bash only; Write, Edit and hooks run with host rights, so keep traversal and realpath bounds strict. Not verified by A.
- B: searches found no named first-hand case on scratch isolation or path-guard false stops in the window.

## After rebuttals (A, 2026-12-04)

- Q1: "keep as decided" dropped, the fix is settled (B D1). The question is whether to narrow the 2026-10-10 sentence to scripts and tests (A,B,C), or narrow it and also add a refusal of protected writes into another checkout (D R1, a new restriction, no recorded case). Right stops: "none established", a crash before stdin shows no intent (D R1). Proof adds a forked write into the sibling checkout, still refused by `worker-write-scope` (C), and D's same-name pair in two checkouts. `ensureSpecExists()` move: kept only as the done-criterion "hook-created state lands only in the session project", proven by the probe (B D2).
- Q2: the start notice is not a catcher; the framework has none for #51 (B D3, D R2). Host Write refusal of an unread overwrite is a catcher candidate, probed in the same headless run with two forks writing one name (B D4). Self-edit trap attributed (B, C) (B D7). Cost of keeping: 24 of 64 local rows aimed at parent-named places (B D6), 3 of 26 sampled (C). Under deletion the fork-scratch test goes with it; proof is one `index.ts` spawn (C). D asks the operator directly whether losing scratch isolation is acceptable (D R2).
- Q3 spec-path malformed: all four recommend allowing; it is a path-shape check, so it falls under classes 2a and is shown in the handoff table, not asked. Falling through uses the existing `advisory` path, no new code (C). Typo and category-first branches are judged by the same 2a rule, no exemption (D R3; 0 recorded rows, B D8). Readers: C traced logs only; B's grep hits on `contracts-verify.ts`, `ensure-spec-exists.ts` and proof recorders are unresolved, so the reader trace is a done-criterion (B D9). D's negative control: a mandatory output at the wrong place is reported missing by its real reader.
- Q4: the operator stamp cannot retire the hook: any ordinary prompt stamps the open gate, and the script cannot tell a fork from the main session (C, `userprompt-controls.ts` `stampCheckpointPrompt`, `checkpoint-approval-by-agent.test.ts`). B's walk-control line is withdrawn as stated; what moves to lean-walk-control is the protected effect and D's acceptance condition: a fork with otherwise valid decision evidence is denied and an authorized caller is allowed before the hook branch retires (D R4). The current regex misses extensionless launches today (B D10, probe), so no option keeps every launch refused. Keep costs 12 local stops in 21 days since the lock (B D12). Launch-only match (b) dropped: B now accepts (a), and it repeats K1. A moves to C's (c): it refuses everything except a fixed list of read and git verbs, so every known launch, wrapper and copy form stays refused, which is the lock's own test; D keeps (a).
