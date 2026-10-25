# Implementation report: fixture-flakes

Base: `448d255fe1a0069d19fccc562582b290376f595e` (origin/main at implement). Head: `b2d1699d46ad4e2d9430fcab66d9ac357cf6c79b`. One refresh ran: base `22bd7438b` → `448d255fe`, head `dc069bdfc` → `74043da38` (clean rebase, plan-time test commit).

## Changed files and reasons

| Commit | File | Why |
|---|---|---|
| 74043da38 | five owned test files | plan-time red guards T1–T5 (Test-Change trailers on commit) |
| afaf8d54f | `.claude/hooks/tests/phase-capture.test.ts` | D1: `makeConsumer` = mkdtemp + `git init -q` + `.claude` symlink; archive/tar/`bun install` gone |
| 7b3452355 | `.claude/hooks/tests/validate-phase-sequence.test.ts` | D2: `seedClaude()` skeleton — small real copies + symlinked named skills; called from `beforeAll`, `resetRepo`, done-log `beforeAll` |
| cfc9a1aee | `.claude/hooks/tests/capture-failure-mode.test.ts` | D3: `prepareRun` split into `prepareRoots` + spawn; witnesses exercise `cleanup()`/`finishEvidenceRun()` in-process via `mock.module('node:os')` homedir redirect; main case unchanged |
| 603795685 | `.claude/hooks/tests/check-shape-inline-trace.test.ts` | D4: shallow replay in a depth-1 clone of a ~73-file mini repo (checker closure + recorded `source_skill_tree`); timeout back to 30 000 |
| b2d1699d4 | `.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` | D5: one prepared evidence template + per-arm restore; `stage()` once per criterion-3 test |

No production code changed. No docs affected (test internals only; file headers updated in place).

## Plan-time red evidence (T1–T5)

| Guard | Red log | Evidence |
|---|---|---|
| T1 consumer ≤8 entries | `check-fixture-shape-1792865967339-1851780.log` | 30 entries incl. real `node_modules` |
| T2 .claude <25 MiB | `check-fixture-claude-bytes-1792865972064-1856005.log` | 105.7 MiB copied |
| T3 witnesses 0 spawns | `check-cleanup-no-driver-1792865979173-1859341.log` | 1 and 2 driver launches |
| T4 clone <200 files | `check-replay-shallow-files-1792865976281-1856004.log` | 36 619 files |
| T5 one stage | `check-stale-axis-single-template-1792866032644-1873510.log` | 5 stage() calls |

## Proof results (head `b2d1699d4`)

| Command | Result | Log |
|---|---|---|
| `bun test phase-capture.test.ts` | 4 pass / 0 fail, ~1.4 s (was ~82 s fixture build) | `check-u1-landed-1792866993702-2586063.log` |
| `bun test validate-phase-sequence.test.ts` | 24 pass / 0 fail, 3.68 s | `check-u2-landed-1792866999847-2595505.log` |
| `bun test capture-failure-mode.test.ts` | 3 pass / 0 fail, 33.98 s (was ~84 s) | `check-u3-landed-1792867035817-2616622.log` |
| `bun test check-shape-inline-trace.test.ts` | 9 pass / 0 fail, ~1 s (shallow test 128 ms, was ~5.6 s) | `check-u4-landed-1792867261776-3088119.log` |
| `bun test dilutor-fit.test.ts` | 8 pass / 0 fail; criterion-3 253 ms (was 5.3 s flake) | `check-u5-landed-1792867273528-3099521.log` |
| same three-file crit-1 run on landed head | 31 pass / 0 fail, 38.09 s | `check-crit1-files-1792867324919-3202908.log` |
| crit2 + crit3 on landed head | green | `check-crit2-shallow-1792867328392-3286017.log`, `check-crit3-stale-1792867333134-3288429.log` |
| `akrogon verify` (leaf) | green — `cheap` exit 0 | `check-cheap-1792867386932-3300917.log` |

## Deliberate breaks (planted, reverted, never committed — criterion 5)

- D1: worker planted `bun install` + `package.json`/`bun.lock` symlinks in makeConsumer → guard red `consumer must not hold an installed node_modules`; reverted.
- D2: worker planted `cpSync` of full `.claude/skills` → guard red `93.4 MiB`; reverted.
- D3: worker planted `drainPending` no-op → both witnesses red `cfm-* roots left under TMPDIR: cfm-OVBWqP, cfm-PXihP7`; reverted.
- D4: worker committed a one-byte SKILL.md mutation inside the replay clone → `{"pass":false,"failure":"revision-mismatch"}`; reverted (clone scratch removed).
- D5: worker planted `binding.citations_sha256 = '0'×64` in the template's seeded eligibility → criterion-3 red naming `citations differs`; reverted.

