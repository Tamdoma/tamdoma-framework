# Slot B — batching at HEAD 58f525efb

**The batch lane is a useful subscription execution mechanism, but it is not presently a proven turnkey satellite pipeline.** It separates shared preparation, bounded page workers and single-writer finalization. The live preparation instructions and shell integration have defects that matter before rollout. No repository changes or live workflow runs were performed here.

Paths abbreviated below: `parallel.md`, `batching.md` and `invoke-contract.md` are under `.claude/workflow/orchestrator/`; named helper scripts are under `.claude/skills/_shared/scripts/`.

## 1. Decision and admission

- **B1:** The orchestrator chooses the registered skill/blueprint route and constructs handoffs. A worker does not spawn the next workers. `.claude/workflow/skill-shape-contract.md:59–71,88–122` establishes leaf execution and route selection.
- **B2:** A skill declaring `parallelizable: true` needs `unit_execution.batching` or `parallel_mode: internal`. The former delegates batching to the orchestrator; the latter is one invocation owning its internal work. `invoke-contract.md:153–160`.
- **B3:** The bounded-lane mandate fires for a batching-capable skill when there are work items, `unit_spec_path`, `batch_assignments_path`, or a resolved batch/unit route. Allowed-prep membership alone is not a trigger. Once triggered, only admitted prep/batch/unit targets pass. `skill-shape-contract.md:125–133`. Hiding page inventory in prose is explicitly not the intended escape.
- **B4:** `parallel.md:7–29` prefers atomized parallel work; `batching.md:3–18` is the emergency continuation protocol for work that cannot use that lane. Its `BATCH_CONTINUE` loop is not the normal create/review/repair cycle.

## 2. Preparation, handoffs and slots

The intended sequence is **prep → execution → finalize**, represented as separate blueprint phases (`parallel.md:73–83`). The local-business website actually declares this sequence for writing and follows it with verification and quality gates (`.claude/workspaces/website/blueprints/local-business-website.md:30–56`).

Prep authors unit-spec files, a mutable output manifest and immutable batch assignments. Each manifest unit needs identity/type, future output path and every source field its worker declares. For writing, `write-content/SKILL.md:169–185` specifies eight units per worker and five concurrent workers. Its `prep/extract-unit-specs.md:860–862` names unit specs and assignments; `prep/init-manifest.md:79–103` shows `spec_path` plus output-relative `path`.

The orchestrator then calls:

`make-batch-handoffs.sh <manifest> <assignments> <handoff-dir> <id-prefix> <round> <objective-file> <log-dir> <phase> <worker>`

The helper selects manifest units listed in each assignment, preserves extra fields, strips status, resolves `path`/`output_path`, checks declared reads, and emits canonical `work.items` (`:102–111,126–144`). Existing output files are skipped for normal create work, but `review_only` units are retained (`:105`). This is file-existence filtering, not quality-aware retry selection.

`units_per_agent_per_round` is the work bound; `parallel_max` is concurrency. `.claude/skills/_shared/constants/batch-slot-pool.json:2` sets five slots. The assignment file determines batch membership; the helper does not calculate sensible groups for the operator.

The controller invokes `meta-batch-slot-1..5`, while the handoff keeps the actual worker name. The slot renders that worker through `inject-context.ts --render`; pretool claims a session-scoped slot and resolves worker identity (`.claude/hooks/pretool/pretool-skill.ts:110–124`; `inject-context.ts:218–238`). Slots allow distinct concurrent host names without duplicating maintained worker instructions.

## 3. Worker inputs and outputs

`inject-context.ts:132–156` reads the batch parent and selects only mapped `unit_type` and `repair.kind` procedures. It emits parent kit, common principles and handoff. With conditional loading, batch libraries are `context_loading.always.libraries + batch.libraries`, **not** the union of every selected target's library declaration (`:170–187`). Put page-specific facts into explicit unit briefs.

`batch.reads` governs input paths, not automatic file-content injection. `check-batch-reads.ts:41–46,65–70` selects repair before review before create and validates required fields. The worker must perform the reads.

`write-batch/SKILL.md:14–43` declares parent/unit/repair mappings and:

- create: `spec_path`;
- review: `spec_path`, existing `path`;
- repair: `spec_path`, existing `path`.

Its Work section requires one message reading the named paths and one writing outputs plus the log. It forbids Bash and manifest writes. `design-compose-batch` similarly declares its component/token/content inputs. `dev-extract-batch` lacks a reads declaration and expects source paths in prose, one of #55's real inconsistencies.

A worker writes each assigned output and its completion log. Shared manifests and aggregate artifacts belong to finalize. The worker's `Coverage`/partial/failed result is not replaced by “a file exists.”

## 4. Create, review, repair and rounds

These are **item modes**, not a mandatory three-pass schedule:

- **R1 Create:** no repair and no `review_only`; read the brief and create the output.
- **R2 Review:** `review_only: true`; read existing output plus declared sources. The generator does not skip it merely because the output exists.
- **R3 Repair:** a gate declares `repairs_with: <worker>` and emits failed units with kind/items. `make-repair-handoffs.sh:87–100` transforms those into `repair: {kind, items}`, keeps other fields and chunks them, normally eight at a time. It generates a sibling assignments file and canonical handoffs (`:127–154`). Entries without kind/items remain full units, so mixed batches are possible. Required `spec_path` must still be supplied when the selected worker's repair reads require it.

The writing blueprint has both deterministic verification and content-quality gates with `repairs_with: write-batch` (`local-business-website.md:45–56`). They determine what needs repair. The helper does not invent repair diagnoses.

`parallel.md:100–107` permits up to five active slots and replenishes them as they finish. A round has a 45-minute deadline beneath the 60-minute output-window TTL. Unfinished work moves to another round; completed units should not be regenerated. Five-slot scheduling waves are not necessarily separate repair rounds.

**There is no universal “three rounds” or fixed repair-count guarantee in these helpers.** The controller supplies the round number; gates and the deadline determine subsequent work. A satellite quality policy must state when repeated failure halts rather than invent an unbounded regeneration loop.

## 5. Completion and resume

Async launch receipt is not completion. `.claude/hooks/posttool/subagentstop-skill.ts:34–55` correlates session/agent IDs, holds a stop arriving before its receipt and calls common completion. The slot is released through terminal dispatch finalization. The existing log/gate path remains authoritative; missing logs are treated as killed (`skill-completion.ts:507–525`). `invoke-contract.md:130,171` describes pending log, HALT/checkpoint handling and the prohibition on advancing incomplete coverage.

For a **parallelizable blueprint phase**, `.claude/hooks/posttool/posttool-core.ts:369–405` emits `parallel-worker-done` and leaves advancement to the orchestrator after aggregate completion. Finalize synchronizes files and writes shared outputs. Successful existence sync is not itself a passing quality gate.

One missing output can be retried through its original assignment after other existing outputs are filtered out. An existing but bad output needs an explicit review/repair entry; the normal create generator skips it. A failed batch containing some written files therefore needs log/coverage reconciliation and validation before those files are accepted. Do not promise precise failed-unit resume from manifest existence alone.

## 6. What is broken or unproved

