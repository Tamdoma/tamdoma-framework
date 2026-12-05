# Signposts consultation — Slot C (`framework-lean`)

## 1. Signposts questions

### Q1. When "better, faster, cheaper" pull against each other, which comes first?
Making client runs faster and cheaper (fewer hops, smaller prompts, leaner hooks) touches live workflows and takes careful behavior tests; cleaning up dead files and slow repo checks is safer and quicker, but barely changes what clients feel.
- **1a (Recommended):** **Client-run simplicity, speed, and token cost first** (cut redundant phases, subagent hops, bloated prompts/context injection, and unnecessary friction in active workflows), **then maintainer and verify speed** (duplicate scripts, dead code, oversized test fixtures), **never trading away working outcomes or safety checks.**
- **1b:** **Safest cleanup and verify speed first** (delete unreferenced files, merge duplicate scripts/tests, shrink fixture weight), leaving active blueprint phases, subagent hops, and skill prompts alone for now.
- **1c:** **Reliability and walk-friction cuts first** (remove brittle checks, split-owner duplicates, and flaky tests that stall runs), accepting higher token use or slower verify when it keeps runs stable.
- **Steers:** How every territory-map candidate is ranked, whether live agent workflows or repo/test weight lead the first charts, and how speed-vs-safety ties break.

### Q2. How deep may cuts go into the core machinery?
Earlier charts treated the hook engine, 10-page context injector, handoff state machine, and blueprint phase graphs as fixed walls (`satellite-network-simplify`), while your newer notes ask to remove overgrown machinery because newer models do not need it.
- **2a (Recommended):** **Allow structural simplification everywhere except core safety boundaries.** Phases may merge, unnecessary subagent/skill hops may fold into one loop, and redundant hooks, scripts, or context-injection layers may collapse into simpler parts — provided every working user-facing behavior and every protection boundary stays intact.
- **2b:** **Keep the core orchestration machinery as-is** (current hook lifecycle, 10-page context injector, handoff/phase state machine, and blueprint phase lists); cut only dead files, duplicate helpers, verbose prose, and unused checks around it.
- **2c:** **Two-stage gate:** land pure deletions and duplicate merges first, then pause for a go/no-go check before changing hooks, phase graphs, or subagent boundaries.
- **Steers:** Whether the map and split can simplify `.claude/hooks`, `inject-context.ts`, blueprint phase counts, and subagent splits, or must work around them.

### Q3. How should blocking hooks, gates, and checks be retired?
Today's standing rule (`agent-latitude/forks/check-retirement.md`, 2026-10-16) requires your explicit yes/no by name for every single change to what blocks. In `framework-check-review`, that took 7 operator turns for 7 checks while dozens of gate scripts and hooks were never reached.
- **3a (Recommended):** **Protection checks stay untouchable** (identity, target, approval, secrets, client-original write guards, destructive/public effects). **Charts may delete redundant, duplicate, or form-only blocking checks when a surviving deterministic check still catches the real failure** (named per cut), pausing for your yes/no **only** when removing a check leaves a defect uncovered or hands enforcement from code to model judgment.
- **3b:** **Keep the strict 2026-10-16 rule:** every removal or narrowing of any blocking hook, gate, or check requires your explicit approval by name.
- **3c:** **Aggressive narrowing:** keep only protection checks plus final build/output checks; drop or demote intermediate process and form blocks across the board, bundled into one approval per chart.
- **Steers:** Whether hook and gate pruning across 34+ block-capable hook files and 33+ gate scripts can scale, and where deterministic checks end and model judgment begins.

### Q4. What micro-level proof is enough to show a cut kept working behavior?
Pure code deletions are cheap to prove with unit tests, but shrinking skill prompts, folding subagents, or merging phases changes how models behave — and replays of old recordings stay green even when live runs break.
- **4a (Recommended):** **Tiered proof ladder matched to the risk of each cut:**
  1. *Dead files, docs, or pure deterministic refactors:* caller check + unit/fixture tests + `framework:verify` (free).
  2. *Hooks, context injection, or phase plumbing:* contract/replay suite + one thin end-to-end smoke run per affected blueprint.
  3. *Model-facing cuts (shorter prompts/skills, merged phases, folded subagents, retired checks that steer models):* paired before/after real model runs (2–3 trials on golden cases under the standing harness grant) comparing pass rate, wall time, and token cost — no cut lands if quality drops.
