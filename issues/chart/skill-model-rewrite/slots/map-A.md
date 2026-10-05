# Territory map, slot A (2026-10-05)

Written blind, before reading map-B or map-C. Framework HEAD 89714d0ae.

## Inventory facts
- I1 Size. 92 skills plus `_shared`, `_principles`, `_template`. 972 non-fixture markdown files, 5.0 MB (`find .claude/skills -name '*.md'` without test/fixture paths). By kind (overlapping paths): subroutines 2.23 MB, `_shared` 1.0 MB (181 shared libraries 776 KB, 31 shared subroutines 193 KB), SKILL.md 724 KB, kit 626 KB, phases 521 KB, libraries 503 KB. Biggest skills: dev-build-astro 642 KB, test-audit-backlink-portfolio 427 KB, write-content 416 KB, test-audit-technical-seo 251 KB, arch-create-analytics-config 202 KB, arch-create-ia 180 KB. (better-than-training, measured)
- I2 Prototype unit. arch-create-ia (173,591 chars) was one agent run: 22.2% smaller, all tests unchanged, 8 contradictions, 5 byte-locked templates, one dedupe that depends on SKILL.md always being injected (report.md U5). 5.0 MB is about 29 such units. (measured)
- I3 Model pins. 79 SKILL.md pin `claude-opus-5-5`, 14 pin `claude-sonnet-5-5` (write-content, write-batch, write-satellite-*, write-draft-*, write-network-link-plan, test-meta-tag-batch, meta-batch-slot-6..10). Effort: 60 medium, 19 high, 4 low. Style rules can differ by executing model (prototype G9: Sonnet 5.5 does more than asked). (measured)
- I4 Overlap with fork-context-size (handed off, not dispatched). paged-injection rewrites the inject line region of every handoff SKILL.md (brief criterion 5). component-build-split and route-required restructure dev-build-astro (whole-skill-default split into subroutines), test-audit-technical-seo, test-audit-design-impeccable and blueprint routes. analytics-early-install edits arch-create-analytics-config and dev-build-astro analytics. substrate-verify-route adds a test-verify subroutine. Rewriting these before those leaves land guarantees merge conflicts and rewrites text that is about to move. (inspected `issues/open/fork-context-size/*/brief.md`)
- I5 What tests prove. The prototype passed `hooks:selftest` 2044/0, parity, contracts:verify, skills:scan, sections:scan and skill fixtures. These check shape, parsed tables, scripts and gates. None runs a model on the rewritten text. A rewrite that changes what the model does passes every test. (report.md Tests; parser inventory pending from a search agent)
- I6 Byte-locked text exists. Frontmatter, the inject line, parsed tables (`render-ready-core.ts` reads arch-create-ia Classification rules), output templates, strict output examples. Each skill has its own set and no list of them exists. (report.md U3, U4)
- I7 Skill authoring path. `meta-create-skill`, `meta-update-skill-subroutines`, `_template` and `.claude/workflow/skill-shape-contract.md` define how new skills are written. If they keep the old style, every new skill reintroduces it.
- I8 Orchestrator text. `.claude/workflow/orchestrator.md` (141 lines) plus `orchestrator/`, `protocols/`, `guides/` are read by the main session, not injected into forks. The intake says "everything that is being injected", so whether they are in scope is open.

## Forks (material decisions)

- M1 Behaviour check (reshapes the most). Tests cannot see a behaviour change (I5). What proves a rewritten skill still does the same job?
  - a. Tests plus an independent information-loss audit per skill (prototype method: ledger, second agent checks ledger against diff). Cheapest. Proves facts survive, not that the model acts the same.
  - b. a plus a golden replay: run the old and new skill on the same recorded handoff(s), compare deliverables with a judge rubric. Real model cost per skill, needs one recorded handoff per route, judge noise.
  - c. a plus a replay only for high-risk skills (largest, Sonnet-pinned, client-facing outputs).
  - Research owed: Anthropic "build evaluations first" guidance, practitioner migration write-ups (agent running).
- M2 Contradiction authority. arch-create-ia had 8 in 180 KB. At that rate 5.0 MB holds about 200. The operator cannot rule on 200 one by one in rounds.
  - a. Evidence rule: the side that code, tests, blueprint contracts or a real deliverable enforce wins. The implementer records the evidence. Only ties go to the operator, batched per skill.
  - b. Operator rules on every one, batched per skill.
  - c. Implementer decides, reviewer checks.
  - Pitfall: a "fix" changes behaviour, which the target forbids ("without changing the skill process"). The two locks collide here and need one rule for which wins.
