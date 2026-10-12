# Brief: W1-B spine/gate selftest writers

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/check-scratch-u2

## 1. Goal

Plan decisions D3+D4: each owned test file's scratch moves to a per-run `mkdtemp` root under `os.tmpdir()` (or a `createScratchRepo` root where spawned children resolve `.temp` repo-relative), removed at exit, so `hooks:selftest` adds no ignored entries and concurrent runs stay disjoint.

## 2. Numbered acceptance criteria

1. No owned file writes under `<checkout>/.temp` after the change; scratch roots are per-run `mkdtemp` under `os.tmpdir()` or `createScratchRepo`, removed at exit.
2. `.temp/` *strings* that feed the consumer path contract stay (see §5); path strings under the scratch root are derived, not hard-coded to the checkout.
3. `bun test ./<file>` passes for every owned file.
4. `git status --porcelain --ignored` unchanged by running the owned tests (no new `!!` entries).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/hooks/tests/harness/scratch-repo.ts` (committed helper — use it for spawned children needing a repo root)
- `.claude/hooks/tests/csp-spine.test.ts` (scratchDir + `csp-spine-tests` root)
- `.claude/hooks/tests/schema-spine.test.ts` (SCRATCH const + GIT_ROOT usage)
- `.claude/skills/_shared/libraries/repo-paths/index.ts`

## 4. Change list and interfaces

Owned paths (edit only these):

- `.claude/hooks/tests/csp-spine.test.ts` — `scratchDir(prefix)` at :171-172 → `fs.mkdtempSync(path.join(os.tmpdir(), prefix))` (drop the `.temp` mkdir); the `root` at :310 (`'.temp/csp-spine-tests/'+name-pid-ts`, relative → cwd-resolved) → a `createScratchRepo('csp-spine-')` root with its own `.temp/csp-spine-tests/...` inside, or `mkdtemp` + `CLAUDE_PROJECT_DIR` — pick the form that keeps spawned children writing inside the scratch root.
- `.claude/hooks/tests/schema-spine.test.ts` — `SCRATCH = GIT_ROOT/.temp/schema-spine-test` (:66) and the `mkdirSync(SCRATCH)` at :304 → a `createScratchRepo('schema-spine-')` root; `:157` asserts a recorded `/home/ivan/.../.temp/proof-34b/consumer` string — recorded fixture data, keep verbatim.
- `.claude/hooks/tests/verification-gates.test.ts` — `mkdtempSync(path.join(process.cwd(), '.temp', 'satellite-gate-phase-'))` at :41 and `satellite-token-gate-` at :703 → `os.tmpdir()` parents; check whether `SATELLITE_GATES_PATH`/`SATELLITE_VERIFIER` consumers write inside the sandbox only.
- `.claude/hooks/tests/slot-render.test.ts:8` — `fixtureRoot` → `createScratchRepo('slot-render-').root`; spawned `run` gets `cwd`/env at the scratch root.
- `.claude/hooks/tests/unit-outcome-consumers.test.ts:39` — same move (`unit-outcome-consumers-`).
- `.claude/hooks/tests/context7-connector.test.ts:121` — `tmpBase = REPO_ROOT/.temp/context7-connector-tests` → `mkdtempSync(os.tmpdir())` root; spawned `proc` at :139 gets `cwd`/`CLAUDE_PROJECT_DIR` there if its writes resolve repo-relative.
- `.claude/hooks/tests/foundation-split-acceptance.test.ts:38` — `compRoot = SOURCE_ROOT/.temp/foundation-split-acceptance` → `createScratchRepo('foundation-split-').root` (spawned `run` at :55 gets matching cwd/env); `TEMP_ROOT` (mkdtemp already) stays.
- `.claude/hooks/tests/apply-change-routes.test.ts:277` — `dest = repoRoot/.temp/apply-change-proof/<dir>`: mount the committed fixtures inside a per-test `mkdtemp` root and run `validateHandoffSchema` with `CLAUDE_PROJECT_DIR`/`cwd` pinned there (`resetRepoRootCache()` from repo-paths may be needed between cases in-process). The recorded `/.temp/apply-change-proof` *strings* in handoffs stay verbatim.

Prerequisites: `harness/scratch-repo.ts` committed on lane. Shared resource: none. Owned paths: the 8 files above only.

## 5. Do-not, reasons, exceptions

- Do not edit `package.json`, `run-with-root-state-guard.ts`, other test files, `fixtures/`, or `spine.ts` — other units own them.
- Do not rewrite recorded fixture *data* (`.temp/proof-34b/...`, `/.temp/apply-change-proof` strings inside handoff JSON/assertions) — it is the consumer contract being exercised; only the filesystem mount point moves.
- Do not create `.temp` under the real checkout even transiently; use `mkdtemp`/`createScratchRepo`.
- `bun test` needs the `./` prefix.
- A needed file outside §4 = return mismatch with evidence.

Restating: keep contract strings, move only checkout-resolving scratch roots, no edits outside §4 without a mismatch.

## 6. Ordered steps

Advisory size: 8 files, ≤40 turns.

1. `csp-spine.test.ts` both writers. AC1.
2. `schema-spine.test.ts` SCRATCH move. AC1.
3. `verification-gates.test.ts` both mkdtemp parents. AC1.
4. `slot-render`, `unit-outcome-consumers`, `context7-connector`, `foundation-split-acceptance` fixtureRoot moves. AC1.
5. `apply-change-routes.test.ts` mount move. AC1, AC2.
6. Run each file green (`bun test ./...`), capture ignored before/after (AC4).

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile'
AKROGON_BASE=35bd4ce02db82187c70f687f8e65d9fcc378eecf bun run hooks:parity && bun run contracts:verify
bun test ./.claude/hooks/tests/csp-spine.test.ts
bun test ./.claude/hooks/tests/schema-spine.test.ts
bun test ./.claude/hooks/tests/verification-gates.test.ts
bun test ./.claude/hooks/tests/slot-render.test.ts
bun test ./.claude/hooks/tests/unit-outcome-consumers.test.ts
bun test ./.claude/hooks/tests/context7-connector.test.ts
bun test ./.claude/hooks/tests/foundation-split-acceptance.test.ts
bun test ./.claude/hooks/tests/apply-change-routes.test.ts
```

## 8. Done-when, evidence and report

All owned files green; AC1-4 evidence pasted; commits carry `Test-Change:` trailers per changed `.test.ts` file. Then fill:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none>
Unverified criteria: <criterion and why, or none>
