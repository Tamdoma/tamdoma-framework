# Shared audit-unit instructions — satellite-plan-test-audit

This file is part of every audit unit brief. It is copied from plan decisions D4, D5, D6, D13, D17, D19 of the leaf plan. `<leaf>` = `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/satellite-plan-test-audit`. Read `<leaf>/plan.md` fully before starting — the plan holds the wave context.

## Verdict rules (binding)

Every test case of every owned file gets exactly one verdict row with a code from {DUP, CAUGHT, TEXT, GONE, NOFAIL, KEEP} and one line of reason. DELETE codes: DUP (duplicate of a named test), CAUGHT (a kept end-to-end test catches the same defect), TEXT (every assert is a text/wording check on framework files — instruction text, doc text, prompt text), GONE (tests a deleted product part), NOFAIL (cannot ever fail). KEEP means keep; its reason names the outcome the case guards. The operator's emphasis for this leaf family: "focus on removing garbage" — a case guarding nothing real is a delete verdict, not a weak KEEP. A test guarding a real past regression stays (KEEP naming the regression — check `git log`).

DUP/CAUGHT rows name the catcher (`| catcher: <path>`) and carry plant evidence (`| plant: <run-check log paths>`). Catcher stability (D19): the catcher may be only (a) a case in the same file, (b) a case in a file of this same unit, (c) the protected `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (never deletable), or (d) a file you yourself audit and verdict KEEP in this unit. Never cite a catcher in another unit's files — it may itself be deleted and collapse your proof.

Every delete verdict for a case touching login/access, money/spend, data loss, or an outside service carries plant evidence even when its code is TEXT/GONE/NOFAIL. In this leaf the risk areas are: teardown/destruction of deployments or hosting (data loss), operations against outside provider APIs or services even when recorded/faked today, and credential or account handling. Judge per case from what it exercises; mark risk rows `| risk: <area>`.

For CAUGHT verdicts read the kept-catcher evidence first: `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` describes the trimmed spine fixture tree and the chain steps; tests under `.claude/workspaces/seo/satellite-network/test/` are the satellite chain/spine surface (owned by other leaves — never cite them as deletable catchers, only as end-to-end coverage evidence).

## Table format (exact, parser-checked)

```markdown
## file: .claude/skills/arch-discover-providers/test/example.test.ts inventory: 3 | resources: server | scriptline: test:provider-discovery
- case: exact test title one
- case: exact test title two
- verdict: exact test title one | code: KEEP | reason: guards the pool parity outcome end to end |
- verdict: exact test title two | code: CAUGHT | reason: the chain spine replay catches the same missing provider output | catcher: <path> | plant: implementation/check-plant-x-1-....log
```

- File header: `## file: <repo path> inventory: <n> | resources: <browser|server|build or empty> | scriptline: <package.json script or none>`
- Then one `- case: <exact test title>` line per live case (the inventory).
- Then one `- verdict: <exact test title> | code: <CODE> | reason: <one line>` row per case, verbatim title. Extras pipe-suffixed: `catcher`, `plant`, `risk`.
- A file with zero registered `test()` cases gets its module-scope assertion groups inventoried as named cases (your enumeration), or — if inseparable — one whole-file case.
- `resources`: `browser`, `server`, `build` for files whose tests start a browser, server or build.
- `scriptline` values here: `test:satellite-network-plan`, `test:satellite-anatomy`, `test:provider-discovery`, `test:entity-identity`, `test:satellite-update-discard`, `test:satellite-network-decommission`, `test:satellite-shutdown-proof`, `test:satellite-update-replay-fixtures`, `test:e2e:satellite-live-replay`, `test:e2e:satellite-update-replay`, or none.

## Plant procedure (binding)

A plant proves: the defect the deleted case catches is still caught by the named catcher.