- M3 Order and leaf shape. "Skill by skill" (operator). Options: one leaf per skill (about 95 leaves), or per family (prefix), or by size. `_shared` and `_principles` are injected into many routes, so they change many skills' context at once. Rewriting `_shared` first or last changes how much retesting each skill needs.
- M4 Sequencing with fork-context-size (I4). a. All rewrite leaves blocked-by the whole fork-context-size issue. b. Only overlapping skills blocked, others start now, and every rewrite treats the inject line region as byte-locked. c. Rewrite first and let fork-context-size rebase (bad: its leaves are already written against current lines).
- M5 Rule set. G1-G10 from the prototype are a candidate. Where does the rule set live (a library injected into meta skills, `skill-shape-contract.md`, `_principles/principles-meta.md`), and is it checked? Function over form: a check can measure size and find duplicated rules, not judge style.
- M6 Size target as goal or result. "20-30% smaller" with "no information loss". If a skill is already dense (arch-create-ia SKILL.md only 7.8%, templates 0%), is less than 20% acceptable? Proposed: no-loss and tests are hard, 20-30% is the expected range reported per skill, not a gate. Needs operator confirmation since the lock names a number.
- M7 Scope. Which text counts: injected skill text only (I1), or also orchestrator and workflow docs (I8), CLAUDE.md, hooks' user-facing messages, test fixture markdown (no, they are inputs). Also client-facing text inside templates (AskUserQuestion prompts, deliverable templates): rewriting them changes outputs the client sees.
- M8 Model-specific style (I3). One style for both models, or Sonnet-pinned skills get the explicit-limits variant (G9)? Also, should pins themselves be revisited (out of scope unless asked).
- M9 Authoring path (I7). meta-create-skill, meta-update-skill-subroutines, `_template` and skill-shape-contract updated first, so new and updated skills follow the new rules. Otherwise the rewrite decays.
- M10 Byte-locked inventory (I6). Each leaf first lists its locked text (parsed, templates, examples, frontmatter, inject region). Built by grep of parsers once (shared), then per skill. Where does the shared list live?
- M11 In-flight consumer projects. A consumer mid-blueprint resumes with rewritten skills. If step names, log fields or deliverable headings change, resume or downstream skills that read those deliverables break. Rule needed: deliverable formats and names are byte-locked unless a contradiction fix says otherwise.
- M12 Prototype patch. Apply arch-create-ia's patch as leaf 1 after B's audit and the C1-C8 rulings, or redo it under the final rule set. Its rule set may change after M5.
- M13 Cost and pace. 29 prototype units of rewrite, plus audits (and replays if M1b). Is there a budget or a rate (one family per week), and can leaves run in parallel (no file overlap except `_shared`)?

## Practitioner questions
- Q-a What evaluation existed before the rewrite? Anthropic's skill guidance says to build evaluations before writing documentation (to verify, agent running).
- Q-b How do you stop an LLM rewriter from silently dropping a constraint? Ledger plus independent audit worked once (prototype). B's audit result decides whether it holds.
- Q-c Which instructions were there because an old model failed without them, and does the new model still need them? Removing them is the point, but each removal is a behaviour bet.
- Q-d Who owns each skill's correct behaviour when two files disagree?

## Pitfalls (lifetime)
- P1 Silent behaviour change that passes tests (I5). Removed by M1.
- P2 Contradiction fix changes process (M2). Removed by an evidence rule and recording each fix as a behaviour change in the leaf.
- P3 Dedupe that relies on injection order (U5). Breaks when routes change (fork-context-size) or a route injects kit without SKILL.md. Removed by a rule: dedupe only into text every route of that skill always receives, checked by the injector test.
- P4 Byte-locked text changed (I6). Removed by M10 inventory and existing parsers' tests.
- P5 Merge conflicts with fork-context-size (I4). Removed by M4.
- P6 Style decay through meta skills (I7). Removed by M9.
- P7 Over-trimming for Sonnet (G9): removing explicit limits makes Sonnet-pinned skills do more than asked. Removed by M8.
- P8 Rewrite drift across 95 leaves (different implementers, different density). Removed by one written rule set (M5) and one audit method.
- P9 Client-facing text changes (M7).
- P10 Resume break in consumer projects (M11).
- P11 Removing a "why" makes a hard rule look optional (G6 keeps one short reason).
- P12 Rewrite of `_shared` changes many skills at once; a regression shows up far from its cause. Removed by M3 ordering and per-skill rerun of tests after any `_shared` change.

