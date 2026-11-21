# Map brief: test-run-fixes (opening territory map)

You are a consultant seat mapping one chart independently. Do not read other seats' maps (`slots/map-*.md` other than your own return). Do not edit any file except your return file.

## Reading rule

Read process text by named section for the step you are answering: locate the section before reading it, batch independent reads in one call with output bounded to those sections, and read content you already hold at most once per session. A section you have not read, content that changed since you read it, and content lost to compaction stay readable; the full source stays allowed when the source is the subject of the work. Name sections, never line ranges. Choose your own evidence otherwise.

## Intake

/home/ivan/Work/infra/tamdoma/framework/issues/chart/test-run-fixes/INTAKE.md (two GitHub seeds: Tamdoma/tamdoma-framework#723 and #740). Registered destination repo: framework, root /home/ivan/Work/infra/tamdoma/framework. Other registered repo of interest: akrogon at /home/ivan/Work/infra/akrogon (installed lifecycle skills and CLI).

## Locks (carry; do not reopen)

Session signposts, A's picks under full autopilot: /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-run-fixes/forks/signposts.md section `## Taken` and `## Needs`. In short: fix at the point the wrong state is created, no new script gate unless it checks text with one right answer (3a); recordings and synthetic fixtures, no fresh live runs (4a); one leaf per independently checkable outcome (5a); no consumer-repo edits (6a); no paid calls outside an approved grant.

## Live surfaces to start from

- #723: `learnings/LESSONS.md` line on `bun test <path>` (2026-09-13), `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md`, the closed leaf `issues/closed/bun-test-path-args/bun-test-path-args/` (brief, design; it fixed framework `.claude/` lines and `verify-aliases.test.ts`), and the actual origin of the 2026-11-19 case: `issues/closed/mockup-content-evidence/mockup-content-closes/implementation/brief-3.md` (an implement-issue worker brief line `akrogon run-check --name u3-blueprint-split -- bun test .claude/hooks/tests/blueprint-phase-split.test.ts`). bun here is 1.4.4; the bare form exits 1 today. Akrogon side: implement-issue / plan-issue skills and the `run-check` command in /home/ivan/Work/infra/akrogon.
- #740: `.claude/hooks/tests/foundation-split-acceptance.test.ts` (around `completeDispatch` and the test 'each split check is accepted only by its own empty-envelope run, in sequence'), the `hooks:selftest` script in `package.json` (`--isolate --parallel=8`), the phase-sequence pretool check and the block ledger write (`git rev-parse` failing with "not a git repository"). Related closed report #705 (late cleanup resetting process-wide env under the next test). Check `akrogon flaky` output if useful.

## Task

Write an independent territory map for this chart, proportional to the work: the material forks (questions whose answer changes the outcome), the questions a practitioner would ask, and the pitfalls over the work's lifetime, each with what an option could break or invite later. Ground every claim in an inspected file (path and function or section) or command output. For #723 say where the fix belongs (framework, akrogon, or nothing left) and why. For #740 name the most likely mechanism you can support from code, the evidence still missing, and how a leaf could prove the fix (a witness that forces the bad order, per standing design). Propose the leaf split. Mark low-confidence items.

## Return

Write your map to `/home/ivan/Work/infra/tamdoma/framework/issues/chart/test-run-fixes/slots/map-<your slot letter>.md` (B writes map-B.md, C writes map-C.md). Then run `hc send t1xr "done <your slot letter>: <return path>"`.
