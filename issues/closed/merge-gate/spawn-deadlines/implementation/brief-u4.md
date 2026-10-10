# Brief: spawn-deadlines U4 — timeout flags and deploy-core deadline

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/spawn-deadlines-u1
All paths below are relative to that worktree.

## 1. Goal

Land plan D2/D3/D6: add `--timeout=30000` floors to three `bun test` package scripts and a `120_000` per-test deadline on the two-dry-run Wrangler test. Decisions D2, D3, D6, D8.

## 2. Acceptance criteria

1. package.json script `hooks:selftest` reads `bun test --timeout=30000 --isolate ./.claude/hooks/tests`.
2. `test:cf-workers-deploy` reads `bun test --timeout=30000 ./.claude/skills/dev-cf-workers-deploy/test/`.
3. `test:render-satellite` reads `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` (keeps `--parallel=4`, flag before path args).
4. `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` test `pinned Wrangler bundles the copied review wrapper and CSP contract` (starts ~line 1342) ends with `}, 120_000);` — positional third-argument deadline, same form as line ~1340's `15_000`.
5. No other script or test file changes. `test:audit-design-impeccable` (`bun .claude/skills/test-audit-design-impeccable/test/run-fixtures.ts && bun test ./...`) is NOT touched — its fixture runner segment is plain `bun` and gets no flag by design. The trailing `bun test` segment of that script is also left alone: only the three named scripts change.
6. `bun run hooks:parity` passes in the worktree after `bun install`.

## 3. Read-first list

- `package.json` scripts lines 8, 30, 48, 194 (30 is the excluded one — do not touch).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` lines 1305-1395 (the target test and its sibling `15_000` deadline at ~1340).
- `.claude/hooks/tests/verify-aliases.test.ts` `bunTestPathArgs` (~lines 128-142): it collects every non-dash `bun test` token as a path. This is why the flag MUST use equals form `--timeout=30000`, never space form `--timeout 30000` (the value would be parsed as a phantom path argument).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `package.json`: 3 script-body edits as above.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`: add `120_000` as the third argument of the `pinned Wrangler bundles ...` test.
- Owns: `package.json`, `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`.
- Shared test resource: none beyond the worktree itself.
- Must land after: wave-1 measurements (already recorded in the leaf's implementation/measurements.jsonl — values are fixed: floor 30000, deploy deadline 120_000).

## 5. Do-not, reasons and exceptions

- Do not use space-form `--timeout 30000`: verify-aliases `bunTestPathArgs` treats the bare value as a path argument.
- Do not touch `test:audit-design-impeccable`, bunfig.toml, or any other script: the design forecloses a global timeout raise and limits flags to the three named scripts.
- Do not reorder or reformat package.json; edit the script strings in place.
- If the deploy-core test's closing brace is not a simple `});`, return a mismatch with the actual shape rather than forcing the edit.

## 6. Ordered steps

1. `bun install --frozen-lockfile` in your worktree (deps needed for the test command below).
2. Edit package.json (criteria 1-3). Run `grep -n 'test --timeout' package.json` — expect exactly 3 hits.
3. Edit deploy-core.test.ts (criterion 4).
4. Run changed-test command (section 7). Report results.

Advisory size: 2 files, under 15 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/spawn-deadlines-u1
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && \
AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188 sh -c 'bun run hooks:parity && bun run contracts:verify'
```
This is the resolved test_changed command (AKROGON_BASE=5cb74c3c6002f12a5d463e5728dd5763cd828188). If it is red, report the failing output verbatim.

## 8. Done-when, evidence and report

All six acceptance criteria hold and the section-7 command exits 0. Commit your changes on the detached HEAD in your worktree with message `test(verify): add per-suite --timeout floors and deploy-core dry-run deadline (spawn-deadlines)`. The commit changes an existing test file matched by src/test-files.ts, so end the message with this trailer in the final trailer block:

Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added per-test deadline covering both wrangler dry-runs per leaf design (plan D6); no existing expectation changed

Report:
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
