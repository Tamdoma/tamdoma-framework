# Slot B: Pilot fork notes

2026-10-16. Blind notes. Read-only research, with no workflow, deployment or Cloudflare operation run. The current decisions in systems-review Taken 1a/2a govern: recordings continue separately, this chart owns the reopened file and admission rules, and expected nonempty work cannot pass with zero checked items.

## Q1. Which cost comes first?

### Pick, reason and cost

**Cut avoidable repair rounds first**, with operator-required stops reported separately and no loss of defect detection. Define a repair round as a rejection followed by another submission for the same requested outcome. A repeated error message during the same repair is not another round. Classify each rejection as a real artifact/input defect, a valid result rejected by the framework, infrastructure failure, missing authority/input, or unresolved cause.

This is the closest measurable effect of simpler handoffs and fewer duplicate shape checks. Wall time also depends on host load, model latency and operator availability. Model spend depends on pricing and caching. Operator stops are costly, but credentials and genuine approval are not failures this chart should optimize away. Cost: the pilot needs rejection-level evidence and a small amount of reviewer classification. Existing issue phase counters are useful context, not a substitute for recording actual skill runs.

Compare both total repair rounds and the subset judged avoidable. Never reduce the reported count by dropping unfinished runs. Report completion and outstanding blocks alongside it. Removing an unnecessary intermediate checkpoint should reduce repairs, but joining several old steps into one task must not hide the same work inside that task: also retain corrective attempts within the skill.

### Rejected options

- O1: Optimize raw block count. A useful rejection of malformed input should remain a success of the guard, not a performance penalty to eliminate.
- O2: Make wall minutes the primary target immediately. The history contains infrastructure and pre-existing failures, so a faster host can look like a better handoff design.
- O3: Optimize model spend first. The lifecycle files have no token or charge fields. Cheaper incomplete work is not an improvement.
- O4: Count every operator interaction as avoidable. A missing authorization and a formatting clarification have different causes and remedies.

### Evidence

**Operator:** pilot Question 1 and the request to stop recurring minor-detail repairs, read 2026-10-16. **Better-than-training:** direct count of `issues/log.jsonl` on 2026-10-16 found 3,053 rows, 406 transitions to `check.fix`, 236 to `check.repair`, and 103 to `failed`. Only 67 failure records had a reason. These counts are maintenance events, not proof that repairs were unnecessary or measurements of customer skill runs. The merged map correctly leaves fix-move causes unclassified.

**Practitioner:** Anthropic's Mikaela Grace, Jeremy Hadfield, Rodrigo Olivares and Jiri De Jonghe describe agent evaluation across internal teams and partners including Cognition, Stripe and Shopify in [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), read 2026-10-16. They distinguish final environment outcomes from transcripts and recommend repeated trials and graders appropriate to the task. That supports measuring repairs alongside observed completion rather than rewarding a particular execution sequence.

### Pitfalls and removal

The implementer must not label its own rejection a false block without evidence. A reviewer sees the requested outcome, rejected artifact, rule and observed result, then records the classification. Unknown causes stay unknown. Keep setup, expected approval and infrastructure waiting separate from avoidable repairs. No new automatic gate should enforce the classification wording.

### Missing question

What minimum reduction in repair effort would justify migration cost? Set that after the baseline is visible and before inspecting candidate results. If the baseline has no avoidable repairs, this pilot cannot prove a reduction and should not manufacture defects merely to create one.

## Q2. Which workflow?

### Pick, reason and cost

Use the **satellite-network-v2 content segment**, from `content-prep` through `content-verify`, in a disposable workspace populated with fixed synthetic planning inputs. This is one existing five-phase segment, not a new blueprint:

| Step | Existing owner/path |
|---|---|
| Prepare the writing work | `.claude/skills/write-satellite-content/SKILL.md`, route `prep`, `scripts/prepare-briefs.ts` |
| Write the units | `.claude/skills/write-satellite-batch/SKILL.md`, invoked through the normal skill lane |
| Assemble the outputs | `write-satellite-content`, route `finalize`, `scripts/finalize-network.ts` |
| Judge and repair copy | `.claude/skills/write-review-copy/SKILL.md`, route `satellite`, `subroutines/lanes/satellite.md` |
| Accept or return repairs | `write-satellite-content`, route `verify`, `scripts/verify-network.ts`, with the blueprint's `repairs_with: write-satellite-batch` |

The phase sequence is declared in `.claude/workspaces/seo/blueprints/satellite-network-v2.md:25–47`. It has agent-written prose, machine-read artifacts, multiple skill handoffs, a real review step and an existing repair route. It tests both halves of this chart instead of only testing a parser.

