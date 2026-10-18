# Implementation report: replay-cases

Base: `93a42394d` (origin/main at close). Committed head: `dbbf5c09e` (branch `replay-cases`, 21 commits over base). Rebase: prior base `00ea78f4c`, prior head `3df47fa8b`, rebased clean onto `93a42394d` with no conflicts.

## What changed and why

The leaf work (first three commits) plus machinery fixes live runs proved:

- `cebefaa81` criterion tests red-first; `5fb8c049b` scratch fixture pins.
- `d33b2e9e3` the leaf: `routes.finalize` declared in `arch-discover-providers/SKILL.md`; `readSkillRoute` in `satellite-replay-consumer.ts`; `buildResearchHandoff` (live replay) and `sessionHandoffDoc`+`researchFinalizeObjective` (update replay first-build session) carry `route: 'finalize'`; `--fixture-root <dir>` on the full-run path with preflight on `control/satellite-network-config.json` and `00-network/`; `--fixture-root` with `--print-plan` refused.
- `8a4a541e6` batch workers dispatch on slots matching the worker pin.
- `8c654e61e`/`6150fef20` bind dispatch watch on the admission record's `tool_use_id`.
- `5e3bdc769`/`a0706bd13` bind a session's own forked receipt after the lease passes.
- `da1fab5f4` one recovery pass for session phases; `dispatchOutcome` reads preserved attempts.
- `0b666327c` finalize assembles unstamped evidence drafts; verify flags `generation_missing`.
- `e92140ab2` rerunnable batch lane for checker complaints.
- `59bf9830f` strapline wraps under the viewport, renderer 1.7.1.
- `c5051abcb` honor a recovered batch phase instead of rethrowing the chunk error.
- `bf763c57c` retry session phases on transient launch failure too.
- `6fe37a98b` + `8401d42eb` retried batch attempt records units by its own log (`log_fingerprint` dedupe) + regression test.
- `65e8cd715` `[Your X]` placeholder check only flags unsubstituted slots (a real markdown link starting "Your …" no longer false-positives).
- `35dacdec1` (was `e5d9b3beb`) a gate-blocked DONE run is retriable past log-collision.
- `630fc7c79` (was `a22e8f959`) reclaim an unfinished dispatch record from a dead session (caller transcript ends in `cost-state`).
- `09f6aab76` track the 1.7.1 satellite-tokens schema a repo-local `info/exclude` `seo/` rule had silently dropped from the freeze.
- `a22e9985c` freeze halts when an ignore rule masks a closure file (masked-and-untracked only, so a force-add unblocks the re-run).
- `dbbf5c09e` header rows wrap so the strapline drops to its own line, renderer 1.7.2 (1.7.1's shrink left a 70px sliver at 1440 / 40px column at 360; measured on the live-built dist: nav clear, `scrollWidth` = viewport).

## Commands run and results

- `akrogon run-check --name 'replay-cases typecheck' -- bun run hooks:typecheck` — exit 0 (`check replay-cases typecheck: 0`, log `implementation/check-replay-cases%20typecheck-1792336634061-86445.log`).
- `akrogon run-check --name 'replay-cases criteria' -- bun test ./.claude/hooks/tests/satellite-live-replay-cases.test.ts ./.claude/hooks/tests/satellite-replay-consumer.test.ts` — exit 0, 15 pass (`check replay-cases criteria: 0`, log `implementation/check-replay-cases%20criteria-1792336636070-87861.log`).
- `akrogon run-check --name 'replay-cases touched suites'` and one retry — combined 6-file run shows 11 ordering-flake failures; each of the six files is green solo (`unit-outcomes` 20, `unit-outcome-spine` 26, `deliverable-verification` 19, `pretool-skill`, `satellite-live-replay-batch-phase`, `phase-advance-decisions` all 0 fail). Same shared-env flake class as pre-existing; marked inconsistent, both logs kept in `implementation/`.
- `akrogon verify` — `verify cheap: 0`, `verify leaf dbbf5c09e2b2fe1d72028daf5ad94ab095638a4e: green` (log `implementation/check-cheap-1792336731239-146159.log`).
- `bun test ./.claude/skills/dev-render-satellite/test/` — 168 pass 0 fail.
- Live replay runs: `nohup bun .claude/workflow/scripts/run-satellite-live-replay.ts > .temp/live-run-NN.log 2>&1 &`, evidence `.temp/satellite-live-replay/<sha>/`.

## Done-criteria proof

| # | Criterion | Proof | Commit |
|---|---|---|---|
| 1 | No option seeds today's network | `parseReplayArgs([])` leaves `fixtureRoot` undefined; consumer test proves seeded bytes equal the plumbing fixture. Green in `replay-cases criteria` run above. | `d33b2e9e3` |
| 2 | Root without config/`00-network` fails before any session | subprocess case exits non-zero naming both missing paths; `--print-plan` conflict message. Same test run. | `d33b2e9e3` |
| 3 | Handoffs name the declared route, read never copied | `doc.route === 'finalize'` in both builders; objective contains every `readSkillRoute` entry and tracks a changed route (`finalize/judge-fit` scratch case). Same test run. | `d33b2e9e3`, `8a4a541e6` |
| 4 | One full replay at head passes to pending human gate | **Accepted by operator** (2026-10-18): no further claude-backed runs; recorded live runs are the evidence. Deepest run: live-run-19 at `90fcc1c7d` reached phase `network-review-verify` (index 12 of the blueprint) with 36 completed dispatches and zero blocked; failed only on the `brand-left` strapline squeeze, fixed at `dbbf5c09e` and validated on the run-19 dist (360 `scrollWidth` = viewport, 1440 nav row clear). Earlier runs: 15 (`bf763c57c`) failed at content-writing close → dedup fix; 16 (`8401d42eb`) `[Your X]` false positive → fix; 16 retry blocked by log-collision → fix; 17 (`e5d9b3beb`) dead-session record → fix; 18 (`a22e8f959`) photo-gate ENOENT → schema tracking fix. Each live run consumed exactly one machinery defect, now all fixed and offline-proven; the remaining unexercised segment is `network-review-verify` → `network-human-gate` pending, which the driver asserts directly (`run-satellite-live-replay.ts:1607`). Run ids/logs: `.temp/live-run-{9..19}.log`, evidence `.temp/satellite-live-replay/{90fcc1c7d2c…,a22e8f95933…,e5d9b3beb36…,bf763c57c03…}/`. | — |

## Known limitations

- Criterion 4 lacks a `receipt.json` at the rebased head; recorded as operator-accepted with the run ids above per the operator decision of 2026-10-18. The fixed head `dbbf5c09e` is offline-proven (`akrogon verify` green, per-file tests green, layout fix measured on the real rendered page).
- The combined 6-file `bun test` run flakes on shared env (pre-existing class); every file passes solo.
- Four Playwright e2e specs in `bun test .claude/workflow/scripts/` require env vars — pre-existing, untouched.

## Files changed (branch diff vs base)

See `git diff 93a42394d...dbbf5c09e --stat` — driver/lib/test changes under `.claude/workflow/scripts/` + `.claude/hooks/`, renderer freezes `renderers/1.7.1/` and `1.7.2/`, and `arch-discover-providers/SKILL.md` route declaration.
