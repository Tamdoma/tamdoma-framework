# Admission: blind notes B

2026-10-16. Read-only inspection, not an executed dispatch or measured pilot. I did not inspect runtime `.spec/orchestrator` state, credentials, or peer findings. Paths below are repository-relative. In the tables, `V` means `.claude/hooks/validation/validate-handoff-schema.ts`, and `R` means `.claude/hooks/infrastructure/enforcement/rules/`.

## Q1. What runs before work, and what remains?

### 1. Pick, reason and cost

Keep admission responsible for who runs, which target/action is authorized, and whether state permits it. Parse the receiving skill's actual arguments once. Move file-content and availability checks to the consuming loader before any real change that depends on them. Remove assertions that the orchestrator performed those same checks. This reduces duplicate contracts without accepting malformed machine data. Cost: migrate real callers and preserve the pre-mutation ordering explicitly. Moving a check must not mean discovering a missing prerequisite after writes have begun.

Use separate code revisions in separate worktrees for the two pilot arms. Record each revision with the frozen-input identity and settings. Run the old revision first. The new revision contains the proposed admission and reader changes and runs only the agreed network-plan through content-verify segment. Do not introduce a handoff-controlled bypass or a second rules directory. Restore the old revision for a boundary if an outcome escapes. Delete the experimental branch/worktree when the decision is made, retaining results and the accepted implementation. This adds no permanent rule-set selector. It does require isolated runtime/artifact roots and fresh state per trial so neither arm inherits the other's outputs or repair budget.

Concrete walk: `satellite-network-v2` → `content-prep` → `write-satellite-content`, route `prep` (`.claude/workspaces/seo/blueprints/satellite-network-v2.md:25`). Its real receiving procedure is `.claude/skills/write-satellite-content/subroutines/phases/prep.md:1`: `mode`, `network_config_path`, `providers_path`, `network_id`, `network_root`. It runs `prepare-briefs.ts <network_id>`, then the agent writes per-site chrome. This is a static walk of the real route, not a claim that I observed a particular historical handoff pass. A normal prep handoff has no batch items, delta, or unit manifest. Conditional checks below are reached but their specialized branches do not apply to that handoff.

### 2. Rejected options

- Remove the whole handoff validator: it also owns target, route, output-path and state protections. The Workers action-pin admission test would lose its guarantee.
- Keep every manifest check and merely soften its wording: the same duplicated input requirements still create repair rounds.
- Replace manifests with another universal schema and a producer/consumer registry: this reproduces the contract duplication removed by file-shapes.
- Require the orchestrator to prove every future route output exists before dispatch: those outputs do not exist yet.
- Let the handoff choose relaxed rules or use `TAMDOMA_RULES_DIR` to omit guards: a worker-controlled input must not select its own authority checks. The engine also rejects missing registered rules (`enforcement/engine.ts:51`).

### 3. Evidence and complete admission inventory

**Operator, read 2026-10-16:** map-brief standing principles, pilot Taken 2–4, file-shapes Taken 1.1–1.7, and the admission Carries. They constrain the pilot, protect authority, forbid automatic loader recovery, and replace reads declarations. Shared-contracts step-checks Taken 1, 3 and 4 are reopened here, not assumed implemented. Its current “subtract produced inputs” rule differs from today's flattening implementation at `V:1319`.

**Practitioner, read 2026-10-16:** Erik S. and Barry Zhang, Anthropic, [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), published 2024-12-19. Their first-hand work with dozens of agent teams favors simple composition, ground-truth tool feedback and measured complexity. Anthropic's evaluation team, [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), supports testing outcomes while allowing multiple valid paths. These agree on measured outcome constraints rather than prescribed reasoning. Fixed authority transitions still suit deterministic workflows. Neither source proves that a particular repository guard is redundant.

**Better-than-training, repository source inspected 2026-10-16:** the following is the pre-work call path. “Keep” includes retaining the protection if its implementation is consolidated. Retirement is governed by part 4, not automatic expiry.

