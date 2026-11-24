# Implementation report: worker-file-read-scope

Serial-solo run (plan.md: one wave, one unit). No workers, no sub-briefs.

## Base and head

- Base (`AKROGON_BASE`): `af547cd217b2434401e6f971076ea2a5c3ac2e14`
- Head: `b361cb7adb56d2958e60ba4941354e3959d3262f`
- Refresh: rebased onto `origin/main` at start (base moved `30429b1f` → `af547cd2`); second refresh after the product commit was already up to date.

## Changed files and reasons

- `.claude/hooks/pretool/pretool-read.ts` — bound-caller file-read scope: Read/Grep/Glob targets resolve through `~/` expansion and the `/.spec/`→`rootSpecDir()` mapping; session folders (`<dirname(transcript_path)>/<session_id>/`, scratch session folder) and lexical `<root>/.claude` / `<root>/node_modules` allowed before canonicalization; other in-root paths canonicalized via nearest-existing-ancestor realpath and refused when they escape both roots; refusal names the target (`file-read-scope-outside`); dispatch-lookup failure refuses `agent-lookup-failed`. Runs before the empty-path exit; business gate stays Read-only after it.
- `.claude/hooks/infrastructure/running-dispatches.ts` — new shared module; `runningDispatches` moved verbatim from pretool-agent (per plan D2).
- `.claude/hooks/pretool/pretool-agent.ts` — imports the moved function dynamically inside `main`; refusals unchanged.
- `.claude/hooks/pretool/pretool-grep.ts` — deleted (dead stub).
- `.claude/settings.json` — PreToolUse matcher `Read` → `Read|Grep|Glob` on the pretool-read entry.
- `.claude/hooks/README.md` — line 37 comment updated to Read/Grep/Glob + scope.
- `.claude/hooks/tests/worker-read-scope.test.ts` — new criterion tests (committed aa3eb5ba84 at planning, red for criterion 1).
- `.claude/hooks/tests/hook-runtime-overhead.test.ts` — matcher assertion (committed with `Test-Change` trailer).

## Commands and proof results

| Proof | Command | Commit | Result |
|---|---|---|---|
| Criterion 1+2+3 scope tests | `akrogon run-check --name c1-scope-refuse -- bun test --isolate ./.claude/hooks/tests/worker-read-scope.test.ts` | `b361cb7a` | `check c1-scope-refuse: 0` — 9/9 pass (implementation/check-c1-scope-refuse-1795478212986-655263.log); red baseline `...1795477984862-3920598.log` |
| Criterion 1 wiring | `akrogon run-check --name c1-wiring -- bun test --isolate ./.claude/hooks/tests/hook-runtime-overhead.test.ts` | `b361cb7a` | `check c1-wiring: 0` — 8/8 pass (check-c1-wiring-1795478216685-684073.log); red baseline `...1795477988462-3942438.log` |
| Criterion 3 regressions | `akrogon run-check --name c3-regress -- sh -c 'bun test --isolate .../business-read-guard && .../write-lane-reachability && .../pretool-agent'` | `b361cb7a` | `check c3-regress: 0` — all pass (check-c3-regress-1795478222285-690941.log) |
| Typecheck | `akrogon run-check --name typecheck -- bun run hooks:typecheck` | `b361cb7a` | `check typecheck: 0` (check-typecheck-1795478249375-750357.log) |
| Checks | `akrogon verify` | `b361cb7a` | `verify leaf b361cb7adb...: green` (includes client-voice-spine via framework:verify:cheap) |

Condition-proof temp edits recorded in plan.md (cond-bound-block, cond-unbound-block, cond-parse-block) were discarded before the test commit; `pretool-read.ts` shipped is the unmodified-mechanism version.

## Criterion mapping

1. Bound refusals naming the path: `worker-read-scope.test.ts` — sibling repo path (Read/Grep/Glob), other-session folder, in-root symlink, `seo/../../<sibling>/**` pattern, outside cwd, `~` expansion, non-skill subagent via unclaimed dispatch (D6). Proven red pre-change, green on head.
2. Bound allows: same file — root file (abs + relative), `/.spec/` handoff path, `TAMDOMA_TEST_SPEC_ROOT` outside root, symlinked `.claude`/`node_modules`, own `tool-results/`, own scratch.
3. Unbound unchanged: same file — missing `agent_id`, missing `session_id`, no running dispatch; unparseable `'42'` covered by `write-lane-reachability.test.ts` (green) plus the cond-parse-block proof at planning.

## Decisions implemented

D1-D10 as planned. D6 behavior (non-skill subagent beside a running worker reads bound; subagent after a dead worker stays bound until `completed_at`) shipped with a test for the live side. D5 (absent `scratchpad_dir` = no scratch allowance) shipped; test sends the field.

## check.fix repair (2026-11-24, review-B F1)

- Finding: `underDir` lowercased both operands, so a case-variant sibling directory read as inside `repoRoot()` on a case-sensitive filesystem (criterion 1, D3).
- Reproduction: `cdd04483c4` adds the case-variant sibling refusal case; red on head `1b5f4309d` — `check f1-repro: 1` (check-f1-repro-1795478854270-634536.log, exit 0 where 2 expected).
- Fix: `7751577f72` drops the lowercase fold; separators still normalize. Green — `check f1-fix: 0` (check-f1-fix-1795478866036-695460.log), full scope suite `check c1-scope-refuse: 0` (check-c1-scope-refuse-1795478871848-720319.log), wiring `check c1-wiring: 0` (check-c1-wiring-1795478871974-722469.log), regression `check c3-regress: 0` (check-c3-regress-1795478873508-722913.log).
- `akrogon verify` green on `7751577f72`.
- Head after repair: `7751577f726ac46fe2b097b9138ef5ebd240ae02` (before: `1b5f4309df6579355fc4ee5202c3f56e38ce749a`; B's F2/F3 fixture repairs `9dc3e47e7`, `1b5f4309d` precede it).

## Known limitations

- Bash route of #856 stays open by design (chart Off route).
- `scratchpad_dir` presence on Read/Grep/Glob payloads remains unverified upstream; behavior absent it is the planned default.
- No paid sessions, no env needs. Wall time for sized commands: `akrogon verify` ~minutes.
