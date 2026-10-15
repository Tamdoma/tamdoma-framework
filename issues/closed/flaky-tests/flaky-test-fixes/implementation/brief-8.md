# Brief 8 — W3-U2 schema-spine timeout, measured (plan D3)

Worktree: `/home/ivan/.akrogon/worktrees/framework/flaky-test-fixes-u8`

## 1. Goal

`schema-spine.test.ts`'s `stages 8-9` tests run a real `bunx astro build` that hit the 30 s file timeout once at 83029 ms under parallel selftest load (~0.5–1.5 s quiet-time). Raise the per-test timeout with measured evidence, per plan decision **D3** — the only sanctioned timeout raise in this leaf.

## 2. Acceptance criteria

1. Runtime measured: run the `stages 8-9` tests (or the file) under a loaded `hooks:selftest`-equivalent (`bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests`) at least 3 times and record each `astro build` wall time; plus one quiet run for contrast. Write the measurements (times, load conditions) to `implementation/schema-spine-measurements.md` **under the leaf folder** `/home/ivan/Work/infra/tamdoma/framework/issues/open/flaky-tests/flaky-test-fixes/implementation/` (artifacts live in the leaf folder, never the worktree `issues/` path).
2. Both tests in the `stages 8-9` describe get `{ timeout: 240000 }` (matching `csp-spine.test.ts`'s established pattern for real-build tests) — unless your measurements show a tighter bound is honest; the plan's number is 240 s.
3. The file passes `bun test --timeout=30000 ./.claude/hooks/tests/schema-spine.test.ts`.
4. The report states measured quiet median, load max, and chosen ceiling.

## 3. Read-first

- `.claude/hooks/tests/schema-spine.test.ts` (`stages 8-9` describe ~:465, `buildSite`)
- `.claude/hooks/tests/csp-spine.test.ts` `{ timeout: 240000 }` pattern (precedent)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Failing evidence: `/home/ivan/Work/infra/tamdoma/framework/issues/closed/formspark-source-url/source-fields/implementation/check-verify-1791724766575-1577427.log` (83029 ms)

## 4. Change list and interfaces

Files this unit owns:
- `.claude/hooks/tests/schema-spine.test.ts` — **plan-mandated test edit** (D3): add `{ timeout: 240000 }` to the two `stages 8-9` tests only. No other changes.
- Leaf artifact: `implementation/schema-spine-measurements.md` at the leaf folder path above (not inside the worktree).

Interfaces kept: test names, build fixture shape, assertions.

## 5. Do-not

- Do not raise the file-level `--timeout` or the suite floor; this is a per-test ceiling.
- Do not mock the astro build — the test's value is the real build.
- Do not change build commands or fixtures.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Quiet run: `bun test ./.claude/hooks/tests/schema-spine.test.ts -t 'stages 8-9'` — record per-test ms.
2. Loaded runs: `bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests` 3×; record the `stages 8-9` test ms each time. (This is minutes-scale; run it and wait, do not abort early.)
3. Add `{ timeout: 240000 }` to the two tests.
4. Re-run the file alone green.
5. Write `implementation/schema-spine-measurements.md` in the leaf folder with quiet/load numbers, conditions, ceiling rationale.

Advisory size: 1 file + 1 artifact, under ~25 turns (but ~10+ min wall for load runs — that's expected).

## 7. Commands

Resolved changed-test command (from the worktree root, `AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9`):

```bash
AKROGON_BASE=92b9f313162b73f26b369313bebe09d8449ab2c9 akrogon run-check --name 'test_changed' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '"'"'bun install --frozen-lockfile --backend=copyfile'"'"' && akrogon guard own-modules && sh -c '"'"'bun run test:changed'"'"''
```

## 8. Done-when / report

Timeout raised with measurements filed; commit carries `Test-Change:` trailer for `schema-spine.test.ts` (citing: plan D3, per-test timeout 240000 with measured load evidence in implementation/schema-spine-measurements.md). Return:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