| Ref | Current check and location | Decision, defect prevented, valid variation |
|---|---|---|
| A1 | Orchestrator phase-reset/revision checks, skill selection, workspace launch gate: `.claude/workflow/orchestrator/invoke-contract.md:17` onward | **Keep** state, scope and active-workspace identity. Prevent wrong-phase or wrong-workspace work. Accept an authorized revision of earlier work. |
| A2 | Manifest lookup and resolver report, adopting resolved fields and resolving ambiguity: `invoke-contract.md:33`, `handoff-drafting.md:10` | **Keep as drafting help**, not an independent proof of file validity. Preserve explicit user targets. Accept a complete directly drafted handoff that passes the receiving boundary. Resolver failure to infer is not proof that the task is invalid. |
| A3 | Pre-write disk verification and `verified_inputs`: `invoke-contract.md:60`, `V:1088` | **Move** actual outside-file validation to the receiver before mutation. **Remove** the self-attested key list and its enforcement for the pilot. It does not prove content or freshness. Accept a valid input not previously opened by the orchestrator. |
| A4 | Hook stdin shape, framework registry classification, invocation normalization, orchestration lease: `.claude/hooks/pretool/pretool-skill.ts:403,425,441,470` | **Keep** machine parsing, known skill identity, lease authority. Prevent malformed dispatch and competing state owners. Accept repo-relative or supported marker-rooted handoff paths. |
| A5 | Inline-completion reconciliation; model/effort/slot pin admission; host version floor: `pretool-skill.ts:220,229,260` | **Keep** in both trial arms. These protect completion state and controlled runtime/model conditions, not prose. Accept supported hosts and no-model-request outcomes where the existing contract permits them. |
| A6 | Resume validation, retired dispatch validation, existing DONE log collision: `pretool-skill.ts:284,290,296` | **Keep** to prevent stale/retired work and overwriting a completed attempt. Accept a new authorized revision with a distinct attempt/log identity. |
| A7 | Output-directory containment and mkdir currently precede the enforcement engine: `pretool-skill.ts:315`; slot claim `:345`; declared-output authority `:380` | **Keep** path authority and slot ownership. **Move directory creation after admission succeeds**, so a rejected dispatch has no business-output side effect. Accept destinations that do not exist yet. Slot claim is conditional for slot aliases. |
| A8 | Engine registration/integrity and ordered rules: `.claude/hooks/infrastructure/enforcement/engine.ts:25,51`; invoked at `pretool-skill.ts:369` | **Keep** until a deliberate replacement removes the engine. Prevent silently missing guards. Accept changes to internal implementations without inventing new rule IDs. |
| A9 | `R/pending-log-read.ts:35` reconciles pending logs, warns after three calls and blocks after five, with parallel-phase exemption | **Remove the call-count block in the pilot**, deliver completion evidence directly to the orchestrator instead. The desired defect is ignoring a failed result, already prevented by completion/state guards. Accept five legitimate tool calls without an exact `Read` ceremony. Preserve evidence visibility. |
| A10 | `R/checkpoint-gate.ts:52`; `R/user-phase-gate.ts:29` | **Keep** approval, STOP and user-phase ownership. Prep has no checkpoint of its own, but a prior unresolved checkpoint still matters. Accept explicitly authorized backward revisions and legitimate user resolution. |
| A11 | `R/pending-halt.ts:23`; `R/verification-gate-failure.ts:24` including effort mismatch | **Keep** unresolved-state protection, with the scoped halt-clear change in Q3. Accept the matching repair/recheck path. Never erase an unrelated failure to let a pilot continue. |
| A12 | `R/browser-path-policy.ts:20` | **Keep**, normally no-op for prep. Prevent an unapproved browser execution path. Accept the approved path. No browser-policy redesign belongs to this pilot. |
| A13 | `R/handoff-schema.ts` argument-kind, file presence/parse and identity resolution, calling `V:1830` | **Keep** a readable handoff and receiving-skill identity. Accept arbitrary prose in the goal. Detailed checks are A14–A20. |
| A14 | `V:1355` envelope/removed fields; `:1396` invoked-skill match; `:1449` required output keys; `:1484` blueprint context; `:1493` compatibility user-confirmation shape; `:1510` objective | **Keep** machine envelope, IDs, output log and scope needed by real callers. **Remove** unused compatibility metadata from the new handoff, never treat `user_confirmation.proceed` as approval. Keep a meaningful goal, no heading/template rule. Reject removed execution-routing fields because routing now has one owner. Accept a log-only skill without a deliverable directory where declared. |
| A15 | `V:1525` route resolution, phase selection, route existence, subroutine output parity (`:296`); `:1562` skipped phases; `:1686` delta | **Keep** route, selected phase and authorized narrowed scope. **Move** redundant declaration-parity checks to authoring/type checks when they compare code-owned contracts, not current authorization. Accept explicit valid routes and authorized delta subsets. Prep has no skipped/delta branch in this walk. |
| A16 | `V:1695` output path security/policy; `:1462` business paths; `:1769` fixed shared-business path; `:1199` active operator-invariant references | **Keep** target containment, business binding and applicable operator constraints. **Remove** a universal missing-business-path warning where the receiver does not use it. Do not remove invariant propagation on the assumption that constraints are merely prose. Accept valid destinations under the active workspace and properly superseded invariants. |
| A17 | `V:1319,1730,1744` effective manifest, manifest structure, required/optional/variant inputs, one-of groups; `:995,945,972` types, placeholders, bounds, enums | **Keep** the receiver's executable argument contract, including action enums and mutually exclusive modes. **Move** manifest-definition integrity to repository verification, and file content checks to loaders. Do not maintain a second runtime union of subroutine inputs for an internally composed route. Accept an optional input omitted under its valid branch. No worker accepts arbitrary extra fields in a closed file schema. |
| A18 | `V:858,883,995` path existence, workspace root, forward-path classification; `:408` produced-path provenance; `:1600` absence after skipped phases | **Keep** path security, active workspace and target binding. **Move** existence/nonempty/content checks to actual reads before mutation. **Remove** admission's simulated availability graph once migrated readers enforce it. A file generated earlier inside the route may legitimately be absent at dispatch. Outside inputs must still validate before the route changes real artifacts. |
| A19 | `V:1279` PR-specific handoff evidence; `:1789` write-content unit business bindings; `:1402` batch outputs/capacity | **Keep** the unrelated protected branches. They are no-ops for prep. Batch capacity/state stays on content-writing. Accept a normal non-batch prep call. No global deletion merely because a pilot route does not reach a branch. |
| A20 | `V:1879` context build and page-budget fit; ten context injection calls `.claude/skills/write-satellite-content/SKILL.md:62` | **Keep** complete context delivery and actual host payload limits. These prevent missing/truncated instructions, not stylistic variation. Accept different wording/order within the supported render contract. No new prose-length rule beyond transport limits. |
| A21 | `R/phase-sequence.ts:70`, delegating to `validation/validate-phase-sequence.ts` | **Keep** active phase/skill declaration and sequence authorization. Accept permitted earlier revisions. Do not let a data-parser pass authorize skipping the current phase. |
| A22 | `R/manifest-enforcement.ts:85` | **Keep** unit identity, manifest containment and pending status before dispatching a unit. It skips prep because `manifest_path` and `unit_id` are absent. This rule checks unit state, unlike the misleading manifest-input description in invoke-contract. Accept a different pending unit in the authorized manifest. |
| A23 | `R/context-embed.ts:83` | Normally skips prep. **Move** unit-spec content requirements to its owning parser/consumer before use when that reader migrates. Prevent missing requested context. Accept equivalent prose with no required headings. Do not globally remove this check while unmigrated consumers rely on it. |
| A24 | `R/parallel-execution.ts:107`, delegating to `validation/validate-parallel-execution.ts` | **Keep** the declared execution lane for the controlled pilot and real batch partition/capacity guarantees. Prep itself has no batch work items. Accept legal batch regrouping. Threshold-based performance prescriptions can be reviewed separately, without changing concurrency between the paired arms. |