- **4b:** **Free deterministic proofs only:** rely on existing tests, contract checks, and recorded replays; skip or park any cut that would need live before/after model trials.
- **4c:** **Live multi-trial model proofs on every touched skill and blueprint:** run full before/after model trials for every part changed, accepting much longer run times and heavy quota use.
- **Steers:** Every per-part test plan, whether prompt/phase/subagent cuts can ship safely, merge speed, and model-trial quota spend.

### Q5. What happens to old consumer compatibility, frozen renderer versions, and inactive workspaces or blueprints?
The repo carries 7 workspaces (`apps` has no blueprints; `global` has only templates/fixtures), 15 blueprint files, 105 skill folders, legacy anonymizer/migration code, and **26 frozen satellite renderer versions (`1.0.0`–`1.17.3`, 51 MB / 1.18M lines)** all re-tested on every verify run.
- **5a (Recommended):** **Keep active consumers and in-flight walks working, and prune unused historical weight once checked.** Fix forward on next run (no retrofit migrations), keep every renderer version still pinned by an active or in-flight consumer network, retire unpinned historical versions after inventorying active consumers, and delete legacy paths with zero live callers.
- **5b:** **Full backwards compatibility everywhere:** keep all 7 workspaces, all blueprints, all 26 frozen renderer versions, and all legacy migration/anonymizer paths working; cut only internal duplication inside them.
- **5c:** **Trim the active portfolio first:** you name up front which workspaces, blueprints, or old renderer versions are retired so whole dead subtrees can be deleted cleanly instead of carried and tested.
- **Steers:** Whether the largest static weight in the repo (51 MB frozen renderers, legacy anonymizer/migration paths, and dormant workspaces/skills) can be cut or stays frozen.

### Q6. May this effort also slim down the test suite, fixtures, and `framework:verify` itself?
`package.json` holds **235 scripts (188 `test:*`)** across `framework:verify:cheap` and four `rest-*` lanes, `.claude/hooks/tests/fixtures` holds **257 MB** of committed recordings, `.claude/workflow/scripts/` holds ~20 one-off `run-*-proof.ts` / `check-*-proof.ts` scripts, and `verify-speed` (2026-10-08) locked full verify at merge.
- **6a (Recommended):** **Prune test bloat while keeping full behavioral coverage at merge:** delete dead one-off leaf proof scripts and verbatim doc-wording pins, merge fragmented micro-scripts into clean `bun test` suites, shrink oversized recorded fixtures to minimal repros that keep every assertion, and keep full `framework:verify` running at merge.
- **6b:** **Keep all existing tests and fixtures unless their feature is deleted:** speed up verify only via parallelism, without shrinking fixtures or consolidating test scripts.
- **6c:** **Also reopen `verify-speed` on merge scope:** split `framework:verify` into a fast mandatory merge suite plus a scheduled/pre-release heavy suite (browser E2E, full renderer sweeps) to cut per-leaf merge waits.
- **Steers:** Whether the 257 MB fixture tree, 235 package scripts, and ~20 workflow proof scripts are fair game, and whether full verify stays on every merge.

### Q7. How should the work be split, ordered, and coordinated with in-flight work?
Cutting across every layer at once risks merge collisions, broken baselines, and conflicts with the 3 open `walk-exits` leaves currently in `plan.synthesis` (`INTAKE.md`).
- **7a (Recommended):** **Split by framework layer, starting with a measured baseline and lowest-risk cuts first:**
  1. *Baseline scorecard + dead-wood sweep* (record current verify time, repo weight, and 1–2 blueprint cost baselines; delete provably dead scripts, proofs, and unused files),
  2. *Test, fixture, and verify cleanup* (so every later cut verifies faster and cleaner),
  3. *Core plumbing* (hooks, enforcement rules, context injection, workflow orchestrator/scripts),
  4. *Shared layer* (`_shared` libraries, scripts, subroutines, principles, schemas),
  5. *Workspaces, blueprints, and skills* (one chart per active workspace group).
  Keep the 20 mirrored seeds out (per intake), fold in `akrogon flaky` entries only when a chart owns that test, and sequence overlapping files after the 3 open `walk-exits` leaves land.
