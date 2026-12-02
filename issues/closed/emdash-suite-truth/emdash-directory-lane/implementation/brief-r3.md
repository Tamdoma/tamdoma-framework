# Worker brief R3 — restore --parallel=4 in the directory script (check.fix F4 product half)

## 1. Task

In `package.json`, restore the `test:emdash-conversion` script to exactly:

`bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/`

(currently `bun test --isolate ./.claude/skills/dev-build-emdash/test/`). Nothing else in package.json changes. Do not sort, reformat, or touch any other line.

Background: review-B F4 — the brief locks a `--parallel` value from a measurement; 4 is the measured choice (two kept green directory runs at 503 s vs 1835 s sequential on this host; the cross-lane amplification theory behind the sequential switch is withdrawn as unproven — sibling failures reproduce in sequential-era runs and predate the leaf). The wiring pin requiring the flag is already restored by A in a separate commit.

## 2. Owned paths

- `package.json` — one line.

## 3. Read first

- review-B.md F4 and plan.md `## Implementation notes` dated 2026-12-02 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/`.

## 4. Constraints

- Exactly one line changed. No git stash. One returned commit. No test edits.

## 5. Verify (targeted, via akrogon run-check)

After `bun install --frozen-lockfile --backend=copyfile`:

`akrogon run-check --name r3-wiring-shape -- bun test --isolate -t "test:emdash-conversion is one bun test run" ./.claude/hooks/tests/verify-aliases.test.ts`

Green — the shape pin passes with the flag present. Cite the printed `check r3-wiring-shape: <exit> <path>` line. Do NOT run the directory itself — that is A's criterion proof after landing.

## 6. Report

Fill section 8: the exact final script line, check line, commit id.

## 7. Commit

One commit, message citing review-B F4. No Test-Change trailer (package.json is not a test file under the path rule — verify: it has no test segment).

## 8. Worker report (fill before returning)

- Final script line: `"test:emdash-conversion": "bun test --isolate --parallel=4 ./.claude/skills/dev-build-emdash/test/",` — exactly one line changed in `package.json`, nothing else touched.
- Verify: green, 1 pass / 0 fail. `check r3-wiring-shape: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/implementation/check-r3-wiring-shape-1796178065094-3851328.log` (run `aed1d53c-e8dd-4873-83a2-eabf71fb4571`). Note: run-check needed `--leaf` passed explicitly because the worktree directory is `emdash-directory-lane-r3`.
- Commit: `bfaa9d382d34adc08e6a4d8fba2c18d09a66c11b` — one commit, package.json only, message cites review-B F4, no Test-Change trailer. Working tree clean.
- Directory run deliberately not executed, per brief — that is A's criterion proof after landing.