There is no new blanket phase `dispatches:` declaration or prose-token scanner in this proposal. Extra dispatches still pass their own identity, target and phase checks. A helper call is checked where called. For empty-entry routes such as network-plan, the agent may choose the plan, but outside inputs and targets are validated before its first real change. Keep Workers' `deploy_action` per-route pin exactly enforced before script invocation (`V:972` and review-deploy-route Taken Q2 2c). The pilot does not authorize its removal.

### 4. Pitfalls and removal

For A1–A24, the table states the defect and permitted variation. Retirement has three paths: duplicate content/availability checks disappear in the same leaf that proves the migrated reader catches the defect, purely procedural checks disappear when the completion path directly supplies their intended evidence, and authority/state checks remain unless an approved replacement proves the same protection. A quiet ledger is not enough to retire an approval check. Use the agreed outcome set and held-out variant, plus the reviewer-labelled rounds, to decide. Do not create a parallel registry to record these decisions.

Protect against a half migration: for each frozen task, list exercised readers/writers as migrated, already checked, bytes-only or agent-read. No reads/import scanner. Receiver argument validation must include consistency between `network_id`, resolved network root and authorized outputs, since prep actually derives paths from `network_id`. A path's syntax alone does not authorize another network. Outside validation occurs before the first real write, while intra-route outputs validate after creation and before use. A valid empty pending-update set remains valid.