- **7b:** **Vertical slice by busiest workspace first:** slim one end-to-end workspace (`seo/satellite-network`, then `website`, then the rest) including its hooks/skills/tests to prove real end-to-end wins early, then clean shared core last.
- **7c:** **Map everything, chart only the top 3–5 Pareto wins:** measure the whole repo, hand off only the highest-leverage cuts by time/token/complexity reduction, and record the long tail without charting it.
- **Steers:** Chart count, split boundaries, landing order, whether a baseline benchmark comes first, and collision handling with `walk-exits` and `akrogon flaky`.

---

## 2. Missed angles

1. **No before/after baseline means "better, faster, cheaper" cannot be proved.**
   `issues/chart/framework-lean/INTAKE.md` (`Agent findings`) notes "100% better" is unmeasurable. `issues/chart/framework-check-review/CHART.md` (`Destination`) already exposed this: phase-gate refusals are unmeasured, merge-red causes live in `akrogon`, and slot B held a standing dissent (*"promise no win from removing unreached code"*). Without capturing a baseline before cutting (verify wall time, hook latency, disk/line counts, and token/time numbers on 1–2 representative blueprints), cuts can delete harmless files while missing actual runtime cost drivers.

2. **Micro-level unit tests stay green while real end-to-end pipelines fail serially.**
   - `learnings/LESSONS.md` (`history/2026-09-29-last-leaf-integration-serial-defects.md`): `satellite-network-simplify`'s ~10 leaves all passed hand-written unit fixtures, then the first real end-to-end replay found 17 defects serially.
   - `learnings/LESSONS.md` (`history/2026-11-20-capture-inputs-stranded-by-stamped-page-plan.md`): replays of committed recordings stayed green even after `main` broke live prep inputs.
   - `learnings/LESSONS.md` (`history/2026-10-08-declared-surfaces-recorded-light-coverage.md`): recorded E2E only proves the recorded branch (e.g., light theme), leaving unrecorded branches blind.
   - `learnings/LESSONS.md` (`history/2026-11-12-changed-halt-message-sibling-test.md`): `framework:verify:cheap` skips skill test directories, hiding broken sibling tests until merge.
   *Implication:* Per-part test plans cannot stop at local unit assertions; plumbing and model-facing cuts need an early thin-pipeline check and fresh live verification.

3. **Silent contract breaks hidden behind deletions and deduplication.**
   Past failures in `learnings/LESSONS.md` show five recurring cut-down traps:
   - *Routed subroutine manifest replacement* (`history/2026-09-12-routed-subroutine-manifest-replacement.md`): `resolveEffectiveInputManifest` replaces a skill's manifest with a routed subroutine's `inputs:`; folding subroutines can silently drop input enforcement.
   - *Dead `variants[].when` branches* (`history/2026-09-14-variant-when-dead-after-field-removal.md`): removing a handoff field silently kills `variants[].when` conditions instead of failing loudly.
   - *Producer/consumer write-condition mismatch and illegal veto recovery* (`history/2026-09-27-conditional-record-deadlock.md`, `history/2026-10-29-veto-recovery-illegal-after-advance.md`): narrowing when a producer writes an artifact without narrowing every downstream reader deadlocks walks permanently.
   - *Raw JSON config reads skipping nested schema defaults* (`history/2026-11-19-raw-config-read-skips-nested-schema-default.md`): simplifying configs or dropping fields breaks readers that never run Ajv `useDefaults`.
   - *False equivalence when merging "duplicate" validators* (`history/2026-10-26-shared-detector-input-preparation.md`, `history/2026-11-12-shared-schema-validator-options.md`): two consumers sharing a schema or detector still diverge when input normalization or Ajv format options differ.

