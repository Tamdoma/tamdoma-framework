# .claude/hooks area

## Commands

- `bun run hooks:typecheck` typechecks hooks including `tests/` under `tsconfig.hooks.json`.
- `bun run hooks:parity` runs the enforcement parity test.
- `bun run hooks:selftest` runs hook tests via `bun test --timeout=10000 --isolate --parallel=<n> --timings=.claude/hooks/selftest-timings.json` (files run on parallel workers, slowest first).
- `bun run hooks:verify` runs typecheck, selftest, parity, library scans, and `test:image-prop-wiring` under the root state guard. The static verify wiring is the cheap `check:verify-wiring` script. `run-verify-stages.ts` prints the log-only scope gate's would-skip lanes after cheap and its per-land record after core (`scripts/verify-scope-gate.ts`), skipping nothing.

## Key files

- `.claude/hooks/index.ts` is the hook entrypoint.
- `.claude/hooks/infrastructure/enforcement/engine.ts` is the priority-ordered PreToolUse rule engine.
- `.claude/hooks/infrastructure/enforcement/rules/` holds one file per rule.
- `.claude/hooks/infrastructure/block-ledger.ts` is the common-dir block ledger that `exitBlock` appends one line to per refusal; exit-0 refusal hooks (`pretool-personal-browser.ts`, `typed-entry.ts`) append through `appendLedgerLine` directly, and every row's `code` is the refusal message's own bracket code or the hook name.
- `.claude/hooks/infrastructure/hook-state-core.ts` persists hook state under `.spec/`.
- `.claude/hooks/infrastructure/halt-signal.ts` decides whether a text holds a halt (`HALT:` at column 0) or failed (`status: failed`) signal line.
- `.claude/hooks/infrastructure/context-delivery.ts` checks a forked run's delivered context (ten fingerprint pages) from the child transcript inside `completeDispatch`.
- The agent ledger in `agent-ledger.ts` stores launches, handbacks, starts and stops as one fact per file under `.spec/orchestrator/agent-ledger/sessions/`, first-wins writes free of the state lock; `evaluateAgentStop` is the one terminal-stop rule the SubagentStop handler and the held-stop drain share, and its handback obligation is read from the worker transcript's offer evidence (`resolveHandbackOffer` in `effort-evidence.ts`); `infrastructure/absent-child-proof.ts` holds the absent-child transcript proof the live stop path and `recheck-completion.ts` share (`rejudgeSuspendedWorkerStop` re-judges one stored suspended stop under it).
- Termination records in `hook-state-tracking.ts` are bound to the confirmed attempt (`{session_id, opened_at, tool_use_id}`); all readers go through `terminationForAttempt`, and a pre-binding record matches only an attempt opened before it was written.
- `.claude/hooks/infrastructure/paths.ts` and `.claude/hooks/infrastructure/path-security.ts` define repository and workspace path rules.
- `.claude/hooks/pretool/pretool-agent.ts` refuses an `Agent` launch from a running fork skill whose declared tools (`tools:` / `allowed-tools:`) omit `Agent`; an unbound caller is matched to the session's open fork dispatch with no agent id yet. `.claude/hooks/pretool/pretool-handback.ts` denies a bound worker's `SubagentHandback` while its declared log is absent or stale or one of its own background shells is open, capped at two refusals per dispatch and otherwise falling open. The same missing-log obligation blocks the worker's SubagentStop exit with a `decision: block` refusal, at most twice per dispatch across both exits, through the shared rule in `infrastructure/exit-refusal.ts`.
- `.claude/hooks/validation/` holds validators invoked by pretool and posttool adapters.
- `.claude/hooks/infrastructure/worker-scope.ts` holds the scope helpers the read, Bash and write hooks share; `skill-registry.ts` `getSkillWorkerContract` parses a fork skill's `worker_contract` frontmatter (commands, write keys). `pretool-bash-lease.ts` (matcher `Bash|Monitor`) holds a declaring worker's commands to the declared entries from the repo root, and `validate-orchestrator-work.ts` holds its writes to the declared write keys, the dispatch log_path and its session folders.
- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` sandboxes `.spec/` for every test and, after every case, restores `CLAUDE_PROJECT_DIR` and `TAMDOMA_TEST_SPEC_ROOT` and resets the workspace cache.

## Non-obvious patterns

- One test file per source module, named `<module>.test.ts`, using `bun:test` only.
- The root `bunfig.toml` `[test] preload` installs the spec sandbox, so tests never touch the real `.spec/`; `bun test` must run from the repo root.
- Never spawn the real hooks against the checkout cwd; tests exercise modules in-process or through `harness/run-hook.ts` inside the sandbox.
- Tests that install packages call `.claude/skills/_shared/libraries/fixture-install/index.mjs`: the install lands in a per-run `os.tmpdir()` root, never in the committed fixture.
- Hook state lives in `.spec/orchestrator/.hook-state.json` and the agent ledger beside it in `.spec/orchestrator/agent-ledger/`; `bun run clean:state` clears both.
- Verification gates never execute inside a hook: completions consume `gate_runs` bound to their attempt `{session, window_key, opened_at}` and missing gates block `GATE_UNRUN`; a passed run gone stale reports which bound path changed (artifacts, inputs, build) plus the rerun command. Execution happens in `scripts/run-verification-gates.ts` and the recheck/effort-reconcile scripts outside the lease lock; the runner exits 1 printing each failed gate's id and stored output when a current record failed. Directory args are skipped at run time and a declared `artifacts` entry resolving to a directory is a `GATE_ARTIFACT_NOT_FILE` config error. Every gate passing a directory arg carries an explicit `artifacts` key (`[]` allowed). The dev-build-astro metadata gate also binds the site's `src/data/` tree, including its absence.

## See also

- `.claude/hooks/README.md`
- `.claude/docs/validation.md`
- `.claude/workflow/AREA.md`