The handoff-level schemas and static manifest checks serve different purposes. Avoid replacing one duplicated runtime schema with two independently maintained ones. Generate/use the receiver's existing contract where possible. Closed file schemas, actual state enums and action selectors stay strict.

### 5. Missing question

Which exact existing reader/command is the first mutating operation in each pilot route, and which outside inputs must it validate first? The leaf should answer this with its call graph before deleting dispatch availability checks. That is implementation evidence, not a new operator choice. Also verify separate worktree state isolation before the first paired run.

## Q2. End report and acceptance

### 1. Pick, reason and cost

Keep one small machine-readable completion record in the existing log frontmatter and a free-prose explanation. Reuse its reader, not a second report format. The record identifies the skill/dispatch scope through the handoff, reports DONE/PARTIAL/FAILED, complete or residual coverage, unit identities/results, actual output paths, and unresolved findings. The prose briefly names material inputs actually used, decisions and evidence. Do not require an exhaustive reads declaration. Record real cost from harness evidence where available, never invented estimates or a prose-token gate.

A worker's DONE is a claim. Accept only after actual expected outputs exist, machine files parse with their owning loader, expected identities reconcile, applicable authority/state checks hold, and any outcome checker accepts. An agent judges content quality and goal satisfaction. Machine checks validate consumed fields, nonblank required prose and real functional constraints. A repair gate still requires its own accepted receipt, not merely a log marked DONE.

For chrome, add a small executable checker owned by write-satellite-content and bind it to route `prep` in that skill's existing supported `verification-gates.json` mechanism. It accepts bound `network_id` (and existing config/root arguments actually needed), derives expected site IDs from validated inputs, and loads each expected chrome file with `.claude/skills/_shared/libraries/chrome-copy.ts:108` `parseChromeJson`, supplying the real section roots. A directory glob alone cannot establish completeness. The writer runs that checker before finishing, as file-shapes requires. Completion runs the same checker over the saved bytes before accepting success. Readers still parse on load. Cost: a small repeat parse, which buys a check on the final saved files even if the agent skipped or misreported its own command.

No generic schema-runner or new contract registry is needed. Completion's existing route binding and argument binding already support this. A missing/failed checker must block acceptance, emit the file/field/code, and never become missing-operator-input HALT. It does not start a recovery job.

