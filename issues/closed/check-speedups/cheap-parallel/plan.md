# Plan: cheap-parallel

Leaf: `issues/open/check-speedups/cheap-parallel`
Worktree: `/home/ivan/.akrogon/worktrees/framework/cheap-parallel` (branch `cheap-parallel`)
Base: `AKROGON_BASE=f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc`

## Decisions

- **D1 — Flat `--parallel`, no ordering.** Shared-write trace over the 21 cheap members (below) finds no producer/consumer pair and no two members writing one path. `bun run --sequential --no-exit-on-error` in `framework:verify:cheap` becomes `bun run --parallel --no-exit-on-error`, member list and count untouched. This answers the design's `Open for the plan` question: the re-chart escape in the 2026-10-25 correction is not triggered.
- **D2 — The two existing sequential-prefix pins are the criterion tests.** `verify-aliases.test.ts` `'framework:verify:cheap runner'` expectation and `run-with-root-state-guard.test.ts` `framework cheap is the lone stage before core and runs its members in order` change deliberately to the parallel prefix (design "Standing design"). The guard test's name drops the order claim. No other test changes; no new test file.
- **D3 — Criteria 1–3 prove at the real command boundary.** Real `bun run framework:verify:cheap` invocations with `AKROGON_BASE` set, through `akrogon run-check`; criterion 2 adds a deliberate two-member break run once and reverted.
- **D4 — Criterion-2 break method.** Rewrite two cheap leaf-member bodies in the worktree `package.json` (`bun:verify-pin` → `exit 3`, `lint` → `exit 4`; both are cheap-only, reached nowhere else), run cheap and then the stage runner with cheap first, observe both member names and `verify-stage framework:verify:core not_run`, record outputs in `implementation/report.md`, `git checkout -- package.json`.
- **D5 — Criterion-4 guard proven by existing tests plus one deliberate break.** The reach-once tests in `verify-aliases.test.ts` stay; the break adds `lint` to `framework:verify:core`'s member list, runs `verify-aliases.test.ts` red on `no executable check alias is reached twice across cheap+core`, then reverts. Membership pins (`browser-owner.test.ts`, `promotion-map.test.ts`) and the stage-order pin (`run-with-root-state-guard.test.ts` `framework public wrapper` test) run unchanged.
- **D6 — Criterion 5 measured exactly per the design's measurement rule.** Two pinned worktrees (base at `AKROGON_BASE`, head), each installed with `bun install --frozen-lockfile --backend=copyfile`; alternate base/head runs, ≥3 per side, external wall timer around the whole command, `AKROGON_BASE` exported in both, pair-start quiet-host check for `framework:verify` or timed proofs (discard and retake on overlap), each run records wall, `/proc/loadavg`, `./node_modules/.bin/bun --version` and `bun --version` in `implementation/report.md`. Statistic: median(head)/median(base) ≤ 0.80. No timing script committed.
- **D7 — Serial-solo.** One implement unit (`package.json` flag) is the whole wave; A implements the plan itself, no workers.
- **D8 — No doc affected.** Grep for `verify:cheap`, `--sequential`, `--parallel` across `docs/`, `.claude/README.md`, `.claude/guides/`, `.claude/skills/`, `.claude/workflow/` finds only test/pin references already scoped; no agent or human doc names the cheap runner.

## Shared-write trace (answers `Open for the plan`)

| Member | Writes |
| --- | --- |
| `bun:verify-pin`, `hooks:typecheck`, `hooks:typecheck:state-fixtures`, `skills:typecheck`, `fingerprint:typecheck`, `lint`, `skills:scan`, `sections:scan`, `validators:verify-secret-env`, `validators:verify-secret-env-index`, `test:schema-version-bumps`, `test:backlink-canonical-pull-fixture` | None (read-only; `tsc` all `noEmit`; `verify-secret-env` mutates only its own `process.env` in-process) |
| `contracts:verify` | Appends findings to `tamdoma-blocks.jsonl` in the git common dir (`.claude/hooks/infrastructure/block-ledger.ts` `commonDir`), outside `git status`; sole writer |
| `test:sb-forms-declaration`, `test:sb-offer-forms`, `test:backlink-disavow-build`, `test:backlink-disavow-tail-build`, `test:backlink-toxicity-spam-kits`, `test:backlink-promotion-map`, `test:backlink-audit-spine` | `mkdtemp`/`TemporaryDirectory` scratch under system tmp only; `run-fixtures.ts` writes inside per-fixture scratch roots, `FIXTURE_ROOT` is read-only |
| `test:browser-owner` | `mkdtemp` lanes and per-test browser user-data dirs under `tmpdir()`; browsers launched per-test, no fixed port |

