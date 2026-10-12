# Brief 4 — package.json wiring (plan W2-U1, D5/D6)

## 1. Goal

Wire the moved playback proof into `package.json`: its own script, one entry in `framework:verify:core`, and both test files appended to `skills:typecheck`. Plan D5, D6.

## 2. Acceptance criteria

1. New script, exactly:
   `"test:playback-probe": "bun test --isolate --timeout=150000 ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts ./.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts"`
2. `framework:verify:core` gains `test:playback-probe` exactly once as a parallel member (it runs `--parallel --no-exit-on-error`); do NOT add it to `framework:verify:fast`, `rest-a`, `rest-b`, or `hooks:selftest`.
3. `skills:typecheck`'s inline `tsc` arg list gains both paths (same trailing position, verbatim):
   `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts`
   `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts`
4. `hooks:selftest` (`package.json:8`) is UNCHANGED — the move out of `./.claude/hooks/tests` is the exclusion.
5. Verified green: `bun run skills:typecheck` (exit 0) and `bun run test:playback-probe` (5 tests: 4 real-browser + 1 launch-failure child; all pass, incl. the child asserting `BROWSER_UNAVAILABLE` + missing binary path + no leftover `playback-*`/`page-measure-*` tmpdirs).

## 3. Read-first

- `package.json` `scripts` block (put `test:playback-probe` near `test:motion-probe`/`test:emdash-kit` alphabetically or beside the core lists — follow neighboring style; `framework:verify:core` and `skills:typecheck` are single long lines)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/merge-flow/playback-to-core/plan.md` D5/D6
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `package.json` only. Everything else already landed (moved test, `playback-probe.d.mts`, `playback-launch-failure.test.ts`, `page-measure` typed error).

## 5. Do-not, reasons and exceptions

- Do not touch any other script or reorder the file — minimal diff.
- Do not add the proof to `framework:verify` directly — `framework:verify` delegates to fast + core; the core entry covers it.
- Do not modify tests, libraries, or tsconfig files — landed or dead config.
- Return a mismatch with evidence instead of widening scope; exception is a revised brief from A.

## 6. Ordered steps

1. Edit `package.json`: add script (AC 1), core member (AC 2), typecheck paths (AC 3).
2. `bun install` under flock (section 7).
3. Run `bun run skills:typecheck` — paste result.
4. Run `bun run test:playback-probe` — paste result (expect ~35-60 s).
5. Run `bun test ./.claude/hooks/tests/playback-lane.test.ts` — expect 3 pass (the plan's lane guards now green).
6. Commit `build(playback-probe): wire proof script into core and typecheck` (no Test-Change trailer — package.json is not a test file).

Advisory size: 1 file, under 10 turns.

## 7. Commands

```
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
AKROGON_BASE=349c15739585da00e78163c615d080cc279e940f bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