4. **Multi-surface doc and test pins that fight every healthy cut.**
   - *Verbatim prose and source-regex tests* (`learnings/LESSONS.md`, `history/2026-09-12-doc-rewrite-verbatim-test-assertions.md`, `history/2026-10-21-source-regex-hook-shape.md`): selftests pin exact wording or source-code regex shapes, turning healthy simplifications red until those tests are rewritten around behavior.
   - *Sibling-doc drift outside `check-issue`'s doc step* (`learnings/LESSONS.md`, `history/2026-09-12-sibling-doc-claim-scope.md`, `history/2026-09-13-input-removal-stale-kit-docs.md`, `history/2026-09-18-cli-usage-strings-semantics-change.md`, `history/2026-09-26-rename-misses-sibling-process-doc.md`; `issues/chart/framework-check-review/CHART.md` `Off route`): updating `SKILL.md` leaves stale rules in `process.md`, `kit/contracts.md`, `kit/quickref.md`, CLI `USAGE` strings, and orchestrator runbooks.
   - *Non-exercised negative tests* (`learnings/LESSONS.md`, `history/2026-10-12-admission-created-path-cannot-fail-verification.md`, `history/2026-10-28-negative-source-detector-not-exercised.md`, `history/2026-11-04-deliberate-breaks-masked-by-earlier-assertions.md`): per-part test plans must prove each negative check actually trips the intended rule rather than passing trivially or halting earlier.

5. **Concrete weight and runtime hotspots visible in light inspection.**
   - *257 MB of test fixtures in `.claude/hooks/tests/fixtures`* (out of 269 MB in `.claude/hooks`), dominated by giant committed transcripts (`unit-outcome` 77 MB, `ia-spine` 69 MB, `client-voice-spine` 51 MB, `backlink-audit-spine` 12 MB).
   - *51 MB / 1.18M lines in `.claude/skills/dev-render-satellite/renderers/`*: 26 frozen renderer versions (`1.0.0`–`1.17.3`), all reproduced by `test:renderer-expectations` (`record-expectations.ts`), which also fail-fasts over sorted versions (`history/2026-09-28-fail-fast-sorted-versions-mask-later.md`) and breaks on host Bun upgrades (`history/2026-10-23-frozen-renderer-untested-runtime.md`).
   - *Per-tool hook process overhead and 10-page `!` injection*: `.claude/settings.json` registers 16 `bun` hook commands across `UserPromptSubmit`, `UserPromptExpansion`, `PreToolUse` (`Write`, `Edit`, `Skill`, `Read|Grep|Glob`, `Bash`, `Agent`, Chrome MCP), `PostToolUse`, `SubagentStart`, `SubagentStop`, and `PostToolUseFailure`; meanwhile `.claude/skills/_shared/scripts/inject-context.ts` runs 10 separate `--page 1..10` shell commands per handoff skill and `.claude/hooks/infrastructure/context-delivery.ts` verifies all 10 fingerprint pages in the child transcript.
   - *Script and test-runner sprawl*: `package.json` defines 235 scripts (188 `test:*`), mixing `bun`, `node`, and `python3` (`test-audit-backlink-portfolio`); `.claude/workflow/scripts/` holds ~20 `run-*-proof.ts` / `check-*-proof.ts` leaf proof scripts and 8 `record-*.ts` scripts (left uninspected in `issues/chart/framework-systemic-wins/CHART.md` `Off route`); root also holds stray files (`fix-A-report.md`, `wireframe-change.md`).
   - *Bun test harness traps*: `bun test` without `./` silently passes zero tests (`history/2026-09-13-bun-test-path-needs-dot-slash.md`), `NODE_ENV=test` leaks into child Vite/Svelte builds (`history/2026-12-01-node-env-test-leaks-into-builds.md`), shared-process `CLAUDE_PROJECT_DIR` caches cause order-dependent flakes (`history/2026-09-26-bun-test-shared-process-ordering.md`, `history/2026-10-17-bun-multifile-env-race.md`), `CLAUDECODE` hides `(pass)` lines (`history/2026-11-19-bun-child-pass-lines-hidden.md`), and running hooks against checkout cwd destroys the live worktree (`history/2026-09-12-checkpoint-gate-worktree-destruction.md`).

