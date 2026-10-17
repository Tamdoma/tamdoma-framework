# Slot B: agent latitude opening map

2026-10-16. Repository inspected at main `1f2201dea`. No implementation, deploy, Cloudflare operation, environment-file read or `.spec/orchestrator/` read. Recommendations below reopen decisions for the operator. They do not silently override existing Taken items.

The main change should be **one checked machine boundary around an agent-owned task**, with fewer requirements on how the agent gets between those boundaries. Better agents make this more practical, but do not establish that inputs are valid or remote work happened. Measure accepted outcomes and repair effort together.

## Q1. Systems map

### Position, reason and cost

Model two connected systems: executing customer work and maintaining the framework that controls execution. Their queues interact. A new guard may prevent a bad deployment while increasing framework repair work. Counting guards alone cannot tell which effect wins. Cost: classify a representative set of real failures before claiming a false-block rate.

```text
Intent + existing artifacts
  -> orchestrator resolves task, inputs, route and authority
  -> handoff -> pretool checks -> skill/subroutine work
  -> artifacts + execution facts -> verification -> accepted outcome
                         | failed check or unresolved input
                         v
                   repair / operator queue -> retry

Escaped defect -> issue -> proposed rule/schema/test -> implementation
  -> cheap checks -> review/repair -> merge checks -> installed guard
                                  | red or ambiguous result
                                  v
                            repair / evidence queue
```

| Stock | Observed size or evidence | Inflow | Drain |
|---|---|---|---|
| S1: skill and route declarations | 93 top-level `*/SKILL.md` files, including any template entries | New skills, routes, input/output metadata | Retirement, generation from existing executable owners |
| S2: enforcement code and fixtures | 27 top-level validation TS files, 11 enforcement rule files, 264 `*.test.ts` files below hooks/tests. File counts, not independent guards/tests | Incident fixes, new policy, regression fixtures | Duplicate removal, boundary consolidation, obsolete-test deletion |
| S3: shared-file obligations | Reads Count reports 43 shared files, 25 JSON/YAML and 18 markdown/other, about 36 writing units to promote, about 167 prose reader units | New writers, consumers, formats and mirrors | Shared loaders, eliminated intermediates, retired consumers |
| S4: maintenance knowledge | 157 bullet entries in `learnings/LESSONS.md` | Failures and repairs | Removing root causes, retiring no-longer-applicable lessons |
| S5: repair and merge work | 3,048 lifecycle rows, 406 moves to check.fix, 236 to check.repair, 103 to failed | Review findings, test failures, blocked prerequisites | Accepted repair, explicit rescope, merge |
| S6: delayed verification | 129 merge-attempt records: 84 merged, 25 red, 14 ejected, 5 held, 1 reuse | Candidate stacks awaiting full verification | Verified merge, isolated defect repair, diagnosed infrastructure failure |

Counts were read on 2026-10-16. Lifecycle rows span 2026-09-11 to 2026-10-16. These are events, not unique failures or currently blocked leaves. Last recorded state per slug is 431 merged, 1 failed and 1 check.repair, which is a log-derived view, not a complete live board. Reads Count's 120 writer-reader-skill pairs and its category counts use overlapping units. Do not sum those categories into a new total.

**L1, reinforcing: guard accumulation.** Silent defect -> additional metadata/checks -> more places a change must agree -> more repair surfaces -> additional special-case guards. Evidence: reads-declaration and reads-coverage broaden from declared outputs to roughly 167 prose units. The 2026-10-10 lesson records a new root/env equality guard breaking five fixture suites. The 2026-09-30 static-resolver lesson records unrelated declarations changing a check's verdict. These establish the mechanism, not its aggregate frequency. Remove duplicated representations and uncertain static proof obligations to weaken this loop.

**L2, balancing: boundary feedback.** Malformed or stale input -> rejection before a real action -> correction -> less downstream bad state. Evidence: handoff validation checks path existence and manifests, the enforcement engine has schema/phase/checkpoint rules, and #184 shows what happens when an unchecked shape becomes an empty successful audit. Preserve this loop at actual consumption and action boundaries. A correct schema alone would not make #184's missing network probe real.

**L3, reinforcing: expensive feedback competes with repair.** Broad checks -> longer feedback and resource contention -> failed or incomplete runs -> reruns -> more contention. Package `framework:verify:cheap` invokes 20 named commands. Full verification fans out core suites and two long rest groups. Merge medians were 9.01 minutes for merged attempts and 7.56 for red attempts. Red intervals total 566.8 minutes, including outliers and potentially overlapping waits, not CPU time or recoverable savings. Lifecycle failures explicitly name CDP timeouts, load 31.40 versus a required load below 4, and a base run lacking a terminal result. Isolate the environment and distinguish test failure from infrastructure failure.

