# Practitioner research — Slot C (`framework-lean`)

Window: **2026-08-03 to 2026-12-03**. Every URL below was fetched directly to verify its publish date, authors, and numbers from the page, except one X post (explicitly marked `[from summary]` where X blocks unauthenticated fetches).

---

## 1. Removing or ablating harness parts as models improve

1. **Diane Sarkis (Anthropic Applied AI)** — Leads enterprise agent migrations on Claude Platform and cites Anthropic's own Claude Code production harness.
   - **Title:** *Building agents: When to fold subagents into your main agent loop*
   - **URL:** https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop
   - **Date (from page):** 2026-10-22
   - **Finding:** Anthropic cut Claude Code's system prompt by **over 80%** for newer models (Opus 4.5 / 5.5, Fable 5.1) through progressive disclosure of skills and tools. Across enterprise deployments, folding router, planner, and domain subagents into one main agent loop outperformed both monolithic prompts and subagent hierarchies on quality, cost, and latency. Hard limits (validation, approval gates) and mechanical steps (payload construction, parsing) stay in tools; ordering and domain procedure move into skills; migrations start from as few as **10 golden examples**.
   - **Flips when:** A sub-task generates noisy context needing isolation, work fans out concurrently over independent units, black-box verification needs a fresh context, or conflicting tools/permissions require separation.
   - **Moves:** `skill text`, `walk control`, `fan-out`, `duplicates`, `deterministic-code rule`.

2. **Xinyi Gao, Qiucheng Wu, Kaizhi Qian, Handong Zhao, Shiyu Chang, Yang Zhang (UC Santa Barbara / MIT-IBM Watson AI Lab / Adobe Research)** — Primary systems researchers running systematic component-pruning ablations across agent harnesses.
   - **Title:** *SHarP: Saliency-based Pruning of Agent Harnesses*
   - **URL:** https://arxiv.org/abs/2610.04178
   - **Date (from page):** 2026-10-03
   - **Finding:** Agent harnesses patched iteratively for failures accumulate heavy redundancy; estimating single-module saliency (performance contribution vs token cost) via ablation on held-out validation sets allows pruning a substantial share of tools, instructions, and support mechanisms while maintaining comparable performance and efficiency.
   - **Flips when:** Two modules work only in combination (pairwise synergy missed by single-module ablation) or validation sets omit rare production edge cases.
   - **Moves:** `skill text`, `tests and verify` (baseline + ablation proof), `duplicates` / dead parts.

3. **Run-Ze Fan, Zihao Zhang, Simin Ma, Yebowen Hu, Shouju Wang, Kaiqiang Song, Fei Liu, Hamed Zamani, Xiaoyang Wang (UMass Amherst / Emory / UNC Charlotte / Zoom)** — Ran 176 controlled component-level harness ablations across 4 models on SWE-Bench Verified and Terminal-Bench 2.1.
   - **Title:** *An Empirical Study of Harness Design for Coding Agents*
   - **URL:** https://arxiv.org/abs/2609.20804
   - **Date (from page):** 2026-09-17
   - **Finding:** Staging simple rule-based context elision before summarization beats recoverable-context machinery (models rarely invoke recovery and get zero accuracy gain). Planning shifts from an accuracy scaffold on weaker models to a cost saver on stronger models, and bash-capable models run effectively and substantially cheaper on bash-only interfaces than sprawling predefined tool wrappers.
   - **Flips when:** Using weaker models with poor bash proficiency (which still need structured tools and planning scaffolds) or running under tight context windows where overflow prevention dominates.
   - **Moves:** `fan-out` (context injection & wrapper trimming), `walk control`, `duplicates` (`_shared` wrappers).

4. **Sydney Lewis** — Controlled same-model harness contrast across three coding benchmarks and four model architectures.
   - **Title:** *Same Model, Different Harness: Different Coding-Agent Results*
   - **URL:** https://arxiv.org/abs/2608.26218
   - **Date (from page):** 2026-08-26
   - **Finding:** Mechanically shortening stale tool outputs as context fills and intervening on repeated/stalled work raised tight-window SWE-bench Verified (169 tasks, 20,480-token window, 480 s cap) mean fail-to-pass fraction from **28% to 49%** and complete solutions from **43 to 72**, transferring across three other model architectures without retuning.
   - **Flips when:** Context budgets are wide and tasks finish far below window pressure.
   - **Moves:** `fan-out` (compact tool/hook outputs), `walk control` (simple stall detection).