Seed its required persona, sitemap, link plan and other planning artifacts from the real planner over a fixed synthetic input set, or use an identified existing fixture snapshot with provenance. Start from the same snapshot for each trial. The repository's four-site fixture at `.claude/workspaces/seo/satellite-network/test/fixture-network/` is a starting source to adapt, not a claim that it already runs the current five-phase segment correctly. Keep enough writing units and page kinds to exercise the ordinary batch/repair path. Do not choose a single trivial page that bypasses it.

Run the actual orchestrator-to-Skill dispatch, hooks and skill execution in each arm. Preserve the genuine phase state using the normal setup path, not hand-edited progression. Stop after content verification. Do not advance to photo collection, build, rendered review, domain purchase or deploy. Use an isolated workspace/worktree with no production Cloudflare credentials, synthetic business identity and no production target. Unneeded external connectors are unavailable in the pilot. Any prerequisite requiring live research must be identified and held constant before baseline rather than silently faked during execution.

The existing `run-fixture-network.ts` is useful integration support, but its README explicitly marks content as recorded model output. Replaying it alone cannot measure whether agents cope better with the new admission rules. The pilot must actually run writing and review. It also must not claim to establish public-site liveness or deployment safety.

Add a focused writer-to-reader regression for the #184 mechanism alongside this segment: real writer-shaped `dilutors.json`, wrong shape, and expected URLs with absent results. The audit's old `urls` fixture in `test-audit-satellite-network/test/run-fixtures.ts:579` must not supply the writer's truth. This is a compatibility check, not an extra full audit/deploy pilot. A known baseline defect is recorded explicitly and must be fixed before widening any replacement that claims to cover it.

Cost: fixture adaptation, baseline runs and candidate runs with real agents. The writing/review segment is more expensive than a parser-only test, but avoids browser and hosting operations that would obscure the first comparison. It will not validate the entire framework or every shared artifact family.

### Rejected options

- O5: Start with production deploy. It combines credentials, remote state, asynchronous APIs and cleanup with the handoff change and creates avoidable exposure.
- O6: Use only `write-network-link-plan/test/fixture.ts`. It contains test-side allocation logic and schema/examples checks. Its README says it does not run live WebSearch or Chrome. It does not exercise orchestrator admission or agent repair behavior.
- O7: Run the entire satellite blueprint. Domain acquisition, research, image inputs and rendering widen the experiment and add unrelated failure causes.
- O8: Treat recorded model outputs as an agent trial. They are valuable fixed inputs or integration fixtures, but measure no model behavior.

### Evidence and practitioner comparison

**Better-than-training:** the blueprint phase declarations, the three skill documents, `write-satellite-content` route map at `SKILL.md:52–61`, fixture-network README, and `write-network-link-plan/test/README.md` and `fixture.ts`, inspected 2026-10-16.

**Practitioner:** Erik S. and Barry Zhang's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), read 2026-10-16, draws on Anthropic and customer implementations. It favors simple workflows for predictable steps and agent control where the work needs flexibility. This and the newer evals account agree on bounded, observable tasks. Their tradeoff is relevant here: static fixtures are cheaper and repeatable, while actual agent trials are needed to judge flexible execution. Use each for what it can establish. Neither source supplies a guaranteed sample size or a speedup for this repository.

### Pitfalls and removal

A baseline assembled with special bypasses would test a different workflow. Require the same supported lane in both arms. Review the task specification and seeded inputs before runs. Freeze model identifiers, effort settings, tools and fixture snapshot, but do not require byte-identical prose. Have the outcome reviewer apply the same criteria without seeing which arm produced the artifact where practical. Capture all corrections, including internal retries.

### Missing question

Is there an existing complete, admissible content-segment fixture on the baseline revision? The checked-in full-network fixture does not establish that. Confirm this before spending model runs. If it cannot execute without unrelated repairs, surface those prerequisites or choose a different workflow explicitly rather than bypassing the gates.

## Q3. Measures and rollout decision

### Pick, reason and cost

Run a paired baseline/candidate experiment on the same task pack. Start with three ordinary content tasks varying page kinds or scope, three independent trials each per arm: **18 agent trials total**. This is a proposed bounded engineering sample, not statistical proof. Record the baseline first, settle the practical improvement threshold, then evaluate the candidate. Alternate or balance run order where possible to limit host/time effects. Stop early for an authority breach or false success on a critical defect.

Use cheap deterministic regression cases for malformed machine inputs, missing outside inputs, missing outputs, expected-nonempty coverage, and an unauthorized target/action. Include a valid change in prose organization or internal plan that preserves required outputs. Do not demand a prescribed tool sequence where sequence is not itself required for correctness. Keep a small held-out task or variant for the widening check.