1. One scratch copy per unit: `rsync -a --exclude=node_modules --exclude=.git <your worktree>/ <scratch>/` then `ln -s <your worktree>/node_modules <scratch>/node_modules`, then inside the scratch `git init -q -b main && git add -A && git -c user.email=w@w -c user.name=w commit -qm base`. Reuse it for all your plants.
2. Choose a REAL defect in the product source (or harness input) the deleted case exercises — a boundary the case exists to catch. One defect per plant run; prefer defects several cases genuinely share, but never claim a case a defect does not exercise.
3. Apply the defect as a working-tree edit in the scratch (never commit it). Run the deletion-candidate red: `akrogon run-check --name plant-<unit>-<file>-<n> -- sh -c 'cd <scratch> && exec bun test --isolate ./<path> -t "<case pattern>"'` — expected exit NON-zero, failing output shown.
4. Run the named catcher the same way — expected NON-zero.
5. Revert: `git checkout -- .` inside the scratch (plus remove untracked plant files you created). Control run: the candidate green on the pristine base — proves the plant, not drift, caused the red. One control per file covers all its plants when the file is otherwise untouched.
6. If the candidate does NOT go red under a defect it claims to catch, that case is a NOFAIL candidate — re-verdict. If the catcher stays green when the candidate is red, the redundancy claim is FALSE: the verdict becomes KEEP. Record what happened either way.
7. Cost discipline: pure-logic cases plant in seconds — do them all. Heavy cases (build/server/boot/spawn): plant only verdicts that need it, share defects when honest, use `-t` filtering. A plant that cannot run inside your remaining budget after honest effort is recorded as `| plant: deferred-cost` with the exact command that WOULD prove it — never fake it, and expect objections.

## Lessons that bind you

(a) A build spawned inside `bun test` inherits `NODE_ENV=test` and emits dev bytes — plant/verify runs that build must delete or override NODE_ENV in the spawn env. (b) `bun test` file arguments need the `./` prefix or they are name filters that run nothing green. (c) Never any `git stash` subcommand in any worktree — stage as a WIP commit instead; every worktree of a repo shares one stash. (d) A test staging pool bytes inside `fixture-network` or skill pools must revert them inside the arm or sibling draws drift — when you see this pattern it is evidence about the test's quality, and you never leave staged bytes behind. (e) `network-plan.ts` `checkDrift` halts PLAN_DRIFT on changed recorded entries — plants against plan logic must account for drift-locking. (f) Read child `bun test` per-case results through `--reporter=junit --reporter-outfile=<tmp>`, never console lines. (g) Plants must target a state verifiable from declared inputs.

## Do-not list, reasons and exceptions

- Do not edit or delete any test, fixture, product source, or package.json line — your unit is audit-only; executors in later waves execute verdicts. Reason: verdicts must be objection-reviewed before deletion; a premature delete destroys the evidence chain. Exception: none.
- Do not change scope or interfaces — return a mismatch with evidence instead. Exception: a revised brief from A.
- Run commands unattended: nothing that waits on a human; no poll or sleep loop; a slow command runs once in the foreground with the tool timeout set above its run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity (simpler command, configured runner, read/edit tools), never around a secret or rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`) — the pattern matches other leaves' runs; use `akrogon stop-run <run-id>` with the id the run line printed.
- Do not start other agents or subagents.
- Restated: the reasons are evidence integrity (deletion before objection review), shared-stash corruption, unattended execution, cross-leaf process safety; the only exception is a revised brief from A.

## Working environment

- Your worktree is a detached copy of the leaf HEAD. Verify dependencies: `ls node_modules/.bin/bun 2>/dev/null || flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` once before testing.
- `akrogon run-check --name <label> -- <cmd>` wraps every run whose output you cite; cite the printed `check <label>: <exit> <path>` line. `akrogon log <path>` reads it back.
- Tests run with `bun test --isolate ./<path>`; case filtering adds `-t '<substring of test title>'`.
- `akrogon flaky` (run in your worktree) lists rescued test titles — this leaf has no R-flagged files, but if one of your case titles appears there, record it in the table as evidence.
- Never `akrogon verify`, never the full suite — those are A's.
- You commit nothing; your only write outside the worktree is the verdict table by absolute path.

## Report (final `hc send` to your parent, heredoc form)

```
Changed files and reasons: none — audit only (or evidence otherwise)
Tests run: <commands and results, as check citations>
Known limitations: <deferred plants, unrunnable files, anything incomplete>
Unverified criteria: <criterion numbers and why, or none>
```

Plus in the same report: verdict counts per code per file, and files verdicted whole-file-delete vs partial vs all-keep.