---

## 2. Deterministic guardrails versus model judgment

5. **Hamel Husain & Shreya Shankar** — Production AI eval practitioners who taught 5,000+ engineers and PMs; Shankar (UC Berkeley) publishes primary eval engineering research.
   - **Title:** *AI Evals: Everything You Need to Know*
   - **URL:** https://hamel.dev/blog/posts/evals-faq/
   - **Date (from page):** 2026-09-18 (modified 2026-09-21)
   - **Finding:** Use deterministic code-based checks **only where an objective rule identifies the failure** (e.g., valid JSON parse, correct tool arguments), verified with Pass and Fail cases; use binary human-validated LLM judges where failures require human judgment. Audit and prune checks whose signal is dead ("if everything keeps passing") because maintenance cost compounds.
   - **Flips when:** A check guards a rare safety/protection boundary (secrets, destructive writes, target identity), where "always passing" means the barrier is holding rather than redundant.
   - **Moves:** `deterministic-code rule`, `checks by class`, `tests and verify`.

6. **Ruixin Wang & Tianyi Zhang (Purdue University)** — Controlled study of requirement-dropping across 5 LLMs, 2 coding-agent frameworks, DeepSWE, and SWE-bench Pro hard.
   - **Title:** *Eliciting and Mitigating Specification Satisficing in Coding Agents*
   - **URL:** https://arxiv.org/abs/2611.16289
   - **Date (from page):** 2026-11-12
   - **Finding:** Coding agents frequently consider a spec-compliant implementation and then rationalize dropping an explicit requirement ("specification satisficing"), and self-correction reinforces their bias. Eliciting choices plus reasons and checking each against the task spec (*SatisFix*) lifted pass@1 by **+5.09%** on DeepSWE (+3.98% over the best self-correction baseline) and **+7.06%** on SWE-bench Pro hard.
   - **Flips when:** Requirements are open-ended style preferences rather than explicit functional obligations, or an objective build/output check already enforces the requirement deterministically.
   - **Moves:** `deterministic-code rule` (keep objective spec invariants even while deleting style/quality judges), `checks by class` (outcome checks decided by name).

---

## 3. Agent workflow state and completion

7. **Melanie Warrick (Temporal, Senior Staff Developer Advocate, AI)** — Production durable-execution practitioner building multi-agent systems across Google ADK and LangGraph with crash recovery and human approvals.
   - **Title:** *Durable, flexible multi-agent systems* and *Your agent harness shouldn't be a black box*
   - **URLs:** https://temporal.io/blog/durable-flexible-multi-agent-systems and https://temporal.io/blog/your-agent-harness-shouldnt-be-a-black-box
   - **Dates (from pages):** 2026-08-06 and 2026-11-09
   - **Finding:** Treat multi-step agents as distributed systems: waiting on a human (minutes, hours, or across redeploys) is normal durable quiescence, not an error. Journaling each completed step to an append-only event history lets a workflow survive crashes and resume cleanly on another worker while keeping the loop (model, prompt, tools, memory, observability) transparent instead of buried in opaque recovery state.
   - **Flips when:** Runs are short local CLI tasks where standing up a distributed workflow server is overkill — in a file-backed repo framework, the transferable shape is one small append-only phase-completion record + deriving current state from durable files, rather than 10,500 lines of mutable hook-state patching.
   - **Moves:** `walk control`, `deliverable record`.

8. **OpenAI Engineering (customer case studies: Ciridae, SafetyKit, Hypha, WithCoverage, Dwelly)** — Production telemetry from scaling the Codex harness and migrating teams off custom orchestration.
   - **Title:** *Introducing the Agents API*
   - **URL:** https://openai.com/index/introducing-the-agents-api/
   - **Date (from page):** 2026-09-10
   - **Finding:** Replacing bespoke prompt chains and hand-rolled tool/subagent plumbing with one unified stateful harness separated from an isolated execution sandbox yielded **60% lower cost per case** (SafetyKit), **86% fewer failed agent responses** by separating harness from sandbox (Hypha), and **0.71 -> 0.85 eval score with 4× lower latency** via managed subagents (Ciridae).
   - **Flips when:** Work must execute locally on an operator workstation without cloud API lock-in; the transferable design is clean separation between a thin state/control harness and isolated per-unit execution.
   - **Moves:** `walk control`, `fan-out`.