Review-B required reviewable red output for the replay path and the stale-axis check on the current head; both were re-planted, captured through run-check, and reverted (never committed):

| Break | Exact command | Red output | Reverted-green log |
|---|---|---|---|
| Replay path: `git archive` arg in `check-shape-inline-trace.test.ts` repointed to `c0617fd29~1:.claude/skills/design-create-components` so the clone's recorded tree ≠ receipt tree | `bun test ./.claude/hooks/tests/check-shape-inline-trace.test.ts` | 1 fail at `expect(replay.exitCode).toBe(0)`; checker emits `{"pass":false,"failure":"revision-mismatch"}` (verified on a hand-built clone of the same recipe) | `check-fix-plant-replay3-…-268175.log` (red), `check-fix-plant-replay-green-…-350892.log` (9 pass) |
| Stale-axis check: `staleAxis()` in `scripts/dilutor-contract.ts` forced `return null` | `bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts` | 1 fail: `tampered config_sha256 should halt naming config, got: plan completed` | `check-fix-plant-stale-…-366052.log` (red), `check-fix-plant-stale-green-…-383061.log` (8 pass) |

## Criterion 4 — unnamed flips classified per log

Source: `issues/verify-runs.jsonl`, paired per `akrogon` `src/flaky.ts` semantics — a flip is a completed run's failed command followed by a green run of the same command on the same `tree`; each `(fail)` name in the red log (or `(no test name)` when the log reads clean / `(log gone)` when unreadable) is one instance. Full re-derivation run and all 16 lines: `check-fix-flips-derive2-1792868200767-125405.log`. Every cited red log was read back through `akrogon log`.

Reader-state caveat: the classification of a red run changes as pack/archives move — plan-time showed `cheap (log gone) ×11`; those logs are readable today and resolve to named tests, leaving 16 unnamed-kind instances.