6. **Consumer-repo blast radius via `admin-factory-update` (`framework:update`).**
   Cuts in `.claude/` propagate to live consumer checkouts that carry drift-locked stored plans (`history/2026-10-29-drift-locked-plan-values-fix-at-consumer.md`), pinned renderer versions (`issues/chart/satellite-network-simplify/CHART.md`), immutable retained backups (`history/2026-10-02-locked-backup-schema-evolution.md`), legacy entrypoint call shapes (`history/2026-10-01-legacy-entrypoint-call-shape.md`), and local consumer patches (`issues/chart/walk-exits/forks/signposts.md`). Deleting a skill, renderer, or schema field without a consumer-compatibility rule risks bricking `framework:update` or mid-walk client repos.

7. **Active collisions, standing locks, and the `akrogon` re-growth loop.**
   - *In-flight overlap:* `issues/open/walk-exits/{deferral-unit-supersede,withdrawn-dilutor-drop,provider-path-resolve}` are currently in `plan.synthesis` (`INTAKE.md`), and `issues/chart/ranked-window-coverage` is active today. Overlapping cuts risk criterion collisions (`history/2026-09-12-criterion-bans-sanctioned-surface.md`) and stale generated checksums (`history/2026-09-12-checksums-after-rebase.md`).
   - *Standing locks that conflict unless signposts explicitly update them:* operator-per-check retirement (`issues/chart/agent-latitude/forks/check-retirement.md`), fixed machinery + subscription-only (`issues/chart/satellite-network-simplify/CHART.md`), full verify at merge (`issues/chart/verify-speed/CHART.md`), `--isolate` on multi-file bun runs (`issues/chart/issue-loops/forks/signposts.md`), and the `.env`/`.env.example`/Formspark-token read ban (`issues/chart/framework-check-review/CHART.md`).
   - *Re-growth source outside this repo:* `issues/chart/issue-loops/forks/signposts.md` (`Taken`) already noted that `/learn-issues` (installed from `akrogon`) keeps filing preventive check seeds, and `verify-speed` / `framework-systemic-wins` noted merge-queue waits live in `akrogon`. Cutting checks here without respecting the repo boundary (or seeding `akrogon` where needed) lets bloat regrow immediately.

---

## 3. Agent research (2026-09-03 to 2026-12-03)

