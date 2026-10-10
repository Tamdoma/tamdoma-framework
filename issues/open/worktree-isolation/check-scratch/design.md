# Design: check-scratch

## Binding decisions, verbatim

### outputs (forks/outputs.md, Taken 2026-10-10)
Operator, verbatim: "We need to make sure that all of the leftovers are always cleaned up unless it's logs or something that we will need in the future. So even this is too big. I don't want any gigabytes to be on the disc for no reason. I want the repo to be clean and up to date."

Read as 1a and 2a, with the strict rule:
- Default is delete. Each check run gets a fresh run root inside the per-leaf scratch, removed at run end. The reconciler removes run roots whose process is gone. The scratch root moves off tmpfs to the home disk.
- Kept set is explicit: logs and named evidence go to `<leaf>/implementation/` before removal. Nothing else survives a run.
- The 5 mkdtemp sites and the fixed-name writers move to the run root. The path-security.ts:98-108 guidance stops pointing outputs at `/.temp/`.
- Sensor (done-criterion): a run that leaves new ignored entries in the checkout fails, naming them, with node_modules and committed fixtures excluded. Writer-route tests sit beside it (B F4).

### Exclusions
- The per-run root itself, the per-leaf scratch, moving it off tmpfs, and the reconciler sweep of dead run roots belong to akrogon check-env and worktree-reconciler. Here writers only use `os.tmpdir()`: inside an akrogon check that resolves to the per-run root, and by hand it resolves to the system temp dir, outside the checkout either way.
- This leaf owns each moved writer's kept-artifact export route: the writer takes a caller-named holder and writes its log or evidence there before removing its run root, also on failure. akrogon check-env owns the runner's command log into the leaf folder. (B)
- Interpretation of "guidance stops pointing outputs at `/.temp/`": framework test, script and docs text only; `path-security.ts` prefixes and message stay, because consumer skill outputs depend on them (B,C).
- Recording consumers under root .temp/proof-34b belong to recording-consumers. The one-time root .temp sweep is operator step S4.
- Installing fixtures belong to copyfile-install.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- New behavior shows one deliberate break turning its test red: a planted leftover makes the sensor fail.
- Writer-route tests are the real proof of each move (B F4: the before/after sensor cannot attribute writes or catch create-then-delete). The sensor is the backstop for writer number 45.
- No vanity tests: no test that greps source for `.temp`.

## Leaf architecture
Owned surfaces:
- The 5 mkdtemp sites and the starting inventory of fixed-name writers listed in the brief, each with a writer-route test; any further writer the sensor reports is moved the same way (B,C). Size-fit closure narrowing is out of scope (outputs Findings, C R3).
- `.claude/hooks/infrastructure/path-security.ts`: not changed (B,C). Framework test, script and docs text that tells writers to use `.temp/` for scratch is changed.
- The sensor: extend `.claude/hooks/scripts/run-with-root-state-guard.ts` (already wraps the full verify command and checks a root-state violation whatever the child's outcome; done-criteria cite only `hooks:selftest`, which this leaf routes through the same wrapper (C)) with a before/after comparison of the checkout's ignored entries: ignored paths from `git status --porcelain --ignored`, and for each ignored directory its child entries listed directly, because git collapses an ignored directory to one line (proofs P9). New entries outside node_modules fail the run with their paths. Entries present before the run are not blamed. `package.json` `hooks:selftest` runs through the same wrapper.
Interfaces: wrapper exit is non-zero on a violation even when the child passed. The message names each new path.