### 2. Rejected options

- Trust DONE or a claimed check result: both permit false completion and omitted files.
- Wait until network verify to parse every agent-written artifact: malformed chrome can escape the writing step and require a larger diagnosis later.
- Require headings, exact success sentences, tool-call sequences or exhaustive input inventories: they test presentation, not quality or completeness.
- Run the entire network verifier after prep: finalized pages do not exist yet. Check only the writer's current outputs.
- Create a separate completion hook solely for chrome: the current runner already provides route binding, argument binding, execution and failure recording.

### 3. Evidence

**Operator, 2026-10-16:** file-shapes Taken 1.4 requires the writing subroutine's executable check and every reader's parser. Taken 1.5 reserves prose quality for judgment. Pilot outcomes include missing output and false completion.

**Practitioner, read 2026-10-16:** Anthropic's [evaluation engineering account](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) distinguishes traces from outcomes and combines code/model/human grading. That supports artifact verification plus judgment rather than comparing a worker's wording with one reference answer.

**Better-than-training, inspected 2026-10-16:**

- E1: `.claude/hooks/infrastructure/log-facts.ts:20,51,67,401` owns outcome, coverage, units, inventory, local plans and the single disk reader. It reads frontmatter facts. Body prose is not the machine contract. The invoke contract's minimal returned `DONE` / `Log:` points to this record.
- E2: `.claude/hooks/posttool/posttool-skill.ts:167,216`, `subagentstop-skill.ts:75`, `posttool-failure-skill.ts:91`, `posttool-taskstop-skill.ts:172`, `pretool/pretool-skill.ts:134,151`, `scripts/recheck-completion.ts:122`, and `scripts/effort-evidence-reconcile.ts:199,241,249` converge on `completeDispatch`. These cover synchronous/async terminal paths, failure/stop, reconciliation and completion recheck. An async launch receipt is not successful completion.
- E3: `posttool/skill-completion.ts:158` claims completion once, resolves dispatch identity and closes the output window. At `:180` fork context delivery can veto. At `:222` unit attempts are evaluated. At `:227` missing logs mean killed runs and no progression. At `:253` failed/residual/unreadable log facts veto. At `:271` worker HALT/failed text also vetoes. At `:278` eligible completion runs gates. At `:296` effort evidence can defer progression. At `:302` accepted evidence enters deliverable verification/progression, with final disposition at `:321`. These controls must not be bypassed by the new report.
- E4: `skill-completion.ts:1140` loads the skill-local gates file. Route bindings are checked against declared routes before launch. `:1030` binds log/deliverable paths or handoff input strings, so `${network_id}` needs no new binding language. `:1411` onward checks script existence and executes with `spawnSync`, an argument array, timeout and no shell. A nonzero result fails the gate. A new declaration must use `blocking: true`, `type: script`, `routes: [prep]` and the actual checker path.
- E5: prep procedure `:42,46` currently runs prepare-briefs and then asks the agent to write chrome. `verify-network.ts:668` onward checks chrome later. `chrome-copy.ts:108` is the existing parser, with optional strapline and section-root checks. Reuse that implementation, adapting loader failure reporting to the settled ordinary-failure rule. Do not copy its validation into a new checker.

### 4. Pitfalls and removal

| Mechanism | Defect prevented | Valid variation | Retirement |
|---|---|---|---|
| Existing log facts plus bound dispatch | A report for the wrong run, missing work hidden by DONE | Different prose and ordering, PARTIAL with explicit residue | Remove a field when no actual machine reader needs it, migrating that reader in the same leaf |
| Expected identities compared with files | Zero found mistakenly accepted as complete | Empty pending-update set when the validated plan expects no new units | Remove only if the producing/consuming API makes omission impossible, not because a glob returned zero |
| Writer checker executed by completion | Agent skips its check or changes bytes afterward | Optional valid strapline, different valid copy and JSON property order | Retire the completion duplicate when every save necessarily goes through the same validated writer API. Keep reader validation |
| Agent outcome review | Structurally valid but useless/wrong content | Alternative valid plan, wording and content organization | Remove redundant review only on outcome evidence. Do not replace it with a prose regex |
| Single claimed completion/state progression | Async launch or duplicated stop signal advances a phase twice | Inline and forked terminal paths | Retain until a replacement owns the same once-only transition |

