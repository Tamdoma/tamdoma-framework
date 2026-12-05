# Signposts return, slot B (framework-lean)

Slot B, claude-fable-5-2, 2026-12-03. Inspection was light: intake, reference index, the five named charts, two earlier signposts files, destinations of 16 related charts, and a fact extraction over learnings/LESSONS.md. Web research ran 2026-12-03. No repo file was edited except this one.

## 1. Signposts questions

### S1 · What number says the framework got better, and do we measure before cutting?

"100% better, faster, cheaper" has no before-number today (CHART.md Fog).

- S1a (recommended) Rank: fewer stopped or reworked walks first, then tokens per walk, then wall time. Lines and files removed are reported and never a target. Take a free baseline before the first cut: verify wall time, test count, bytes loaded per dispatch per skill, and the block and red counts already on record. Paid walk baselines happen per chart, only where a cut touches what a model reads.
- S1b Cost first: tokens and wall time per walk, with failure rate as a guard.
- S1c Size first: lines, files and checks removed, with verify green as the guard.
- Steers: the ranking of every candidate in the map, which cuts get charted, and what each leaf must report. Carries 1a of 2026-11-09 (framework-systemic-wins/forks/signposts.md Taken). S1c is the option research weakens most (R6).

### S2 · Which workspaces and blueprints are live products?

The repo cannot say which of the 7 workspaces and 12 product blueprints earn money, which are dormant and which were experiments (count corrected in M14). Consumer use lives outside this repo.

- S2a (recommended) The operator marks each workspace and blueprint once: keep, freeze or delete. Keep gets cuts with full proof. Freeze gets no investment and no cuts beyond shared code. Delete goes whole, with its exclusive skills, subroutines, tests and checks.
- S2b Treat everything as live. Cut only inside parts.
- S2c The door infers use from consumer repos and proposes the marks. Needs consumer repo reads (Needs N-B2).
- Steers: the size of the whole session. One "delete" removes more than many small cuts and needs the cheapest proof (nothing reaches it). It also sets which lanes need paid proof at all.

### S3 · What proves one cut kept the behavior?

The operator asked for a per-part test plan. The verify suite has been cut for time four times since October (verify-speed, suite-reshape, test-cost, suite-regrowth), so a plan that adds a test per cut undoes that work.

- S3a (recommended) Three proof kinds by part type, no new permanent tests. Code with no caller: a reference search plus full verify. Code with callers, duplicate tests and checks: the part's existing function proofs pass and the leaf names what still catches the failure (carries 4a of 2026-11-09). Text a model reads (skills, subroutines, briefs): a paired before and after run on a recorded or fixture case, kept as a record and not as a test.
- S3b Write a characterization test before each cut and keep it.
- S3c Verify green is enough for every cut.
- Steers: every leaf's size, the merge gate's time after the session, and the paid-run volume. R6 and R15 weaken S3c. M4 weakens S3b.

### S4 · Does this session reopen the bulk cut of skill text?

Skills hold 133k lines of markdown. The operator dropped the bulk rewrite for Opus 5.5 and Sonnet 5.5 on 2026-10-05 after round 11 (skill-model-rewrite/CHART.md). Since then the models changed and the standing grant covers paid runs.

- S4a (recommended) Reopen as a pilot. Pick one lane with a recorded fixture, cut its skill and subroutine text hard, and compare paired runs on the pinned models of that lane. Roll out lane by lane only where the cut run is as good. A lane that fails keeps its text.
- S4b Stay dropped. Text cuts are limited to duplicates, contradictions, stale facts and text with no reader.
- S4c Reopen everywhere at once with a size target per skill.
- Steers: the largest single body of bytes in the repo, tokens per dispatch, and most of the session's paid runs. R1, R7, R8, R9, R10 and R13 all bear on this one. They support cutting text and they also say the result differs by model, which is why S4a tests per lane and S4c is the risky option.

### S5 · Who decides when a blocking check goes: by name or by class?

The standing rule is that the operator decides every change to what blocks, name by name (agent-latitude/forks/check-retirement.md Taken 2a, 2026-10-16). In the November session that rule parked four charts on late operator rounds (framework-systemic-wins/forks/signposts.md Needs N3 to N6). A framework-wide cut will meet hundreds of checks.