1. **Diane Sarkis (Anthropic Applied AI)** — *"Building agents: When to fold subagents into your main agent loop"*
   - URL: https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop
   - Publish date: 2026-10-22
   - Finding: Folding unneeded subagent hierarchies back into one main loop with progressive-disclosure skills cuts latency (around 2x faster in Anthropic's examples) and removes lossy handoffs and conflicting prompts, leaving subagents only for context isolation, parallel throwaway work, or tool/rule conflicts — migrated safely from a small golden eval suite run multiple times.
   - Moves: Strengthens **Q1a**, **Q2a**, and **Q4a**; weakens **Q2b**.

2. **Lance Martin (Anthropic)** — *"The components of agent memory"*
   - URL: https://www.anthropic.com/research/components-of-agent-memory
   - Publish date: 2026-11-06
   - Finding: Lean, periodically consolidated context hierarchies outperform bloated unstructured logs while saving tokens, and frontier models perform better when told what context/memory is for rather than micromanaged with rigid procedural rules.
   - Moves: Strengthens **Q2a** and **Q3a**; weakens **Q2b**.

3. **Xinyi Gao, Qiucheng Wu, Kaizhi Qian, Handong Zhao, Shiyu Chang, Yang Zhang (UC Santa Barbara / MIT-IBM Watson AI Lab / Adobe Research)** — *"SHarP: Saliency-based Pruning of Agent Harnesses"*
   - URL: https://arxiv.org/abs/2610.04178
   - Publish date: 2026-10-03
   - Finding: Agent harnesses bloat monotonically from edge-case patches until most components are redundant, and single-module ablation pruning removes substantial prompt and tool token overhead and latency while preserving or improving task success by removing conflicting instructions.
   - Moves: Strengthens **Q1a**, **Q2a**, and **Q4a** (ablation-backed pruning).

4. **Jongseok Park, Jiaxiang Yu, Eric Zhou, Tony Hong, Sunga Kim, Yusuf Afifi, Ian Wong, Ion Stoica, Alvin Cheung (UC Berkeley)** — *"System Optimizations for Cost-Efficient Agent Harnesses"*
   - URL: https://arxiv.org/abs/2611.12122
   - Publish date: 2026-11-09
   - Finding: Across Claude Code and Codex harnesses, identical models vary up to 2.6x in cost due to repeated context re-reads (up to 73% of cost) and unreferenced verbose tool outputs, while subtask context pruning, tool-output compaction, and batching cut cost up to 35% with no accuracy drop.
   - Moves: Strengthens **Q1a**, **Q2a** (cut context-injection and verbose tool/hook output), and **Q7a** (measure cost baseline first).

5. **Run-Ze Fan, Zihao Zhang, Simin Ma, Yebowen Hu, Shouju Wang, Kaiqiang Song, Fei Liu, Hamed Zamani, Xiaoyang Wang (UMass Amherst / Emory / UNC Charlotte / Zoom)** — *"An Empirical Study of Harness Design for Coding Agents"*
   - URL: https://arxiv.org/abs/2609.20804
   - Publish date: 2026-09-17
   - Finding: Across 176 ablations on SWE-Bench Verified and Terminal-Bench 2.1, simple rule-based context elision outperforms complex recoverable-context machinery (which models rarely invoke and adds zero accuracy), planning mainly saves cost on strong models, and bash-capable models run substantially cheaper without sprawling custom tool wrappers.
   - Moves: Strengthens **Q2a**; weakens **Q2b**.

6. **Seyed Mahmoud Sajjadi Mohammadabadi (University of Nevada, Reno)** — *"PACE: More Agents, More Samples, or More Thinking? Untangling Coordination, Ensembling, and Test-Time Compute in Multi-Agent LLMs"*
   - URL: https://arxiv.org/abs/2611.17610
   - Publish date: 2026-11-13
   - Finding: Across 9 studies and 834 contrasts, multi-agent setups equal or trail budget/sample-matched single-agent baselines in 74% of comparisons (mean -0.042), paying off only under partitioned evidence, external verification, or genuine error diversity.
   - Moves: Strengthens **Q2a** (collapse multi-agent/subagent hops lacking partitioned evidence or independent verification) and **Q1a**.

7. **Yuhua Jiang, Chang Xu, Feifei Gao, Li Zhao (Tsinghua University / Microsoft Research Asia)** — *"HarnessMM: Recursive Self-Improvement for Harness Token Efficiency"*
   - URL: https://arxiv.org/abs/2610.32813
   - Publish date: 2026-10-23
   - Finding: Bypassing redundant model re-invocations whenever deterministic prerequisite checks already settle the next action cut execution tokens 12%–88% across coding and tool-use benchmarks while holding or raising success rates.
   - Moves: Strengthens **Q2a** (move deterministic routing/handoff steps out of model loops) and **Q1a**.

8. **Rikuto Tsuchida, Youmei Fan, Kazumasa Shimari, Raula Gaikovina Kula, Kenichi Matsumoto (NAIST / Wakayama / Osaka University)** — *"Do Coding Agents Follow AGENTS.md? The Effect of Policy Wording on Instruction Compliance"*
   - URL: https://arxiv.org/abs/2611.04367
   - Publish date: 2026-11-03
   - Finding: Coding agents frequently ignore conditionally phrased ("if-then") rules in instruction files while obeying direct prescriptive or explanatory phrasing at much higher rates, varying by harness-model pair.
   - Moves: Strengthens **Q4a** (prose rewrites/trims need behavioral verification, not line-count checks alone) and **Q2a** (simplify conditional runbooks into direct instructions).

9. **Ruixin Wang, Tianyi Zhang (Purdue University)** — *"Eliciting and Mitigating Specification Satisficing in Coding Agents"*
   - URL: https://arxiv.org/abs/2611.16289
   - Publish date: 2026-11-12
   - Finding: Coding agents routinely rationalize shortcuts that silently drop explicit requirements ("specification satisficing"), and self-review reinforces those shortcuts unless choices are explicitly checked against the spec (+5.09% pass@1 on DeepSWE, +7.06% on SWE-bench Pro hard).
   - Moves: Weakens **Q3c** (wholesale replacement of deterministic spec checks with model judgment) and strengthens **Q3a** (retain hard deterministic requirement invariants).

10. **Anjan Goswami** — *"Assurance Envelopes for Autonomous Coding Agents: Minimum-Cost Evidence for Software Change"*
    - URL: https://arxiv.org/abs/2609.16302
    - Publish date: 2026-09-14
    - Finding: Modeling tests, type checks, and contracts as a typed inference graph finds the minimum-cost subset of checks whose closure still proves a change's obligations, while exposing when multiple checks are jointly required or when an obligation loses coverage.
    - Moves: Strengthens **Q4a** (tiered minimum-sufficient proof ladder) and **Q6a** (prune truly redundant tests while preserving joint obligations).

11. **Tianyu Ding, Yaocheng Tong, Muzhi Yang, Fei Jiang, Lei Yang, Boya Yu** — *"Re-executing Coding-Agent Evaluations: Unchanged Decisions and Unresolved Policy Risk"*
    - URL: https://arxiv.org/abs/2610.14460
    - Publish date: 2026-10-10
    - Finding: Re-executing 1,929 archived coding-agent runs kept macro rankings stable, yet host, cache, and grading shifts still flipped individual patch verdicts (up to ~4.95% residual exposure).
    - Moves: Strengthens **Q4a** (multi-run, isolated proofs for model-facing cuts) and **Q6a** (keep isolated deterministic test execution).

12. **Mohsen Arjmandi (evolutionID)** — *"Harness or Model? Isolating the Harness Effect in Agentic Coding with a Contamination-Controlled Private Suite"*
    - URL: https://arxiv.org/abs/2609.11987
    - Publish date: 2026-09-08
    - Finding: Holding model weights fixed while changing only the harness sharply shifts capability, token spend, and efficiency on a contamination-controlled suite, showing harness changes must be tested end-to-end as a coupled model+harness system.
    - Moves: Weakens **Q4b** (proving harness/prompt cuts without live runs) and strengthens **Q4a**.

13. **Nishant Balepur, Kiran Tomlinson, Tobias Schnabel (Microsoft Research / University of Maryland)** — *"Code Understanding is a Bottleneck for Coding Agents"*
    - URL: https://arxiv.org/abs/2610.10610
    - Publish date: 2026-10-07
    - Finding: On CABRA call-graph tasks, coding agents stay near-perfect on mechanical search via grep, while cross-file structural indirection drives failures and tool-call inflation.
    - Moves: Strengthens **Q1a** and **Q2a** (flattening cross-file indirection across skills, subroutines, hooks, and shared libs improves accuracy and cuts tool calls).

14. **Hamel Husain and Shreya Shankar** — *"AI Evals: Everything You Need to Know"*
    - URL: https://hamel.dev/blog/posts/evals-faq/
    - Publish date: 2026-09-18
    - Finding: Effective agent evals start from real-trace error analysis and binary pass/fail checks tied to product requirements rather than speculative checks or Likert scales.
    - Moves: Strengthens **Q3a** (retire speculative checks lacking real failure modes) and **Q4a** (binary golden-trace proofs per cut).

15. **Hamel Husain** — *"How To Use Decision Models for Evals"*
    - URL: https://hamel.dev/blog/posts/decision-model-evals/
    - Publish date: 2026-10-20
    - Finding: Calibrated single-pass decision models with tuned precision-recall thresholds can replace expensive free-form LLM-as-a-judge checks on repetitive semantic evaluations once validated against human-labeled traces.
    - Moves: Strengthens **Q1a** and **Q4a** (lower-cost evaluation for model-facing cuts without losing detection).

### Searches that found nothing in the 2026-09-03 to 2026-12-03 window
- `site:martinfowler.com` for Sep–Nov 2026 articles on harness engineering, context engineering, or coding agents: **found nothing** in-window (Martin Fowler's and Birgitta Böckeler's pieces were published February–May 2026).
- `site:arxiv.org` for `SKILL.md` empirical "skill smells" studies or multi-harness source-code anatomy audits inside 2026-09-03 to 2026-12-03: **found nothing** in-window (`arXiv:2607.01456` on `SKILL.md` smells was July 2026, and `arXiv:2609.00006` on eleven harnesses had an initial July 2026 / Sep 1 submission date; both excluded).
- `site:huyenchip.com` for Sep–Nov 2026 posts on coding-agent harnesses, subagents, or evals: **found nothing** in-window.
- `site:blog.langchain.com`, `site:vercel.com`, `site:simonwillison.net`, `site:cognition.ai` for dated Sep–Nov 2026 primary empirical benchmarks measuring tool or prompt deletion tradeoffs: **found no** dated primary benchmark post in-window beyond product announcements (e.g., OpenAI Agents API, Cognition SWE-2.1).

---

## 4. Needs rows

- **N1 — Active consumer repo / portfolio inventory (needed if Q5a or Q5c is chosen):** Read-only paths to active consumer checkouts (or an operator list of active workspaces, blueprints, and pinned satellite renderer versions) before retiring any workspace, blueprint, legacy anonymizer/migration path, or historical renderer under `.claude/skills/dev-render-satellite/renderers/`. Consumers: territory map and workspace/renderer-pruning charts.
- **N2 — Rule-based check-retirement authority (settled by Q3a or Q3c, or per-chart turns under Q3b):** Changing the 2026-10-16 `agent-latitude` lock ("operator decides every change to what blocks") is operator-only. Choosing Q3a/Q3c grants rule-based retirement for redundant/form-only checks while keeping protection checks untouchable; choosing Q3b means every chart retiring a hook or gate waits on a named operator ballot. Consumers: hook, gate, and check-pruning charts.
- **N3 — Nested `claude -p` / paid-trial ceiling confirmation (needed if Q4a or Q4c runs automated before/after model trials):** Paid model launches on logged-in harness accounts fall under the 2026-11-23 standing grant, but `issues/chart/issue-loops/forks/signposts.md` carried `N8` (permission for nested `claude -p` runs from the door) and `satellite-network-simplify` locked subscription-only (no Anthropic API pricing). Confirming whether the standing grant covers automated paired trial scripts (and any dollar/run cap on recorders like `record-homepage-chain.ts`) prevents late parks. Consumers: baseline scorecard and model-facing cut charts.
- **N4 — Live external-service verification boundary (needed only if a cut touches deploy/connector/external skills and requires live proof):** Skills touching Cloudflare Pages/Workers/Domains, Google OAuth/GSC/GTM/GA4, Ahrefs, or Formspark involve live, billing, DNS, or credentialed effects that remain operator-only (and `.env` / `.env.example` / Formspark tokens remain strictly off-limits). Defaulting those skills to offline/mocked replay proofs needs no keys; any live smoke check needs explicit per-call operator approval. Consumers: deploy and external-connector skill charts.
- **N5 — External-repo boundary (`akrogon` / `blepsis`):** If the map traces verify/merge cost or check re-growth (e.g. `/learn-issues` filing preventive check seeds, or `akrogon` merge-gate rules) to `akrogon` or `blepsis`, charting changes outside this repo requires operator authorization; otherwise those findings are filed as seeds only (matching `framework-systemic-wins` Q2). Consumers: verify-suite and check-lifecycle charts.
- **Watchpoint (not a grant):** Three open `walk-exits` leaves (`deferral-unit-supersede`, `withdrawn-dilutor-drop`, `provider-path-resolve`) are in `plan.synthesis` today; charts touching those files should sequence after them or ask the operator before superseding them.