| Measure | Computable from recorded history today | Additional recording needed for this pilot |
|---|---|---|
| M1: maintenance repair events | Count `to=check.fix/check.repair` per slug in `issues/log.jsonl`. Inspect `fix_rounds` snapshots without summing repeated snapshots | Pilot task/run ID, rejection and resubmission links, internal corrective attempts, reason and reviewer classification |
| M2: maintenance failure events | Count `to=failed`, classify supplied `failure.reason` with uncertainty | Skill-run terminal status, block code/phase, evidence and whether operator action was actually necessary |
| M3: merge attempt outcome and elapsed time | `outcome`, `start`, `end` in `issues/merge-attempts.jsonl`; group explicit attempts/holders carefully | Task start/end and time in tool work, repair, infrastructure wait and operator wait. Historical merge duration is not skill latency |
| M4: first-attempt outcome | First recorded merge attempt per holder is computable, but “first observed” may not mean first-ever submission | Explicit first trial/attempt for each pilot task. Do not substitute merge rate for task acceptance rate |
| M5: avoidable block rate | Not reliably computable from lifecycle reasons alone | All valid-task attempts as denominator, evidence-backed classification of rejected valid outputs, including incomplete runs |
| M6: operator interruptions | Failure reasons provide examples, not an exhaustive count | Each request requiring operator input, its reason, response time and whether it was expected authorization or avoidable clarification |
| M7: tokens and model spend | Neither inspected JSONL file records tokens or cost. Session paths alone are not usage totals | Harness usage for every contributing call, including retries/review, model/version and cache fields. Use reported charge or explicitly dated pricing if converting to money |
| M8: accepted defects | Issues/reviews contain reports but lack a complete accepted-run denominator and consistent causal attribution | Independent outcome verdict per trial, artifact/evidence references and linkage for defects discovered after acceptance |

At inspection on 2026-10-16, the merge file contained 130 attempts: 85 merged, 25 red, 14 ejected, 5 held and 1 reuse. The earlier merged map has 129 because work continued. Pin the baseline to a file snapshot or recorded cutoff. Historical maintenance figures are context only, not the before-arm for this pilot. This task did not inspect protected runtime state or harness sessions.

Use one small run ledger beside pilot evidence, written by the harness/reviewer where possible. No new metrics service or production schema bureaucracy is needed. The task identity and outcomes require stable fields. The review explanation can stay plain prose. Separate one-time implementation/setup cost from ongoing run cost, and report it so a tiny recurring saving does not conceal a large migration expense.

### Widen, change or stop

- D1: **Widen one step**, not repo-wide, when every critical negative case is rejected correctly, all expected-success task types complete, independent review finds no new accepted defect, and avoidable repairs decrease by the pre-agreed practical amount. The held-out variant must retain the result. Report time and spend even if they worsen. Zero observed escapes in a small sample is not proof of zero future escapes.
- D2: **Change the pilot or candidate** when outcomes remain sound but repairs do not improve, when the baseline has no relevant friction, or when noisy infrastructure prevents interpretation. Diagnose the cause, revise explicitly, and rerun comparable cases. Do not lower quality criteria to produce a positive result.
- D3: **Stop widening and repair** on false completion, expected-nonempty work accepted with no evidence, lost authorization/target protection, or a newly accepted known-bad artifact. Keep the previous enforced path until its replacement passes. Preserve failed trials in the report.

### Rejected options

Reject a hard global “blocks must fall” test that rewards missing defects. Reject claiming “escaped defects did not rise” from a tiny sample without reporting exposure. Reject a single successful run, pooled averages across different models, or excluding broken trials from the denominator. Reject changing merge policy as part of this pilot simply to make its maintenance leaf land faster.

### Evidence

**Operator:** destination requires before/after blocks, repair rounds and escaped defects. **Better-than-training:** inspected field inventories and counts from `issues/log.jsonl` and `issues/merge-attempts.jsonl`, plus `issues/config.yaml:8–12`, read 2026-10-16. The latter still requires cheap and merge checks. **Practitioner:** the Anthropic evals account above supports multiple trials, outcome inspection and separate regression/capability evidence. Numerical trial count and rollout rules here are B's proposed engineering choices, not externally measured guarantees.

### Pitfalls and removal

Freeze acceptance criteria before seeing candidate outputs. Keep model settings and initial artifacts comparable, use a named reviewer for disputed classifications, and record missing usage data as unavailable rather than zero. Later discoveries must link back to accepted trials where possible. A prospective observation period on the next ordinary uses of the workflow supplements the small experiment before broader adoption.

### Missing question

Who owns the independent verdict and the widening decision, and what model-run budget is available for the 18-trial proposal? Those are operator choices. The fork should name them before execution rather than leave agents to infer either authority or an unlimited evaluation budget.
