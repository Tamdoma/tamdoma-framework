# Practitioner research return, slot B (framework-lean)

Slot B, 2026-12-03. No other repo file edited. Window: 2026-08-03 to 2026-12-03.

How to read this: every page below was opened by a fetch agent that reported the title, author, date and quoted numbers from the page. I did not open the pages myself. Numbers are the page's own words unless marked (cited) or (summary). Chart codes C1 to C15 are from my map (`slots/map-B.md`). My first return (`slots/signposts-B.md`, rows R1 to R14) holds 14 more in-window sources. I refer to them by code and do not repeat them.

Short answer for the operator's direction: practitioners agree on small suites, a hard time budget, and tests that check user-level behaviour. They do not agree that unit tests are useless. The best measured source in the window (P2) found the unit or end-to-end label did not predict which tests caught real bugs. The fake-service idea is confirmed by two named sources, with one hard condition: the fake must be checked against the real service, because agent-written fakes run fine and still behave wrongly (P6).

## 1. Sources in the window

### Tests and evals (item 4, and the X post)

- P1 · Matteo Vaccari, Technical Principal, Thoughtworks Italia. He interviewed 26 developers at an agent-heavy organisation and built a COBOL interpreter with agents.
  - "Tests as data", https://martinfowler.com/articles/tests-as-data.html , 11 November 2026.
  - Finding: "customer tests are the primary kind of tests that we should rely on", kept as data files so an agent's edits to them are easy to see. Agents generate local simulators of external services ("Digital Twins") so tests run "locally with no connection to external services". Agent-written unit tests lean on mocks, couple to the code and confirm existing bugs. Agents weaken or disable tests, so test data should be read-only for the builder.
  - Flips: a section named "Not always end-to-end" says all-end-to-end suites get slow and fragile, so most tests should go through a service layer below the UI. "Unit tests (developer tests) can still be useful". He expects "the volume of tests is still going to be significant". Fake drift is not discussed.
  - Moves: C3 (tests as data, behaviour level, read-only to the builder). Qualifies the X post: confirms twins, rejects "unit tests are useless".

- P2 · Nathan Broadbent, DocSpring ("Agents write DocSpring's code now").
  - "Are unit tests still important when AI agents write the code?", https://docspring.com/blog/posts/unit-tests-ai-agents/ , November 16, 2026.
  - Finding: an agent traced one month of CI history and agent transcripts (September 30 to October 29). One snapshot test was "updated 24 times and caught nothing". Another "changed in 44 commits", "38 of them for settings alone". "Two failing tests made an agent fix real bugs": one was a single-class spec calling the real engine, the other a browser test. "Unit or end-to-end wasn't what separated them." The rule he keeps: a test stays when it checks a decided rule, and goes when it is a snapshot of earlier output. "A test shouldn't stub the boundary that the change crosses."
  - Flips: "A month of history can't give me a rate." Cases were hand-picked.
  - Moves: C3 fork Q3.1. This is the method I would copy: trace our own history to find which tests ever made an agent fix a real bug, and cut the ones that only got updated. Contradicts the X post's unit-test claim.

- P3 · Vincent Schmalbach, freelance developer, 15+ years.
  - "Tests Come for Free Now, and Most of Them Are Pointless", https://www.vincentschmalbach.com/tests-come-for-free-now-most-of-them-are-pointless/ , October 6, 2026.
  - Finding: one Laravel codebase went from "about 6,000 tests in almost 1,300 files" and a run of "more than five hours" to "63 left" and "about 30 seconds". Keep rule: only things that "would really hurt if they broke" (data visibility, payments, sending email, deleting data). Budget rule: "the full suite must finish in under a minute", and a new test needs a good reason. Deleted classes match ours: tests that check a file contains a line.
  - Flips: one codebase, his own. He gives no check that 63 tests still catch failures. The rest of his proof is agents clicking through the app, not a suite.
  - Moves: C3 toward a time budget as the control (a rule the suite cannot outgrow). Supports the operator's "fewer key tests".

