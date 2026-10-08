# Fork notes · verify-speed · Q1 reshaped · slot C

Blind notes, 2026-10-08. Read-only. Numbers below are from the repo at HEAD 148482e13, `issues/log.jsonl`, and merge evidence under `issues/`.

## 1. Pick, reason, cost

Pick: keep Q1 1a (lanes) as the hand-off now, and add one structural leaf that changes the system rather than the parameter: make merge batching actually hold, by taking the hook integrity manifest out of the rebase-conflict path. Add an admission rule for `framework:verify:core` (size and time declared, no test file in two scripts) so the stock stops growing without an outflow. Do not split the repo into independently verified parts now.

Reason, in stock-and-flow terms:
- The queue is the stock that hurts. Inflow is leaves reaching `merge` (301 merges since 09-11; 25 on 10-05 alone; 68 merge→check.fix bounces, 21 of them on 10-05). Outflow is one merge turn per repo, each paying verify minutes × verifies per leaf.
- Verify minutes is a parameter (Meadows' weakest point). Lanes cut it about 4x and are worth doing because the queue is stuck today. They do not change the structure.
- Verifies per leaf is structure. akrogon batches since 10-06 (`src/batch.ts`), but 6 of 14 merge-phase leaves are `solo: true` because `checksums.json` conflicts on rebase. That manifest hashes 272 hook files, 166 of them test files (`checksums.json` keys; `generate-checksums.ts:11`). Every hook test edit rewrites it, so any two leaves touching hooks conflict and the batch dissolves. With batching holding, 7 queued leaves are 1-2 verifies. No change inside verify can match that.
- The suite is a stock with an inflow and no outflow: 72 segments on 10-02 (gate-composition), 129 core scripts today; 21 `package.json` commits since 10-01. Without an admission and retirement rule the lanes fill back up.

Cost: the structural leaf touches akrogon's stack build or the framework's manifest scope, and needs a decision on what integrity hashing of test files is for. The admission rule is one alias-test assertion plus a line in the plan template. Lanes cost what the fork already lists.

## 2. Rejected options, with reason

- R1 · Split the framework into independently verified parts with a real dependency graph (per-skill ownership, Bun workspaces, `--filter`). Rejected now. Coupling is measured, not assumed: of the last 60 commits under `.claude`, only 10 touch skill folders alone; the rest touch `hooks/tests` (22), `checksums.json` (15), `workflow/scripts` (10). `dev-cf-workers-deploy` is imported 137 times from other skills' code, `dev-build-astro` 34 times. 30 of 97 skills import `_shared/libraries` (`humanizer-contract` 71 references, `secret-env` 37, `repo-paths` 30). 46 skill files import from `.claude/hooks/`. There is one `package.json`, one lockfile, five tsconfigs by concern, not by area. A selector over this graph is Hammant's worst case (shared code changes often), which `test:changed`'s 59/60 already demonstrates at folder granularity. Meadows: "the only way to fix a system that is laid out wrong is to rebuild it", and that is a months-scale rebuild, not this chart.
- R2 · Test size tiers where large tests run only when their area changes. Rejected under gate-composition 2c, and it buys nothing extra under lanes: the four large suites are exactly the four heavy lanes, so "large tier every merge, in parallel" is 1a by another name. Running them less often reopens 2c and needs the dependency graph R1 lacks.
- R3 · Prune by "never failed at merge". Rejected as a rule. 14 of 129 core scripts have ever printed `Exited with code` in merge evidence, and the big cluster (25-28 files each for render-satellite, audit-satellite-network, renderer-expectations, renderer-colour, satellite-content, emdash-kit) is one incident, 10-04 to 10-06, `Cannot find package 'markdown-it'` and `Cannot find module 'astro/cache/memory'`: dependency drift, not leaf defects. Absence of merge red says the leaf found it earlier or nothing broke; it does not say the test is low signal. Pruning needs a content rule (below), not a history rule.
- R4 · Nightly or post-submit run for the large tier (Google's model). Rejected: reporting-main-run 2a, and the condition that makes it work at Google (a postsubmit owner who rolls back within the hour) does not exist here; the operator is one person and the agents do not watch main.
- R5 · Flat `--parallel`, custom runner: already rejected in the fork.

## 3. Do we need this many tests

Measured:
- Shape of core: 26 `--self-test` scripts, 45 fixture runners, 29 `bun test` folders or files, 29 other (typecheck legs, node runners). By Google sizes, about 109 scripts are small or medium (under 10 s, single process or localhost), about 20 are over 10 s, and 4 are large (browser, multi-process, 76% of time). The pyramid is right in count and inverted in minutes.
- Duplicate invocations: 4 test files run under two scripts (`prepare-briefs-live-plan.test.ts` in `test:content-prep-live-plan` and `test:satellite-content`; the three `satellite-ledger-*.test.ts` in their own scripts and in `test:satellite-network`), about 28 s. Of 155 test files reached by `bun test`, no other file is double-run.
- `test:renderer-expectations` runs `record-expectations.ts` three times (base, old-pin, removed-module) while `test:render-satellite` also runs `record-expectations.test.ts`. Overlap not proven, flagged as Q-C3.
- The large suites re-prove unit facts inside e2e: site-nav e2e (368 s) renders 10 sites and captures each with its own Chrome to assert geometry and nav facts that `render-page.test.ts` and `variant-geometry.test.ts` also assert on fixtures. Fowler: broad-stack tests should be few and prove only what narrower tests cannot.

Pruning rule I would hand to a leaf, as content rules with checks:
- P-R1 · No test file in two core scripts (alias-test assertion over expanded `bun test` paths; removes the 4 duplicates and future ones).
- P-R2 · Every new core script declares its size (small, medium, large) and its measured time in the leaf plan; a large script needs the plan to name the cross-process fact it alone proves. Not a clock gate: the run never skips, the admission does.
- P-R3 · A large test asserts only cross-process facts; any assertion that holds against a fixture moves to a small test in the same leaf. Applied once to the four large suites as a review, not a rewrite.
- P-R4 · Dependency presence is a setup step, not a test outcome: the markdown-it and astro drift was found 25 times by six suites. akrogon `setup` exists for this (implement-issue SKILL.md:27).

## 4. Practitioners

- Google, "Testing Overview" (Bender) and "Continuous Integration" (Tannenbaum), SWE at Google, abseil.io ch11 and ch23, read 2026-10-08. Sizes: small single-process no I/O, medium localhost, large multi-machine; mix 80/15/5; presubmit "only fast, reliable", postsubmit TAP over a real-time dependency graph with culprit finding by splitting the batch. Flips here: no build graph, no postsubmit owner. What carries: the size vocabulary and the 95% figure (changes that pass fast presubmit pass the rest), which says the small tier in-leaf is the real gate and merge verify is the safety net.
- Uber SubmitQueue, Ananthanarayanan et al., EuroSys 2019, via blog.acolyer.org 2019-04-18, read 2026-10-08. Serial queue at 30 min per change is the stated problem ("turnaround of the last enqueued change will be over 20 days" at 1,000/day). Two changes conflict "if they both affect a common set of build targets"; independent ones build concurrently; results within 1.2x of an oracle. Flips here: no target graph. What carries: the problem is the queue, not the test; the fix is conflict analysis so independent changes share or skip a run. akrogon's batch is that mechanism; `checksums.json` is the false conflict.
- Rust rollups, forge.rust-lang.org/release/rollups.html, read 2026-10-08. CI is ~3.5 h per run and accepted because small PRs are batched (`rollup=always` for docs, `never` for perf or platform changes); a failed rollup is bisected and recreated without the culprit; bors keeps not-rocket-science. Flips here: nothing; this is our shape. What carries: eligibility labels. Leaves touching only `.claude/skills/<x>/` are rollup-always; leaves touching hooks are rollup-maybe once the manifest stops conflicting.
- Fowler, Test Pyramid 2012 and Continuous Integration 2024, read 2026-10-08. Few broad-stack tests, ten-minute build, parallel fleets when tests are independent. Agrees with Google on shape, disagrees with Rust on accepting hours per run.
- Meadows, "Leverage Points", donellameadows.org, read 2026-10-08. Parameters weakest ("arranging the deck chairs"), then buffers, then "structure of material stocks and flows", then delays, then rules, then goals. Lanes are a parameter; batching that holds is flow structure; the admission rule is a rule; "prove the landed commit" is the goal and stays.

Synthesis: everyone who ran this at scale kept the full run on the integrated candidate and bought throughput by making one run serve many changes, either by a graph that proves independence (Google, Uber) or by batching with bisection (Rust). This repo has no graph and will not get one soon, so the Rust shape applies: batch, run everything once per batch, bisect on red. The batching exists and is defeated by one generated file. That is the leverage point. Lanes make each run short; batching makes runs rare; the admission rule keeps runs short.

## 5. Pitfalls and what removes each

- Lanes land, the queue still clears one leaf per verify because batches keep dissolving. Removed by the manifest leaf (Q-C1) landing beside lanes, or by regenerating the manifest inside `buildStack` after each rebase.
- The manifest stops hashing tests and a test file edit no longer trips integrity. Removed by stating what the manifest protects (runtime hook code against tampering) and keeping tests under `hooks:selftest` only.
- A batch of 5 goes red and nobody knows which leaf. Removed by akrogon's existing dissolve-to-solo, which is bisection by halves of one; a two-way split would be cheaper but is a later akrogon change.
- The admission rule is read as a time gate. Removed by wording: the run never skips a script; only adding a script needs the declaration.
- Dependency drift keeps surfacing as six suite failures. Removed by P-R4 in akrogon `setup` or one `bun install --frozen-lockfile` check as the first lane step.
- The large suites keep growing inside their fixed lanes. Removed by P-R3 applied at review for any leaf that raises a large suite's time.

## 6. Questions the fork does not ask

- Q-C1 · Why does `checksums.json` hash 166 test files? If the manifest's job is runtime integrity, the test entries can go and most hook-touching batches stop conflicting. Who owns that decision, framework or bun-spawnsync-stall's neighbour chart on batching?
- Q-C2 · Should leaf plans be required to run their area's large suite in-leaf (not just `test_changed`), so merge red becomes rare and the merge run is a confirmation, matching Google's 95% presubmit figure?
- Q-C3 · Is `test:renderer-expectations` (three recorder scenarios) proving anything `record-expectations.test.ts` inside `test:render-satellite` does not?
- Q-C4 · Does the operator want a retirement rule (a test leaves core when its fact is proved by a smaller test), or only an admission rule?
- Q-C5 · Should dependency presence be an akrogon `setup` command for this repo, so a missing package fails in two seconds instead of six suites?
