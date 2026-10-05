# Fork: conservation and proof (K1 + K8)

## Question
What counts as "no information loss", what wins when it collides with 20-30%, what the 20-30% is measured on, and what proves a rewritten skill lost nothing and still behaves the same?

## Carries
Locks: target 20-30% with no loss, contradictions fixed (CHART.md Forks taken). Operator prototype brief: "without sacrificing any information ... without actually changing the skill process" (INTAKE.md). Map: slots/map-merged.md E4, E5, E10, E14, K1, K8, section 6.

## Findings
- better-than-training, slots/ledger-audit-B.md (B, 2026-10-05): the prototype lost 30 facts or meanings and 14 checklists while every test passed. Its own ledger called changed text "verbatim". This rules out the prototype rule and a self-written ledger.
- better-than-training, platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices (A, 2026-10-05): "Create evaluations BEFORE writing extensive documentation". The checklist asks for at least three evaluations and testing on each model the skill uses.
- practitioner, Grace, Hadfield, Olivares, De Jonghe (Anthropic), "Demystifying evals for AI agents", anthropic.com/engineering, 2026-01-09, read 2026-10-05: run multiple trials. "Begin with 20-50 simple tasks drawn from real failures". "Grade what the agent produced, not the path it took." Supports a small fixed set with repeated runs.
- practitioner, Thariq Shihipar (Anthropic), "The new rules of context engineering for Claude 5 generation models", claude.dev/blog, 2026-07-24, read 2026-10-05: removed over 80% of the Claude Code system prompt "with no measurable loss on our coding evaluations". "Giving examples actually constrains them." Contradictory instructions were a root problem. Conflicts with keeping every example (question 1). Conditions differ: that prompt is an open-ended coding harness checked by Anthropic's own evals, while these skills produce fixed formats and have no evals. Outside re-measurement puts the defensible cut nearer 70% (the-decoder.com and search summaries, not re-checked).
- better-than-training, SkillsBench, arXiv 2602.12670 (v. 2026-06-14, read 2026-10-05): compact skills +19.0 pp and standard +21.5 pp, comprehensive +0.7 pp. Self-generated skills below no skills (-8.1 pp on Claude Code + Opus 4.7). Supports concision. Warns that model-written skill text without checks can hurt.
- better-than-training, Anthropic Sonnet 5.5 prompting guide (C, 2026-10-05): at low effort Sonnet "sometimes reports a change as done without running a check". Deleted checklists are the text that guards this.

## Round 1 (2026-10-05)
Sources: slots/map-A.md, map-B.md, map-C.md, ledger-audit-B.md, map-merged.md (section 6 after rebuttals), map-rebuttal-B.md, map-rebuttal-C.md. Questions 1-6 presented. Awaiting answer.

## Answer (2026-10-05)
Operator: "1a | 2a | 3a | 4a | 5a - but make sure the tests are small cheap and effective | 6a |"
- 1a: every proposition stays (rule, condition, number, example, reason). A reason may shrink to one clause, never vanish. Force words keep their strength. Rewording and removing true duplicates are allowed. Reason: the only rule an auditor can check. The prototype rule lost 30 facts.
- 2a: no-loss always wins. The percentage is reported per skill, not a gate. Reason: a gate pushes deletion to hit the number.
- 3a: each skill's own markdown, shared files counted once as their own unit, JavaScript string length, route sizes recorded, moved text is no saving.
- 4a: the git diff is the checklist. An agent other than the rewriter gives a verdict per removed, changed or added hunk (kept at location, lost, meaning changed). Each route rendered before and after to confirm moved facts arrive.
- 5a: before/after runs on the named high-risk set only, pinned model, 3 before and 3 after, judged by existing gates. Operator addition: runs must be small, cheap and effective. Final shape pending peer check (slots/probe-request.md, run-shape-B.md, run-shape-C.md).
- 6a: probe now. Repair the prototype to 1a, independent re-audit, re-measure. Scratch worktree `scratchpad/proto-ia-repair` (HEAD debdc6494 plus rewrite.patch), nothing committed.

## Probe 6a result (2026-10-05)
Sources: slots/probe-request.md, probe-repair-C.md, probe-repair.patch, probe-reaudit-request.md, probe-reaudit-B.md. Scratch worktree, nothing committed.
- C repaired the prototype to 1a. All 36 audit findings restored, plus 10 more weakenings C found itself (E1-E10). Whole skill 173,591 → 147,331 = 15.1% (B reproduced). Routes, LF on both sides (B F45): default 15.8%, ecommerce 17.9%, national-brand 16.2%, targeted 20.3%. Per file 3.2% to 29.6%.
- B's independent re-audit of C's repair found 4 more: F41 lost branching example (plb-locations), F42 lost `@type` key name (product-page-guide), F43 "should link" became "links" (industry-verticals), F44 "can/should cross-link" became "must" (content-hub). Fixing them lowers the cut a little. A careful repair still lost facts. The independent audit (4a) caught them.
- Measurement trap (B F45): the working checkout has CRLF in some files, git HEAD has LF. Comparing a CRLF checkout to an LF rewrite counts removed carriage returns as savings. Measure LF on both sides, from git blobs.
- 1,461 characters per route come from kit tables removed because SKILL.md holds them (prototype U5). Real only while every run loads SKILL.md (K7).
- All tests passed (hooks:verify, six IA tests 197/0, content-quality 68/0, contracts, skills:scan, sections:scan). They also passed with 36 findings open (C T1).
- Result: on arch-create-ia, 20% is not reachable under 1a. About 15% is. Under 2a this is accepted and reported.

