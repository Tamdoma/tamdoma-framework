# Brief-2: render-satellite parallel workers (U2, wave 1)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hot-suite-concurrency-u2` (detached at leaf HEAD).

## 1. Goal

Run `test:render-satellite` files in parallel worker processes with explicit N=4, and prove fixed `.temp` roots stay distinct per file. Plan decisions: D5 (`--parallel=4`, failure listing via bun behavior proven in readiness), D6 (static roots table with evidence pointers, not a gate).

## 2. Numbered acceptance criteria

- AC1: `package.json` `test:render-satellite` is exactly `bun test --parallel=4 ./.claude/skills/dev-render-satellite/test/`; no other `package.json` line changes.
- AC2: `bun run test:render-satellite` exits 0.
- AC3: Untracked `u2-artifacts/roots.md` in the worktree lists every fixed `.temp`-rooted write path under the render-satellite test dir with `file:line` evidence pointers, states the distinct-per-file verdict (each fixed root written by exactly one file), and lists excluded per-run scratch (`mkdtemp`, `os.tmpdir`) with one-line reasons. Every quoted search command was rerun verbatim.
- AC4: Exactly one repo file is committed (`package.json`); `u2-artifacts/roots.md` stays untracked for A to move into the leaf.

## 3. Read-first list

- `package.json` (`test:render-satellite` body)
- `.claude/skills/dev-render-satellite/test/` (15 `*.test.ts` files; known fixed roots: `render-frozen-tight-list.test.ts:26` `.temp/frozen-tight-list`, `run-render-sites.test.ts:24` `.temp/render-sites-tests`, `variant-geometry.test.ts:331` `.temp/variant-geometry`; known `process.chdir` writers: `photo-gate.test.ts:59`, `render-frozen-tight-list.test.ts:183`, `chrome-copy-e2e-run.ts:103-107`)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: `../verify-lanes/implementation/overlap.md` in the registered checkout (per-file write inventory with evidence pointers; read-only reference). Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- `package.json`: rewrite only the `test:render-satellite` value to the AC1 literal.
- `u2-artifacts/roots.md` (new, untracked): the AC3 inventory. Sweep each test file plus its directly-imported local helpers (`fixture-ctx.ts`, `render-fixture-run.ts`, `chrome-copy-e2e-run.ts`, `contact-page-e2e.fixtures.ts`, `photo-fixtures.ts`, `record-expectations.ts`) for `--out`/`outDir`/`.temp/`/`writeFile`/`mkdir`/`process.chdir` targets. Note: `bun test --parallel` implies `--isolate`, so per-worker cwd/env writes are safe; only fixed paths shared across files matter.
- Owned paths: `package.json` + `u2-artifacts/`. Shared test resource: none. Lands first: none. No consumed worker output.

## 5. Do-not, reasons and exceptions

- Do not touch any other `package.json` line: the rest/core split (if any) is U3's owned path; extra edits collide at cherry-pick. Exception: none.
- Do not add `--concurrent` inside test files or change any test file: the leaf changes only the runner flag. Exception: none.
- Do not commit `u2-artifacts/`: it is a leaf artifact, not branch code. Exception: none.
- Do not run a deliberate break of a render test file: the full lane (~9 min, site-nav file alone ~368 s) makes a break run disproportionate, and bun's parallel failure listing is already proven by the leaf readiness probe (Bun 1.4.2, exit 1 with failure listed). Exception: a mismatch return if the green run itself shows a failure-listing defect.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: one line changes so the pick is conflict-free; test files stay untouched so no suite behavior shifts; the audit is a draft so the lane stays clean; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Read the current script body and the test dir listing (AC1, AC3).
2. Write the AC1 literal (AC1).
3. Sweep files + local helpers for write indicators; write `u2-artifacts/roots.md` with verdict (AC3).
4. Run `bun run test:render-satellite`; confirm exit 0 (AC2).
5. Run the section 7 command; commit per section 8 (AC4); confirm `git status` shows only `package.json` modified plus untracked `u2-artifacts/`.

Advisory size: about 2 paths and under 8 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root with the base exported:

```sh
export AKROGON_BASE=c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

Targeted proof runs use `bun run test:render-satellite` (~7-10 min; wait on its exit, never sleep-then-read).

## 8. Done-when, evidence and report

Done when AC1-AC4 hold, section 7 is green, and only `package.json` is committed as one commit:

```
feat(verify): run render-satellite tests in parallel workers
```

No co-author line and no `Test-Change` trailer (`package.json` is not a test file). The report links C3 to the AC2 run and AC3 table.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