**L4, reinforcing: mirror maintenance.** More supported frozen bundles -> more copied schemas and fixture expectations -> wider repair -> more representations needing coordinated change. Reads Count reports 129 JSON Schema files, including 61 vendored copies, and 13 copies of one renderer schema. The 2026-09-29 new-kind lesson records mirrors, resealing and expectation re-recording. Immutable historical bundles can be legitimate. Make their compatibility owner and update mechanism explicit rather than treating every copy as an independently maintained live contract.

**L5, balancing: observable results.** A real producer output reaches the real consumer -> missing coverage or incorrect interpretation is exposed -> owner fixes the boundary -> repeat defects fall. #184 was discovered across ten sites after earlier audits passed. The 2026-09-30 writer-reader lesson says a scoped fixture passed while the downstream reader omitted a prior offer. Use actual writer-consumer integration cases, not two fakes that agree on an invented format.

Delays matter: a wrong field can survive several audit rounds, an external permission requires an operator, a ten-minute lock fixture must expire, and a full merge failure arrives after several minutes. Local syntax feedback, human prerequisite waiting and remote truth checks need different handling.

### Rejected options

Reject treating all failed checks as harmful friction, or all new guards as safety improvements. Reject claiming the 103 failure events or 25 red merge attempts measure false positives. `akrogon flaky` reports three grouped entries with counts 2, 1 and 1, too little to classify historical reds.

### Evidence

**Operator:** intake and standing principles. **Better-than-training:** paths above, `.claude/workflow/orchestrator.md:7–39`, `.claude/hooks/infrastructure/enforcement/engine.ts:25–45`, `.claude/hooks/validation/validate-handoff-schema.ts:1303–1339`, `issues/config.yaml:8–12`, package scripts, lifecycle JSONL files, and `reads-coverage.md:35–43`. All read 2026-10-16. Loop directions are B's inference from these mechanisms, not measured causal coefficients.

### Pitfalls and removal

Do not merge the operational state store with the maintenance issue queue merely because both have states. Use existing logs to classify delay and repair causes. Attribute cost to the failing invariant and environment, not just the last changed file. A base reproduction can establish a pre-existing failure, as `learnings/history/2026-09-12-verify-preexisting-failure-on-base.md` demonstrates.

### Missing question

Which recent completed workflows represent normal user work? Framework maintenance logs reveal friction but cannot establish customer-task success or its cost.

## Q2. What deserves a deterministic check?

### Position, reason and cost

Use this sorting rule: **if a machine consumes it or a side effect depends on it, validate the executable facts. If correctness depends on meaning, have an agent judge evidence. If a check has no independent failure it can catch, remove it.** Each blocker needs a concrete defect and a legitimate variation it must accept. Cost: some current checks must be rewritten or deleted, and semantic review still costs tokens.

| Class | Keep or change | Examples |
|---|---|---|
| D1: strict machine boundary | Keep exact syntax where the machine executes or parses it. Validate once at the owning boundary, then trust the result | Commands, tool versions, identity, allowed targets, path containment, JSON/YAML consumed by code, required inventory, durable state transitions, explicit approval for a consequential action |
| D2: machine outcome evidence | Keep observable state and completeness checks. An empty scan cannot mean complete without an expected-empty case | Writer-derived URL inventory versus probed URLs, failed/unknown items preserved, resource absence after deletion, output exists and is current, recorded cost fields present |
| D3: agent judgment | Judge adequacy against objective, scope and evidence, with targeted repair when deficient | Research quality, prose completeness, choice/order of internal reasoning steps, whether a document answers the user's question, explanation of why an alternative route is sound |
| D4: remove or demote | Remove duplicate checks and prose spelling rules. Treat heuristic discoveries as review evidence until confirmed | Schema-name string presence as proof a reader validates, path-tail occurrence as proof a cross-skill read exists, mandatory serialization of an internal thought/result, exact narrative headings with no executable consumer |

Do not remove exact frontmatter keys merely because agents author them. They are a machine interface. Instead, minimize the interface and have existing resolvers generate derived fields. The existing `log-facts.ts:1–9,444` already separates machine frontmatter from free prose. Its old Summary/Coverage parser is a compatibility boundary, not evidence that all new logs require those headings.

For #184, require the real writer's `pages[].dilutors[]` to reach the real audit reader, and require observed results for the expected URLs. Unknown shape or a missing result must not silently become an empty pass. An agent may explain or repair the mismatch. It cannot declare liveness from a schema-valid file.