## 5a final-shape check (2026-10-05)
Sources: slots/run-shape-request.md, run-shape-B.md, run-shape-C.md.
Agreed (B,C):
- meta-batch-slot-6..10 have no text to rewrite (one inject line), so they never run. Real Sonnet count is 9 (C D1).
- The only Opus parent with a Sonnet worker is test-audit-technical-seo with test-meta-tag-batch (B,C). run-batch-lane-trace covers write-content and write-batch, both Sonnet (C D2).
- Judges must run on fresh output, not fixture suites. Scripted judges with an exit code: `run-test-content-quality.ts <handoff>` (write-content, write-batch), `verify-network.ts` (write-satellite-content, write-satellite-batch), dev-build-astro `verify-*.js`. test-verify is a model skill, not a judge (C D4). `meta-plan-summary.js` returns violations without a failing exit, so the runner must read them (B G5).
- No scripted judge: arch-create-ia (output read by a human checkpoint, `local-business-website.md:627-631`), write-satellite-publish-cadence (canned output only), write-network-link-plan (live run needs WebSearch and Chrome), write-draft-landing-copy, write-draft-pitch-copy (B,C).
- One input cannot reach every route. Pick one diff-selected case and name the groups it does not reach. 4a stays the full check (B F1).
- Prep runs once and its output is frozen as the fixed input. Then 3+3 runs of one unit (C D7).
- Runner is new code: the shared launcher passes `--dangerously-skip-permissions` and has no time cap or cost record (`session-trace.ts:22,112-114`). Needs a permission-safe launch, numeric time and cost caps that also stop child work, and a source-revision argument so before and after are two commits (existing runners exit 2 on a dirty tree) (B F5, C D5, D6, D8). The permission-safe launch is unproven (required proof before handoff).
- Cache key for reused before-runs: full consumed source set (including parent and shared files), fixture, judge, model, effort, host (B F4).
- write-satellite-publish-cadence prompt templates are hash-pinned by its fixture. Treat them as protected text (C D9, carried to K3).
- 3+3 catches a fault failing half the time 87.5% of the time and a 30% fault 66% of the time. It is a regression screen, not proof of no change (C S1, B F3).
Open for the operator (round 2): what proves the five no-judge skills, acceptance when before-runs fail, audit loop until clean.

## Answer, round 2 (2026-10-05)
Operator: "1a | 2a | 3a |"
- 1a: one new small output checker for arch-create-ia only, so the pilot gets 3+3 runs. write-satellite-publish-cadence, write-network-link-plan, write-draft-landing-copy and write-draft-pitch-copy are proven by the 4a audit only, recorded as a named "no run test" gap. Final shape below (IA checker final-shape check).
- 2a: before-runs must pass 3/3. If not, fix the input once. If it still fails, record a gap. After-runs pass 3/3 with no new failure type.
- 3a: audit loop. After fixes, the independent auditor re-reads only the changed hunks. A skill is accepted only when an audit pass finds zero losses.

## IA checker final-shape check (2026-10-05)
Sources: slots/scope-request.md Task 1, ia-check-B.md, ia-check-C.md, scope-merged.md sections 4-5, scope-rebuttal-B.md, scope-rebuttal-C.md. Agreed (B,C), A accepts:
- Bun script in `arch-create-ia/scripts/` with a `package.json` entry inside `framework:verify`.
- Exact rules only: five tree columns and branch characters, one HOME root at `/`, unique URLs, TYPE in the registry for the scope (ecommerce addon joins two registries, `SKILL.md:275-277`), slug lowercase with hyphens and no underscores, maximum depth per scope with the local SERVICE-LOCATION and SERVICE-AREA-COMBO exception (`kit/contracts.md:72-74`), local no-category-hub rule (`kit/process-local.md:35,146`), every navigation URL in the tree (`kit/process-local.md:138`).
- Dropped as not exact: no self-child (unique URLs covers it), parent-prefix ancestry (the skill's examples break it, `site-tree-diagram.md:101,124`), spacing and alignment, "no trailing numbers unless meaningful", "no stop words unless necessary".
- Inputs: scope from deliverable frontmatter `business-type:`, checked against the fixture's expected value (wrong detection fails). `has_ecommerce` and `category_hub_pages` from handoff inputs, default false when absent (`SKILL.md:40-50`). Navigation path as an argument.
- The judge cannot move: both sides are judged with the rule tables from the before commit. A table parsing to zero rows fails the checker.
- Test: one passing tree plus one mutation per rule asserting its finding code and failing exit. No extra model runs.
- pageType: the HOME row's CUSTOM is scripted now. The rest waits for K4 (C10).
- Named limits: a category hub written with TYPE SERVICE is not visible in the tree. `max_depth` override and national or catalog depth exceptions are not enforced. The fixture sets no override.
- Run input: route `default`, one small business with a complete business file so no question is asked in print mode, `business_type` unset so detection runs. PLB (more changed text in the pilot diff and loss F41). Unreached groups named as gaps.
- The leaf names its base commit. Main is `852bf22ef`, and `probe-repair.patch` still applies cleanly.
