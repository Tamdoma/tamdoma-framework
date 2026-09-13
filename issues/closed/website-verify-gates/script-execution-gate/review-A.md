# Review A: script-execution-gate

Base: `a89499d1c88e16cb1f2b2e4627dea393249963e5` · Reviewed head: `66af66e82` · Debate: off (no positions/rebuttal expected)

## Verification evidence

- `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` → exit 0; all 5 cases PASS (gtm-pass both checks true; gtm-missing-fail exit 1 verdict fail; no-config-noop + missing-config-path exit 0 verdict noop with reasons; ga4-pass exit 0 pass).
- `bun run hooks:parity` → 36 pass 0 fail.
- `bun run contracts:verify` → ok (pre-existing warnings only).
- `bun run hooks:selftest` → 1507 pass 0 fail (includes repo-wide default-browser-policy scan, 0 violations).
- `grep -n DevTools gtm.md` → empty; line 235 now points at the `script-execution` gate.
- `git check-ignore` confirms `.script-execution-report.json` ignored at fixture depth; `git status` clean after self-test.

## Criteria check

1. Gate entry in `verification-gates.json` matches spec exactly (development, blocking, script path, `${project_path}` + `--analytics-config-path ${analytics_config_path}` args, 60000ms); script exists. PASS
2. Self-test exit 0 with all asserted verdicts/checks. PASS
3. Report written every run via `finish()` before exit; confirmed on disk per fixture. PASS
4. Spawn is `spawn('node', [adapterPath, ...args])` — approved `browser-core-adapter` shape; no hook diff. PASS
5. `gtm.md` DevTools bullet replaced with gate pointer. PASS
6. All three blocking checks green. PASS

## Live-contract checks

- `browser-policy.ts` APPROVED_COMMANDS `browser-core-adapter` regex matches `node <…/browser-core.mjs> <op> …`; source has no `node … browser-core.mjs` on one line (line-scanner safe).
- `cdp-core.mjs`: `open` prints `Opened new tab: <prefix8>  <url>` (regex parses prefix); `eval` returns `String(val)` → `true`/`false`; `netStr` line format matches stub and `loaderMatch`; `stop <prefix>` resolves target prefix.
- `posttool-skill.ts` gate spawn uses `process.execPath` + resolved args + `timeout_ms`; empty `${analytics_config_path}` resolves to `''` → gate noops, matching sibling gates.
- `apply-config.md` sink contract (`public_id_sink.path`/`key`, `src/data/analytics.public.json`, `gtm_container_id`/`ga4_measurement_id`) matches `resolvePublicId` and fixtures.
- `browser-automation.md` resolution ladder and `chrome_not_found` posture match `adapterCandidates`/`adapterErrorCode`.

## Findings

### Nits

- **N1 — `netStr` URL truncation.** `cdp-core.mjs` truncates resource names to 120 chars; a very long first-party loader URL could lose the `id=` param and false-fail `loaderRequest`. Rare; adapter contract, not fixable here.
- **N2 — No per-adapter-call timeout.** A hung adapter process is only bounded by the hook's 60s gate kill, which skips report write. Acceptable for a blocking gate; report gap is bounded and the failure is still loud.
- **N3 — `dist` as a non-directory.** `listHtmlFiles` would throw `ENOTDIR` uncaught → exit 1 with stack instead of `SCRIPT_EXECUTION_DIST_MISSING`. Edge case; still fails closed.
- **N4 — `serveDist` post-listen errors swallowed.** `server.on('error')` after listen has no handler; a mid-run server fault surfaces as adapter fetch failure instead. Cosmetic.

### Fixes

None.

## Verdict

`nits` — all six acceptance criteria verified with command output; findings are edge-case robustness notes, none blocking.

## Merge rebase conflict (2026-09-13)

Rebase target: `origin/main` = `e378be1c99b0c4c73b241c90e08aaef5c7e50d55` (render-census-and-meta merged).

Conflicting file: `package.json` — single hunk at `framework:verify:core` (line ~83-87).

- HEAD (upstream) added `bun run validators:verify-render-coverage-fixtures` to the verify chain.
- Leaf `66af66e82` added `bun run test:script-execution-gate` after `bun run test:mockup-prefix`.
- Resolution: keep upstream's chain and insert `&& bun run test:script-execution-gate` after `bun run test:mockup-prefix` (both additions retained; the leaf's `test:script-execution-gate` script entry above the conflict is already applied cleanly).

Note: `akrogon phase` requires a clean worktree (`requireClean` on every move), so the unfinished rebase could not be preserved — it was aborted after the conflict details above were recorded. B should re-run `git fetch origin && git rebase origin/main` (target `e378be1c9`) and resolve per the diagnosis.

---

# Re-check after check.fix (round 1 — rebase conflict repair)

Baseline: prior reviewed head `66af66e82` (pre-rebase). Repair head: `33223fd34` (leaf commit replayed onto `e378be1c9`).

## Repair diff inspection

- `git diff 66af66e82..33223fd34` is dominated by upstream rebase content (render-census-and-meta). The leaf's own files — `verify-script-execution.js`, all fixtures, `verification-gates.json`, `gtm.md`, `.gitignore` — are byte-identical to the reviewed head (empty diff).
- `package.json` conflict resolution verified: `framework:verify:core` retains upstream's `validators:verify-render-coverage-fixtures` AND the leaf's `test:script-execution-gate` (after `test:mockup-prefix`); the `test:script-execution-gate` script entry is present. Both entries kept per the recorded diagnosis.

## Verification evidence (rebased head)

- `node .claude/skills/dev-build-astro/scripts/verify-script-execution.js --self-test` → exit 0, all 5 cases PASS.
- `bun run hooks:parity` → 36 pass 0 fail.
- `bun run contracts:verify` → ok (pre-existing warnings only).
- `bun run hooks:selftest` → 1507 pass 0 fail.

## Findings

Earlier nits N1–N4 confirmed unchanged (same code). No new defects introduced by the repair.

## Verdict

`nits` — repair is a clean same-line conflict resolution; all criteria still verified.

---

# Merge evidence

Rebase target `origin/main` = `e378be1c99b0c4c73b241c90e08aaef5c7e50d55` (new AKROGON_BASE); head `33223fd34` already on it, no new upstream commits, no rebase needed.

- `bun run hooks:parity` → 36 pass 0 fail.
- `bun run contracts:verify` → ok (pre-existing warnings only).
- `bun run hooks:selftest` → 1507 pass 0 fail.