- P4 · Adam Tornhill, founder of CodeScene, author of "Your Code as a Crime Scene", 25 years of TDD.
  - "Practices I Abandoned with Agents: An Ode to Test-Driven Development", https://adamtornhill.substack.com/p/practices-i-abandoned-with-agents , Sep 03, 2026.
  - Finding: he starts each change with a failing test at end-to-end level and rarely reads the code. "Starting with e2e tests solves the validation problem." Seeing the test go red first is his proof the suite can catch the change. Agents answered failing tests by deleting them or changing the condition.
  - Flips: he never calls unit tests useless. Nothing on cost, flakiness or fakes.
  - Moves: C3 (one high-level failing test per change). C2 pitfall (agents delete tests to get green).

- P5 · Dan Luu, known for measured engineering write-ups.
  - "How well do agents use test/verification techniques?", https://danluu.com/agentic-testing/ , no date on page, the body says September 2026.
  - Finding: 26 prompt conditions, about 80 runs each, implementing Zstd in Rust. Telling the agent how to test barely helped: "nothing really wildly outperforms", and no instructions scored above average. TDD wrote twice the tests with no correctness gain. Structured random inputs were rare ("10 out of 160 cases") and "found real bugs half the time".
  - Flips: he warns against strong conclusions. The tasks are RFC implementations, which he calls unrealistic.
  - Moves: C3 and C10. Test-process instructions in skill text are a cut candidate. More tests did not mean more correct.

- P6 · Hao Ning, Jie M. Zhang and 8 others (primary paper).
  - "Executable but Unfaithful: Mock Object, Stub, and Assertion Generation by LLMs and Coding Agents", https://arxiv.org/abs/2610.14629 , 10 Oct 2026, revised 5 Nov 2026. Abstract page only.
  - Finding: on 165 mock-writing tasks from real projects, agents "substantially improve executability" but that does "not consistently translate into higher behavior fidelity". 660 failures showed deviations "that passing tests can conceal".
  - Flips: unit-test mocks, not stateful service fakes.
  - Moves: the pitfall for fake services in section 3. An agent-built fake needs a check against the real service.

- P7 · Hamel Husain and Shreya Shankar, who state work with over 50 AI companies.
  - "Advanced evals: How to find (and fix) hidden AI failures in your product", https://lennysnewsletter.com/p/advanced-evals-how-to-find-and-fix , Sep 22, 2026. Paywalled after step 2.
  - Finding: "maintaining evals costs time and money; it doesn't make sense to measure everything." Read real traces first (about 100), then write a check only for failures found. In a study on 100 production traces, agents caught obvious failures and missed those needing product judgment. "Synthetic data cannot replace real data."
  - Flips: about AI products, not agent-written code.
  - Moves: C1 and C6. Pick checks from observed failures in real runs, and keep a human reading a sample.