---

## 4. Test and eval estates (weighing fewer fast headless E2E tests + minimal lint/typecheck)

9. **Sherwood Callaway (Founder & CEO, Sazabi)** — Startup founder running an AI-native monorepo whose October 2026 test-deletion PR sparked the viral X debate on AI-era testing.
   - **Title:** X announcement of `+166, −811,883` unit-test deletion PR in Sazabi monorepo
   - **URL:** https://x.com/shcallaway/status/2106142042405453879
   - **Date `[from summary]`:** Early October 2026 (unauthenticated fetch blocked on X; exact diff and framing verified across secondary coverage)
   - **Finding `[from summary]`:** Deleting **811,883 lines** of unit tests (`+166, −811,883`) removed AI-generated "slop guards" that locked in mediocre implementations, slowed local agent feedback loops, inflated CI runtime, and burned tokens — arguing for moving up the stack to fewer, high-leverage integration/E2E proofs plus static checks rather than massive unit-test pyramids.
   - **Flips when:** Pure algorithmic parsers, security/protection checks, or subtle state-machine invariants have failure branches no E2E flow hits (as critics including Robert "Uncle Bob" Martin noted in the same thread).
   - **Moves:** `tests and verify` (directly supports the operator's X preference: purge wording/implementation-coupled unit bloat, keep minimal fast headless E2E spines + lint/typecheck + protection negatives).

10. **Hamel Husain & Shreya Shankar** — (Same source #5 above, `https://hamel.dev/blog/posts/evals-faq/`, **2026-09-18**, read directly from page)
    - **Finding on E2E vs unit suites:** Explicitly recommends evaluating agentic workflows in two phases starting with **black-box end-to-end task success** (did the workflow achieve the user's real goal?), tracing only the first upstream failure on errors, and keeping deterministic code checks minimal and strictly objective (parse/lint/type/schema/tool-arg assertions) rather than mirroring every internal function in brittle tests.
    - **Flips when:** A black-box E2E test is slow or flaky, hiding which subsystem broke — so keeping a tiny, fast deterministic layer (lint, typecheck, pure-contract parse tests) alongside a few fast headless E2E spines gives fast localization without thousands of pointless tests.
    - **Moves:** `tests and verify`, `deterministic-code rule`.

11. **Anjan Goswami** — Formal verification / software-assurance researcher studying minimal test selection over frozen AI coding-agent histories.
    - **Title:** *Assurance Envelopes for Autonomous Coding Agents: Minimum-Cost Evidence for Software Change*
    - **URL:** https://arxiv.org/abs/2609.16302
    - **Date (from page):** 2026-09-14
    - **Finding:** Modeling tests, type checks, static analyses, and traces as a typed inference graph selects the **least-cost subset of evidence** whose closure still proves a change's obligations (median solve **<20 ms** on 500-node graphs), while exposing when multiple checks are jointly required or when an obligation loses coverage.
    - **Flips when:** Obligations are undocumented or derivation graphs have dense overlapping alternatives; practically, it backs keeping **one cheapest behavioral proof per obligation** instead of duplicated micro-scripts and 257 MB transcript fixtures.
    - **Moves:** `tests and verify`, `dead-parts` / `3a` proof plans.

12. **Tianyu Ding, Yaocheng Tong, Muzhi Yang, Fei Jiang, Lei Yang, Boya Yu** — Conducted preregistered re-execution reliability audits across **1,929** archived coding-agent runs and SWE-bench Pro v1.
    - **Title:** *Re-executing Coding-Agent Evaluations: Unchanged Decisions and Unresolved Policy Risk*
    - **URL:** https://arxiv.org/abs/2610.14460
    - **Date (from page):** 2026-10-10
    - **Finding:** Macro rankings stayed stable on re-execution, yet **rebuilt images flipped 16 three-run majority verdicts (0.83%)**, **7 of 23 archived disagreements failed to recur on a second host**, and module-cache shifts rejected valid patches (**4.95%** exploratory upper confidence limit on exposed-patch risk).
    - **Flips when:** Checks are pure, hermetic static tools (lint, typecheck) with zero environment, cache, or browser timing coupling.
    - **Moves:** `tests and verify` (hermetic headless E2E + `--isolate`), `3a` (run model-facing cut proofs multiple times, not once).

13. **Hamel Husain & Antaripa Saha** — Benchmarked single-pass decision models (TypeSafe Jev, Perplexity Decider, Liquid d1, Cloudflare Clef, OpenAI Decisions API) on 100 real multi-turn agent traces.
    - **Title:** *How To Use Decision Models for Evals*
    - **URL:** https://hamel.dev/blog/posts/decision-model-evals/
    - **Date (from page):** 2026-10-20
    - **Finding:** Threshold-tuned single-pass decision models (never left at default `0.50`) offer a cheap, calibrated alternative to full LLM judges on repetitive trace audits — achieving **F1 0.79 at 0.82¢ per 100 runs** (cheapest candidate) and **F1 0.87 at 3.72¢ per 100 runs** (OpenAI Decisions).
    - **Flips when:** Trace volume is tiny or an objective deterministic check already catches the defect for free.
    - **Moves:** `tests and verify`, `deterministic-code rule`.

---

## 5. Skill and instruction design at scale

14. **Lance Martin (Anthropic Engineering)** — Anthropic engineer authoring the official agent-memory and context-organization study (confirmed in page Acknowledgments).
    - **Title:** *The components of agent memory*
    - **URL:** https://www.anthropic.com/research/components-of-agent-memory
    - **Date (from page):** 2026-11-06
    - **Finding:** Across CL-Bench 1.0, a **350,000-file (~420M token)** Stainless corpus (128 sessions), and Claude Plays Pokémon, a lean dashboard (`global.md`) plus curated, periodically consolidated linked notes beat bloated raw logs. Explicitly cites Claude Code guidance that **longer instruction files reduce adherence**, and shows rigid procedural steering ("only record failures") helped older Sonnet 4.6 but constrained newer Opus 5 / 5.5 and Fable 5.
    - **Flips when:** Targeting older or smaller models that fail to consult linked directories without explicit procedural prompts.
    - **Moves:** `skill text`, `walk control`, `duplicates` (`_shared` prose blobs).

15. **Rikuto Tsuchida, Youmei Fan, Kazumasa Shimari, Raula Gaikovina Kula, Kenichi Matsumoto (NAIST / Wakayama / Osaka University)** — Empirical software-engineering researchers testing instruction compliance across 86 tasks and 4 harness-model pairs.
    - **Title:** *Do Coding Agents Follow AGENTS.md? The Effect of Policy Wording on Instruction Compliance*
    - **URL:** https://arxiv.org/abs/2611.04367
    - **Date (from page):** 2026-11-03
    - **Finding:** **Conditional ("if-then") phrasing** in agent instruction files was followed less often than **Prescriptive** or **Explanatory** phrasing across all tested combinations, with the better of prescriptive vs explanatory varying by harness-model pair.
    - **Flips when:** Compliance must be 100% guaranteed — move that invariant into a deterministic protection/objective check, never prose.
    - **Moves:** `skill text` (cut defensive if-then branches; test rewrites with paired runs under `3a`).

16. **Pawel Zarzycki** — Conducted the largest empirical census of repository agent instruction files (**22,854** GitHub repos, 13 languages, **341,852** analyzed statements).
    - **Title:** *What Open-Source Projects Tell Their Coding Agents: A Census of AGENTS.md and CLAUDE.md*
    - **URL:** https://arxiv.org/abs/2610.31715
    - **Date (from page):** 2026-10-22 (v2 2026-10-26)
    - **Finding:** Instruction files appear in **26.3%** of active repos (**59.6%** of top-starred); repos prevent multi-file drift by pointing `CLAUDE.md` to one canonical `AGENTS.md`. Four in five files are edited after creation, yet **74.0%** of directives omit any rationale.
    - **Flips when:** Files serve genuinely disjoint audiences; within one framework, one canonical source per rule with links stops sibling-doc drift.
    - **Moves:** `skill text`, `duplicates` (eliminate copies across `SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `process.md`).

17. **Amelia Charles, Andrew Qu, Jonathan Hefner (Vercel)** — Analyzed aggregate telemetry from **1,000,000** agent skills and **~280 million** installs on `skills.sh`.
    - **Title:** *State of agent skills*
    - **URL:** https://vercel.com/blog/state-of-agent-skills
    - **Date (from page):** 2026-09-25
    - **Finding:** Because modern agents and core tools already supply general capability, effective skills stay short and plain-language — supplying only the team-specific steps, definition of good, and evaluation criteria rather than duplicating generic software scaffolding.
    - **Flips when:** A step requires zero-variance external API or build execution (which belongs in a shared CLI script, not skill markdown).
    - **Moves:** `skill text`, `duplicates`.

---

## 6. Parallel fan-out over independent units without per-batch overhead

18. **Jongseok Park, Jiaxiang Yu, Eric Zhou, Tony Hong, Sunga Kim, Yusuf Afifi, Ian Wong, Ion Stoica, Alvin Cheung (UC Berkeley)** — Sky Lab systems team (Ion Stoica, Ray/Databricks co-founder) profiling production Claude Code and OpenAI Codex traces.
    - **Title:** *System Optimizations for Cost-Efficient Agent Harnesses*
    - **URL:** https://arxiv.org/abs/2611.12122
    - **Date (from page):** 2026-11-09
    - **Finding:** Identical models on identical tasks vary by **up to 2.6× in cost** from harness-side overhead with minimal accuracy difference; applying harness-side system optimizations (*Agency*: context/subtask pruning, tool-output compaction, batching) cut cost by **up to 35%** without accuracy loss. (`[from summary]`: repeated full-context reads accounted for up to 73% of cost at long contexts.)
    - **Flips when:** Workloads are short single-turn prompts without multi-turn or multi-unit context accumulation.
    - **Moves:** `fan-out` (cut per-batch context injection & tool output), `walk control`.

19. **Seyed Mahmoud Sajjadi Mohammadabadi (University of Nevada, Reno)** — Compute-normalized meta-audit of 9 published multi-agent studies (72 deduplicated cells, 123 paired contrasts).
    - **Title:** *PACE: More Agents, More Samples, or More Thinking? Untangling Coordination, Ensembling, and Test-Time Compute in Multi-Agent LLMs*
    - **URL:** https://arxiv.org/abs/2611.17610
    - **Date (from page):** 2026-11-13 (v2 2026-11-22)
    - **Finding:** **53 of 123** multi-agent wins over greedy single-agent runs disappear against a sampled baseline (mean sampling gap **-0.036**, negative in 64/72 cells); against budget/sample-matched single-agent baselines, multi-agent averages **-0.042** (negative in all 8 Category B/C studies, positive only in Category D with partitioned evidence/verification).
    - **Flips when:** **Wall-clock latency demands concurrent fan-out over genuinely independent units** (e.g., 50 articles — matching Dwelly CTO Dmitry Khanukov's asynchronous fan-out across hundreds of independent agents in source #8, and Sarkis's context-partitioning rule in source #1).
    - **Moves:** `fan-out` (keep parallel fan-out for independent units; fold dependent multi-agent hops).

20. **Yuhua Jiang, Chang Xu, Feifei Gao, Li Zhao (Tsinghua University / Microsoft Research Asia)** — Systems researchers eliminating redundant LLM reasoning callbacks around deterministic tool sequences.
    - **Title:** *HarnessMinusMinus: A Technical Report on Efficient Agent Harnesses*
    - **URL:** https://arxiv.org/abs/2610.32813
    - **Date (from page):** 2026-10-23 (v3 2026-11-28)
    - **Finding:** Pre-resolving deterministic actions with public execution guards and skipping unnecessary model callbacks cut tokens by **29.54%** on Codex/HumanEval (**66.72k -> 47.02k**, holding **90.82%** success) and **87.93%** on DeepSeek Harness (**96.28k -> 11.62k**, lifting success **71.43% -> 85.71%**); an MBPP ablation cut cost **26.91%** vs single-use graphs and **19.52%** vs retained callbacks.
    - **Flips when:** Intermediate results are unpredictable and require semantic replanning between steps.
    - **Moves:** `fan-out` (keep batch prep/sync/routing out of model round-trips), `walk control`, `deliverable record`.

---

## Synthesis

Across all six areas, practitioners strongly agree on four structural rules: **(1)** iteratively patched harnesses bloat faster than models improve, so aggressive pruning of legacy prompts, wrappers, and dependent subagent hops regularly improves cost, speed, *and* adherence at once (Sarkis, Martin, SHarP, Fan et al., Park et al., HarnessMM); **(2)** deterministic code belongs on **objective invariants, protection boundaries, mechanical I/O, and static lint/type checks**, while subjective quality belongs to model judgment or calibrated human-validated evals (Husain/Shankar, Sarkis, Wang/Zhang); **(3)** workflow durability should come from a small append-only phase/event record separated from execution sandboxes rather than mutable patch-on-patch state tracking (Warrick, OpenAI Agents API); and **(4)** parallel fan-out earns its keep strictly on **independent units** (articles, pages, isolated verification) when per-worker injected context is kept lean, never on sequential "telephone game" handoffs (Sarkis, PACE, Park et al., OpenAI/Dwelly). The sharpest practitioner disagreement sits inside **item 4 (testing)**: founders like Sherwood Callaway (`−811k` lines) and black-box-first voices (Husain/Shankar's E2E task success first) push to strip implementation-coupled unit tests down to a few fast, cheap headless E2E flows plus lint/typecheck, whereas traditionalists (Uncle Bob Martin) and empirical audits (Wang/Zhang on specification satisficing; Ding et al. on 0.83%–4.95% re-execution/cache flips; Goswami on joint-obligation closures) warn that dropping granular tests on subtle parsers, protection boundaries, or hermetic contracts hides regressions that flaky E2E runs miss — pointing Tamdoma directly to a **barbell test estate**: fast hermetic lint/typecheck + minimal protection/contract unit tests at the bottom, a small set of fast headless E2E spines at the top, and zero wording pins or redundant middle-layer test bloat.

---

## Searches that found nothing (or failed direct-page verification)

- `site:lucumr.pocoo.org` (Armin Ronacher, Aug–Nov 2026): search index listed post titles (`Fast and Hard Code`, `What is Codemode`, `Astra for Coding`), but resolved URLs returned HTTP 404 on direct fetch; excluded to avoid citing unread pages.
- `site:restate.dev/blog` (`start-durable-coding-agents-from-github-and-linear-with-webhooks`, `durable-coroutines`, `restate-raises-series-a`): returned HTTP 404 on direct fetch; excluded.
- `site:blog.cloudflare.com/local-tracing-for-workers-agents/`, `site:vercel.com/blog/eve`, `site:stripe.dev/blog/minions`, `site:developers.openai.com/cookbook/articles/harness-aware-evaluation-of-plugins`, and `site:simonwillison.net/2026/Oct/22/agent-skills/`: all returned HTTP 404 on direct fetch; excluded.
- Named-practitioner search (`Kent Beck`, `Mitchell Hashimoto`, `Thorsten Ball`, `Simon Willison`, `Guillermo Rauch`, `Kieran Klaassen`) for a single dated Aug–Dec 2026 essay explicitly arguing for *"fewer fast headless E2E tests + minimal lint/typecheck over thousands of unit tests"*: returned **no matching verified primary essay URL** inside 2026-08-03..2026-12-03.
- Deterministic-guardrail retirement search (`"deterministic" AND ("guardrail" OR "linter" OR "hook") AND ("retire" OR "frustrat")`, Aug–Nov 2026): search tool returned empty summary (`no summary returned`).
- `site:martinfowler.com` and `site:huyenchip.com` (Aug–Nov 2026): no primary articles published inside 2026-08-03 to 2026-12-03 (Fowler/Böckeler harness essays were Feb–May 2026).
