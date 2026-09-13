# Sub-brief 3: repair pre-existing red tests

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/browser-port

Context: `npm test` in `.claude/browser-core` has 3 failures, all pre-existing and unrelated to the port feature (verified: the port diff touches none of the asserted code; parity fixtures exist nowhere in this repo's history). Repair them so the suite is green.

## 1. Goal

`cd .claude/browser-core && npm test` exits 0.

## 2. Acceptance criteria

1. `tests/integration/render.launch.test.mjs` "render CLI preserves observable NDJSON field names" passes. The shipped emission order in `scripts/render.mjs` `logObservable('render.start', { sourceKind, channel, ...logContext })` puts `channel` after `sourceKind`; the test expects it last. Update the expected key array to match the shipped order — the emitted contract is authoritative, the assertion is stale.
2. `tests/integration/render.parity.test.mjs` and `tests/integration/render.pipeline.test.mjs` no longer hard-fail at module load. `tests/helpers/render-harness.mjs` throws at import when `issues/**/implementation/parity-fixtures` is absent, and those fixtures were never committed. Make both test files skip with a clear reason when the harness cannot load, mirroring the existing `t.skip('Chrome binary not available on this host')` pattern. Preferred shape: dynamic `await import('../helpers/render-harness.mjs')` in try/catch at top of each file; when it fails, register a single test that calls `t.skip('parity fixtures not present in this checkout')`. Do not weaken the harness throw itself — other callers may rely on it.
3. No other test changes; no script changes.

## 3. Read-first

- `.claude/browser-core/tests/integration/render.launch.test.mjs` :55–75 (stale assertion)
- `.claude/browser-core/tests/helpers/render-harness.mjs` :14–26 (top-level throw)
- `.claude/browser-core/tests/integration/render.parity.test.mjs`, `render.pipeline.test.mjs` (imports to convert)
- `.claude/browser-core/scripts/render.mjs` :720 (`render.start` emission order — do not change)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

- `tests/integration/render.launch.test.mjs`: reorder expected keys array.
- `tests/integration/render.parity.test.mjs`, `tests/integration/render.pipeline.test.mjs`: dynamic-import + skip pattern.

## 5. Do-not

- Do not edit `scripts/` or `tests/helpers/render-harness.mjs` — a needed source change is a mismatch returned to B with evidence.
- Do not delete the parity/pipeline tests or assert looser field sets — only the load-time failure becomes a skip.
- Mismatch → return evidence to B; exception is a revised brief from B.

## 6. Ordered steps

1. Fix the launch-test expected array; run that file.
2. Convert parity + pipeline to dynamic import with skip; run both.
3. Run the changed-test command.

Advisory size: 3 files, under 15 turns.

## 7. Commands

```
cd .claude/browser-core && node --test --test-concurrency=1 tests/integration/render.launch.test.mjs tests/integration/render.parity.test.mjs tests/integration/render.pipeline.test.mjs
```

## 8. Done-when, evidence and report

Three files pass/skip with pasted output. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
