# Review A: dispatch-log-facts

Base `c4f6bf7a4d`, reviewed head `c29953d521`. Evidence: `check u1-deploy-suite: 0` (628 pass / 0 fail), `check u2-setup-suite: 0` (29 pass / 0 fail), `akrogon verify` green on c29953d521 — all logs under `implementation/`.

## Verdict: ready

## Findings

None. Fix: 0, Nit: 0.

## What was checked

- D1/D2/D3 deploy: `writeDone` force-removes `workers-deploy-error.json` before `writeLogFacts` so publishing DONE is the last fallible step; `writeFailure` removes `logPath`, writes the error file unchanged, then FAILED facts with the literal `HALT: ${error.message}\nPhase: ${error.phase}\nError: ${errorPath}\n` (`DeployHalt.message` already carries the code); `parseHandoff` removes the resolved `log_path` as its last step, reached by all four `require*` before their kind check — a parse/schema failure or a `resolveDeployPathField` halt throws before the `rm`, and the malformed-handoff test pins that nothing is deleted.
- D4/D5 setup: `writeSetupLog(logPath, outcome, lines)` writes `${outcome}\n${lines}\n` (FAILED body starts with the word FAILED and keeps `HALT:`/`Phase:`); `runSetup` removes the resolved `log_path` (resolved inside `parseHandoff` at line 88, with an empty-path halt before the resolution) as the first statement in `try`, before the action switch; the catch re-throws, so `writeSetupLog` throwing `UnresolvedLogFacts` propagates instead of converting to a halt — per design M4.
- `writeLogFacts` mkdirs the parent dir itself and runs `parseLogFacts` on the rendered bytes before writing, so the dropped `mkdir` calls are covered and a non-resolving log is never written.
- Criterion 1: nine deploy success paths (prep, join prep, review_deploy, static and EmDash bring_up, join bring_up, go_live, join go_live) and five setup actions + guarded_smoke success each resolve `readLogFacts` under a non-null `logFactsContextForLogPath` seeded from the action's own handoff file — the design's required form, not a null context. Fixture handoffs gained `skill:` (schema-legal); the rest of the suite still passes.
- Criterion 2: FORM_DELIVERY_FAILED, CUSTOM_DOMAIN_HTTP_FAILED (join go-live DONE-then-halt), a halted rerun replacing a DONE log, and setup GO_LIVE_REFUSED each resolve FAILED with the lock's body shape and the current error file beside it.
- Criterion 3: non-halt EISDIR, wrong-action valid handoff, and non-halt setup error each leave no log; the boundary pin (malformed handoff, stale log byte-identical) holds.
- Exclusions honored: SKILL.md, agent reply format, error-file payload unchanged; `teardown-core.ts`/`generate-persona.ts` untouched per the 3a pick; `runJoinGoLive` writeDone order unchanged; no new machinery or fallbacks.
- Test-change rule: the planning commit 9f20388b5 carries `Test-Change:` trailers for both changed test files; product commits touch no test files.
- Count audit: no live calls or covered operations; grant count lines recorded 0 across U1/U2/A, consistent with zero `check-*` live evidence beyond the two suites.

Docs: no documented behavior changed (dispatch log internals are not SKILL.md-facing; the agent reply format is unchanged).
