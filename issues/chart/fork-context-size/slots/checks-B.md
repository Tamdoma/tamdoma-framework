This round settles the checks that block bad delivery and the installed-host runs needed to call the leaves done. Keep static checks at commit and delivery verification in the existing SubagentStop completion path. Two gaps need explicit treatment: changed source files cannot be mistaken for truncation, and a prompt below 280,000 characters may still exhaust ten pages because cuts occur at line boundaries.

### 1 · What should the live first-prompt check compare, and where should it block completion?

The hook already receives the child transcript and resolves its dispatch. It must inspect what the child actually received, not its final response, the parent's Skill result, or a worker-written receipt.

Research: better-than-training · inspected 2026-10-04 · `.claude/hooks/posttool/subagentstop-skill.ts:54-61,70-92` obtains `agent_transcript_path` and passes transcript identity into completion. `.claude/hooks/posttool/skill-completion.ts:108-145,152-163` already records failure, suppresses verified progression and finalizes dispatches. Google's tools are irrelevant here. Claude Code's [hook reference](https://code.claude.com/docs/en/hooks#subagentstop) distinguishes the child transcript from the parent transcript and documents the supplied agent identity. This provides one completion owner without inventing another lifecycle.

- **1a (recommended)** Add a delivery verdict to that existing completion evaluator, before verification gates, commit and blueprint progression. Read the dispatch-bound child's initial user-message text blocks in transcript order using the installed-host shape proven in acceptance. Isolate the injected region using transport boundaries and compare its complete text, including order and whitespace, with one fresh canonical build. Slot runs compare the canonical rendered worker body, not just the worker's context payload. Store lengths, hashes and the first differing position for diagnosis, not another full prompt copy. A hash can speed equality checks but markers or “no persisted-output” alone cannot prove completeness.
- **1b** Keep only a persisted-output/placeholder detector. Cheapest, but it misses silent cuts, missing pages, duplication and reordering. It cannot satisfy the delivered-prompt lock and is therefore not a sufficient acceptance contract.

Pitfalls avoided: Missing/unreadable transcript, wrong identity, absent injection, truncation, reordered pages and policy placeholders all withhold verified completion. Record actionable skill, route, dispatch and reason evidence through the existing failure path. Do not merely throw into the warning-only catch (`subagentstop-skill.ts:93-96`). Finalize/release the failed dispatch once and require a new dispatch for repair. Do not return a SubagentStop block that keeps the same child running to repair an already defective first prompt. Bound transcript reading and build work within the configured eight-second hook budget (`.claude/settings.json:174-180`); timeout must not create success.

### 2 · How should the check handle injected sources changing during the run?

A fresh completion-time build cannot reproduce earlier live files after they change. Exact comparison with today's files would falsely diagnose lost context. No-snapshot delivery remains binding, so retaining a frozen source tree or expected prompt is not an option.

Research: operator · `forks/delivery.md:39-42`, read 2026-10-04 · each page rebuilds live sources and live verification compares with a fresh build. Research: better-than-training · `.claude/skills/_shared/scripts/inject-context.ts:100-102,157-159,235-237` reads live handoff/source text and joins it deterministically. The transcript records delivery, but does not prove which later filesystem change caused a difference.

- **2a (recommended)** Each page carries small transport metadata identifying page number, complete-build length and content digest from that page's live build. These are observation data, not snapshots. All page digests must agree; the fresh verification build's digest must match them before an exact payload comparison can classify delivery. If page digests disagree, report inconsistent live inputs during injection. If they agree but the fresh build differs, record “delivery unverified: injected sources changed,” withhold verified progression, and rerun after the operator or implementer stabilizes the inputs. Do not label this truncation or allow it as success. Cost: conservative reruns when injected files legitimately change.
- **2b** Observe the first prompt and perform the fresh-build comparison before the child's first tool operation; retain only the verdict/digests for SubagentStop to consume. This reduces legitimate mid-run-change reruns, but needs another observation hook, proof of transcript availability at that point, coverage for children making no tool call, and synchronization against external writers. Completion still has one owner. More moving parts than the present need justifies.

Pitfalls avoided: Hash the actual complete text emitted by each build, including handoff/unit briefs and resolved route dependencies, not Git HEAD or mtimes. A change and reversal cannot fool a content comparison. Transport metadata is excluded by one defined extraction contract, never by stripping arbitrary Markdown or normalizing payload whitespace. The hook tests cover both inter-page changes and changes after delivery. Every page still reads live files and no source snapshot is stored.

### 3 · What must the static gate cover beyond the existing carries?

The carries already require blueprint routes, every declared route and batch case within the limit, ordered page reconstruction, no oversized source line, early overflow refusal, failure-hook cleanup, and tests for the route/ownership changes. They do not yet specify all cases that make those guarantees meaningful.

Research: better-than-training · `.claude/skills/_shared/scripts/inject-context.ts:104-110,150-153,240-259` currently has default fallbacks and a single-line slot render. `package.json:163-164` shows that `contracts:verify` is currently absent from `hooks:verify:core`; inclusion is required by the routeless lock. `.claude/hooks/posttool/posttool-failure-skill.ts:58-69,75-81` has distinct failure branches depending on whether an agent exists. Both require cleanup proof.

- **3a (recommended)** Add the following functional coverage to blocking checks, using the real builder, pager and hook evaluator. Put blueprint route validity in `contracts:verify` and include it in `hooks:verify`. Put delivery and dispatch behavior in `hooks:selftest`; retain `hooks:parity` for equivalent enforcement paths. Put changed skill/workflow own-tests in an existing blocking verification command or add them explicitly to one. No disconnected test command counts as a gate.
  - Enumerate declared routes, blueprint/Direct bindings, conditional route variants and canonical batch workers/slots. Model batch briefs and handoffs as dynamic inputs: static examples do not prove arbitrary production sizes, so runtime refusal remains necessary.
  - Exercise empty/unused pages, exact boundaries, newline packing, Unicode JavaScript length, late pages, reordered/missing/duplicate payloads, and the slot's surrounding worker instructions. Joined payloads equal a full build and fit in at most ten pages. Below-280K total length alone is insufficient if line cuts waste capacity.
  - Validate negative cases: invalid routes and removed contributions, oversize handoff/unit/source line, regrouping and repair, unsupported host, shell-disabled and output-capped delivery, missing/wrong transcript, source changes, duplicate completion events, and both failure-hook branches. None may advance the blueprint or strand a slot.
  - Exercise written provider/offer guards and ownership moves: shared work runs once, component/data work remains separate, finalize gates run at their owners, and removed default jobs cannot silently return. Cover the new substrate verifier and structural fixture route within their own contracts.
- **3b** Add only page-slicing and size tests. Smaller diff, but loses dispatch, slot rendering and workflow regressions. It does not meet the carries.

Pitfalls avoided: Gate failures name the offending skill/route/case and measured size. Near-limit reports show remaining capacity and the binding warning policy, rather than inventing a new threshold in this round. Tests check behavior and produced artifacts, not prescribed wording, test names or assertion counts. Size fixtures live outside production routes so deliberately oversized cases do not make the all-routes gate permanently fail.

### 4 · Which live runs should block leaf completion, and which proofs must precede handoff?

Use a disposable registered test project with the implemented framework installed and normal framework permissions/hooks. Use a separate fresh local-business website project for the changed data-extraction-prep sequence. Existing pages from a mature project cannot prove fresh setup.

Research: operator · `slots/checks-request.md`, `CHART.md` Proofs owed and map K4/K7, read 2026-10-04 · installed-host delivery, failure cleanup, permission behavior and fresh-project execution are binding. Research: better-than-training · `.claude/settings.json:174-192` wires real completion/failure hooks; `.claude/skills/_shared/scripts/inject-context.ts:240-259` renders slots differently from ordinary routes. Claude Code's [skills documentation](https://code.claude.com/docs/en/skills#how-injected-commands-run) says injected commands use normal shell output/permission handling, and documents the shell-disabled placeholder. That makes actual host execution necessary.

- **4a (recommended)** The implementation owner runs eight installed-host dispatch cases plus one fresh-project workflow acceptance. The checker independently reviews saved transcripts, hook verdicts, occupancy and outputs, and reruns disputed cases. Record host version, permission mode, effective settings, revision, arguments, sizes, elapsed time and actual token/cache/cost data. All evidence is pending until run.
- **4b** Run the size fixtures only and accept existing host probes as final proof. Cheaper, but they predate the changed implementation, miss fresh setup and do not prove installed failure wiring. Insufficient.

The eight dispatch cases are:

| Run | Purpose and pass condition |
|---|---|
| 1 | Ordinary route below 28K: fresh-build equality, unused pages harmless, one verified completion. |
| 2 | Heavy real ordinary route above 30K: full ordered payload and correct behavior using a real late subroutine requirement. |
| 3 | Synthetic ordinary route near the usable 280K boundary: all ten pages delivered; a task depending on late-page information produces the correct computed artifact, not an echoed marker. |
| 4 | Heavy canonical batch slot near that boundary: real unit briefs and surrounding worker body intact; valid late-dependent output, one completion and occupancy back to zero. |
| 5 | Oversized ordinary handoff: loud refusal, no verified completion or progression. |
| 6 | Oversized slot/page failure through the installed Skill path: PostToolUseFailure observed and occupancy returns to zero without manual cleanup. |
| 7 | Shell execution disabled in the disposable host: failure names `disableSkillShellExecution`, no success/progression. |
| 8 | `bashOutputMaxChars` below 28,000: incomplete delivery rejected with setting evidence, no success/progression. |

Repeat runs 3 and 4 on Claude Code 2.1.280 if the installed acceptance host is newer. That is ten dispatch cases total on two distinct hosts, not a whole duplicated matrix. The obsolete-host pre-launch refusal is covered by a hook test and an installed refusal probe when an older binary is available; simulated version data must not be called installed proof.

The fresh-project acceptance actually runs the revised data-extraction-prep route, then its affected component/page assembly and finalize owners far enough to validate emitted files and local build/verification outputs. Confirm setup, fonts, collections and shared data exist before their consumers, moved jobs run at their declared owner once, and guard branches behave. Exercise the real analytics-ID install path using a valid accepted target; do not create Google resources or deploy publicly merely to test paging. Provider differences and other blueprint orders remain covered by own-tests. A single website run does not prove every business workflow.

Estimated cost: 45–90 minutes for the host matrix and evidence review, plus 30–90 minutes for a ready-input fresh project, excluding input preparation and repairs. Token spend depends on the actual model and task. Stop positive smoke workers after the required artifact rather than letting them complete unrelated production work. Measure costs rather than convert characters to tokens by a fixed ratio.

Pitfalls avoided: The door owns the three already-owed pre-handoff probes: near-280K first-prompt delivery, ten-command permissions under framework hooks, and real page-failure cleanup. Fold them into the corresponding matrix evidence only if those probes actually pass before handoff on a disposable prototype/current host. They cannot be deferred to implementation acceptance while retaining the “before handoff” label. After implementation, repeat the relevant cases against the installed final revision. With no such proof now supplied, those handoff prerequisites remain open.

Reply `1a 2a 3a 4a`, or give numbered free-text answers.

Challenge check

The unresolved tradeoff is whether legitimate source edits should require a conservative rerun (2a), or justify an earlier observation hook (2b). No-snapshot delivery plus only a later fresh build cannot prove equality to a vanished earlier filesystem state. Also, line-boundary packing may hit ten pages below the headline 280K cap; the leaf must reject actual page exhaustion and test it. Neither problem is solved by a marker or a successful child report. I read no checks peer drafts. This file proposes acceptance, not completed probes or permission to mutate external resources.