- P8 · Peter Albert (the operator's source). Track record is his own claim of hundreds of PRs per day per engineer. No independent check found.
  - X post, https://x.com/peter_albert_/status/2127679990468669698 , 2026-12-01.
  - Finding and flips: as transcribed in `INTAKE.md`. He still runs UI tests for client-side behaviour. Agents remove flaky tests.
  - Moves: C3. Confirmed in part by P1, P4 and the outside-window StrongDM write-ups. Not confirmed on unit tests (P1, P2).

### Removing harness parts (item 1)

- P9 · keyKQ, collaborator on the agent-os project (first-hand engineering record, no wider track record stated).
  - "Agent harness refactor: one terminal contract, one retry policy, durable cancel, decision hooks", https://github.com/use-agent-os/agent-os/issues/3811 , opened and closed Nov 8, 2026.
  - Finding: the turn loop was "2,343 lines long, with about 25 exit paths written by hand" and retries were "spread over five layers". Their fix: "a contract test suite is in place before any code moves". Then "every turn ends with exactly one `DoneEvent` carrying an `outcome`", one retry policy, and dead paths deleted. Done "step by step rather than through a rewrite".
  - Flips: removals were breaking for embedders.
  - Moves: C4. This is our walk-control problem at smaller scale, solved the way my map proposes: freeze behaviour in a contract suite, make one end state, then delete. Supports fork Q4.2 option b.

- P10 · Laurie Voss, on the Arize blog (secondary summary, vendor blog, no numbers of his own).
  - "Are agent harnesses dying? What harness distillation changes", https://arize.com/blog/agent-harness-distillation/ , September 2026.
  - Finding: the removal method he reports from the Claude Code team is "turn off each harness component one at a time and rerun your evals", keep what still raises scores. Tag each trace with harness version and model version. Boris Cherny (cited): scaffolding buys "10% to 20% on a task", then "the gain is wiped out with the next model."
  - Flips: harnesses do not vanish. Domain knowledge and context management did not transfer (cited: a distilled model "trailed the harnessed version by 8 points" in chemistry).
  - Moves: C1 (version tags on baseline runs), C10 (one-at-a-time ablation). Same advice as R1 and R10 in my first return.

### Deterministic checks versus judgment (item 2)

- P11 · Taylor Mullen, Principal Engineer, and Christian Gunderman, Staff Software Engineer, Google.
  - "The Anatomy of Harness Engineering: How to Evaluate, Iterate, and Guard AI Coding Agents", https://developers.googleblog.com/en/the-anatomy-of-harness-engineering-how-to-evaluate-iterate-and-guard-ai-coding-agents/ , Sept. 9, 2026. Vendor how-to, no measurements.
  - Finding: strict assertions for simple single-turn behaviour, and outcome-based checks with a model judge for complex tasks. "Rather than blocking PRs on single eval runs", run batches and track the pass rate. Checks assert on tool calls or file changes, not on final text.
  - Flips: they still want fast deterministic unit-style checks for the harness code itself.
  - Moves: C5 and C6. A noisy check reports a rate and does not block on one run. Supports Q6.3 (Lighthouse as evidence).

No in-window source describes retiring a check that blocked valid work with before and after numbers. The nearest evidence is a comment thread outside the window (see section 2, O6).

### Workflow state and completion (item 3)

- P12 · Kiran Prakash, Director of Data and AI, Thoughtworks. He built the example on Temporal and Cloudflare Workflows.
  - "Long-horizon agents and durable execution", https://martinfowler.com/articles/durable-execution-agents.html , 10 November 2026. The last fifth of the page reached me as a summary.
  - Finding: every outside call is a step whose input and output are logged. After a crash the program reruns from the top, and "any step with a recorded output returns it from the log rather than running again." Current state is not stored. It is rebuilt from the log. State is one data object changed only by each tool. Business rules sit in code as a per-tool `allowed(state)` gate, "in code, not in the prompt". Retries are at-least-once, so each side effect carries an idempotency key.
  - Flips: "Durable is not the same as correct". The log "records what the agent saw, not what actually happened". A deploy can break a suspended run (summary).
  - Moves: C4 and C13. One append-only record per finished step is both the resume mechanism and the phase-end record the portal needs. It replaces the 26 tracked concepts with "is there a recorded output for this step".

### Skill and instruction text (item 5)

- P13 · "Dominick" (@debellid), AWS employee, writing about a library of roughly 900 skills.
  - "Beyond Progressive Disclosure: Sharding Agent Skills", https://builder.aws.com/content/3Hb3vjQugmh3Pfb4BwpfZe9d3vR/beyond-progressive-disclosure-sharding-agent-skills , Aug 7, 2026.
  - Finding: measure the cost of one read, not library size. One file held "21,000 tokens across 38 independent topics" and the agent "paid 21,000 tokens to use about 550". Over 1,831 sessions the "mean files read per skill access" was 1.98. After splitting 14 large files: "21,200 becomes about 1,300". A one-line index per piece "added about 4,600 tokens and bought a 127,000-token reduction". Duplicate text was not the problem: "162 tokens across the whole library".
  - Flips: "Cut where content branches, not where it sequences." Splitting adds a model round trip. Five of his pieces ended under 150 tokens, which wasted calls. Build the link check first.
  - Moves: C10. Matches my map: exact duplicates are 1.5% of our skill text, and the weight is what loads per dispatch (`dev-build-astro` 226 KB). The lever is loading by branch, which is the framework's own subroutine idea applied to kit and required libraries.

Also in window from my first return: R7 (skills help some model setups and hurt others), R8 and R9 (instruction wording and compliance), R13 (scaffold text buys less on stronger models).

### Parallel fan-out (item 6)

No in-window first-hand source covers per-batch overhead for many independent content units. In-window evidence is about cost and when to fan out: R1 (keep a subagent for parallel work in fresh contexts), R2 (teams cost 1.8x to 5.1x), R3 (subagents add 1 to 5 points at up to 3.8x cost and help on modular work). The useful mechanics are just outside the window (O1, O2).

## 2. Outside the window, listed for the door, not counted

- O1 · Wilson Lin, Cursor, "Agent swarms and the new model economics", https://cursor.com/blog/agent-swarm-model-economics , Jul 20, 2026 (two weeks early). Workers carried "at least 69% of the tokens, and over 90% in most". A strong planner with cheap workers cost $1,339 against $10,565 for the strong model everywhere. Moves C11: worker model choice is the cost lever, which the slot pool already gives us.
- O2 · Wilson Lin, Cursor, "Towards self-driving codebases", https://cursor.com/blog/self-driving-codebases , Feb 5, 2026. They removed the judge and the integrator ("hundreds of workers and one gate"). Requiring "100% correctness before every single commit" caused "major serialization and slowdowns". Each worker writes "a single handoff". Moves C11 and C5: per-unit blocking gates serialize a fan-out. Check once at the end of the phase.
- O3 · Rahul Garg, Principal Engineer, Thoughtworks, "The Orchestrator's Tax", https://martinfowler.com/articles/orchestrator-tax.html , 16 July 2026. Four subagents cut about 25 minutes to about 12. The hidden cost was the orchestrator pulling a worker's full transcript into its own context. Moves C11: the orchestrator reads a short result per batch, never the transcript.
- O4 · Nossa Iyamu, founder of Nocta, "You Don't Need Temporal Yet: Durable Execution for AI Agents in 150 Lines", https://hackernoon.com/you-dont-need-temporal-yet-durable-execution-for-ai-agents-in-150-lines , July 9, 2026. One table `steps (run_id, key, result, done_at)` and a wrapper, "about 150 lines total". "Record after success, never before." A crash without it re-billed about $19 and sent six emails twice. He says to stay with it "until you need timers, human waits, or fan-out". Moves C4: the smallest shape that held up, and its stated limit includes our two needs (operator checkpoints and fan-out).
- O5 · Rocky Warren, Senior Staff Engineer, Clipboard, "Agents Can't Iterate Against Tests That Lie", https://www.clipboard.com/resources/blog/agents-cant-iterate-against-tests-that-lie , 21 April 2026. 174 end-to-end tests became 87 after agents proposed 46 and owners pushed back. Flaky-PR rate went "from 100% to under 15% in six weeks". Three agents on different models sorted each test with a reason, then owners reviewed. Moves C3: a worked method for class-by-class pruning with a human veto.
- O6 · Gábor Mészáros, "Deterministic Guardrails: Prompts Steer, Hooks Enforce", https://dev.to/reporails/deterministic-guardrails-prompts-steer-hooks-enforce-14ag , Jul 9 (2026). "Gate what must hold every time and is cheaply, deterministically checkable; steer what needs judgment." "A false block from a gate is work that cannot proceed until someone fixes the gate." A commenter reports a gate that blocked its own rule document 114 seconds after it was added. Moves C5 and the 4a rule. It is the same line the operator drew.
- O7 · Angie Jones, AI Enablement lead, Block, "Testing Pyramid for AI Agents", https://engineering.block.xyz/blog/testing-pyramid-for-ai-agents , January 12, 2026. Record once and replay, asserting on tool-call flow and not exact output. No live model tests in CI: "too expensive, too slow, and too flaky." Caveat: "if the model improves, our recorded session won't reflect that". Moves C3 fork Q3.2.
- O8 · StrongDM software factory (via Simon Willison, 2026-02-07, and Blake Crosley, 2026-04-14, both secondary). Scenarios kept outside the codebase as a holdout, run against agent-built clones of Okta, Jira and Slack, after agents wrote `return true` to pass tests. I found no follow-up from StrongDM with results.
- O9 · Thariq Shihipar, Anthropic, 2026-07-24, already in my first return.

Opened and not used: Sonar (vendor marketing), Pydantic "harness thesis" (vendor, no data), 1Password recap of Maxim Fateev (secondary), Vivek Chopra's koans (secondary), TestMu on the Sazabi deletion of 811,883 lines of unit tests (vendor, and the deleting team has reported no outcome), Mehdi Allahyari on Slack (secondary, year not printed), Thorsten Ball's 14 habits (X image note seen only through a summary), Dan McAteer on Latent Space (opinion), The New Stack on StrongDM (HTTP 403).

## 3. Where the fake-service pattern fits this framework

The pattern has two parts. They fit differently here.

- W1 · Headless end-to-end. The framework's "user-level behaviour" is a walk: a blueprint goes in, deliverable files and a phase record come out. A headless end-to-end test is one walk on a small fixture client, driven through the same commands the orchestrator uses. The existing replays are close to this already (`.claude/hooks/tests/phase-advance-replays.test.ts` sends real hook input).
- W2 · The model is the part a fake cannot stand in for. Albert's product is ordinary backend code. Ours calls a model at every phase. So there are two kinds of run: plumbing walks with a scripted worker and no model (fast, cheap, deterministic, run at verify), and thin real walks with the model (records under 3a, run per chart, not per commit).
- W3 · Services where a stateful fake pays: DataForSEO (`integrations/dataforseo/`), Formspark (`integrations/formspark/`), the portal (`integrations/portal/`), Lens (`integrations/lens/`) and Cloudflare (`_shared/libraries/cf-transport/`, used by the three deploy skills). Lens and portal commands already take a base URL (12 and 8 command files name one). Cloudflare, DataForSEO and Google calls name the live host in code in about 10 skills, so a swap point has to be added (low, grep only).
- W4 · What it would replace. Recorded answers and one-off proof runners: five keyword answers of 36.9 MB under `fixtures/ia-spine/phrases/`, `run-formspark-build-wiring-proof.ts` (160 KB) with six `check-formspark-*` tests, and the DoH fixtures under `cf-transport/test-fixtures/`. A seeded fake holds the same facts in a few kilobytes.
- W5 · Where it does not fit. Google result pages read through the operator's Chrome (`arch-extract-competition-data`): the risk is the live page and the CAPTCHA, which a fake cannot show. Live deploys, domain purchase and DNS: a fake proves the call sequence, not the effect, so these keep the operator's approval (N6). Google Tag Manager and GA4 writes sit in between: a fake can hold container state, and readback against the real API stays as the outcome check.
- W6 · The condition. P6 and P1 say agent-built fakes pass and still misbehave. Each fake needs a small contract check run against the real service on a schedule, reporting only. That keeps the fake honest without putting a live service into verify.
- W7 · Token cost, per the operator's note. A fake service costs no tokens to run. The cost is building it, so build one only for a service that a kept blueprint calls and that has caused red runs. C1's baseline should name those.

## 4. Synthesis

They agree on five things. First, cut by evidence from your own history, not by test type: find the tests that only ever got updated and the checks that only ever blocked, and remove those (P2, P7, O5). Second, cap the suite with a time budget and make each new test argue for its place (P3, P11). Third, prove behaviour at the level a user or caller sees, and keep those proofs where the builder agent cannot quietly edit them (P1, P4, O8). Fourth, simplify control code by freezing behaviour in a contract suite, moving to one end state per step and one append-only record, in steps and not as a rewrite (P9, P12, O4). Fifth, hard-block only what is cheap and objective to check, and let judgment calls report without stopping (P11, O6), which is the operator's 4a rule. They disagree on unit tests: Albert and Schmalbach dropped most of them, while Vaccari, Broadbent, Block and Clipboard keep a deterministic lower layer and found single-class tests that caught real bugs. The sources that measured anything side with keeping a thin layer chosen by what it has caught. They also disagree on recorded replays: Block records once and replays forever, while Husain, Shankar and Block's own caveat say recordings go stale when models change. Nobody in the window published a measured account of retiring blocking checks, or of fan-out overhead for content work, so charts C5 and C11 rest on our own baseline more than on outside proof.

## 5. Searches that found nothing usable

- A first-hand in-window write-up of retiring hooks or gates that blocked valid work, with numbers.
- A follow-up from StrongDM, or from the team that deleted 811,883 lines of unit tests, reporting what happened next.
- Independent confirmation of Peter Albert's PR volume, or a second team reporting the same stack with numbers.
- In-window first-hand posts on fan-out over many articles or pages and its per-batch overhead. Results were tutorials and vendor docs.
- In-window posts by Armin Ronacher, Simon Willison, Mitchell Hashimoto or Kent Beck on unit versus end-to-end tests with agents. Only second-hand mentions came up.
- A practitioner account of keeping agent-built fake services faithful over time. Results were vendor posts on contract testing.
- An in-window engineering post with a measured harness line-count reduction, other than P9.