| # | Green end | Kind | Red run / leaf | Failing script | Cause | Disposition |
|---|---|---|---|---|---|---|
| 1 | 2026-10-14T19:50 | (unnamed) | 16bc27c7 selftest-reruns | `test:emdash-kit` (rest-b lane) | beforeEach/afterEach hook timeout 6 160 ms under parallel verify | not owned: per-test hook flake — lanes-and-guard reader |
| 2 | 2026-10-15T21:30 | (unnamed) | a14d2b7d botpoison-csp-origins | `test:emdash-kit` | hook timeout 15 973 ms | not owned |
| 3 | 2026-10-18T02:34 | (no test name) | b7847b98 noindex-dist-root | `test:remote-image` (rest-b lane) | `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443; GET /` — replay-proxy recorded requests leaking live | not owned: dev-build-astro proxy/replay; non-bun runner emits no `(fail)` name |
| 4 | 2026-10-18T07:38 | (no test name) | 6f83cdfd inventory-projection | `test:remote-image` | identical `CONNECT cdn.shopify.com` leak | not owned |
| 5 | 2026-10-18T12:04 | (no test name) | 0a6ef791 media-range | `test:remote-image` | identical | not owned |
| 6 | 2026-10-19T17:50 | (unnamed) | 63652da1 cache-proof | `test:emdash-kit` (rest-c lane) | hook timeout 13 966 ms | not owned |
| 7 | 2026-10-21T11:12 | (no test name) | a4b4e3b3 satellite-viewport-fit | `phase-capture.test.ts` | describe-scope throw: `bun install` `invalid distance code` on `ffmpeg-static` download inside the scratch consumer — the archive+install fixture this leaf deletes | **fixed here** (D1 removes archive/install entirely) |
| 8 | 2026-10-21T13:03 | (unnamed) | 741bcf3d hsts-baseline | `test:meta-content-coverage` | hook timeout 5 380 ms | not owned |
| 9 | 2026-10-21T14:09 | (unnamed) | b6013f03 identity-topic-rewrite | `test:meta-content-coverage` | hook timeout 5 351 ms | not owned |
| 10 | 2026-10-21T21:58 | (no test name) | 0e1cfe06 ranked-list-rule | `test:remote-image` | `CONNECT cdn.shopify.com` leak | not owned |
| 11 | 2026-10-21T23:14 | (no test name) | b485839d phone-chrome-fit | `test:remote-image` | `[FAIL] no network attempts during build: CONNECT cdn.shopify.com:443` (B's review corrected the earlier "log gone": the packed log is readable via `akrogon log`) | not owned: replay-proxy/network leak, same signature as 3–5, 10 |
| 12 | 2026-10-22T19:34 | (unnamed) | d988cd6b audit-route-steps | `test:meta-content-coverage` | hook timeout 5 941 ms | not owned |
| 13 | 2026-10-22T20:05 | (unnamed) | 41861ef0 review-prep-log | `test:meta-content-coverage` | hook timeout 7 982 ms | not owned |
| 14 | 2026-10-23T09:12 | (unnamed) | f2c528eb satellite-photo-keep-guard | `satellite-live-replay-cases.test.ts` (bare `(unnamed)` 43 131 ms) + `phase-capture captureStage > (unnamed)` 60 080 ms; same run also red-named `a failing second prepareRun` 134 184 ms, `capture-verify --case record` 34 849 ms, `recorded skill source replays` 31 159 ms | load-driven timeouts across every heavy fixture this leaf owns; the named five are the paired red for those names, the `(unnamed)` line is satellite-live | owned mechanisms **fixed here** (D1–D5); the `(unnamed)` satellite-live hook itself is not owned — lanes-and-guard reader |
| 15 | 2026-10-24T13:53 | (unnamed) | 00c67b00 update-cycle-seed | `slot-render.test.ts`, `review-phase-placement.test.ts` | two bare hook timeouts ~54 s each under load | not owned |
| 16 | 2026-10-24T17:10 | (unnamed) | c0ccde65 audit-ledger-seed → green fb57bc46 | `validate-phase-sequence.test.ts`, `satellite-live-replay-cases.test.ts` (+ `phase-capture captureStage > (unnamed)` 111 302 ms in the same run) | `validate-phase-sequence` beforeAll hook 37 972 ms — the 105 MiB `.claude` cpSync this leaf replaced (D2); `satellite-live-replay-cases` hook 64 597 ms | validate-phase-sequence **fixed here** (D2); satellite-live-replay-cases not owned — lanes-and-guard reader |

Owner column summary: this leaf's owned fixtures account for rows 7, 14, 16 — every hooks:selftest `(unnamed)`/timeout instance on the two newest trees — plus the phase-capture named hook inside 14's and 16's runs; 5 are `test:remote-image` live-network leaks (3–5, 10, 11) needing a replay-proxy owner; the remainder are hook timeouts in files this leaf does not touch, load flakes read under the lanes-and-guard fork's standing reader. No instance remained genuinely cause-free once its log was read — the earlier "log gone" classification of row 11 was wrong.

Named flakes outside this leaf's owned files (effort-runner, handoff-schema-subroutine ×15, freeze-output, ingest-completeness, assemble-parity, body-binding) appeared in the same red runs — the same load events — and are dispositions of their own leaves. None is unnamed.

## Walls (criterion 1 tail)

- Before, this host: `hooks:selftest` **165.03 s** inside clean verify `check-verify-1792859803083-2861540.log` (387 s total, run `0c89655e`, sha `19386059e`, leaf audit-ledger-seed, merge scope, 2026-10-24T16:15–16:36Z; per-run load not recorded — measured inside a full parallel `framework:verify`). Named lines from that log: `failing second prepareRun` 82 000 ms, `failed new-entries` 51 011 ms, main capture case 31 729 ms.
- After, this head: `bun run hooks:selftest` = **61.25 s real / 60.85 s bun wall**, 4579 pass 0 fail across 301 files, revision `b2d1699d4`, run through run-check in a dedicated worktree of this head, host loadavg at start `27.56 39.65 40.78` — `check-fix-hooks-afterwall2-1792868765272-623555.log`. (−104 s vs baseline under a higher-read load.) Per-file: capture-failure-mode 33.98 s, phase-capture ~1.4 s, shallow replay 128 ms, criterion-3 253 ms.
- The aggregate `framework:verify` after-wall is still read off this leaf's merge-verify run (D7).

## Worker deviations recorded

- U2 copied `workspaces/{global,website}` wholly (20 K + 336 K, D2's sanctioned simpler option); `write-content` seeded with a real SKILL.md (resetRepo writes it); `skill-dependencies.yaml` intentionally not copied (unused).
- U3: `os.homedir()` is spawn-pinned under Bun, so the HOME redirect is `mock.module('node:os')` scoped to this file's graph (verified: `capture-shared` is the only homedir caller). One pre-mock run rewrote real `~/.claude.json` content-identically (564 keys intact, no deletions).
- U4: recorded `source_skill_tree` asserted equal to `HEAD:`-resolved tree before archiving (loud fail on drift rather than silent replay).

## Known limitations / unverified criteria

- The aggregate `framework:verify` after-wall is delegated to this leaf's merge-verify run as planned (D7); the `hooks:selftest` after-wall is now recorded above.
- Criterion 4 rows 3–5, 10–11 (remote-image network leak) and rows 1, 2, 6, 8, 9, 12, 13, 15 (hook timeouts in unowned files) are classified but not fixed here — out of the leaf's owned files.
