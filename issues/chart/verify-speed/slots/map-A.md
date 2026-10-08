# Map A · verify-speed

## Measured facts
- `/tmp/dsc-framework-verify-4.log` (2026-10-08) per-script `Done in`: render-satellite 516 s, variant-review 502 s, cf-workers-deploy 330 s, audit-satellite-network 135 s, variant-parity 50 s, e2e:emdash-kit 45 s, offer-tracking 37 s, lens-connector 34 s; everything else under 26 s. Top 3 = ~1,350 s of ~2,000 s core. Only run-4 log still exists (run-3 and base logs are gone).
- `package.json` `framework:verify:core` = `bun run --sequential --no-exit-on-error` over 129 scripts. Wall time = sum.
- Installed Bun 1.4.2 `bun run --help` lists `--parallel` ("Run multiple scripts concurrently with Foreman-style output") with `--no-exit-on-error`. No concurrency cap flag is listed.
- Machine: 32 cores, 123 GB RAM, up to 12 agents at once.
- `framework:verify` wraps everything in `.claude/hooks/scripts/run-with-root-state-guard.ts` (snapshots `.spec/orchestrator/state.md`, runs child via `spawnSync`). Parallel children do not change that contract.
- Fixed ports in suites: 4377 (`dev-build-astro/test/emdash-kit/local-dev.test.ts`), 4334 (`lead-trigger/playwright.config.ts`), 4333 (`mpa-navigation/playwright.config.ts`), 4321 (several astro fixture configs), 8123 (formspark playwright), 8787 (`integrations/tests/runner.test.ts`), 3000/9999 in emdash unit tests. Within one sequential verify they never overlap. In parallel they can, and they already collide across concurrent verifies in different worktrees.
- Shared `.temp/` paths are used by at least 11 test/fixture runners (`admin-factory-update/test/root-meta.fixtures.ts`, `cast-*`, `test-audit-satellite-network`, `dev-render-satellite/test/variant-geometry.test.ts`, ...). Not yet audited for same-path writes between scripts.
- akrogon merge (`/home/ivan/Work/infra/akrogon/skills/merge-issue/SKILL.md` "attempt top"/"solo"): runs every `checks` then every `merge_checks` command. Merges already batch waiting leaves into one stack, so one verify covers a batch. A bounce (`check.fix`) or a `rerun` push line costs a full verify again.
- `issues/config.yaml` `checks`: parity, contracts, test (= parity && contracts), test_changed (= parity && contracts), selftest; `merge_checks.verify` = `framework:verify` which runs parity, selftest and contracts again in `:fast`. Duplicate cost is about selftest 163 s + ~25 s.
- `framework:verify:core` is also the consumer post-update verification (#190). Any runner change ships to consumers (WSL2, smaller machines).

## Forks
### K1 · Main lever for the 30-60 min
- a) Run `framework:verify:core` scripts concurrently with a capped pool. Wall ≈ longest script (~516 s) plus contention, so about 9-12 min. Invites later: a new suite that assumes it runs alone (fixed port, shared `.temp/` path, global state) goes flaky only under load. Removed by: a collision audit in the leaf, unique per-run scratch, ports taken from the OS (port 0) or per-run offsets, and a done-criterion that runs the full core twice concurrently green.
- b) Make the three slow suites faster in place (render-satellite site-nav e2e over 10 sites, variant-review one Chrome per case, cf-workers-deploy "join prep" ~60 s tests). Sequential total maybe ~15-18 min. Invites: the next slow suite brings it back, with no structural fix.
- c) a then b on the critical path. After a, wall time is set by render-satellite and variant-review, so b only pays for those two. About 5-6 min.
- d) Subset selection at merge (import-graph `test:changed`). Reopens verify-gate lock. `test:changed` selected everything in 59/60 commits, so it needs a real import graph first. Risk: missed coverage.
- Pick (A): c, staged as separate leaves. a first, because it is mechanical and gives the biggest win.

