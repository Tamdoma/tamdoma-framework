# Rebuttal B: test-runner-and-prune

## The real fork: scripts that invoke individual test files

Position A drops `test:handoff-fixtures`, the `test-workspace-paths.ts` call inside `framework:verify:core`, and lets both files run inside the `bun test --isolate .claude/hooks/tests` suite. Position B (mine) repointed those scripts at the renamed files via `bun test <file>`.

A is correct, and the deciding evidence is the brief's own done-criterion 4: "no npm script lists individual hook test files except `hooks:parity`". My repointing keeps the scripts listing individual files — a literal violation. A's reading also loses no coverage: `test-handoff-fixtures.ts` and `test-workspace-paths.ts` are both currently unwired from `hooks:selftest` (wired only through those scripts), so after rename they join the suite automatically. Resolution:

- Delete `test:handoff-fixtures`; drop `bun run test:handoff-fixtures` from `hooks:verify:core`.
- Drop `bun .claude/hooks/tests/test-workspace-paths.ts` from `framework:verify:core`.
- Delete `hooks:analytics-contracts` — it is `bun .claude/hooks/tests/test-analytics-config-contracts.ts`, an individual-file listing with no callers, and the file already runs inside the selftest chain. Neither position named it; criterion 4 forces it.

## Extension of the same rule neither position fully resolved

`hooks:typecheck:state-fixtures` lists `test-state-fixtures.ts` and `test-temp-project-root.ts` as `tsc` arguments. After rename it would list `*.test.ts` files — the same literal violation. Repointing paths (my position) is insufficient. Resolution: move the file list into a dedicated `tsconfig` include block (e.g. `tsconfig.hooks-tests-fixtures.json` with the strict flags and `types: ["bun"]` it already passes) so the script becomes `tsc --noEmit -p <config>` and package.json names no test files. `test-verify-script-graph.ts`'s assertion that `hooks:verify:core` contains `bun run hooks:typecheck:state-fixtures` still holds — the script name is unchanged.

## Shared factual error to correct in synthesis

Both positions repeat the design's "remove the selftest assertions in `test-verify-script-graph.ts`". The live file (80 lines) contains no selftest-list assertions — it asserts only the wrapper graph shape and the `hooks:typecheck:state-fixtures` inclusion. The implementer should convert the file, verify no assertion pins `hooks:selftest` content, and not invent a deletion. The design's intent (the list-asserting test is gone) is already satisfied by deleting `test-hooks-selftest-sandbox-wiring.ts`, which is the file that actually asserts the per-file preload list — and which today asserts the new bunfig preload is *forbidden* ("no repository bunfig preloads the hook spec sandbox").

## Agreements worth recording

- Naming: sole-coverage files take the module name (`gates.test.ts`, `lock-ownership.test.ts`, `parallel-tracker.test.ts`, `checkpoint-gate.test.ts`); the rest strip the `test-` prefix. Same outcome, stated better by A.
- `resetHookState()` call site: explicit `beforeEach` inside the files that need it (A's phrasing) is the concrete form of the design's "called explicitly by files that need a clean slate" — the preload-level hook note does not override it, since automatic reset is foreclosed.
- Rebase ordering: the worktree base is already `handoff-contract-slim`'s tip (89113b053), so "rebase first" reduces to the checksums lesson — regenerate `checksums.json` after any rebase, as the last step before commit.
- Verified mechanics from my position stand unchallenged: `bun test` discovers only `*.test.ts`; `--isolate` re-runs the preload per file with fresh env; `bunfig.toml` is cwd-relative (run from repo root only); `bun file.test.ts` hard-errors on `bun:test` imports; the root preload does not break the integrations suites (217/1 identical with and without it — the `lens-closure-proof` failure is pre-existing on this base).