- **F1 — #55:** The headline “nothing emits work.items” is false: `make-batch-handoffs.sh:144` emits it. Missing work still silently selects no procedures in `inject-context.ts:149–153`. The helper preserves `spec_path` if prep supplies it (`:106`); the extraction prep omits it, and `dev-extract-batch/SKILL.md:14–22` omits reads. A satellite producer must emit canonical fields and declare reads, not add an `inputs.units` fallback.
- **F2 — #56:** The normal guarded shell-helper invocation is rejected by the Bash classifier's trusted-runner policy (`.claude/hooks/validation/classify-spec-bash-mutation.ts:62,972–975`). This affects the prescribed generation path, not only worker prose. Repair and sync are also shell helpers whose real guarded invocations need verification. A new satellite batch manifest does not fix that. The report's claim that all globbed reads fail is too broad, and `git add` is not read-only.
- **F3 — #48:** Parallel worker completion already avoids automatic phase advancement. Nonparallel repeated site phases and stale completions remain vulnerable because `posttool-core.ts:392` advances the current snapshot. Batching reduces one trigger; it does not fix correlation across retries or simultaneous sessions.
- **F4 — Writing prep contradicts its bound and ordering.** `write-content/subroutines/prep/extract-unit-specs.md:740–744` creates at most five batches and divides all units among them, ignoring the configured per-worker maximum. For 120 pages this produces 24-page batches, not eight. `write-content/SKILL.md:201` orders init-manifest before extract-unit-specs, while `prep/init-manifest.md:45–63` requires specs and assignments from extraction. Do not copy this recipe unchanged into satellite prep.
- **F5 — Sync has a format-sensitive implementation and weak completion meaning.** `sync-manifest.sh:30–35` recognizes unit entries only with `- unit_id:` at column zero and `status` indented two spaces. The shipped `prep/init-manifest.md:79–103` example indents them two/four spaces instead. Those lines will not be synchronized as intended. Even matching input becomes complete solely on `test -f`; empty or invalid output still requires downstream gates. `prep/init-manifest.md:210` also tells unit writers to update the manifest, contradicting the worker contract and single-writer protocol.
- **F6 — Assignment completeness is not guaranteed by the generator.** `make-batch-handoffs.sh:83–89` rejects unknown assigned IDs but only warns about unassigned manifest units. Prep/finalize must detect residual coverage; success emitting some handoffs is insufficient.

**Successful end-to-end blueprint at this HEAD: not established by the inspected evidence.** There is real component evidence: `issues/closed/batch-slot-pool/slot-pool-dispatch/review-B.md`, done-criterion 7, records five simultaneous slots, five logs and released records at an earlier reviewed commit. Current captured hook fixtures also exist under `.claude/hooks/tests/fixtures/subagent-stop-completion/`. This establishes slot/completion behavior, not a same-HEAD blueprint run through prep, generator, real writing, quality repair and finalize. The #55 consumer report describes manual handoff workarounds, not success of the unchanged canonical path. I would not claim “batching has never worked,” either.

## 7. Satellite fit and prerequisites

**Recommended eventual worker:** a satellite-owned batch skill with `batch.parent: write-satellite-content`, page-kind mappings to the existing targeted procedures, and explicit create/review/repair reads. Reuse the machinery, not write-content's incompatible commercial-page taxonomy. Each page brief contains its canonical site ID, route, frozen persona/voice, factual allowlist, sourced provider data, anatomy and link obligations. Prefix unit identity by site; identical terminal slugs across sites must not collide.

For ten sites × twelve pages, eight pages/worker gives:

| Partition | Writing workers | Plus prep/finalize | Tradeoff |
|---|---:|---:|---|
| Fill batches across site boundaries | 15 | 17 calls | Fewer contexts, multiple voices/fact sets in one session |
| Keep each batch within one site | 20 | 22 calls | Recommended isolation; one eight-page and one four-page batch/site |

Both use five slots and subscription sessions, with zero writer API calls. Verification/quality sessions and repairs are additional. Compared with ten per-site writers, batching **increases initial session count** but bounds context/output and reduces the scope of retries. It is not automatically cheaper. Measure actual page lengths, context and revisions. Current slot manifests do not pin model/effort; worker frontmatter is stripped by `--render`, so do not assume the writer's pin transfers without the separately established slot policy.

Before production rollout: prove a correctly sized, site-contained inventory; complete per-mode read fields; fix or otherwise formally resolve the canonical #56 helper execution defect; test #55 missing/malformed handoffs; verify sync against the actual YAML format; execute one same-HEAD create → gate → one-unit repair → finalization trace. These are dependencies to report, not authorization to edit frozen machinery in this chart. Under an absolute freeze, do not advertise the batch route as ready or hide helper commands to evade guards.

Batching also fits independent model-authored site designs and independent review units when their own contracts admit it. It is unnecessary for deterministic persona/IA/schema/link/image/audit loops: put those scripts behind one thin network Skill route and retain per-site checkpoints. A fork cannot launch child Skill workers. Keep research/citation gathering at the appropriate evidence scope, domain approvals intact, and all model-based prose/repairs within the subscription.