- S5a (recommended) Class grants. The operator approves a class once in this round, for example "a check that repeats a type or schema", "a check on the wording or format of agent prose", "a check whose guarded part is deleted". Leaves apply the class and list every check removed under it. Protection checks (identity, target, approval, secrets, destructive or public effects), phase gates as a class and full verify at merge stay outside every class, as framework-check-review/CHART.md Destination fixed.
- S5b Keep name by name, batched into one operator round per chart.
- S5c No change to what blocks this session. Cut only code that refuses nothing.
- Steers: how many operator rounds the session needs and whether hooks and checkers shrink at all. R10, R11, R12 and R15 weaken any reading of S5a that removes deterministic checks on outcomes. They do not weaken removing form-only checks.

### S6 · Is the dispatch shape in scope: phases, forks and batch slots?

The operator said on 2026-09-25 "The machinery has to stay the way it is for the entire framework, so optimize around that" (satellite-network-simplify/CHART.md Constraints). The repo has 11 pooled batch slots, forked batch writers and one dispatch per phase.

- S6a The constraint holds. Cuts happen inside the machinery.
- S6b (recommended) The constraint holds except where a measured pilot shows that folding one fork or one phase into its parent run gives the same result for less. One fold at a time, kept only if the paired run is as good. Forks that exist for parallel work or to keep bulk reads out of the parent stay.
- S6c The phase and dispatch model itself is in scope.
- Steers: whether the costliest structure (one fresh context per phase and per batch) can shrink, and the size of the riskiest leaves. R1 to R5 favor S6b over S6a. R3 and R5 name the cases where forks still pay, which is why S6c is not recommended.

### S7 · How are charts grouped, ordered and capped?

The November session grew from 6 charts to 11 and collected four late Needs rows (framework-systemic-wins/forks/signposts.md Taken and Needs).

- S7a (recommended) One chart per mechanism, ordered by proof cost: whole deletions from S2 first, then code with no caller and duplicate tests (free proof), then check classes from S5, then the S4 text pilot, then the S6 fold pilot. Cap the session at the charts the map ranks highest and record the rest as a ranked list. Late finds join the list, not the session.
- S7b One chart per workspace.
- S7c One chart per part type (skills, hooks, workflow scripts, tests).
- Steers: chart count, landing order, merge conflicts with open leaves (M6) and how long the operator waits for the first result. This reverses 7b of 2026-11-09 (chart every win), so it needs the operator's word.

## 2. Missed angles

