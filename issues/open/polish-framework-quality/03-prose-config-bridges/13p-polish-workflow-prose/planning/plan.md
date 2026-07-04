# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `03-prose-config-bridges`
Issue root: `issues/open/polish-framework-quality/03-prose-config-bridges/13p-polish-workflow-prose/`

## User Intent Snapshot

Polish .claude/workflow prose (~6k lines; orchestrator, runbooks, templates, guides).

- Requested change: bring all `.claude/workflow/**/*.md` up to quality-standards Part II with every orchestration contract preserved.
- Outcome sought: identical orchestration contracts with clearer runbook prose.
- Why this matters now: the orchestrator reads these runbooks live; clarity here changes the quality of every orchestrated session.
- Constraints and exclusions: seed Operator-Locked Decisions bind; Phase Contract vocabulary and halt codes frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Orchestrator runbooks carry dense contract prose with duplicated canonical-lane explanations.

Concretely: `orchestrator.md` plus 15+ runbooks under `orchestrator/` (startup, invoke-contract, handoff-schema, parallel, halt, verification, state-and-modes, extension-composition, blueprint-call, mini-blueprint-plan, compact-boundary-resume, delegation, domain-routing, input-resolution, interaction-checkpoints, batching), `skill-shape-contract.md`, `patterns.md`, templates, and guides — with the canonical-spawn-lane explanation repeated near-verbatim at ~21 sites across 13 files.

## Expected Behavior

Identical orchestration contracts with clearer runbook prose.

Observable end state: every contract phrase hooks or tests match (canonical-lane wording, halt codes like `SPAWN_LANE_UNAVAILABLE`/`PARALLEL_EXECUTION_MANDATE_VIOLATION`, Phase Contracts vocabulary, operator control tokens) byte-identical; `contracts:verify` and `test-workflow-forbidden-phrases` green; runbook meaning unchanged.

## Scope Of The Leaf

.claude/workflow/**/*.md only, discovered hidden-inclusive.

The implementation baseline is a hidden-inclusive discovery run at execution start (`git ls-files '.claude/workflow/**/*.md'` or `rg --files --hidden .claude/workflow --glob "*.md"` or an equivalent `find`), not a hardcoded count. Today that returns 46 tracked files, partitioned:

- 9 transcript fixtures under `.claude/workflow/fixtures/tamdoma-merge-issue/` — excluded from the edit set outright; no justification lane exists for touching them.
- 3 `.spec-template/**` scaffolds (`config.md`, `learnings/corrections.md`, `orchestrator/state.md`) — machine-consumed state templates with YAML frontmatter copied into live `/.spec/` trees; classified as template surfaces and frozen like `state-template.md`'s machine-read blocks.
- 34 prose-editable runbooks, guides, templates, and root files — the actual edit set.

Scripts (leaf 04) and yaml/json registries (`skill-dependencies.yaml`, `state-machine.json`) remain out of the edit set.

## Non-Goals

- No contract semantics changes; no runbook-trigger-table restructuring that changes when runbooks are read (trigger-map row *additions* count as dispatch-surface changes and route through escalation, not polish).
- No dedup that removes deliberately-repeated safety wording where a hook test asserts it (test-workflow-forbidden-phrases and normalize-canonicalization tests match prose).
- No edits to `orchestrator.md`'s coordinated-triple wording legs; the freeze extends to all coordinated-triple legs in other files, not just the orchestrator one.
- No fixture edits under any authorization; fixture drift discovered during execution is an escalation or a separate issue.
- No silent correction of in-scope behavioral contradictions (batching thresholds, checkpoint mandatory/optional wording) — these escalate with evidence.

## Deliverables

- Polished runbook prose per Part II with a parity note per changed file (each note names the preserved contract tokens, states why the prose move cannot change orchestration behavior, and names the verification command protecting that file class).
- The frozen-token map artifact extracted from live matching code.
- Evidence-backed in-leaf dedup where the standalone-load gate passes; recorded reasons for every kept duplicate or unnormalized variant.
- An escalate-with-evidence batch (distinct from deferred findings) plus a deferred-findings list; index-row updates where file purposes changed.

## Inputs Reviewed

Parent seed, quality-standards Part II/III, orchestrator.md and runbook trigger map, reference-index Workflow section, hooks tests and validators that match workflow prose, both planning consultant files including one operator-requested second rebuttal round each.

## Findings