## Proposed order
M1 (behaviour check) first, since it sets cost, leaf shape and what "done" means. Then M2 (contradiction authority), M4 (sequencing), M7 (scope), M5+M9 (rule set and authoring path), M3 (order and leaf shape), M6, M8, M10, M11, M12, M13.

## Addendum (still blind): research and parser inventory, 2026-10-05

Research (better-than-training, read 2026-10-05 and re-checked by A):
- R1 code.claude.com/docs/en/skills: baseline check = realistic prompts in fresh sessions with and without the skill; the `skill-creator` plugin runs A/B with graders and exits non-zero below a threshold. After compaction Claude Code keeps the first 5,000 tokens of each invoked skill (25,000 total). SKILL.md under 500 lines. Changes M1 (a ready A/B tool exists) and adds pitfall P13 (rules past the first 5,000 tokens can drop after compaction in long forks).
- R2 platform.claude.com/.../agent-skills/best-practices: "Create evaluations BEFORE writing extensive documentation", checklist "At least three evaluations created" and "Tested with Haiku, Sonnet, and Opus". Degrees of freedom: low-freedom exact text for fragile operations. It still suggests "MUST filter" when a rule is missed. Changes M1 toward b and M5 (emphasis is a tool for missed rules, not banned).
- R3 (agent-reported, not re-checked by A) Opus 5.5 and Sonnet 5.5 prompting pages: remove "think carefully" and reasoning-output instructions (reasoning_extraction refusals), remove "double-check" lines on Opus, keep verification for Sonnet 5.5 at low effort, Sonnet 5.x reads literally and does not generalize a rule to other items. Changes M8: style differs by model and effort.
- R4 (practitioner, agent-reported) Thariq Shihipar (Anthropic, claude.dev blog 2026-07-24): cut 80% of Claude Code's system prompt with no eval loss, root cause of failures was contradictions across prompt, skills and CLAUDE.md. SkillsBench (arXiv 2602.12670): compact curated skills +19.0, comprehensive +0.7, self-generated skills -8.1. Verint and Jahani et al.: automated rewrites did not beat or undermined the baseline. obra (Jesse Vincent) writing-skills: no skill edit without a failing test first. Changes M1: an LLM rewrite without paired evals is the measured failure mode.

Parser and test inventory (better-than-training, search agent with file:line, A spot-checked render-ready-core):
- R5 Blocking text checks beyond tests: `validate-yaml-frontmatter.ts` (description 200-600 chars, required keys), `scan-skill-shape.ts` (500-line cap, exact cross-skill-lane sentence, input shape), `contracts-verify.ts` (effort/model oracle), `default-browser-policy.ts` (negation wording exempts WebFetch/playwright mentions, so rewording a "do not" can create a violation).
- R6 About 25 test files assert literal sentences in skill text (analytics-config-contracts, extension-selection-flow, page-assembly-fidelity-carrier, orchestrator-wrapper, context7-connector, strategy-output-relocation, inject-context library sets, seo-spider, cf deploy HALT codes, satellite content and cadence verifiers, test-satellite-network-blueprint). Tests that execute ```bash blocks in skill text: context7-connector, dev-build-emdash route-fidelity.
- R7 Silent parser: `render-ready-core.ts:24,56-77` returns an empty set if `**Classification rules:**` is missing; no test fails. Pitfall P14: some locks fail silently, so "tests pass" cannot prove locks held.
- R8 meta-batch-slot-1..10 SKILL.md are generated by `make-batch-slots.sh` and must be byte-identical (`skill-effort-pins.test.ts:208-240`). Rewrite the generator, not the files.
- R9 Consumers get skills by git checkout of a release ref (`admin-factory-update/scripts/run-factory-update.ts:852`), refusing local edits. In-flight consumer resume risk (M11) is real.
- R10 Only manual live runners exercise a model (run-effort-guard-live, run-satellite-live-replay, run-batch-lane-trace); none is in `framework:verify:core`. Confirms I5.

New pitfalls: P13 compaction keeps 5,000 tokens per skill (R1). P14 silent parsers (R7). P15 generated skills edited by hand (R8). P16 a literal-sentence test passing proves only the sentence, so tests could pin bad text in place (R6); a contradiction fix may require changing a pinned sentence and its test together, which conflicts with "passes all existing tests".