- M1 · The same aim has been charted at least 17 times, not five. Beyond the five in INTAKE.md: framework-check-review (Handed off, 2026-11-11 map), agent-latitude (2026-10-16), suite-reshape (2026-10-19), suite-regrowth (2026-11-21), skill-model-rewrite and skill-rewrite-tooling (2026-10-05), framework-proxy-gates and framework-model-judgment (2026-11-17), single-source-contracts (2026-11-18), one-home-per-fact (2026-11-25), hook-budget (2026-10-29), batch-library-selection (2026-11-11). The map should start from what those left unlanded, not from a fresh survey. Path: issues/chart/<name>/CHART.md.
- M2 · A class-level removal was already tested against the record and failed. "The record does not support removing hook rules, phase gates or runtime guards as a class. Hook blocks on record are 24 in about 26 days over three repos, 5 of them wrong" (framework-check-review/CHART.md Destination). The same map found phase-gate refusals unmeasured. A cut-down that promises fewer blocks needs that measurement first, or it repeats B's standing dissent there: "promise no win from removing unreached code".
- M3 · The largest measured waste on record is outside this repo's code. "The merge gate is red on 284 of 787 attempts with no cause on record, and those records live in akrogon" (framework-check-review/CHART.md). Under "this repo only" (2026-11-10) the session cannot fix that. The operator should know that "faster" for leaves may sit in akrogon.
- M4 · Proof for cuts can regrow the suite. verify-speed added a no-double-run check and a cheaper-proof review rule so "the test pile stops regrowing" (verify-speed/CHART.md Destination), and suite-regrowth was opened six weeks later because it regrew. S3 exists for this.
- M5 · Dead code here is hard to prove dead by search. Skills are named in YAML blueprints, markdown subroutines, handoff JSON and prompt text, and batch slots render a worker "named in the handoff" at run time (the meta-batch-slot skills). A grep for a name misses run-time selection. Single precedent of a safe case: `validate-skill-deps.ts`, "which no file imports" (framework-check-review/CHART.md). The map needs one reachability method that starts from blueprints and follows handoffs, stated before any "dead" claim.
- M6 · Open leaves touch the same files. Three walk-exits leaves are in plan.synthesis (INTAKE.md), and the working tree shows many issue folders mid-move. Parallel leaves already broke merge batches on `checksums.json` (verify-speed/CHART.md Destination). Wide cuts across skills raise that conflict rate. Order and chart size (S7) should be set with the open-leaf list in hand.
- M7 · Removed files must also leave consumer repos. framework:update had to be taught to remove files "a published release shipped and a later release dropped" (framework-update-clean/CHART.md). Consumer local edits block framework:update (walk-exits/forks/signposts.md question 5). Every deletion of a shipped file is a release event at each consumer. Networks in flight are drift-locked to stored plans and pinned renderers (satellite-network-simplify/CHART.md process-shape Q16).
- M8 · A skill size check contradicts its own contract. `scan-skill-shape.ts` `checkSize` refuses at 500 lines while `workflow/skill-shape-contract.md:43` calls the limit "a pressure signal ..., not a functional limit" (framework-check-review/CHART.md Off route). A text cut needs one of the two changed, or agents split skills to pass the scanner and total text grows.
- M9 · Copied rules with agreement checks are a standing design. `checkSubroutines` and `checkPhotoRuleSubroutines` exist only to keep two copies equal, and the recorded better shape is "one definition delivered by the context builder" (framework-check-review/CHART.md Off route). This is a class the map can count: every copy plus its agreement check is two parts that one source removes.
- M10 · Per-worker context is already measured in one place and the easy saving was not there. dev-assemble-batch loads 84,229 bytes and "all of it is declared guidance for the one unit type that worker has" (batch-library-selection/CHART.md). Cutting loaded bytes for that worker means cutting the guidance text itself (S4), not the selection.
- M11 · Paid API is ruled out. "Subscription only, no API pricing. No phase may call the paid Anthropic API" (satellite-network-simplify/CHART.md Constraints, 2026-09-25). Paired runs for S4 and S6 must run on logged-in harness accounts and will compete with normal work for subscription limits.
- M12 · The operator has stated the direction three times in three sessions: 2026-11-11 "Do we even need that many scripts and checkers all over the place? They're just blocking everything all the time" (framework-systemic-wins/forks/signposts.md), 2026-12-02 "reduce the code if possible, first" (issue-loops/forks/signposts.md Taken), and today. Each session answered with point charts. The risk to design around is a fourth session that again produces a list of small fixes. S2 and S7 are the two questions that allow whole removals.
- M13 · Standing answers that should carry without being asked again: this repo only with seeds to akrogon (2026-11-10), fix forward with no migration layer (walk-exits 5a), one implementation where job and input shape match (walk-exits 3a), delete legacy surfaces with no live caller (issue-loops 6a carried by walk-exits 7a), a guard goes with its part (2026-11-09 4a). The door can offer these as proposed answers in one line.

