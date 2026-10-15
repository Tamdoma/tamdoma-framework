# Unit U4 (amended): spec-sandbox preload end-of-run cleanup via afterAll + spec-sandbox-paths finally removals

## 1. Goal

Plan D5 (corrected) + D7, brief criteria 4 and 5 (spec-sandbox-paths part). Your previous commit `6d3e3c053` is on this worktree's HEAD: its `process.on('exit')` line is verified dead under `bun test` 1.4.3 (runner exits natively, never emits `exit`/`beforeExit`). The spec-sandbox-paths half of that commit is correct — keep it.

## 2. Acceptance criteria

1. spec-sandbox-preload.ts uses `afterAll` from `bun:test`, not `process.on('exit')`: `afterAll(() => fs.rmSync(specRoot, { recursive: true, force: true }))` registered at module scope after `mkdtempSync`. Verified to fire under `bun test` green, red, `--isolate` and multi-file runs. Replace the exit-handler line; keep/adjust the inherited-children comment (one line is fine).
2. Keep your existing spec-sandbox-paths.test.ts changes (four `finally` removals) — already verified.
3. `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts` passes.
4. `bun run hooks:typecheck` clean.
5. Observation, both arms: `D=$(mktemp -d) && TMPDIR=$D bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts; find "$D" -name 'tamdoma-hooks-spec-*'` shows nothing; repeat with `SPEC_ROOT_EXIT_PROBE=fail` (test run fails — expected) and confirm the listing is empty too. Paste both outputs.

## 3. Read-first list

- `.claude/hooks/tests/harness/spec-sandbox-preload.ts` — current HEAD state (has your `process.on('exit')` line to replace).
- `.claude/hooks/tests/spec-root-exit-probe.test.ts` — the probe target (do not edit).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/tests/harness/spec-sandbox-preload.ts` (this amendment) only. spec-sandbox-paths.test.ts work is already committed and stays.
- `import { afterAll } from 'bun:test'` at the top of the preload.
- Replace `process.on('exit', () => fs.rmSync(specRoot, ...))` with `afterAll(() => fs.rmSync(specRoot, { recursive: true, force: true }))`.

## 5. Do-not, reasons and exceptions

- Do not edit `spec-root-exit-probe.test.ts`, `spec-sandbox-paths.test.ts`, `setTestSpecRoot`, or any other file — locked.
- No `process.on` handlers of any kind — dead under `bun test`; `afterAll` is the corrected mechanism (plan Implementation notes).
- No signal handlers — SIGKILL stays with run-root removal (design).

Restated: one-line mechanism swap in the preload only; anything else returns a mismatch.

## 6. Ordered steps

1. Amend the preload (import + afterAll, remove exit line).
2. Run the observation commands (both arms) and spec-sandbox-paths; run typecheck; paste outputs.

Advisory size: 1 file, under 6 turns.

## 7. Commands

- `bun test ./.claude/hooks/tests/spec-sandbox-paths.test.ts`
- `D=$(mktemp -d) && TMPDIR=$D bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts; find "$D" -name 'tamdoma-hooks-spec-*'; rm -rf "$D"`
- `D=$(mktemp -d) && TMPDIR=$D SPEC_ROOT_EXIT_PROBE=fail bun test ./.claude/hooks/tests/spec-root-exit-probe.test.ts; find "$D" -name 'tamdoma-hooks-spec-*'; rm -rf "$D"`
- `bun run hooks:typecheck`

## 8. Done-when, evidence and report

Observation listings empty in both arms; spec-sandbox-paths green; typecheck clean. Amend or add a commit on this worktree's detached HEAD (your `6d3e3c053` is already there — a second commit is fine, no need to rewrite); carry a `Test-Change:` trailer for `harness/spec-sandbox-preload.ts` citing criterion-4 mechanism correction to afterAll. Return commit id(s).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