No member reads another member's output; no pair shares a write path; nothing binds a fixed port.

## Read-first paths

- `package.json` — `framework:verify:cheap` (line 177), `framework:verify:core` (178), `framework:verify` (182), member bodies.
- `.claude/hooks/tests/verify-aliases.test.ts` — `framework:verify:cheap runner` pin (line ~318) and the two reach-once tests; helper `manifestAt`/`AKROGON_BASE` at top.
- `.claude/hooks/tests/run-with-root-state-guard.test.ts` — cheap-runner pin (line ~86-88) and `framework public wrapper` stage-order pin (line ~56).
- `.claude/hooks/scripts/run-verify-stages.ts` — stage boundary; `verify-stage <name> not_run` and `exit_code=` output contract.
- `.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts` — cheap membership pin (line ~456).
- `.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts` — cheap membership pin (line ~67).
- `.claude/workflow/scripts/contracts-verify.ts` `appendFindingLines` + `.claude/hooks/infrastructure/block-ledger.ts` — sole non-tmp member write.
- `learnings/LESSONS.md` — 2026-09-13 `bun test <path>` needs `./` prefix (proof commands use `./`); 2026-10-08 determinism-test rewrites tracked file (precedent behind criterion 3's `git status` check).
- `issues/chart/check-speedups/forks/speedup-shape.md` — parallel-runner proof the design cites.
- `docs/reference-index.md` — grounding index, root-artifacts row.

## Needed interfaces

- `akrogon run-check --name <label> -- <cmd>` → `check <label>: <exit> <path>` on stderr; `akrogon log <path>` reads a cited log.
- `bun run` script-list flags `--parallel`/`--sequential` + `--no-exit-on-error`; member-prefixed output `<member> | ...` and `<member> | Exited with code <n>`.
- `git status --porcelain`, `git show <ref>:package.json`, `git checkout -- package.json`.
- `AKROGON_BASE` env consumed by `test:schema-version-bumps` and `verify-aliases.test.ts`.

## Checklist grouped into waves

Plan-time test commits (this pass, before product code):

- [x-pending-run] `.claude/hooks/tests/verify-aliases.test.ts` — `framework:verify:cheap runner` pin → `bun run --parallel --no-exit-on-error ` (D2, C1/C4)
- [x-pending-run] `.claude/hooks/tests/run-with-root-state-guard.test.ts` — same pin + rename test to `framework cheap is the lone stage before core` (D2, C4)

Wave 1 (serial-solo, D7):

| Unit | Owned paths | Shared test resource | Must land first |
| --- | --- | --- | --- |
| U1 `package.json` `framework:verify:cheap` runner flag `--sequential` → `--parallel`, member list untouched | `package.json` | none | plan-time test commit |

Docs: no agent or human doc affected (D8).

## Verification — done-criteria → observations

Every command runs with `AKROGON_BASE=f0fdc4bc0f9766cfefd5f7ac68d88be743300cfc` as the check harness sets it. All `bun test` paths carry the `./` prefix (lesson 2026-09-13).

### C1 — every member once, concurrently, exit 0 on green

- Observation: `bun run framework:verify:cheap` real invocation in the worktree; before: sequential run, members execute one at a time; after: all 21 members produce `<member> |`-prefixed output exactly once each with overlapping execution and exit 0. Product failure caught: flag left sequential, a member dropped/renamed, or a member failing under parallel.
- Command: `akrogon run-check --name cheap-parallel-green -- env AKROGON_BASE=<sha> bun run framework:verify:cheap`; inspect the cited log for each member name once.
- Size: seconds (≈15 s). Rerun trigger: member list, runner flag, or member bodies change; the check log is the recording replayed by review B.

### C2 — two broken members both named, exit non-zero, next stage not run

- Observation: deliberate break (D4) in the worktree; before: green; during break: cheap exits non-zero naming `bun:verify-pin` and `lint`; stage runner prints `verify-stage framework:verify:core not_run` and exits non-zero; after revert: green. Product failure caught: parallel runner masking a failure, or `run-verify-stages.ts` starting core after red cheap.
- Commands: `akrogon run-check --name cheap-two-break -- env AKROGON_BASE=<sha> bun run framework:verify:cheap` then `akrogon run-check --name stages-stop-after-cheap -- env AKROGON_BASE=<sha> bun .claude/hooks/scripts/run-verify-stages.ts -- bun run framework:verify:cheap -- bun run framework:verify:core`; record both `check` lines + log paths in `implementation/report.md` beside the break; `git checkout -- package.json` after.
- Size: minutes (two cheap-length runs). Rerun trigger: runner flag or `run-verify-stages.ts` changes.

### C3 — three consecutive runs identical, tree unchanged

- Observation: three consecutive `bun run framework:verify:cheap` runs; before each: `git status --porcelain` snapshot; after run 3: identical snapshot, identical exit code, identical pass/fail member set (output order may differ). Product failure caught: a member writing a shared/tracked path under parallel, or nondeterministic member results.
- Commands: `akrogon run-check --name cheap-repeat-1|2|3 -- env AKROGON_BASE=<sha> bun run framework:verify:cheap`; `git status --porcelain` before run 1 and after run 3 compared as text (coordination/quote output).
- Size: minutes (≈45 s total). Rerun trigger: member list or fixtures change.

### C4 — membership, stage order, reach-once

- Observation: tests run at the bun:test boundary; before: pins green on the unchanged parts; the deliberate core-list break (D5) turns `no executable check alias is reached twice across cheap+core` red. Product failure caught: `test:browser-owner` dropped from cheap, a second stage inserted before core, or a check alias/test file reached twice.
- Commands: `akrogon run-check --name cheap-membership-pins -- bun test ./.claude/skills/_shared/libraries/browser-owner/browser-owner.test.ts ./.claude/skills/test-audit-backlink-portfolio/test/promotion-map.test.ts`; `akrogon run-check --name cheap-alias-guards -- env AKROGON_BASE=<sha> bun test ./.claude/hooks/tests/verify-aliases.test.ts`; `akrogon run-check --name cheap-stage-pins -- bun test ./.claude/hooks/tests/run-with-root-state-guard.test.ts`.
- Size: seconds–minutes. Rerun trigger: package.json script edits; the three run-check logs replay for review.

### C5 — cost ≤ 0.80×

- Observation: external wall clock around the whole `bun run framework:verify:cheap` command; before: median base walls; after: median head walls on the same host/timer. Product failure caught: parallel overhead or contention erasing the measured −47%.
- Command: ad hoc alternating loop (D6), ≥3 runs/side; each `AKROGON_BASE=<sha> bun run framework:verify:cheap` timed externally, `cat /proc/loadavg` and both Bun versions recorded per run; pair retaken if a `framework:verify`/timed proof is active at pair start. Full `framework:verify` impact recorded, not gated.
- Size: minutes per run; unknown total (depends on discard retries). Rerun trigger: model/outside-stage rule does not apply (no model inputs); rerun on member-list change or when review questions the median from the recorded table.
- Restart boundary: each timed run; resume at the next base/head pair.

## Limitations / notes

- A member red for a cause outside this leaf on either tree makes C1/C3 unprovable on that side; per design, an unrelated base red is a recorded limitation, not proof.
- `.claude/hooks/infrastructure/block-ledger.ts` writes under the git common dir shared by all worktrees; it is append-only, sole-writer, and invisible to `git status` — safe under parallel and untouched by this leaf.
- `plan.synthesis` red evidence recorded below after the planned-pin runs.

## Plan-time test evidence

Both edited pins shown red against the still-sequential `package.json` (D2); all other tests in both files pass.

- `check plan-red-cheap-runner-pin-aliases: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/cheap-parallel/implementation/check-plan-red-cheap-runner-pin-aliases-1792957368340-175631.log` — 25 pass / 1 fail; red only in `verify-aliases > hooks:selftest is a direct framework:verify:core member reached exactly once` (the `framework:verify:cheap runner` `toStartWith` expectation). Proves the new parallel pin fails on the old sequential script; turns green after the D1 flag change.
- `check plan-red-cheap-runner-pin-guard: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/check-speedups/cheap-parallel/implementation/check-plan-red-cheap-runner-pin-guard-1792957372307-175828.log` — 38 pass / 1 fail; red only in `verify-script-graph > framework cheap is the lone stage before core and runs its members in parallel` (the `framework cheap script` `toStartWith` expectation). Same red→green story.

No new test file needed: criteria 1–4 proofs are real invocations and existing tests (D2–D5); criterion 5 is the ad hoc measured loop (D6).