- M14 · The intake's blueprint count is wrong. "18 blueprint YAML files" (INTAKE.md Agent findings) are 17 test fixtures under `.claude/skills/design-create-mockup/test/` plus `.claude/schemas/blueprint.schema.yaml`. Real blueprints are 14 markdown files under `.claude/workspaces/<workspace>/blueprints/`: seo 5, website 4, landing-pages 1, pitch 1, strategy 1, global 2 (`_template` and `fixture-extension-proof`). That is 12 products. Workspace `apps` holds a `manifest.yaml` and no blueprint. Checked by `find` on 2026-12-03.
- M15 · Size sits in four places, so the map can start there. Counts are from a Haiku extraction and were not re-run by me. Hook tests: 199,586 `.ts` lines and 8,699 fixture files against about 43,759 lines of hook code (`.claude/hooks/tests`). Skill text: `dev-build-astro` 1.27 MB of markdown and `_shared` 1.0 MB, out of 6.66 MB. Subroutines: 562 markdown files, 2.8 MB, in 49 skills. Workspace files: `seo/satellite-network` holds 879 of 978. package.json has 235 scripts, 188 of them `test*`.
- M16 · No tool reports which skill, subroutine or phase a blueprint reaches. No script or file name contains orphan, unused, dead or unreferenced. The nearest parts answer other questions: `skill-dependencies.yaml` maps handoff keys to producer skills, `scan-skill-shape.ts` reports tracker rows for deleted skills, `validate-write-lane-reachability.ts` and `blueprint-call-refs.test.ts` were not opened. This backs M5: the reachability method has to be chosen or built before the map can call anything dead.
- M17 · About 15 of the 188 `test*` scripts are not reached from `framework:verify` by script name (for example `test:csp-spine`, `test:sanctions-register`, `hooks:parity`). Low confidence: some are wrappers or live-only runs. Each is either a free deletion or an unrun proof, and the map should say which.
- M18 · The consumer side is not visible from this checkout. `git remote -v` shows only `origin`. `tamdomasource` appears in `admin-factory-update` and its fixtures, not as a remote here. So no leaf can check a consumer's use of a part without N-B2.

Lessons from learnings/LESSONS.md are under "Lessons" at the end of this file.

## 3. Agent research, 2026-09-03 to 2026-12-03

Every row was opened and its date read from the page. "Summary-based" marks numbers that came from an extracted summary of a long page and were not read verbatim.

