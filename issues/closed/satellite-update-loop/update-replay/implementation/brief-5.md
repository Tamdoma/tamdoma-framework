# Brief U5: update-replay live step + receipt (AC9-AC10)

## 1. Goal

Extend the landed `.claude/workflow/scripts/run-satellite-update-replay.ts` (U3 pattern + U4 stages) with the live step and final receipt (plan D8, D11; AC9-AC10). Only that file plus its test file.

## 2. Numbered acceptance criteria

- C1 (AC9): Live stage (runs once per revision; skipped with a recorded receipt row when `--hosting-config/--hosting-label/--hostname` are absent): seeds a second one-site network in the consumer via `seedFixtureNetwork` (copied hosting entry incl. `account_id_env`/`api_token_env` names, hostname as `preferred_name` mode `existing` set before init); publishes, runs one cycle, redeploys with the real `wrangler` 4.54.0 and NO offline preload (script-spawn env drops the seam preload; PATH drops the seam `bin_dir`); forces failure via U1's kill shim (PATH-first `wrangler` for that one run) after the real `versions deploy` returns; reruns reading the real active version and completes with no second upload/deploy.
- C2 (AC9): The stage invokes `npm run test:e2e:satellite-update-replay` in the consumer with `SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR` + `SATELLITE_UPDATE_REPLAY_PAGE_JSON` (`{live_url, expected_text}` from the refreshed page) set; asserts exit 0 and trace artifact present. Then deletes the Worker (`wrangler delete --name <worker>`) and records the output; cleanup failure fails the run naming AC9.
- C3 (AC10): Final receipt names every criterion AC1-AC11 with its evidence file; any failed check exits non-zero naming the criterion (via U3's `fail`). The run command + evidence location were committed before the run (U2's package/runbook lines); the script asserts its revision equals the committed HEAD it was built from.
- C4: Live-step secrets are only read from the consumer's gitignored `.env` through the hosting entry's variable names (deploy's own `readSecret` path); the script never prints secret values. No `.env` file is created, read, or modified by this work.
- C5: `bun run hooks:typecheck` passes; targeted tests extended where pure (e.g. live-env construction dropping seam PATH/preload) red-then-green.

## 3. Read-first list

- The landed `.claude/workflow/scripts/run-satellite-update-replay.ts` (U3 pattern + U4 stages; conform)
- `issues/open/satellite-update-loop/update-replay/plan.md` (AC9-AC10, N1, N3) and `design.md` (live step)
- U1's kill shim + U2's spec/package lines (exact env names + invocation)
- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/env-resolver.ts` (`readSecret` via entry names), `wrangler-runner.ts` (real-wrangler env), `data/wrangler-version.txt` (4.54.0)
- Reference E2E invocation: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/live-replay/.claude/workflow/scripts/run-satellite-live-replay.ts` (~lines 1225-1240 install, ~1400-1415 invoke) — read-only
- This skill folder's `ponytail.md`

## 4. Change list and needed interfaces

- Edit: `.claude/workflow/scripts/run-satellite-update-replay.ts` (live stage + final receipt) -> C1-C3
- Edit: `.claude/workflow/scripts/run-satellite-update-replay.test.ts` (pure-helper coverage) -> C5
- Chunks that must land first: U3 (pattern), U4 (stages). Paths owned: these two files only (shared across serial waves).
- Binding facts: live config copies the `--hosting-config`-named `cf_hosting_pool[]` entry; `--hostname` is an active zone with delegated nameservers; purchase adopts via `adoptExistingZone` so deploy preflight reads a real domain log; live spec invoked via `npm run` (browser policy); kill shim placed PATH-first for exactly one run; the consumer module is MERGED — import and typecheck directly, no temp copy.

## 5. Do-not, reasons and exceptions

- Do not change U3's pattern or U4's stages: extend only. Exception: mismatch with evidence, never a silent fork.
- Do not run the live step against any real hostname in verification: no operator hostname/credentials exist in this seat. Exception: none; verify by construction (env assembly, command shapes, skip-row) plus targeted pure tests.
- Do not open, print, create, or modify any `.env`: secrets stay operator-side. Exception: none.
- Do not write producer artifacts from the script (AC2). Exception: none.
- Do not touch fixtures/spec/package/runbook: U1/U2 own them. Exception: none.
- Restated: extend the landed pattern without forking it; the live step is verified by construction, never executed here; `.env` is never touched; no producer writes; sibling units' paths are out.

## 6. Ordered steps

1. Read the landed script + U1 shim + U2 spec/env contract; design the live stage + receipt finalizer (C1-C3). Advisory size: ~2 files, under 20 turns; beyond that return a mismatch with evidence.
2. Implement the live stage (incl. skip-row when flags absent) + final receipt + revision assert (C1-C3). Run `bun install` in the worktree before any test.
3. Targeted pure tests red-then-green (C5). Targeted check: `bun test ./<relative path>`.
4. Run `bun run hooks:typecheck` directly (module merged; no temp copy) and verify `git status` shows only owned files (C5).
5. Run the section-7 command.

## 7. Commands

```bash
export AKROGON_BASE=b88dbad71ecea9f5b21dfd529c323e55f705cb30
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when C1-C5 hold with pasted test/typecheck/section-7 results and `git status` proving no temp copy remains. The live run itself is operator-side (hostname + secrets); record AC9 execution as unverified with that reason.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
