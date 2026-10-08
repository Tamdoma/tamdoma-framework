# Opening map brief · chart verify-speed · slot C

You are slot C in a blind three-slot charting exchange (A, B, C). Work read-only: do not edit any repo file, do not run `framework:verify` or any full suite (the machine is running live merges). Short targeted commands (single test file with `--timeout`, `time` on one script, greps, `gh`) are fine.

## Intake
/home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/INTAKE.md (GitHub #199, operator note). Read it first.

## Live surfaces to inspect
- /home/ivan/Work/infra/tamdoma/framework/package.json (`framework:verify`, `framework:verify:fast`, `framework:verify:core`, every `test:*` it lists)
- /home/ivan/Work/infra/tamdoma/framework/issues/config.yaml (`checks`, `merge_checks`)
- /home/ivan/Work/infra/tamdoma/framework/.claude/workflow/scripts/run-test-changed.ts and its ownership json
- /home/ivan/Work/infra/tamdoma/framework/.claude/hooks/scripts/run-with-root-state-guard.ts
- akrogon source: /home/ivan/Work/infra/akrogon (merge phase: skills/merge-issue/SKILL.md, src/ for how `checks`/`merge_checks` run and how merges queue)
- The slow suites named in the intake (test:render-satellite, test:variant-review, test:cf-workers-deploy, test:audit-satellite-network, emdash-kit e2e port 4377)
- Verify logs: /tmp/dsc-framework-verify-3.log, /tmp/dsc-framework-verify-4.log, /tmp/dsc-framework-verify-base.log (if present)

## Existing locks (treat as decided unless the map finds a reason to reopen; say so explicitly)
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-gate/ (handed off 2026-10-03): forks/gate-composition.md and forks/reporting-main-run.md decided full verify at every merge, no subset at merge time, no nightly run, ~15 min accepted.
- /home/ivan/Work/infra/tamdoma/framework/issues/chart/bun-spawnsync-stall/ owns the nested selftest hang (Bun 1.4.2 spawnSync defect). Out of scope here.
- /home/ivan/Work/infra/tamdoma/framework/learnings/LESSONS.md lines 85 and 176 (`--isolate` is authoritative; nested isolate stall).
- Operator rules: no fallbacks, fix root causes, fewest moving parts, function over form.

## Task
Write an independent territory map, proportional to the work:
1. Material forks: each decision that changes the outcome, with 2-4 options, what each could break or invite later (not only now), and your pick with reason.
2. Practitioner questions: what someone who has sped up a large sequential CI suite would ask; cite outside sources (named practitioners, primary docs: `bun run --parallel`/`--filter`, bun test concurrency, Playwright workers, etc.) with tier, URL and date read, or record the searches that found nothing stronger.
3. Measured facts: concurrency blockers you actually find (shared ports, temp paths, ledgers, `.spec` state, root-state guard, Chrome instances), with file:line.
4. Pitfalls over the work's lifetime and what removes each.
5. Proposed split into leaves (by destination repo, independently checkable outcomes), and any real dependency between them.
6. Questions you would put to the operator.
Do not read map-A.md, map-B.md or map-C.md in this folder until told.

## Return
Write your map to exactly: /home/ivan/Work/infra/tamdoma/framework/issues/chart/verify-speed/slots/map-C.md
Write it in one go when finished (the file appearing non-empty means you are done).