| # | Author or team | Title | URL | Published | Finding | Moves |
|---|---|---|---|---|---|---|
| R1 | Diane Sarkis, Anthropic Applied AI | Building agents: When to fold subagents into your main agent loop | https://claude.com/resources/articles/building-agents-when-to-fold-subagents-into-your-main-agent-loop | 2026-10-22 | Routers, planners and domain subagents fold into one loop with skills and tools. Keep a subagent only for measured context bloat, parallel work in fresh contexts, or tool-choice trouble. One customer ran about 2x faster. Fold one at a time and keep the subagent if the folded run scores worse. In their own sample a fold broke a passing process in one run of two. | S6 toward S6b. S3 toward paired runs. S4 toward S4a |
| R2 | Katrina Drozdov, Vals AI | Do Agent Teams Pay Off? A Case Study on Vibe Code Bench | https://www.vals.ai/blogs/multi-agent-vibe-code-bench | 2026-10-09 | Agent teams cost 1.8x to 5.1x a single agent across GPT 6 Sol and Claude Opus 5.5. One of four team setups gained a significant score (+7.3 points). Raising effort on a single agent gained more (+11.4). Each setup ran once. | S6 toward S6b. S1 (effort and model choice count as cost levers) |
| R3 | Zhiheng Lyu, Chengyu Yin, Lingming Zhang | When Are Parallel Subagents Effective for Coding? An Empirical Study on Repository Construction | https://arxiv.org/abs/2611.33893 | 2026-11-25 | Subagents add about 1 to 5 points at up to 3.8x cost on random tasks. They help when a single agent stops checking too early or a long session stalls. One added sentence to the single agent closed most of a 30-point gap. The gain shrinks with each newer model. | S6 toward S6b and away from S6c. S4 (one sentence can replace a structure) |
| R4 | Jiawei Li, Hoa Khanh Dam, Iftekhar Ahmed | When Single Agent Is Enough: Rethinking Multi-Agent Systems for Automated Code Review | https://arxiv.org/abs/2611.23283 | 2026-10-24 | One agent with 18 reviewer prompts merged scored higher on review quality than the 18-agent system and used about 1,600 tokens per case against about 47,000 (summary-based). GPT-4o-mini, Java, LLM judges. | S6 toward S6b for review and check lanes. Weak evidence for current models |
| R5 | Zhivar Sourati and 8 others (Oracle AI, USC, UPenn) | Same Context, Different Agents: A Behavioral Study of Semantic Layers, Multi-Agent Orchestration and Memory Compaction in Data Agents | https://arxiv.org/abs/2610.20959 | 2026-10-14 | Orchestration cost models that already investigate 5 points and gave models that answer too early 23 points at four times the cost. No context technique raised accuracy for agents that already investigate. Seven models, 1,514 tasks, data tasks and not coding. | S6 toward S6b: the value of a fork depends on the model in that slot |
| R6 | Hongyixuan Yuan and 7 others | RepoClean: Evaluating Coding Agents on Repository-Level Obsolete Code Cleanup | https://arxiv.org/abs/2611.30350 | 2026-11-23 | On 200 cleanup tasks the best model resolved 23%. All seven models broke passing tests (115 runs). Without an explicit cleanup request, deletion coverage fell 28 to 37 points. One agent deleted a needed interface and wrote a self-test that only checked it was gone. Python, one harness, no Anthropic model. | S3 away from S3c. S1 away from S1c. S7 toward named deletion lists per leaf |
| R7 | Yu Cheng and 5 others | An Empirical Study of Agent Skills' Downstream Utility | https://arxiv.org/abs/2610.08875 | 2026-10-06 | The same skills helped some model and harness setups and hurt others on 36.78% of tasks. Ordering skills by stage plan or dependency beat use order alone. | S4 toward S4a (prove per pinned model) and away from S4b's text-only audit |
| R8 | Gianmario Voria, Yutaro Kashiwa, Gemma Catolino, Fabio Palomba | Do They Do as They Are Told? Investigating Coding Agents' Adherence to Explicit Instructions in Context Files | https://arxiv.org/abs/2611.13709 | 2026-11-10 | Over 2,053 instructions mined from real commits, 54.4% were always followed and 37.3% never (summary-based). Process and architecture instructions were followed least. Observational, and about 71% of the measuring scripts were faithful. | S4 toward cutting process prose. S5 toward keeping checks for rules that must hold |
| R9 | Rikuto Tsuchida and 4 others | Do Coding Agents Follow AGENTS.md? The Effect of Policy Wording on Instruction Compliance | https://arxiv.org/abs/2611.04367 | 2026-11-03 | Conditional and prohibitive wording lowered compliance. The spread between wordings was 14 points on claude-opus-5 and 54 on claude-sonnet-5. One policy, 86 tasks, a 4-page paper under review. | S4 toward S4a: a text cut proven on the opus slots is not proven on the sonnet slots |
| R10 | Alexander Polomodov | The Agent Harness: How the Environment Around the Model Changes | https://polomodov.tech/en/2026-10-01-agent-harness-evolution/ | 2026-10-01 | Instruction text shrinks as models improve while enforced boundaries, verification, observability and permissions stay. Cites three self-reported cuts (Claude Code 80% of system prompt, WorkOS 95% of 10,700 skill lines, Vercel 80% of tools) and notes none is independently replicated. Recommends ablation per part and a ledger of the assumption each part encodes. | S4 toward S4a. S5 toward cutting form checks and keeping outcome checks. S3 toward ablation |
| R11 | Mehmet Murat Huyut | The Harness Is the Model: Agent Scaffolding Changes a Fixed LLM's Compliance with Banking Conduct Rules, Unevenly Across Models | https://arxiv.org/abs/2611.06116 | 2026-11-04 | Across five harnesses the spread inside one model was 11.5 points and nil in another. A same-model reviewer cut violations from 9.6% to 6.4% without more over-refusals. Open-weight models, simulated bank. | S5 and S6: weakens removing reviewer steps as a class. Supports per-lane proof |
| R12 | Luyao Wang and 13 others (ZTE) | Co-Sight Harness: Externalized Control Assets and Deterministic Enforcement for Long-Horizon Business Agents | https://arxiv.org/abs/2611.17696 | 2026-11-13 | On workflows over 200 steps, moving control into external assets with deterministic enforcement raised unattended completion from 50% to 100% on one domain and cut latency from 440 to 159 minutes. Vendor self-report, one domain measured. | S5 away from S5a for outcome checks on long walks. Weakens S6c |
| R13 | Sergey Rodionov (SingularityNET) | Improving Environment-Agnostic Agents: The Role of Scaffolding | https://arxiv.org/abs/2610.22289 | 2026-10-15 | One added instruction (stop and report) raised scores, and the gain shrank as model and effort rose: +7.3 points at GPT-5.5 high, +1.4 at GPT-5.6-sol max (summary-based table). Gains came with 2% to 52% more tokens. | S4: scaffolding text buys less on the strongest slots. S1: cost of text is measurable |
| R14 | Sean Weldon, summary of a talk by Jediah Katz | Is the Agent Harness Dead? | https://www.sean-weldon.com/blog/2026-10-22-is-the-agent-harness-dead-jediah-katz-spacexai | 2026-10-22 | Secondary and AI-assisted. Claims two studies found harness choice did not move coding scores but did move cost per task, and that sandboxing, state, permissions and cost levers remain. Reports a non-coding harness that is adding guardrails. The studies were not opened. | S1 toward counting cost. S5 weakly. Low weight |