### Rejected options

Reject “newer models make validation unnecessary.” Reject replacing every deterministic gate with an LLM judge. Reject static source heuristics as infallible blockers. Reject a universal escape flag. Repairing a correctable input within scope is useful autonomy, but silently changing scope, identity or evidence is not.

### Evidence

**Operator:** function over form and the stated past blocking experience. **Practitioner:** Anthropic's Mikaela Grace, Jeremy Hadfield, Rodrigo Olivares and Jiri De Jonghe describe evaluation practice across their teams and partners, including Stripe, Shopify and Cognition. Their [2026 agent-evals account](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), read 2026-10-16, distinguishes environment outcomes from transcripts and reports brittle tests when graders prescribe specific successful paths. They recommend calibrated mixed grading. **Better-than-training:** #184 intake at `issues/chart/satellite-deploy-truth/INTAKE.md:26–54`, log-facts reader and proposed reads scans.

### Pitfalls and removal

An agent judge can rationalize incomplete work. Give it artifacts and observable results, require unresolved items to stay unresolved, and calibrate on known good/bad cases. A validator can falsely reject a valid implementation. Include behavior-preserving variations, such as a shared loader instead of a direct schema import, in its acceptance tests. Do not test arbitrary synonyms for machine keys.

### Missing question

Which machine-read portions of existing markdown truly need a stable format? Identify those consumers before replacing prose requirements with another general schema system.

## Q3. Highest-leverage changes

### Position, reason and cost

**A1, rules and information flow: one resolved task, one acceptance boundary.** Extend the existing handoff resolver rather than introducing a second registry. Orchestrator supplies objective, authorized scope, actual outside inputs and expected outputs. Resolver derives route facts and machine metadata from existing owners. Skill owns internal sequencing and local repairs within that scope. Completion supplies evidence and unresolved items. This replaces repeated authoring of `verified_inputs`, produced-input obligations and route facts with derived checks where possible. Remove duplicate validators when the canonical one takes over. Cost: migration of readers and callers, plus keeping explicit phase approvals intact. Success: fewer agent-authored control fields and repair turns, with all existing identity, scope, state and missing-input negative cases still rejected.

**A2, structure: fewer real boundaries.** A subroutine document is not automatically a process, persistence or trust boundary. Keep related prose steps in one skill task without requiring a new schema file between them. Persist only when another execution/consumer needs the value, a retry needs durable state, or an observable action needs validated input. Keep code-owned shared formats and loaders for those real boundaries. This replaces step-checks 2a's blanket file rule and much of prose `reads:` validation ritual. Cost: less fine-grained replay and increased responsibility on the skill to explain its result. Success: a pilot removes intermediate artifacts and declarations while preserving recovery and the #184 producer-consumer test.

**A3, goals and feedback: judge successful work and repair cost together.** Add a small representative outcome evaluation set to existing tests, not a new evaluation service. Include #184, an absent outside input, a valid alternative internal plan, a missing output, and a false completion claim. Capture task completion, missed defects, false blocks, repair turns, wall time and tokens where available. Use comparable runs of the same tasks/models and inspect disagreements. Separately classify infrastructure reds using existing logs and bounded isolated reproductions. This replaces “more checks” as a proxy for reliability and repeated broad reruns as a diagnosis. Cost: initial human classification and a modest recurring sample. Success: lower median repair effort without losing any known critical defect case. Choose numerical targets after baseline, not from intuition.

These changes should remove representations and obligations. A new metadata field, exception registry or agent-review service that leaves all old checks in place would not meet that aim.

### Rejected options

Reject a framework rewrite before a bounded pilot proves benefit. Reject a universal graph of every read or agent thought. Reject automatic acceptance after a retry limit. Reject hard performance ceilings for a leaf that cannot change the measured dependency, as the lifecycle records for `selftest-no-copies` and `render-fixture-once` illustrate.

### Evidence and practitioner synthesis

