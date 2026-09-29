# Brief 4: fixture crash, race, and entry cases T10-T12

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/cadence-apply`. Run from the worktree root with `bun .claude/skills/write-satellite-publish-cadence/test/run-fixture.ts`. Plan AC8 cases T10-T12; decisions D11-D12, D16-D18, D23.

## 1. Goal

Append crash-recovery, in-lock race, receipt/entry, and two-network isolation cases to `test/run-fixture.ts` without production hooks.

## 2. Numbered acceptance criteria

- E1 T10a: arranged commit-then-crash state (cycle open, pre-run bundles and log restored) reruns `--apply` to `UPDATE_CYCLE_OPEN` naming the cycle with no second draft and unchanged bytes.
- E2 T10b: arranged bundles-then-crash state (new bundles kept, log line restored) reruns to `UPDATE_CYCLE_OPEN` naming the cycle with bundles, log, and ledger unchanged.
- E3 T10c: imported `applyCadenceCommit` against a ledger holding an open cycle throws `UPDATE_CYCLE_OPEN` with the ledger file untouched; a concurrent `--apply` pair yields exactly one new cycle with one success and one refusal (order-independent assertions).
- E4 T11: `--apply` opens C; rerun returns the same C as open-existing; sandboxed `enter-blueprint.ts satellite-network-v2 --bind network_id=<A>` writes root-fallback state.md with blueprint v2, binding A, phases[0] phase, and `phase_entered_at` newer than `opened_at`; mirrored parent logic then skips (entered_at unchanged); real `.spec` untouched.
- E5 T12: with a second network on disk, receipt data and entry binding name only network A; network B bytes unchanged.
- E6 Full file run is green; section 7 command passes.

## 3. Read-first list

- `test/run-fixture.ts` (current state from brief 3), `scripts/cycle-commit.ts` (`applyCadenceCommit`), `scripts/run-drip-cadence.ts` (commit order).
- `.claude/workflow/scripts/enter-blueprint.ts`, `hook-state-checkpoint.ts` (`enterBlueprintChecked`), v2 manifest (bindings, phases[0]).
- `paths.ts` (`specPath` root fallback) and `repo-paths` (`TEST_SPEC_ROOT_ENV` is the spec root itself).
- Pattern to copy: existing `runConcurrentWet` for the spawn pair.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Only `test/run-fixture.ts` (append cases; add helpers as needed).
- T10a arrange: snapshot pre-run state, `--apply`, then delete new bundles and restore pre-run log bytes; rerun and hash-compare. T10b: restore only the log line, keep new bundles; rerun and hash-compare all three surfaces.
- T10c unit: `await import` the skill's `cycle-commit.ts`, read the open-cycle ledger, call `applyCadenceCommit` inside try/catch, assert the code and file hash; pair: spawn two `--apply` engines concurrently, assert exactly one new `update_cycles` entry and one stdout success plus one `UPDATE_CYCLE_OPEN` refusal regardless of order.
- T11: `TAMDOMA_TEST_NOW_MS` unset (real now is later than fixture `opened_at`, deterministic); spawn `enter-blueprint.ts` with env `{...process.env, TEST_SPEC_ROOT_ENV: tmpdir}` and no `CLAUDE_PROJECT_DIR`; read `<tmpdir>/orchestrator/state.md` frontmatter (`blueprint: satellite-network-v2`, binding, phase equal to manifest phases[0].name, `phase_entered_at > Date.parse(opened_at)`); rerun parent-mirror and assert no rewrite. Receipt data comes from exit code plus last log line plus ledger (D23).
- T12: seed network B minimally (config plus ledger) under the fixture; run A; assert B hashes and binding A.

## 5. Do-not, reasons and exceptions

- Do not touch engine, scripts, or other tests; reason: other briefs own them; exception: none.
- Do not rewrite earlier cases except for helper reuse; reason: brief 3 owns them; exception: mechanical helper sharing with no behavior change.
- Do not run `enter-blueprint.ts` without `TEST_SPEC_ROOT_ENV`; reason: real `.spec` mutation destroys the checkout (known incident class); exception: none.
- Do not change scope on conflict; return a mismatch with evidence instead; exception: a revised brief from B.
- Reasons restated: append-only in this file, sandbox is mandatory for entry, and mismatches come back to B.

## 6. Ordered steps

1. T10a and T10b with hash assertions (E1-E2); fail-first by asserting the arranged pre-state differs from post-run before the rerun check.
2. T10c unit plus concurrent pair (E3).
3. T11 sandbox entry plus parent-mirror skip (E4); verify real `.spec` mtime untouched by hashing `orchestrator/state.md` before/after when present, else asserting no new file.
4. T12 isolation (E5).
5. Full file run plus section 7 (E6). Advisory size: about 1 file, under 20 turns; beyond that return a mismatch, not a cutoff.

## 7. Commands

`export AKROGON_BASE=d72d70c2fe50b9c3add18a46d9d0731a4b35a96f && bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

Done when E1-E6 hold with pasted full-file output and command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
