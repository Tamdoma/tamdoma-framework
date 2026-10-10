# Implementation report: page-measure-full-id

Base: 5cb74c3c6002f12a5d463e5728dd5763cd828188
Head: 4584cf7cb on `page-measure-full-id` (commits: 56c0e4534 leaf work, ffaa233f4 B repair, 7a9c7f892 + 4584cf7cb A check.fix repairs)
Mode: delegated, one unit / one worker (sa-1), then A repaired check.fix items itself.

## Changed files and reasons

- `.claude/skills/_shared/libraries/page-measure.mjs` — 32-hex assert in `openBlankTab` throwing `Error` naming `8f3ec8e` + observed id + `BLEPSIS_INSTALL` (D1/D2); stderr `page-measure: runtime <dir>` after `makeRuntimeDir()` and `page-measure: runtime removed <dir>` after all three `rmSync(runtimeDir)` sites (D3); `activateTab` exported so motion-probe can re-activate the tab (see motion-probe repair); header comment naming the blepsis floor.
- `.claude/skills/_shared/libraries/page-measure-full-id.test.ts` — new; T1 full-id ops with `pages.json` deleted before each op, T2 stderr trail via spawned child, T3 short-id refusal via PATH-shimmed stub (chmod 0755).
- `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe.mjs` (check.fix repair, commit 4584cf7cb) — re-activates the probe tab via `activateTab` immediately before the scrolled scroll+snap eval; polls `snap.visible` up to 3 s instead of a fixed 600 ms settle. Fixes `test:motion-probe` red-on-base: headless Chrome re-hides the tab between ops, a hidden document stops IntersectionObserver delivery, so scrolled snapshots read pre-class state (`after.visible` false).
- `.claude/skills/dev-lens-connector/test/selection-rendered.test.ts` (check.fix repair, commit 7a9c7f892, Test-Change trailer) — the strict `{status:0, stderr:''}` expectation contradicted the new required runtime-dir stderr lines; now allows `page-measure: ` lines and still rejects other stderr.
- B's repair (commit ffaa233f4): isolated `C8` missing-dependency test in `video-intake-optimizer.test.ts` — copies the optimizer into a temp tree instead of renaming package dirs (ancestor `node_modules` traversal made the hiding false under `issues/worktrees/`).
- No edits to `verify-script-execution.js` or its fixture stub (plan D4).

## Done-criteria proof

1. Ops succeed with `pages.json` removed → T1 green (re-run at final head): `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts` — 3 pass, 0 fail.
2. Runtime dir and teardown logged → T2 green: both stderr lines name `browser.runtimeDir`.
3. Refusal naming 8f3ec8e → T3 green: shim `blepsis` printing an 8-hex id makes `openBlankTab` throw; stderr names `8f3ec8e`.
4. Gate passes → `bun run test:script-execution-gate` — all fixtures `[PASS]` (run at 56c0e4534; code unchanged since).

## Commands run (final head 4584cf7cb unless noted)

| Command | Result | Wall time |
|---|---|---|
| `bun test ./.claude/skills/_shared/libraries/page-measure-full-id.test.ts` | 3 pass 0 fail | 1.4 s |
| `bun run test:script-execution-gate` | pass (all fixtures) | seconds |
| `bun test ./.claude/skills/dev-lens-connector/test/selection-rendered.test.ts` | 1 pass 0 fail | 4.4 s |
| `bun run test:motion-probe` | `motion-probe: ok — probe records match playwright observations on 4 pages` | 40 s |
| checks `parity` | pass, 23/23 | seconds |
| checks `contracts` | ok (pre-existing test-audit-backlink-portfolio warnings only) | 1 s |
| checks `test_changed` (`AKROGON_BASE=5cb74c3c…`) | pass | seconds |
| checks `selftest` | **pass: 3491/3491, 232 files** | 3 m 45 s |
| `bun run framework:verify` (5a ending) | **green, zero `error:` lines; core done 444.22 s** | ~11 min |

Deliberate breaks (worker, recorded): assert removed → T3 red; log lines removed → T2 red; restored → green. Worker logs: `/tmp/akrogon-1000/page-measure-full-id-6a4b16bfb662/page-measure-full-id-breaks/` (`break1-no-assert.log`, `break2-no-logs.log`).

## Final-verify evidence (5a)

- Command: `bun run framework:verify` at head 4584cf7cb, after `flock ... bun install --frozen-lockfile`; full log `/tmp/akrogon-1000/page-measure-full-id-6a4b16bfb662/verify2-run.log`.
- Result: exit 0 (no `error: script` line; `framework:verify:fast`, `rest-a`, `rest-b`, `test:cf-workers-deploy` all "Done").
- Bun revision: `744846f844374847c902b5e7fd59b4342a51ef99` (`verify2-bun-revision.txt`).
- `/proc/loadavg` + `/proc/pressure` before and after the run: `verify2-load-pre.txt` (pre: 2.83 9.38 13.35) and `verify2-load-post.txt` (post: 1.24 2.34 4.23) under the same dir.

## In-branch repairs of another leaf's bug (brief clause B)

- `selection-rendered.test.ts`: assertion-only fix; fail-first shown by the verify run failing at `test:lens-connector` (`stderr` contained the two `page-measure:` lines), then green after the edit.
- `motion-probe.mjs`: fail-first — `test:motion-probe` red identically on leaf and on detached base 5cb74c3c (same `MISMATCH reveal/reveal-section after.visible`, log `motion-probe-base.log`), mechanism proven live (`visibilityState` hidden → IO silent; re-activation restores it, `secOp` 0→1); green after the fix, then re-run green inside the full verify.
- Both touch only test/probe plumbing; no lock, feature or acceptance rule changed; changed stages (`test:motion-probe`, `test:lens-connector`) re-ran green, plus their consumer `framework:verify` green.

## Base-run record (superseded account from pass 1)

Pass 1 ended on C8 base-red before B's repair. Both base worktrees used then were removed. The repaired C8 now passes in this nested worktree; `selftest` is green at the final head. B's nested-base comparison used a single-file command (fine as evidence it was location-dependent) — now moot since C8 is repaired.

## Known limitations

- T1/T2 need real Chrome + PATH `blepsis` ≥ 8f3ec8e; they self-skip without Chrome.
- The original `No page list cached` race stays unproven (charted limit).
- `framework:verify:core` runs leaf stages in parallel; `[FAIL]`/`MISMATCH` text inside fixture selftests (variant-parity expected-failure fixtures) is normal output, not a run failure.

## Unverified criteria

None. All four done-criteria, all configured `checks`, and the 5a full verify are green at the final commit.