- The prose-matching enforcement surface is wider than the two grep tests: operator control-token regexes (`PROCEED`, `A`/`APPROVE`, `CHECKPOINT OVERRIDE: SKIP`, `SPAWN OVERRIDE: NO PROCEED`, `PARALLEL OVERRIDE: ALLOW_SEQUENTIAL`) live in `.claude/hooks/userprompt/userprompt-controls.ts`; gate names in `.claude/hooks/infrastructure/gates.ts`; halt-code sets in `.claude/hooks/validation/validate-handoff-schema.ts` and `validate-parallel-execution.ts`; rule IDs/priorities pair `invoke-contract.md` with `engine.ts`; `contracts-verify.ts` parses Phase Contracts vocabulary. Runbooks quote these tokens inline mid-sentence, so a rewrite can break operator control matching without touching any halt code.
- The freeze map must be built by a live-code discovery pass (an `rg` sweep over hook validators, userprompt controls, enforcement rules, workflow tests, and `contracts-verify.ts`) rather than a hardcoded path list — one consultant-cited hook path was already stale within the planning round, which demonstrates why.
- The canonical spawn-lane parenthetical appears ~21 times across 13 files; two `mini-blueprint-plan.md` occurrences append local clauses. Divergence among copies — not copy count — is the live drift; count reduction is leaf 18's.
- `handoff-schema.md` (770 lines, cited by 9 runbooks) has no internal navigation; its 13 JSON examples are contract illustrations with frozen field names.
- Runbooks are procedure-shaped (Diátaxis how-to): Part II §9 action-only, condition-before-instruction is the primary rewrite lens; file shape (reference / how-to / template / guide / fixture) decides what kind of edit is legal before density decides ordering.
- Live contradictions that polish must not resolve: `batching.md` triggers batching >70K tokens while declaring >30K BLOCKED; `interaction-checkpoints.md` holds a mandatory-vs-optional checkpoint tension against its own universal rule, plus an orphaned severity table; `guides/skill-partitioning-migration.md` holds canonical schemas discoverable from no trigger-map row, and its 400-line threshold sits in non-binding tension with `skill-shape-contract.md`.
- Terminology drift (skill/worker/agent/sub-agent interchange) and expiring words ("current Claude Code", "(CC2.x)", parity-pending phrases, bare issue numbers in `skill-shape-contract.md`) get Part II treatment where meaning survives; contract-frozen instances are left and logged.

## Judge Synthesis

Both consultants converged on the spine independently: freeze-map first, behavior-preserving polish, parity note per file, in-leaf-only dedup with the safety-repetition allowance, gates as proof. The rebuttal rounds resolved every fork:

- **Inventory**: the 43-vs-46 dispute was a tooling artifact (`rg --files` skips hidden directories); resolution is procedural discovery with a named hidden-inclusive command and the 9 + 3 + 34 partition. Adopted from both second rounds.
- **Freeze-map sources**: Claude's expansion to hook validators, userprompt controls, gates, and engine rules is adopted; Codex's framing of it as a live-discovery procedure (not a copied path list) is adopted over Claude's hardcoded citations, one of which was stale.
- **Spawn-lane copies**: merged — diff-review every occurrence; normalize only the shared sentence core where it has provably drifted; preserve deliberate local trailing instructions unless they contradict the canonical spawn contract; record every kept variant as intentional local context or deferred cross-leaf cleanup. Count reduction stays with leaf 18.
- **Dedup gate**: Codex's standalone-load criterion (guaranteed same-pass loading, or a one-hop related-runbook link the orchestrator already follows, or retention with a parity note) gates all four reference-instead-of-restatement clusters; Claude's addition that the machine-adjacent copy is the canonical home decides direction when the gate passes.
- **Fixtures**: Claude's strict reading wins and Codex withdrew — fixtures are excluded with no authorization lane.
- **Escalation lane**: Claude's criticism adopted — a named escalate-with-evidence bucket, separate from deferred findings, holds the batching contradiction, checkpoint tension, trigger-map pointer question, and orphaned-severity-table verdict.

## Decision

Execute a freeze-map-first, shape-classified, density-ordered Part II polish of the 34 prose-editable workflow files, with procedural hidden-inclusive inventory, the merged spawn-lane normalization rule, the standalone-load dedup gate with machine-adjacent canonical homes, fixtures and `.spec-template` scaffolds frozen, and an explicit escalation batch for in-scope behavioral contradictions. No unresolved forks remain; the phase awaits operator approval to advance to implementation planning.

## Detailed Checklist

Workstream A — inventory and frozen-token map:
- [ ] Run hidden-inclusive discovery (`git ls-files '.claude/workflow/**/*.md'` or `rg --files --hidden .claude/workflow --glob "*.md"`); record the inventory and the 9-fixture / 3-scaffold / 34-editable partition in parity notes.
- [ ] Live-code discovery pass for the freeze map: `rg` sweep over `.claude/hooks/validation/`, `.claude/hooks/userprompt/`, `.claude/hooks/infrastructure/gates.ts`, enforcement `engine.ts` rules, `.claude/hooks/tests/test-workflow-forbidden-phrases.ts`, `test-normalize-agent-canonicalization.ts`, and `.claude/workflow/scripts/contracts-verify.ts`; freeze every matched token from the live files, including `subroutines`, `options.parallel_override`, `handoff-v1`, the 14 `skill-shape-contract.md` anchor IDs, Phase Contracts vocabulary, `workflow_state` enum values, and all operator control tokens.
- [ ] Mark all coordinated-triple legs (normalize.ts coordination) across files, not just `orchestrator.md`.
- [ ] Baseline gates green: `contracts:verify`, `hooks:selftest`, `framework:verify`.