Outside the window, cited by rows above or one day off. Listed for the door, not counted as in-window evidence:

- Thariq Shihipar, Anthropic, "The new rules of context engineering for Claude 5 generation models", https://claude.dev/blog/the-new-rules-of-context-engineering-for-claude-5-generation-models/ , 2026-07-24. "We removed over 80% of Claude Code's system prompt for models like Claude Opus 5 and Claude Fable 5 with no measurable loss on our coding evaluations." The evals are not public. Moves S4.
- R15 · Vansh Wahi, "LLM-as-a-Judge Is Not an Oracle: Why Self-Improving Agents Need Deterministic Guardrails", https://arxiv.org/abs/2609.02246 , 2026-09-02 (one day before the window). Position paper from production loops: "a 100% pass rate concealing 68% true capability", and a broken prompt promoted because a silent parser fallback raised the metric. Moves S3 and S5.
- Gen Dong and 5 others, "Agent Skills Can Be Harmful", https://arxiv.org/abs/2608.11888 , 2026-08-12. Of 182 skill-caused efficiency regressions, excessive verification accounts for 67 and heavy pipelines for 30. Prompt length alone does not explain them. Moves S4: cut procedure, not only words.
- Addy Osmani, "Audit your Agent files", https://addyosmani.com/blog/audit-your-agent-files/ , 2026-08-27. Rules get added after each agent error and never removed. Put must-hold rules in a test, hook or permission and not in prose. Moves S4 and S5.
- Su Wang and 7 others, "Phantom Guardrails", https://arxiv.org/abs/2607.13083 , 2026-07-13. An add-only loop keeps a guardrail for a failure that never happened. Matches the lesson-to-check loop named in issue-loops/forks/signposts.md Taken.
- "At Equal Inference Cost, Multi-Agent Structure Does Not Beat a Single Frozen Agent", https://arxiv.org/abs/2609.04217 . The page shows 2026-06-25 against a 2609 identifier. A 7B model on non-coding tasks. Not used.

Searches that found nothing usable in the window:

- Simon Willison on subagents: his sub-agents tag has no entry dated in the window.
- A measured study of test-suite bloat or maintenance cost from agent-written tests: only vendor posts and one July paper that says the cost is unknown.
- A controlled study of tool count in the window: none. The only figure is R1's "30-50 tool definitions".
- A write-up of hooks or deterministic checks blocking valid agent work: none. Practitioner posts in the window argue for more enforcement.
- Primary posts from Cursor, Cognition, OpenAI, Sourcegraph or Amp on removing scaffolding: none found, only second-hand mentions.
- A study of verification or eval cost for agent frameworks in the window: none direct. R2, R3 and R13 report cost as a side measure.
- An automated digest (kenashe.ai, 2026-09-22) was opened and discarded: machine-written, no source links.

Net reading for the door: the in-window evidence agrees on three points. Extra agents cost 2x to 5x and pay only in named cases (R1 to R5). Instruction text buys less on stronger models and its effect differs per model (R7, R9, R13). Deleting code and judging by a green suite are both unreliable without a named proof (R6, R15). It does not support removing deterministic checks on outcomes (R11, R12).

## 4. Needs rows

