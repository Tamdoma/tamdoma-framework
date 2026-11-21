# Implementation report: dispatch-log-facts

Phase implement, slot A, delegated run. Plan: two units in one wave, disjoint paths and suites. Base `c4f6bf7a4d`, committed head `c29953d521`. Opening refresh: fetch + rebase onto origin/main was already up to date; branch did not move.

## Changed files and reasons

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (9f20388b5, planning pass): seeded dispatch context per action handoff; `expectDoneFacts`/`expectFailedFacts` replace bare-DONE and no-log assertions; four new tests (halted rerun, non-halt error, wrong-action, malformed-handoff pin).
- `.claude/skills/dev-cf-workers-setup/test/setup-core.test.ts` (9f20388b5): `expectSetupDoneFacts`/`expectSetupFailedFacts`; guarded_smoke success + non-halt error cases.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (45c9c0f4e4, worker U1): `writeLogFacts` import; `writeDone` force-removes sibling `workers-deploy-error.json` then writes DONE facts last (D1); `writeFailure` removes `logPath`, writes the error file, then FAILED facts with `HALT:`/`Phase:`/`Error:` body (D3); `parseHandoff` resolves `log_path`, builds the handoff, force-removes the stale log just before return so parse halts delete nothing (D2).
- `.claude/skills/dev-cf-workers-setup/scripts/setup-core.ts` (c29953d521, worker U2): `rm` import + `writeLogFacts` import; `writeDone` replaced by `writeSetupLog(logPath, outcome, lines)` writing facts with body `${outcome}\n${lines}\n` (D4); `runSetup` removes `handoff.outputs.log_path` as the first statement inside `try` after `parseHandoff` (D5).

## Commands run

- `akrogon run-check --name u1-deploy-suite -- bun run test:cf-workers-deploy` on c29953d521: 628 pass, 0 fail, 217s wall. `check u1-deploy-suite: 0 implementation/check-u1-deploy-suite-1795267414261-3764151.log`
- `akrogon run-check --name u2-setup-suite -- bun run test:cf-workers-setup` on c29953d521: 29 pass, 0 fail, 0.5s. `check u2-setup-suite: 0 implementation/check-u2-setup-suite-1795267416398-3810931.log`
- `akrogon verify` on c29953d521: `verify leaf c29953d5216e2e816a9a03842a97875b41284579: green` (hooks:typecheck, hooks:verify and all configured checks green on fresh checkout; ~minutes wall, receipt kept by verify).
- Worker U1 targeted run (in its worktree, 4d7f01a945): 15 pass / 0 fail. `check u1-tests: 0 implementation/check-u1-tests-1795267010512-3707686.log`
- Worker U2 targeted run (in its worktree, 5aa3f8efe5): 29 pass / 0 fail. `check u2-tests: 0 implementation/check-u2-tests-1795267006009-3706112.log`
- Planning-pass red evidence (pre-implementation, on the base): `check plan-red-deploy-1: 1`, `check plan-red-deploy-2: 1`, `check plan-red-setup: 1`, `check plan-red-deploy-quick: 1`, `check plan-setup-untouched: 1` — logs beside this file.

## Criterion proof map

- C1 (every action leaves DONE facts): the nine deploy success tests and five setup success tests + guarded_smoke-success test resolve `readLogFacts` under the seeded context (skill, DONE, complete coverage, `units: []`, body `DONE\nLog: <evidence>`) — all pass in `check u1-deploy-suite: 0` / `check u2-setup-suite: 0`.
- C2 (halt leaves FAILED, never DONE): FORM_DELIVERY_FAILED, join go-live 500 (DONE written then replaced), halted prep rerun with `INVALID_CONFIG`, guarded_smoke `GO_LIVE_REFUSED` — all pass; error file asserted beside each FAILED log.
- C3 (non-halt leaves no log): EISDIR projectConfigPath non-halt error, wrong-action valid handoff, corrupt-registry setup error — all pass; malformed-handoff pin keeps the stale log byte-identical.

## Grant count lines

- Unit U1: 0 paid-session commands (pi worker, deploy test suite only).
- Unit U2: 0 paid-session commands (pi worker, setup test suite only).
- A: 0 paid-session commands.

## check.fix round (review-B F2, F3; F1 repaired by B in d4c8379bc6/e94191186d)

- `deploy-core.test.ts` (2276811da): the halted-rerun test drops the mid-test `expectDoneFacts` so the replace leg runs from the stale DONE the first run wrote. Red on pre-fix product code at `readLogFacts` unresolved (`check checkfix-f3-deploy-red: 1`), green on HEAD (`check checkfix-f2-f3-green: 0`).
- `setup-core.test.ts` (2276811da): the combined test splits into `a guarded_smoke success leaves a DONE facts log` and `a non-halt setup error leaves no log and removes an earlier DONE log`. Red on pre-fix product code at `existsSync(log).toBe(false)` (`check checkfix-f3-setup-red: 1`), green on HEAD (`check checkfix-f2-f3-green: 0`).
- F2 deliberate break (2276811da's uncommitted parent): restoring the bare `DONE\nLog:` writer in `writeDone` only (removals and FAILED writer kept) turned `a successful prep clears the error file` red at the seeded-context facts read (`check checkfix-f2-break-red: 1`); the same test passes on the restored writer (`check checkfix-f2-f3-green: 0`).
- Post-repair proof on head 2276811da8: `check checkfix-deploy-suite: 0` (629 pass), `check checkfix-setup-suite: 0` (30 pass), `akrogon verify` green.

## Known limitations

- `writeLogFacts` throws `UnresolvedLogFacts` when no dispatch context resolves the log path; per M4 this propagates as a throw (never converted to a halt). Undispatched direct runs keep a null context and skip `checkContext`, unchanged.
- csp-spine.test.ts exercises the real `runPrep` outside a dispatch context; `hooks:verify` green inside `akrogon verify` covers it.

## Unverified criteria

None — all three brief criteria proven by the suites above on the committed head.