Workstream B — per-file polish (shape first, then density order):
- [ ] Classify each of the 34 editable files as reference, how-to runbook, template, or guide; templates and `.spec-template` scaffolds frozen except cosmetic-safe prose outside machine-read blocks.
- [ ] Part II §9 pass per file in density order — guides/protocols/kit → mid-size runbooks (startup, input-manifest, extension-composition, delegation, domain-routing with filesystem verification of its 18 embedded skill names) → heavy contract runbooks (handoff-schema structural/navigation pass without touching JSON examples, parallel, interaction-checkpoints, invoke-contract, halt) → `orchestrator.md` and `skill-shape-contract.md` last, cosmetic-only.
- [ ] Spawn-lane pass: diff-review all ~21 occurrences; normalize only provably drifted shared-sentence cores; preserve deliberate local clauses; record every kept variant with its reason.
- [ ] Dedup the four clusters (deliverable-versioning rule, input-path rules table, parallel checkpoint format, phase-level decomposition overlap) only where the standalone-load gate passes, with the machine-adjacent copy as canonical home; keep safety repetition (including "inline execution is never a permissible fallback" ×4).
- [ ] Terminology one-term pass aligned to llm-context vocabulary; expiring-words treatment where meaning survives; every quoted control token and halt code copy-pasted from the freeze map, never retyped.
- [ ] Mechanical fixes: `halt.md` duplicate H1/H2; `handoff-schema.md` top navigation block and consistent example labeling.

Workstream C — escalations, verification, preservation:
- [ ] File the escalate-with-evidence batch: batching 70K/30K contradiction, checkpoint mandatory/optional tension, partitioning-guide trigger-map pointer (dispatch-surface change), orphaned severity table deletion verdict.
- [ ] Record deferred findings: cross-leaf spawn-lane count reduction → leaf 18, contract-frozen expiring phrases, 400-line threshold tension.
- [ ] Gates green (`contracts:verify`, `hooks:selftest` prose-matching tests, `framework:verify`); frozen-token grep-diff empty; trigger-map rows still accurate; parity note per changed file; index-row updates where purposes changed.

## Acceptance Criteria

contracts:verify and framework:verify green; parity note per changed file.

Checkable: gates exit 0; prose-matching hook tests green; frozen-token grep-diff empty; the recorded inventory partition matches the hidden-inclusive discovery; no fixture or `.spec-template` file modified; escalation batch and deferred-findings list present.

## Constraints And Exclusions

Phase Contract vocabulary, halt codes, operator control tokens, and forbidden-phrase-tested wording frozen.

Binding operator-locked decisions: 1, 2, 4, 5 (clarity wins; teaching voice N/A here — runbooks are reference/procedure), 7, 8, 16, 20 (see seed).

## Done Means

All 34 prose-editable workflow files conform to Part II or carry justifications, every prose-matching test is green, orchestration contracts are byte-unchanged, and every contradiction polish could not resolve is escalated or deferred with evidence.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/llm-context.md`
- `.claude/hooks/userprompt/userprompt-controls.ts`
- `.claude/workflow/.spec-template/config.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

The canonical-spawn-lane explanation is triplicated across leaf 13 and leaf 14 surfaces; cross-leaf dedup is deferred to the closeout leaf's consistency pass.

The 43-versus-46 file-count tension is resolved: `rg --files` skips hidden directories by default and misses three git-tracked scaffolds under `.claude/workflow/.spec-template/`, while a hidden-inclusive walk returns 46. The implementation baseline must name a hidden-inclusive discovery command (`git ls-files` or `find`); the 46 tracked files partition into 9 excluded fixtures, 3 `.spec-template` template scaffolds, and 34 prose-editable files.

Claude's rebuttal cited the operator-control hook at `.claude/hooks/pretool/userprompt-controls.ts`; the live path is `.claude/hooks/userprompt/userprompt-controls.ts` (verified this synthesis pass). The synthesis therefore mandates live-code discovery for the freeze map instead of hardcoded path lists.

Live workflow prose contains contract-adjacent contradictions surfaced during rebuttal grounding — batching's >70K trigger versus >30K blocked threshold, checkpoint mandatory/optional wording — held in the escalate-with-evidence batch, never silently polished.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-03 round bound this brief (2026-07-01).
- Planning synthesis written from both independent positions plus both rebuttal addendums and the operator-requested second rebuttal round; all forks resolved, no user choice required (2026-07-04).
