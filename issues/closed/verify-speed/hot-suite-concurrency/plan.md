# Plan: hot-suite-concurrency

Direct synthesis (debate off). Baseline: verify-lanes run 2 on `3d66c040b` (wall 683 s; lanes render 521.11 / variant-review 503.43 / rest 480.87 / cf-deploy 439.50 / audit 135.67 / fast 162.17; exit 0). Both blockers merged; this worktree is at `c5cf3bf47` with 123 rest members (131 base minus 4 heavies minus 4 pile names) and 15 self-test cases plus missing-browser (otf-asset gone).

## Decisions

- D1: Self-test runs cases as async `spawn` children under a pool cap of 4, replacing the serial `spawnSync` loop (`review-variants.mjs` ~376-433). A Promise around `spawnSync` is not concurrency. Each child keeps today's argv (own plan path, own outDir, shared read-only no-state file); only missing-browser gets the `CDP_BROWSER_BINARY` override.
- D2: Per-case deadlines kept under concurrency: 120 s per case, 60 s missing-browser (today's `timeout:` values). On deadline the parent kills the whole process group (`detached: true`, `kill(-pgid, SIGKILL)`) so a Chrome grandchild launched through `page-measure.mjs` dies too, then awaits the exit before `finally` cleanup. Rationale: a SIGKILLed child cannot run its own `run()` finally, and server (ephemeral port, `static-http.mjs`) plus browser (isolated `BLEPSIS_RUNTIME_DIR`, `page-measure.mjs`) are per-child, so group-kill is complete.
- D3: PASS/FAIL summary prints in `SELF_TEST_CASES` order (deterministic); `self-test.log` is in completion order; each case line carries elapsed seconds and the run ends with a slowest-case line feeding C5. No consumer reads the log (verified by grep).
- D4: Failure semantics unchanged: every failing case named, non-zero exit; `expectFail` stderr matching and missing-browser (`BROWSER_UNAVAILABLE`, empty out dir) checks unchanged.
- D5: `test:render-satellite` becomes `bun test --parallel=4 ./.claude/skills/dev-render-satellite/test/`. N=4 matches the variant cap and bounds concurrent Chrome load under 5-lane verify on a shared host (site-nav alone starts 10 Chromes; the lane's 368 s site-nav file caps the gain). Failure listing and exit rely on bun behavior already proven by the readiness `--parallel=2` probe (Bun 1.4.2, exit 1 with failure listed, no global leak).
- D6: Fixed-`.temp`-root distinctness (C3) is shown by a static report table with evidence pointers, not a gate. Live roots: `.temp/frozen-tight-list` (render-frozen-tight-list), `.temp/render-sites-tests` (run-render-sites), `.temp/variant-geometry` (variant-geometry); all other files use `mkdtemp`. `record-expectations.ts`'s `.temp/renderer-expectations` default is unused by its test (pure-function proof).
- D7: Rest splits iff the post-U1+U2 full decision run shows `framework:verify:rest` as the longest lane. Split is by measured halves from that run's per-script ranking: emdash-kit install/unit + e2e stay in one lane in order, shared fixed writes re-audited across both rest lanes, every core script still reached once.
- D8: If split, new lanes are `framework:verify:rest-a` / `framework:verify:rest-b` (sequential no-exit-on-error), core becomes six parallel lanes; `verify-aliases.test.ts` lane-union/each-once/heavies-direct and emdash tests extend to the split shape. If no split, no alias-test change. The root-state-guard core test is split-safe (prefix + exclusion assertions only).
- D9: No new committed test files for U1/U2 behavior. Proofs are lane runs plus pasted deliberate-break reds per the design's standing interpretation (timing-based committed assertions would be flaky; bun's parallel failure behavior is already proven). C4's test change (if split) lands in the existing alias file.
- D10: U4 reuses U3's decision run as the C5 record iff heads are identical and no split happened; otherwise U4 runs a fresh full `framework:verify` on the leaf head.
- D11: `checksums.json` updates are surgical via the exported `generateChecksum` for touched test entries only (lanes-U1 and 2026-09-26 surgical-checksum precedent).
- D12: No agent or human doc is affected: the only `.md` references to `review-variants` describe run mode (`--variants-dir/--plan/--out`), never the self-test loop; nothing documents the render-satellite flags or rest shape.

## Read-first list

- `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs` (self-test loop ~340-460; `run()` 163-209)
- `.claude/skills/_shared/libraries/page-measure.mjs` (`launchIsolatedBrowser`, `closeBrowser`, `stopBrowser`)
- `.claude/skills/_shared/libraries/static-http.mjs` (`serveStatic`: ephemeral port, `close()`)
- `package.json` (`test:render-satellite`, `framework:verify:core`, `framework:verify:rest` bodies)
- `.claude/hooks/tests/verify-aliases.test.ts` (`reachableScriptNames`, `directTokens`, lane/emdash tests)
- `../verify-lanes/implementation/report.md` + `per-script-times.md` (baseline run 2, overlap method)
- `../verify-pile-rules/implementation/report.md` (final case/rest lists)

## Needed interfaces

- `node:child_process.spawn` with `detached: true`; group kill via `process.kill(-pid, 'SIGKILL')`; await exit before cleanup.
- `review-variants.mjs` child contract: exit 0 json+pngs on success, non-zero + stderr token on expected failure, exit 3 + `BROWSER_UNAVAILABLE` with empty out dir when no browser.
- `bun test --parallel=4` (implies `--isolate`; per-worker cwd/env).
- `reachableScriptNames` / `directTokens` in `verify-aliases.test.ts`; `generateChecksum` from `generate-checksums.ts`.

## Checklist

### Wave 1 (U1 + U2; disjoint paths, no shared test resource)

- U1 variant-review concurrency. Owns: `.claude/skills/test-audit-design-impeccable/kit/scripts/review-variants.mjs`. Lands first: none.
  - [ ] C1: pool cap 4, own plan/outDir/env per child, all awaited, failures named, non-zero exit; expectFail + missing-browser meanings kept.
  - [ ] C2: 120 s / 60 s deadlines kept; timeout group-kills and awaits; no owned server/browser survives (incl. grandchild Chrome).
  - [ ] C1/C2 extra: per-case elapsed + slowest-case line (D3).
- U2 render-satellite parallel. Owns: `package.json` (`test:render-satellite` line only). Lands first: none.
  - [ ] C3: `--parallel=4` with explicit N; fixed `.temp` roots distinct per file (D6 table).

### Wave 2 (U3; needs U1+U2 landed)

- U3 decision run + conditional split. Owns: `package.json` (rest/core lines), `.claude/hooks/tests/verify-aliases.test.ts`, `.claude/hooks/checksums.json` (surgical). Shared test resource: none (its full run is the timing instrument). Lands first: U1, U2.
  - [ ] Decision: full `framework:verify` on the U1+U2 head in verify-lanes format; split iff rest is the longest lane (D7).
  - [ ] C4 (only if split): emdash trio same lane in order, no shared fixed writes across rest lanes, every core script once; alias tests extended (D8).

### Wave 3 (U4; needs U3)

- U4 recorded run + comparison. Owns: leaf `implementation/` artifacts only (no repo code). Lands first: U3.
  - [ ] C5: one recorded full `bun run framework:verify` on the leaf head in verify-lanes format (wall, lane times, sorted per-script times, host load, revision, Bun version, exit status, slowest variant case), lane-by-lane vs verify-lanes run 2; split included if U3 split (D10 reuse rule).

## Verification

| Criterion | Proof command | Failure it catches | Size | Rerun trigger |
|---|---|---|---|---|
| C1 green | `bun run test:variant-review` (16/16 PASS lines, exit 0, slowest-case line) | concurrency regression, lost result, wrong exit | minutes | any U1 edit |
| C1 red | same run with one case forced to fail (uncommitted): red, case named | silent failure swallow | minutes | once per final U1 shape |
| C2 red | same run with one case forced past deadline (uncommitted) + `ps`/`ss` listing after exit: no case Chrome, no server on its port | leaked grandchild/server on timeout | minutes | once per final U1 shape |
| C3 green | `bun run test:render-satellite` (exit 0) | parallel breakage, shared-root collision | minutes | any U2 edit |
| C3 roots | D6 static table with file:line pointers | two files writing one fixed root | minutes | any render-satellite test change |
| C4 (if split) | `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts` green + split overlap re-audit | dropped/duplicated script, split write collision, emdash reorder | seconds + minutes | any U3 edit |
| C5 | `bun run framework:verify` whole run, exit captured in sidecar immediately after | lane time unknown, unproven head | minutes (~12-15) | any repo-code change after the recorded run |
| Guards | `test_changed` (parity + contracts:verify) green at head; `hooks:selftest` green if alias tests touched | drifted checksum, broken contract | minutes | before finishing |

No `merge_checks` run here (merge runs them); no whole-suite gate beyond C5's recorded run. `akrogon status` shows no `Missing:` lines and the design names no credentials: no human-only blocker.

## Slow-run restart boundaries

The recorded run is atomic (no resume). In-branch fixes before it: rerun the changed unit's lane plus the recorded run. Reuse allowed only when the head is byte-identical (D10). Order/content behavior is under test, so any code change after the recorded run invalidates it and requires a fresh whole run.

## Open limitation

Lane times are a single sample under uncontrolled shared-host load; the overlap lists are point-in-time static evidence, not enforced gates.