A completion gate can create an unresolved verification state. That state must remain clearable through the existing scoped recheck path after a deliberate repair, without automatically rerunning the writer. This is separate from `pending-halt`. Ensure all completion callers reach the same checker before success. Test false DONE, missing one expected site, parser rejection, legitimate no-new-units, and failure/timeout of the checker. These are functional cases, not a check for an exact transcript.

### 5. Missing question

Does the expected chrome set include every configured site or only affected sites in an update? Current prep says “per site.” Keep that behavior unless the actual update contract specifies otherwise, and bind the expected set from that contract rather than from discovered output files. The leaf must settle this before claiming completeness.

## Q3. Ordinary failure, missing input and existing repairs

### 1. Pick, reason and cost

An ordinary step failure records FAILED, the actual code/file/field, produced artifacts and unfinished work. It never advances the phase, asks the operator to supply a malformed generated file, sets pending-halt, rewinds a producer, or silently reruns a route. Preserve evidence and stop. Diagnosis may name a cause later. A frozen-input loader failure stops the trial for setup repair and restart, outside the repair-round count.

Keep genuine missing-operator-input HALT separate. Add one explicit, scoped resolution operation for the current halt, callable by the orchestrator after obtaining the actual missing values. It takes the originating halt identity and the corrected handoff, validates the named inputs with the receiving contract and rechecks identity/target/approval/state. Under the same state/lease protection, it clears only that still-matching halt. A changed halt refuses stale resolution. This operation resolves a block. It does not rerun a skill or grant approval. The next ordinary dispatch remains subject to every other admission rule.

Do not make generic PROCEED, a clock expiry, presence of any similarly named file, or a new handoff sufficient to clear a missing-input gate. The existing unscoped `clearPendingHalt()` needs a scoped production caller or a scoped replacement, not a naked manual-delete instruction. If a legitimate halt becomes irrelevant through explicit cancellation/retirement, use the existing authorized state/retirement semantics and preserve the evidence.

The content-verify repair owner keeps its findings-driven repair, current gate-bound receipt and single retry budget. `chrome_copy_invalid` can use that existing owner. A prep completion failure does not authorize jumping ahead to content-verify or granting its repair worker a fresh budget. If no existing owner applies to the failure at the current step, stop. After the allowed repair, rerun the gate and require acceptance for the same expected scope. Further failure stops, with no second budget from a new dispatch ID or from the new checker.

Cost: one small state-resolution boundary and explicit mapping between failure at the current phase and an already authorized repair owner. There is no general producer replay engine.

### 2. Rejected options

- Replay the writer once whenever a loader rejects a file: it can overwrite later valid changes and is expressly foreclosed by file-shapes 1.7.
- Treat parser failures as MISSING_INPUT: this wrongly asks the operator for data and locks unrelated Skill work.
- Clear any halt on PROCEED or on every new handoff: this bypasses unresolved missing inputs and can clear a newer run's halt.
- Leave halt clearing to TTL: elapsed time is not evidence that inputs appeared.
- Give completion, loader and repairs_with separate retry allowances: this compounds retries and can replay successful work.

### 3. Evidence

**Operator, 2026-10-16:** file-shapes Taken 1.7 fixes ordinary failure/no automatic recovery and preserves the existing owner's one retry. Pilot distinguishes trial-setup defects from repair rounds. I did not infer a new numerical retry policy from source.

**Practitioner, read 2026-10-16:** [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents) recommends environmental feedback and bounded stopping conditions. It does not establish replay safety for this framework. The operator's settled no-recovery rule therefore governs, not a general agent-retry recommendation.

