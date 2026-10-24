# Implementation report: homepage-chain-recording

## Status: BLOCKED — second paid run failed on a leaf bug (fixed); G3 required

## Run Xs7s8b under G2 (2026-10-23 23:04–23:13 CEST, ~9 min)

- Launched in the foreground: `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G2: the two-site paid run replacing stopped run e6fVLD under G1 (operator, 2026-10-23)"`.
- Progress: W1 network plan ($0.45), W2 display-copy ×2 side by side ($0.95 cumulative), W3 site-1 design + planted look-alike (33 files), evaluateAttempt fallback to `advanceOrdinary` per D7, site-2 planted binding repair wave for `route.water-heater-services` (design session rewrote planted bindings to site-2 slugs, kept the composition, bumped revision 2/repairs_used 1), cumulative spend 2.729621 USD at W-binding.
- Then `network-build dev-source pass (after binding repair)` HALTed: `CONTRAST_SURFACE_FOREGROUND: Expected meta to be a mapping` → `TOKEN_CONTRACT_FAILED` on site-2's `05-design-system/tokens.yaml`. Run ended; cleanup ran and verified (run root and trust keys absent).
- Root cause is a leaf bug: `site-dist.ts` writes `tokens.yaml` as `dumpYaml(designManifest.palette)`; the committed `planted/palette.json` was a flat 3-token map, not the `satellite-tokens` object the manifest schema and stamp contract require. The repair session itself diagnosed it (design-log finding) and left it in place per repair scope — a model did not cause this failure.
- Fixed on the branch at `a36ebd7db`: `planted/palette.json` is now a full dark-scheme satellite-tokens object (slate/brass, distinct from site-1's warm palette); `stampTokensFile` + `parseTokensYaml` pass; `lib-homepage-lookalike.test.ts` gained a committed-palette stamp assertion (Test-Change trailer on the commit); `PLANTED.md` records the shape rule.
- Recordings: none copied (the run failed before the recording copy-out; by design nothing partial lands).

## Earlier run e6fVLD under G1 (for the record)

- Stopped 22:31 CEST by a process-group SIGTERM at seat death, post-W1, 0.381212 USD. Evidence under `implementation/stopped-run-e6fVLD/`. Superseded by G2.

## Blocker (operator-only)

- **Input needed:** approval for a third paid run (G3). G1 stopped on seat death; G2 failed on the planted-palette bug now fixed at `a36ebd7db`. The grant's stop_line requires named approval per new run.
- **Attempted operation:** the two-site paid run under grant G2.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5`, per-slot pins).
- **Error:** `HALT: TOKEN_CONTRACT_FAILED` on the planted site-2 tokens.yaml (leaf fixture bug, fixed).
- **Owner:** operator. **Next action:** approve G3 (re-state the grant, e.g. "G3: the two-site paid run replacing failed run Xs7s8b under G2"), then re-prompt `implement`. The command literal will be updated to the new grant string before launch.
- **Known risk for the retry:** the planted binding-repair wave (site-1 bindings missing in site-2's sitemap) is exercised mid-run; any further leaf bug of that kind will burn one session's cost then stop honestly.

## Unproven criteria

- Criterion 1 (command mechanics): exercised through W-binding — sessions launched via `launchSkillSessionAsync`/`checkChildTier` in the consumer, rounds ordered, sessions side by side, spend gate live (0→0.45→0.95→2.73), cleanup verified on failure. Not yet proven through all six waves.
- Criterion 2 (deliberate breaks): proven by committed tests (`record-homepage-chain.test.ts` — grant refusal, dirty-worktree refusal, spendGate tamper; all green at head).
- Criterion 3 (paid run completes): not proven — two runs consumed, both stopped/failed early.
- Criterion 4 (spine over recordings): blocked — no recordings exist yet.
- Criterion 5 (report fields): this file reports spend (G1: 0.381212; G2: 2.729621; total 3.110833 USD) and elapsed; completed-run totals pending.

## Known limitations

- Spine `chain-*` executors were written against the recording layout but never ran over real recordings; expect repair findings there.
- The `evaluateAttempt`-on-planted-unit path falls back to `advanceOrdinary` on every wave (D7 fallback armed); the planted outcome record lands via the fallback — flagged for review whether a dispatched-shaped outcome is required.
- `--keep-root` and the binding-repair wave were exercised live; the planted binding repair rewrites `{{route.*}}`/`{{nav.*}}` bindings to site-2 slugs while keeping site-1's composition bytes — the planted negative stays site-1's design modulo route bindings.

## What landed on the branch (against AKROGON_BASE 81ad4b059739c890fa7eaee7ef55c8abb022775e, head e07cf5dbf)

- `77c567b4f` fail-first tests: `record-homepage-chain.test.ts`, `lib-homepage-lookalike.test.ts`, `homepage-chain-spine.test.ts` (plan-time commits).
- `bc79d670a` `lib/homepage-lookalike.ts` + `planted/` (U1, worker).
- `517075a02` + `e2297f029` 2-site `seed/` tree (U2, worker).
- `e5924ece4` `record-homepage-chain.ts` capture command (U3, worker).
- `aa8cd1cac` + `d2168b337` spine `chain-*` steps + fixture README (U5, workers).
- `4e0325818`, `9a8db834b`, `32ed50cdf`, `381815f3b`, `284bca5bc`, `f30db6895`, `10d692098`, `e07cf5dbf` fixes found while exercising the command (spend-gate rounding, handoff dispatch mode, positional args, spec_path, bound session bodies, binding-repair wave, `--keep-root`).
- Implementation constraints recorded in `implementation/notes.md` (N1–N8).

## The one paid run (criterion 3): STOPPED

- Launched 2026-10-23 22:30:28 CEST as `nohup bun .claude/workflow/scripts/record-homepage-chain.ts --grant "G1: the one two-site paid run plus the charting launch proof (2026-10-23)"` (driver PID 3725334, run root `homepage-variety-run-e6fVLD`).
- W1 completed: network-plan session on `design-satellite-homepage`, `claude-opus-5-5`, `total_cost_usd` 0.381212, `terminal_reason: completed`, result `done`, wrote `homepage-directions.json` (outcome recorded `unresolved`→emitted).
- At 22:31:02 the seat session's tool call (`sleep 115` watcher) received SIGTERM (exit 143); the process-group kill also killed the nohup'd driver. `nohup` does not survive a process-group TERM. Last driver log line: `spend before W2: 0.381212 (cap 15)`.
- Driver dead; W2 display-copy sessions never launched. No other spend recorded.
- Evidence preserved under `implementation/stopped-run-e6fVLD/`: `spend.json`, `driver.log`, session hook-capture records, `unit-outcomes.json`, `homepage-design-prep.json`, `homepage-design-log.jsonl`, `homepage-directions.json`.
- Earlier consumer creations (`~/.claude.json` held 8 `homepage-variety-run-*` trust keys) predate this run; their roots were already deleted, spend unrecoverable — only e6fVLD's 0.381212 is recorded.

## Cleanup performed (grant clause)

- Run root `/var/tmp/akr-1000/6855/6d8da862/homepage-variety-run-e6fVLD` removed — verified absent.
- All 8 `homepage-variety-run-*` `projects` trust keys removed from `~/.claude.json` — verified zero remaining.
- `/tmp/record-homepage-chain-run.log` removed (copy kept in the evidence dir).
- Worker worktrees u3/u5/u6 removed; all three workers' commits had landed on the lane.

## Blocker (operator-only)

- **Input needed:** approval for a new paid run (grant G1 was consumed by the stopped run; `stop_line`: "a failed or stopped run is reported and a new run needs new operator approval").
- **Attempted operation:** the one two-site paid run under grant G1.
- **Identity:** operator's Claude Code login on this host (`claude-opus-5-5`, per-slot pins).
- **Error:** driver killed by process-group SIGTERM at seat death; run stopped after W1 with 0.381212 USD recorded.
- **Owner:** operator. **Next action:** approve a new paid run (re-state the grant), then re-prompt `implement`.
- **Launch correction for the retry:** run `bun .claude/workflow/scripts/record-homepage-chain.ts --grant "<literal>"` in the FOREGROUND with tool timeout above expected run time. Never `nohup` + `&` — seat death kills the process group, which is exactly what stopped this run.

## Unproven criteria

- Criterion 1 (command mechanics): partially exercised — W1 launched a real session through `launchSkillSessionAsync`/`checkChildTier` inside `createReplayConsumer`, spend gate and ledger worked; cleanup path unexercised (manual cleanup performed instead).
- Criterion 3 (paid run completes): not proven — stopped at W1/W6.
- Criterion 4 (spine over recordings): blocked — no `recordings/` exist; chain steps present in `run-fixture-network.ts` but unproven against real recordings.
- Criterion 5 (report fields): this file states spend (0.381212 USD) and elapsed (~34 s); the completed-run totals and unproven-at-size statements are pending a completed run.

## Known limitations

- Spine `chain-*` executors were written against the recording layout but never ran over real recordings; expect repair findings there.
- `--keep-root` and the binding-repair wave were added during live debugging and are exercised only up to W1.
