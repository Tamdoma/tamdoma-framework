# Map brief: verify-load-flakes, slot A

You are slot A, mapping independently. Do not read any other slot's map file (`map-*.md` in this folder) until told.

## Task

Write the opening territory map for this chart: `framework:verify` tests that fail landings under parallel load must pass reliably, without loosening them. One fix leaf is approved; propose more only if evidence demands it.

Intake (read in full): /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/INTAKE.md

Live surface (repo /home/ivan/Work/infra/tamdoma/framework, read-only):
- Test 1: `.claude/skills/test-verify/test/storefront-evidence.test.ts` (`scroll-0 evidence is identical with and without card measurement`, `image evidence records size, srcset choice, lazy state, bytes and remote flags`), run by `test:meta-content-coverage` in `package.json`.
- Test 2: `.claude/skills/admin-satellite-discard/test/reject-branch.test.ts` (`reject 0.4.0 branch (criteria 3-5)`), run by `test:satellite-update-discard`; it timed out at bun's default 5000 ms.
- Test 3: `.claude/hooks/tests/verify-aliases.test.ts`. A's finding at open: its 2026-11-18 red was a real wiring defect, not load (`unwired=[.claude/workflow/scripts/residue-close-docs.test.ts]`, fixed by commit 2f1ce72a0; see /home/ivan/Work/infra/tamdoma/framework/issues/closed/accepted-residue-close/accepted-residue-close/review-B.md, section "Final merge verification and landing gate" and the paragraph before it). Check this yourself.
- Runner: `framework:verify`, `framework:verify:core` (`bun run --parallel --no-exit-on-error ...`), `hooks:selftest` scripts in `package.json`; `.claude/hooks/scripts/run-verify-stages.ts`.
- Red runs: `~/.akrogon/verify-passes/7a0e9268-8ee5-4926-8e5e-1754960039a3/{out,err,record.yaml}` and `~/.akrogon/verify-passes/39b716f2-85b6-46b3-8712-5f66ae91b4fb/{out,err,record.yaml}` (large files: grep, never read whole). Other passes in `~/.akrogon/verify-passes/` are green comparisons.
- Flake history: `akrogon flaky` (scroll-0 test 9 times, image evidence 5 times).
- Prior work on verify stalls and speed (read only what you need): /home/ivan/Work/infra/tamdoma/framework/issues/chart/{bun-spawnsync-stall,verify-speed,verify-gate,merge-gate}/, `learnings/LESSONS.md`, `issues/closed/` leaves found by grep.

Locks (session signposts): /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/forks/signposts.md, sections `## Taken` and `## Needs`. Hard limits: charting proofs and leaves read client repos read-only; no live client writes, deploys or paid calls without an operator grant row; committed fixtures use scrubbed synthetic domains. Operator goal, verbatim: "make these tests pass reliably under parallel load, not loosen them."

Operator instruction for every map of this session (message 4, verbatim): "Make the consultants and yourself check if there are systemic issues and if something needs to be simplified Or cut down so that the system could work better. Think about it as a system stinker. Look at all the reinforcing and balancing loops and all of the stock and flow analysis to find the actual problems so the essence gets fixed and these don't pose future problems."

You may run read-only commands and the named tests (for example `bun test --isolate <file>`, or under synthetic CPU load) to reproduce; write nothing in the repo, and put any scratch files under /tmp/verify-load-flakes-a/.

## Map parts

1. Reproduction: for each test, does it fail under load, and how did you show it (command, result, date)?
2. Mechanism: why each fails under load (shared resource, fixed timeout, wall-clock bound, ports, browser, CPU starvation, test-order leak), with path:line.
3. Systems: reinforcing and balancing loops and stocks/flows that keep producing flaky landings (retries, the flaky list, parallel lane count, timeouts), and what removing one part would fix the class.
4. Forks: each material decision with options, what each could break or invite later, and your pick.
5. Pitfalls and what removes each.
6. Outside the intake: related findings recorded, not leaves.

Every claim carries path:line or a command result. Mark low confidence.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Reads name sections, never line ranges.

## Return

Write your map to /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/slots/map-A.md, then run:

hc send t1xr "done A: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-load-flakes/slots/map-A.md"