**Practitioner, read 2026-10-16:** Erik S. and Barry Zhang's [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) draws on Anthropic implementations and dozens of customer teams. It supports simple composable interfaces, with prescribed workflows for stable tasks and agent control for tasks whose steps are not predictable. Google SRE's [Eliminating toil](https://sre.google/workbook/eliminating-toil/) reports production operations experience and favors eliminating recurrent work at its source. They agree on reducing unnecessary machinery. Their emphasis differs: SRE removes recurring operational work, while Anthropic accepts additional latency/cost when flexible reasoning improves results. Stable API operations favor code. Variable planning and prose favor agents. Neither supports removing verification of consequential results. The newer Anthropic evals account above supplies the outcome-based measurement method.

**Better-than-training:** handoff resolver, handoff schema ownership, shared log-facts reader, source counts and failure history. **Practitioner/theory:** Donella Meadows' [Leverage Points](https://donellameadows.org/archives/leverage-points-places-to-intervene-in-a-system/), read 2026-10-16, supplies the distinction between tuning parameters and changing information flows, rules and goals. Applying those levels here is B's analysis, not external proof of a speedup.

### Pitfalls and removal

Do not create two equally authoritative handoff formats. Adapt existing consumers and remove the replaced path in the same migration unit. Give the agent room to repair artifacts, not permission to bypass approval. Keep real observations separate from narrative claims. Track both false rejection and missed defects so optimizing speed cannot erase failures.

### Missing question

Which single workflow should pilot A1/A2, and who adjudicates semantic disagreements in its baseline? Prefer one with mixed prose and code, known repair history and no need for a production deployment during evaluation.

## Q4. Effect on shared-contracts

### Position, reason and cost

Keep the bug-prevention destination. Reopen the policy that every documented relationship needs a new blocking declaration. The original breadth is now measurable, and applying it before this review would build the exact obligation stock the operator wants reconsidered. Cost: revise affected leaf boundaries before handoff. The following is item-by-item, including changes to my earlier positions.

| Taken item | Position | Change and reason |
|---|---|---|
| reads-declaration 1a | **Lighten** | Keep one owner/schema for machine-read artifacts and the shared grammar. Accept a shared typed loader that validates the schema, not a required direct import in every script. Prose readers need artifact references and meaningful review, not schemas for human language |
| reads-declaration 2a | **Reopen** | Keep confirmed writer-consumer compatibility and real integration tests. Use tail scanning as discovery for review, not a blocking proof of use. A direct string match can miss wrappers or flag unrelated paths |
| reads-declaration 3a | **Lighten** | Preserve exact byte identity when hashing has an operational purpose. Derive hash-only dependencies from the code owner where possible. Do not make every narrative reference carry a bytes declaration |
| reads-coverage 1a | **Reopen** | Keep the union as a migration inventory, shared schema ownership and all real writers. Do not require all 18 markdown/other files to acquire JSON Schemas. Separate machine-consumed data, opaque bytes and human meaning. A path tail is a search clue, not artifact identity |
| reads-coverage 2a | **Lighten** | Keep the shared JSON/YAML validator and useful errors for real structured boundaries. Remove the static requirement that prose contain a recognized command as proof validation happened. Integrate validation in the consuming loader or action where possible |
| reads-coverage 3a | **Lighten** | Keep the completed Count and use it for sizing. Do not implement blanket blocking over approximately 167 prose units. Migrate confirmed machine boundaries in coherent writer-reader units, blocking those contracts from their merge. Review unresolved discoveries before making them mandatory |
| step-checks 1a | **Keep, refine** | Derive outside versus produced inputs, remove the flatten fallback and reject impossible route composition. The canonical resolver should do this once. Do not require already-produced values to exist at initial dispatch. Do not reject a value merely because it is carried if legitimate resume semantics later need it, but do not add resume support now |
| step-checks 2a | **Reopen** | Remove mandatory files between every prose subroutine. Persist at real execution/recovery/shared-consumer boundaries. Validate values before machine use or consequential action, not every transition between documents |
| step-checks 3a | **Lighten** | Keep executable dispatch declarations and route resolution. Demote `route:` token scans to discovery, with an agent confirming an actual undeclared dispatch. A prose token is neither proof of invocation nor proof it is missing |
| step-checks 4a | **Keep** | Remove irrelevant boilerplate, keep the three genuinely dynamic-plan cases and correct the default-route contradiction. Validate actual targets and outside inputs before effects, not an exact plan narrative |
| stub-recordings 1a | **Keep** | Pinned tool outputs are machine contracts. One helper, explicit scenario, sanitation and pin mismatch rejection are justified. Normalize variable IDs/paths without erasing consumed meaning. Recorded streams need not dictate the agent's prose |
| stub-recordings 2a | **Keep** | Fleet pin assertion per execution root prevents a real tool mismatch. Initial live captures remain required |
| stub-recordings 3a | **Keep** | Pages bump and `cf` migration remain separate decisions |
| stub-recordings 4a | **Keep** | Cover actual production argv answered by fakes and reported failures, remove dead fake branches. No invented success for an unsupported argv |
| stub-recordings 5a | **Keep** | Operator re-capture after a real mismatch. Never auto-bless changed external behavior |
| capture-plan 1a | **Keep** | Disposable fixtures, actual identities, observed failures, sanitation and authenticated cleanup protect real resources. They are not narrative conformity checks |
| capture-plan 2a | **Keep** | Restricted token and conclusive revocation proof reproduce a real permission failure without weakening production credentials |
| capture-plan 3a | **Keep, keep small** | Repository capture command and explicit mutation controls serve a recurring operation. Do not expand its case vocabulary into a workflow framework. Byte-identical normalized recordings test repeatable machine capture, not agent expression |
| held reads-scope | **Reopen its premise first** | Decide whether content is machine-parsed, byte-sensitive or interpreted by an agent before enumerating markdown/HTML declarations. Both-sides-undeclared machine readers remain genuine migration candidates. Human interpretation alone does not justify a full schema conversion |

### Rejected options

Reject discarding shared-contracts wholesale. Its #184 and fake-tool problems are concrete. Reject leaving every Taken unchanged and adding an “agent latitude” escape on top. Reject silently shipping report-only enforcement as if it fulfilled the existing lock. Any changed enforcement policy requires an explicit new decision.

### Evidence

**Operator:** the latest systems-review instruction and standing principles. **Better-than-training:** all five forks' Taken sections, reads-coverage Count, shared-contracts CHART and #184 intake, read 2026-10-16. Count specifically changes the tradeoff: this is a broad prose migration, not merely repairing a few JSON readers. External outcome-grading and simplicity evidence is listed under Q2/Q3.

### Pitfalls and removal

Do not delay concrete bug fixes until a grand architecture is complete. Their owning charts can fix real writer-consumer behavior while the shared broad enforcement policy is reconsidered. Keep each artifact's ownership unambiguous and test unknown/empty shapes so relaxing declarations cannot reintroduce vacuous success.

### Missing question

Can the new chart own handoff/control simplification while shared-contracts retains machine artifact compatibility and tool recordings? That division avoids two charts redesigning the same boundary.

## Q5. New chart

### Position, reason and cost

**Destination:** Agents receive a small, unambiguous task with authorized inputs and outputs, choose and repair their internal work, and are accepted on verified results without prose-format or duplicate-contract blockers.

Material forks:

- Q5a: Which facts must be machine-enforced at entry, before effects and at completion, and which qualities are agent-judged?
- Q5b: Which handoff fields does the existing resolver derive, and which choices must the orchestrator or operator supply?
- Q5c: What constitutes a real persistence or execution boundary, and which intermediate files/declarations can disappear?
- Q5d: What repair latitude does a skill have inside scope, and what changes require returning to the orchestrator or operator?
- Q5e: Which pilot and outcome evidence justify replacing old checks, and how does the migration delete duplicate paths without weakening critical protections?

Keep the chart bounded to task passing and acceptance. Do not fold all browser flakiness, frozen renderer maintenance, issue lifecycle policy or Cloudflare migration into it. Those are supporting evidence or separately owned work. Cost: a scoped pilot and explicit retirement of old rules, rather than immediate whole-repo migration.

### Rejected options

Reject “make everything less deterministic” as a destination. It has no measurable outcome. Reject “all checks green” as the sole goal. A fake audit can satisfy it. Reject a new universal orchestration framework when the repository already has resolver, schema ownership and machine-facts machinery to simplify.

### Evidence

**Operator:** new chart request and preference for fewer moving parts. **Better-than-training:** existing orchestrator/resolver/log-facts interfaces offer a migration path. **Practitioner:** outcome grading and source-level toil removal above support the bounded replacement strategy. All read 2026-10-16.

### Lifetime pitfalls and removal

- R1: New incidents restart rule accumulation. For each new blocker, require its concrete failure, permitted valid alternative and owner. Prefer fixing the boundary over adding another representation.
- R2: Agents claim success from persuasive logs. Machine-observable outcomes stay independently checked, and unknown results remain unresolved.
- R3: “Temporary” compatibility paths become permanent. Name their consumer and removal condition when introduced, and remove the old validator with its final consumer.
- R4: Model improvement becomes an excuse for unmeasured policy changes. Re-run the bounded outcome set when the model/harness changes and compare task success and repair cost.
- R5: Evaluation grows into another blocking bureaucracy. Keep it task-based, use existing logs, avoid exact narrative expectations, and delete cases that duplicate an already-proven invariant without adding coverage.

### Missing question

What is the primary cost to reduce first: operator interruptions, end-to-end minutes or model spend? Measure all three where available, but choose one primary pilot goal while holding critical defect detection fixed.
