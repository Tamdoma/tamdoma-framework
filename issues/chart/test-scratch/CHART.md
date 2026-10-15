# Chart: test-scratch

## Destination
Framework tests stop leaving temp files in RAM and stop leaking scratch. Browser tests keep their profile inside the run root and the known scratch-leak sites clean up on every exit path.

Route: lifecycle (debate no)
Leaves: issues/open/test-scratch/browser-socket-runtime and scratch-lifetime. Drafts re-grounded on framework main 176e96f2d; leaf reviews slots/leaf-review-B/D.md and rechecks slots/redraft-check-B/D.md applied.

## Forks taken
- [socket-location](forks/socket-location.md): 1a, amended by 6a. The blepsis socket goes under `XDG_RUNTIME_DIR`. Profile stays in the run TMPDIR.
- [scratch-guard](forks/scratch-guard.md): 2a. No guard test. Fix the known sites only.
- [chrome-temp](forks/chrome-temp.md): 6a, then GC O1. The short `XDG_RUNTIME_DIR/pm-*` path is a symlink into page-measure's runtime dir in the run TMPDIR. Chrome TMPDIR and the blepsis socket use it. Broken links are deleted. Amends 1a.

## Open forks

## Fog

## Off route
- Build reuse: deploy-test-setup already owns deploy fixture reuse, and csp-spine mutates shared inputs, so reuse adds order dependence (slots/map-merged.md M5).
- A framework collector: SIGKILL skips afterAll, and akrogon's run-root ownership and tmp-sweep already cover that case (slots/map-merged.md M6).

- akrogon wrapper and reconcile gaps (slots/gc-merged.md K4, K9): a killed run-check wrapper leaves its run root until reconcile, and reconcile can remove a run root under a live orphan. Deferred by the operator to a chart after run-units merges (2026-10-14, "q9 - o1").
- local-wrangler: dropped 2026-10-14, operator "3a | 4a". The per-run producer is `bun x wrangler@<data/wrangler-version.txt>` in `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts:1364-1385`, not live-worker-proof.ts (a manual grant-G2 script). Measured: about 0.6 s and 228 MB per fresh TMPDIR, now on disk and deleted with the run root. A root devDependency would add a second version pin.

## Pending steps
- tmp-sweep (operator file `~/.local/bin/tmp-sweep`): delete broken `pm-*` links, delete unopened `/tmp/.org.chromium.Chromium.*` files, and stop the 2 h age rule for disk leaf temp in `/var/tmp/akr-<uid>`. Owner: operator runs `install -m 755 /home/ivan/Work/infra/tamdoma/framework/issues/chart/test-scratch/slots/tmp-sweep.new ~/.local/bin/tmp-sweep` (the classifier denied the agent's edit; the 15-minute timer is already in place). Check: `grep -c '^for e in /var/tmp/akr-' ~/.local/bin/tmp-sweep` prints 0. Status: done 2026-10-15, operator installed it; the check printed 0 and the file matches slots/tmp-sweep.new.

Handed off 2026-10-15
