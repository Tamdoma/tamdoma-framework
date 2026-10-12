# Worker brief 2 — prereq-fails stage-1 fixture rename race

## 1. Goal

Make `.claude/hooks/tests/prereq-fails.test.ts` stop renaming the committed fixture `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-1` in place. Under `bun test --parallel`, sibling workers reading that tree (csp-spine's `createFixtureRoot` copy, capture-failure-mode's "checkout gained entries" guard assertions) observe the deletions mid-rename. Plan: D4, RC2 in implementation note N3. Owned paths: `.claude/hooks/tests/prereq-fails.test.ts` plus one new preload file under `.claude/hooks/tests/harness/` if the chosen mechanism needs it.

## 2. Acceptance criteria

1. `prereq-fails.test.ts` passes standalone: `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u2 && TMPDIR=$(mktemp -d) node_modules/.bin/bun test --isolate ./.claude/hooks/tests/prereq-fails.test.ts` exits 0.
2. Run the full suite under `--parallel`: `TMPDIR=$(mktemp -d) node_modules/.bin/bun test --timeout=30000 --parallel=16 ./.claude/hooks/tests`. Your fix is green when no failure traces to the stage-1 rename (no `checkout gained entries ... D .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1` in capture-failure-mode, no MISSING_PREREQ flake in csp-spine). Failures traced to the sibling-owned `u4-skill` live-tree write in `step-commit.test.ts` (ENOENT on `.claude/skills/`, phantom-skill errors) and the two planned-red tests in `parallel-selftest-exit.test.ts` are recorded in the report, not fixed.
3. The stage-1 MISSING_PREREQ case still proves the real missing-recording path: it must exercise `csp-spine.test.ts`'s actual `MISSING_PREREQ(csp-spine stage-1 recording)` branch, not a renamed-away shared dir.
4. No assertion text changes (design scope rule).

## 3. Read-first list

- `.claude/hooks/tests/prereq-fails.test.ts` — the rename is at ~line 70 (`const moved = STAGE1 + '.prereq-fails-aside'`); the child run is `bunTest(CSP_SPINE_TEST, ['-t', 'stage 1'], ...)`.
- `.claude/hooks/tests/csp-spine.test.ts` — `const fx = createFixtureRoot(SOURCE, ...)` copies the committed fixture into a private root; `STAGE1` resolves under that copy; the MISSING_PREREQ throws when `<fx>/recordings/stage-1/session.json` is absent (~line 376).
- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — `createFixtureRoot` signature and any env/arg seam for the fixture root.
- `.claude/hooks/tests/harness/deny-symlink-preload.ts` — the existing preload pattern (`mock.module('node:fs', ...)`); the sibling case in this same file already uses `--preload DENY_SYMLINK_PRELOAD`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Two viable mechanisms, pick the smaller that satisfies criterion 3:

- O1: a new deny-preload `.claude/hooks/tests/harness/deny-csp-stage1-preload.ts` whose patched `existsSync`/`readFileSync` (whichever the code calls) fails ENOENT only for paths containing `recordings/stage-1`; the case runs `bun test --preload spec-sandbox-preload --preload <new> CSP_SPINE_TEST -t 'stage 1'` like the existing preload cases in this file. The child's own `createFixtureRoot` copy becomes the missing source, so the live fixture is never touched.
- O2: if `createFixtureRoot` exposes a root override (env/arg), pass it a private copy minus `stage-1`. Only if it exists — do not extend the library.

Remove the `renameSync`/`finally` block. Land-first prerequisites: none. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do not edit `csp-spine.test.ts`, `fixture-install`, or any other file — the exception is a revised brief from A authorizing it via mismatch.
- Do not change `expect(...)` assertions or the MISSING_PREREQ text asserted — state isolation only.
- Do not extend `createFixtureRoot` to manufacture an option — production/library changes are out of scope; use O1.
- Do not write or edit any other test — worker rule; mismatches come back as a report.

Reasons restated: the leaf's scope is per-case isolation fixes in test wiring; production code stays untouched.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/parallel-selftest-u2`, `bun install --frozen-lockfile --backend=copyfile` under `flock "$(git rev-parse --git-path akrogon-install.lock)"`.
2. Read the read-first list; pick O1 or O2 (O1 unless O2 exists verbatim).
3. Apply the change (criteria 1–3).
4. Run criterion 1; iterate to green. Confirm the child still prints `MISSING_PREREQ(csp-spine stage-1 recording)` (paste the assertion's matched output line).
5. Run criterion 2's full parallel command; confirm no stage-1 failures.
6. Commit only owned paths; message `fix(prereq-fails): deny stage-1 recording inside the child instead of renaming the shared fixture` (adjust to actual mechanism) with trailer `Test-Change: .claude/hooks/tests/prereq-fails.test.ts source: parallel run of hooks:selftest at 445a5a7b5 raced csp-spine readers via in-place stage-1 rename`.
7. Fill the report block.

Advisory size: 1–2 files, under 15 turns.

## 7. Commands

Changed-test command (run after the commit): `AKROGON_BASE=1a9e863f6d84de5ee199fee475bbeac2a75be6f8 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'"'"''`

## 8. Done-when, evidence and report

Done when: criteria 1–4 green, commit on the detached HEAD, changed-test output pasted.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