**Better-than-training, inspected 2026-10-16:**

- F1: `.claude/hooks/posttool/skill-completion.ts:227,253,271,288,302` already withholds progression for killed runs, FAILED/residue, worker failure signals and verification failure. The hook records state and notices. It does not by itself schedule a generic repair. Orchestrator instructions and gate-specific lanes govern subsequent actions.
- F2: `skill-completion.ts:937` calls `analyzeToolOutput` on terminal text. `.claude/hooks/posttool/posttool-core.ts:281` matches the MISSING_INPUT pattern and extracts its input list. `setPendingHalt` in `.claude/hooks/infrastructure/hook-state-gates.ts:26` persists it, except a retired-origin signal. A general `HALT:` line vetoes success, but only the missing-input pattern creates this gate. These must not be conflated.
- F3: `hook-state-gates.ts:56` filters halts through gate activity/expiry, while `:75` defines deletion. Searching production hook code found no production `clearPendingHalt` caller. `R/pending-halt.ts:23` blocks later skills. The runbook `.claude/workflow/orchestrator/halt.md:18` says gather inputs and redispatch after clearing, and later instructs changing a separate `halted_task` state field. That is not a call to clear the hook gate. An explicit matching resolution path is missing.
- F4: `.claude/workflow/orchestrator/parallel.md:119,193` separates coverage, worker outcome and gate acceptance, and documents pending-unit continuation plus findings-driven repair. `satellite-network-v2.md:48,108` declares content-verify's repair owner and gate closure. The repair command binds to the gate handoff and refuses stale, logless or halted receipts. Preserve these restrictions. The one-retry limit here is a Taken requirement, not something proven enforced by the inspected blueprint declaration.
- F5: `R/verification-gate-failure.ts:28` permits the matching skill/phase recheck while keeping unrelated failures blocked. A checker rerun permission is not authorization to replay every producer. `.claude/hooks/scripts/recheck-completion.ts:122` provides completion replay without rerunning the worker, subject to its existing restrictions.

### 4. Pitfalls and removal

| Mechanism | Defect prevented | Valid variation | Retirement |
|---|---|---|---|
| Ordinary failure with code/file/field | Parser failure concealed as success or operator-input request | Error prose may vary, diagnostic identifiers remain exact | Keep evidence while the error exists. Remove redundant wrappers once the owning loader supplies it directly |
| Scoped explicit halt resolution | Permanent lock or clearing someone else's/newer halt | Actual required values may come from an existing authorized source or the operator | If pending-halt is later replaced by checked step state, delete the duplicate gate and resolver together after proving unresolved-input blocking |
| Existing owner plus one shared budget | Unbounded or overlapping repair loops | Multiple findings within the same allowed repair round | Retire a repair mechanism only when its defect is prevented at source. No new budget on ID changes |
| No phase advance on failure | Later work consumes incomplete artifacts | Valid no-op still completes when expected work is empty | Keep until an equivalent transition invariant makes the bad state impossible |
| Separate trial-setup failure | Broken frozen inputs inflate repair savings | A repaired setup may restart a fresh paired trial | Remove trial-only machinery after the experiment, retain evidence |

Tests must show: a loader error creates no pending-halt and no rerun, genuine missing input blocks, valid matching resolution clears only that halt, stale resolution refuses, unresolved approval remains blocked after input resolution, and the existing repair lane cannot exceed its budget. Include a valid later-modified artifact to prove that ordinary failure never replays its original writer. The halt resolution command must validate input values, not merely trust a worker's claim that they were provided.

### 5. Missing question

Where is the existing one-retry budget stored and enforced across gate reruns today? The blueprint's `repairs_with` field names an owner but does not prove a persistent budget. The implementing leaf must identify the current owner or add the smallest gate-scoped counter required by the Taken decision. This must not become a new loader recovery policy.