### K2 · Runner shape for a)
- a) `bun run --parallel --no-exit-on-error`. One flag, no code. No cap: 129 scripts at once, including several Chromes and Playwright servers, on a box already running 12 agents. Consumers on small machines get the same burst.
- b) A small repo script (`run-verify-core.ts`) that reads the script list, runs N at a time (N from a flag/env with a default such as `availableParallelism()/2`), buffers each script's output and prints it whole when it ends, prints a timing table, exits non-zero listing failures. More code, but bounded load, readable logs, and the timing table for K4.
- Pick (A): b. Needs an operator answer on the default cap.

### K3 · Duplicate runs at merge
- a) Operator step on main: `merge_checks.verify` calls a merge-only script that skips what `checks` already ran (parity, contracts, selftest). The leaf adds the script, the operator edits `issues/config.yaml` (leaves cannot touch `issues/`). Saves ~3 min per verify.
- b) akrogon change: dedupe identical commands across `checks`/`merge_checks`. Generic, but a second destination repo and a cross-repo lifecycle change.
- c) Leave it. ~3 min of 36.
- Pick (A): a, small and local. Also drop `checks.test`, which repeats parity+contracts (operator config).

### K4 · Stop the suite from regrowing (899 s → 2,178 s in 6 days with no budget)
- a) Print a per-script timing table on every verify (part of K2b). No gate.
- b) Fail red when a script exceeds a per-script budget. Flaky under load. Rejected unless the budget is generous.
- c) Nothing.
- Pick (A): a.

### K5 · Hang protection per script
- a) The runner kills a script after a generous per-script deadline (e.g. 20 min), fails red and names it. Overlaps the bun-stall chart, whose Q2 recommends no deadline for selftest.
- b) None. A hung script hangs the whole verify, as today.
- Pick (A): ask the operator. A red deadline is not a fallback, but it is extra code if the Bun pin works.

### K6 · Cap and cross-verify load
Several verifies can run at once (12 agents). The cap is per verify, so 3 concurrent verifies with N=16 means 48 processes plus Chromes. Options: fixed default, CPU-derived default, or env override `VERIFY_CONCURRENCY`. Pick (A): CPU-derived default plus env override.

## Practitioner questions
- What is the critical path after parallelising? render-satellite at ~516 s. Is site-nav e2e (~374 s) parallel inside?
- Which suites write shared files (`.temp/`, fixtures in place, `.spec`)? Each one is a flake source under concurrency.
- Does any suite read global state another suite writes (root-state sentinel, git config, `~/.cache`)?
- Is Chrome launch count bounded? variant-review launches one per case.
Outside sources: Bun docs `bun run --parallel` (installed CLI help, better-than-training, read 2026-10-08). No practitioner search run yet by A. B and C may supply.

## Pitfalls over lifetime
- A suite that is order-dependent passes sequentially and flakes in parallel → the leaf proves two full concurrent core runs green and fixes every collision it finds.
- Interleaved output hides failures → buffered per-script output.
- Consumers on small machines → CPU-derived cap.
- New fixed ports → removed by using port 0 / per-run ports in the suites the audit finds. An optional scan that refuses new fixed ports is a later choice.
- Merged parallel runner hides a hang → K5.

## Proposed split (destination framework)
1. `verify-core-parallel` (L1): runner script, `framework:verify:core` uses it, collision audit and fixes, timing table. Done when the full core passes twice back to back and once with two concurrent runs, with wall time printed.
2. `render-satellite-speed` (L2) and `variant-review-speed` (L3): speed up the two critical-path suites. Independent of L1 (different files), parallel leaves.
3. Operator step on main: `issues/config.yaml` merge_checks dedupe (needs a script from L1 if the merge-only script lives there; otherwise only config).
No akrogon leaf unless K3b is chosen.

## Questions for the operator
- K1 staging (a only, or a + critical-path leaves).
- K2 default cap.
- K3 config dedupe yes/no.
- K5 per-script deadline yes/no.