- N-B1 · The operator's keep, freeze or delete mark for each workspace and blueprint (S2a). Operator-only knowledge. Needed before the map ranks anything. Consumer: the map and the split.
- N-B2 · Read access to consumer repos, only if S2c is taken or a leaf must confirm that no consumer uses a part. The cross-client read risk is still pending as N9 (issue-loops/forks/signposts.md Needs). Consumer: deletion leaves.
- N-B3 · The operator's decision on check classes (S5a) or on each named check (S5b). A change to what blocks is the operator's under check-retirement 2a. Consumer: every leaf that removes a blocking check.
- N-B4 · A volume limit for paired runs if S4a or S6b is taken. The standing grant (2026-11-23, 3b) covers the launches. It names no cap, the runs use subscription limits shared with normal work, and the paid API is ruled out (M11). The earlier USD 15 session cap (framework-systemic-wins N1) predates the standing grant. Consumer: text and fold pilot leaves.
- N-B5 · Live proofs in lanes with outside effects. A cut in deploy, domain, analytics, forms or DataForSEO lanes cannot be proven free. Still pending from earlier sessions: Google OAuth keys (N5) and a Cloudflare deploy token grant (N7). Recommended default: those lanes get only cuts provable on fixtures. Consumer: any leaf in those lanes.
- N-B6 · The operator's Chrome session for lanes that read Google through claude-in-chrome (arch-extract-competition-data). A paired run there needs the operator's browser. Consumer: IA and competition lane leaves, if cut.
- N-B7 · Release to consumers. Publishing a release that deletes shipped files reaches every consumer on the next framework:update (M7). The publish is an outward effect and stays with the operator. Consumer: the first deletion leaf that ships.
- N-B8 · Seeds into akrogon only (carried, 2026-11-10). No new authority needed unless the operator wants the merge-gate reds of M3 charted there.

## Lessons

learnings/LESSONS.md has 227 lines and no ids, so the line number is the reference. "Read" means I read the line. "Extraction" means a Haiku pass cited it and I did not re-read it.

- L1 · Proof on hand-made fixtures hides cross-part defects. About 10 satellite-network-simplify leaves each passed, then "live-replay's first real end-to-end run found 17 defects serially" (LESSONS.md:96, read). Design around it: each lane that gets cuts keeps one thin real walk and runs it early, not at the last leaf. Moves S3 and S7.
- L2 · Verify green does not mean every affected test ran. A changed output left a sibling test red "without anyone seeing it" because the proof named only new test files (LESSONS.md:200, read). The cheap stage has changed since, so the wording may be dated. Moves S3 away from S3c.
- L3 · Absence checks are weak proofs of a deletion. A "grep returns no match" check matched its own negative test (LESSONS.md:84, read). A negative detector can pass "because it cannot match the forbidden source at all" (LESSONS.md:183, read). "A negative control that never trips proves nothing" (LESSONS.md:203, read). Same failure as R6's agent that tested only for absence.
- L4 · Reference scans miss formats. "Reference-scan extension allowlists leave other text formats unchecked" (LESSONS.md:109, read). Backs M5 and M16.
- L5 · Removing a field fails silently downstream. "Removing a handoff field leaves `variants[].when` conditions on it permanently dead" (LESSONS.md:65, read). A removed input key stayed in the skill's kit docs (LESSONS.md:49, extraction). Cuts to handoff fields need a search of subroutine manifests and kit docs.
- L6 · Tests that pin wording will fight every text cut. A doc rewrite hit "a blocking selftest that pins the old wording verbatim" (LESSONS.md:52, read). Source-regex pins read "red on any restructure of the pinned shape" (LESSONS.md:173, read). These are form checks, so they are a natural S5a class and a cost for S4a.
- L7 · Stored plans are drift-locked. `checkDrift` halts `PLAN_DRIFT` on any changed recorded entry, so a planner or template change "breaks update replans and never repairs existing networks" (LESSONS.md:186, read). Frozen renderer bundles also depend on mirrored data and a pinned runtime list (LESSONS.md:37 and 172, extraction). Backs M7.
- L8 · Cost on record sits in repair loops. A model-judge repair loop "grew 39 to 101 entries" (LESSONS.md:189, read) and a repair lane "ran 10 repair rounds without converging" (LESSONS.md:11, read). Repair rounds per walk belong in the S1 baseline.
- L9 · What the lessons do not hold. No lesson records a deleted skill, script or test that was still in use, and none covers skill size or context cost (extraction, keyword search over the whole file). The repo has no recorded experience of a wide deletion to lean on, which is one more reason for S7a's order: free-proof deletions first, in small charts.
