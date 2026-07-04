# Parity Notes

Per-file behavior-parity ledger for the polish-workflow-prose implementation. One section per changed file is added during Stage 2; Stage 0/Stage 4 records live at the top.

## Stage 0 — Inventory Partition (recorded 2026-07-04)

Command: `git ls-files '.claude/workflow/*.md'` run in the issue worktree → 46 tracked markdown files.

- 9 excluded fixtures: `.claude/workflow/fixtures/tamdoma-merge-issue/*.transcript.md` (clean-ff, conflict-stop, disjoint-commit-normalize, drift-ambiguity, file-class-conflict, foreign-dirty-normalize, lifecycle-delta-reconcile, residue-sweep, spawn-lane-mandate)
- 3 frozen `.spec-template` scaffolds: `.claude/workflow/.spec-template/config.md`, `.claude/workflow/.spec-template/learnings/corrections.md`, `.claude/workflow/.spec-template/orchestrator/state.md`
- 34 prose-editable files: everything else under `.claude/workflow/` (5 root-level files, `guides/`, `protocols/`, `templates/`, `orchestrator/` including `kit/`)

Baseline gate ladder (run in worktree `issues/worktrees/polish-workflow-prose`, all green before any edit):

- `bun run contracts:verify` → `contracts: ok` (pre-existing warnings in `.claude/skills/test-audit-backlink-portfolio/**` malformed `outputs_written`; unrelated to this leaf, not touched)
- `bun run hooks:selftest` → exit 0
- `bun run framework:verify` → exit 0

## Stage 4 — Closure (recorded 2026-07-04)

- Frozen-token sweep regenerated from the freeze map's Machine Token List after the final batch and diffed against the Stage 1 Pre-Edit Snapshot (fixed-string matching, so full multi-word strings compare, not bare counts): **empty diff**. The same empty-diff check was run after every batch.
- Full gate ladder green at closure: `bun run contracts:verify` → `contracts: ok`; `bun run hooks:selftest` → exit 0; `bun run framework:verify` → exit 0 (all run in the issue worktree).
- `git diff --name-only main...HEAD -- .claude/workflow/fixtures .claude/workflow/.spec-template` → empty; fixtures and `.spec-template/**` byte-untouched.
- Total change: 11 workflow files, 13 lines changed, across four batch commits (`8a4cb3e6`, `a7667e04`, `b67c62a6`, `20cd2b96`); the remaining 23 in-scope files carry recorded conformance justifications below.
- Pre-existing worktree artifact: `.claude/hooks/tests/context-loading-coverage.md` shows as modified in `git status` with an empty content diff (autocrlf line-ending phantom, present before any edit); not committed.

## Changed-File Sections

### Batch 1 — guides, protocols, kit, template prose (commit `8a4cb3e6`)

Cheap pair green (`contracts:verify` ok, forbidden-phrases PASS, canonicalization 4/4). Frozen-token snapshot regenerated post-batch and diffed against the Stage 1 pre-edit snapshot: empty diff.

#### .claude/workflow/guides/skill-partitioning-migration.md

- Shape: guide (how-to); edits: imperative-first summary line ("How to migrate … for reduced token usage" → "Migrate … to reduce token usage"); condition-before-instruction reorder on Step 4 item 2.
- Frozen tokens present and preserved: `subroutines` (12), `unit_execution` (2), `manifest_path` (1), `unit_spec_path` (1), `prep/extract-unit-specs` (1) — counts identical to snapshot; no edited line carries a frozen token.
- Why behavior cannot change: both edits reword free prose only; the same instruction, condition, config keys (`context_loading.mode: legacy_full`, `default_load: true`) and values appear byte-identically; no step added, removed, or reordered against its condition's meaning.
- Verification: cheap pair green; snapshot diff empty.

#### Batch 1 files verified conformant, zero edits

- `.claude/workflow/protocols/editorial-justification.md` — already tight declarative contract prose; JSON blocks are contract examples.
- `.claude/workflow/orchestrator/kit/delta-handoff-checklist.md` — already imperative-first with condition-before-instruction; all `delta.*` field lines are frozen-token lines.
- `.claude/workflow/orchestrator/kit/input-verification-prompts.md` — reference shape allows only descriptive tightening; descriptive prose already terse; per-input blocks are quasi-machine procedure fences on frozen-token lines.
- `.claude/workflow/templates/handoff-template.md`, `skill-log-template.md`, `state-template.md`, `workspace-state-template.md` — bodies are machine-read/instantiated skeletons (frontmatter, YAML blocks, placeholders, tables); remaining free prose sits on frozen-token lines or is accurate instantiated content.

Expiring-word kept: "current" in `### Step 1: Analyze Current Skill` and "Read current SKILL.md" (skill-partitioning-migration.md) — timeless in context ("the existing skill being migrated"); heading left per heading-stability rule.

### Batch 2 — mid-size and small runbooks (commit `a7667e04`)

Cheap pair green; frozen-token snapshot regenerated post-batch and diffed against the Stage 1 snapshot: empty diff. Five files edited, ten verified conformant.

#### .claude/workflow/orchestrator/startup.md

- Shape: how-to runbook; edit: "There is no mandatory fixed subtree…" → "No fixed subtree is mandatory…" ("there is" opener removal).
- Frozen tokens preserved: `.spec/shared/business/` (4), `awaiting_operator_resume`, `checkpoint_gate`, `current_phase_index` (2), `user_confirmation`, `user_confirmation.proceed`, `workflow_state` — counts match snapshot.
- Why behavior cannot change: same constraint restated actively; no token, path, or step touched.

#### .claude/workflow/orchestrator/input-manifest.md

- Shape: reference; edit: "you can optionally specify" → "optionally specify". YAML fences and type tables byte-frozen.
- Frozen tokens preserved: `one_of` (4), `any_of` (2), `exactly_one`, `when_mode` (3), `items_type` (2), `subroutines` (3), `unit_spec_path`, `handoff-schema` (2).
- Why behavior cannot change: weak-opener removal only; `items_type` semantics identical on the same line.

#### .claude/workflow/orchestrator/compact-boundary-resume.md

- Shape: how-to runbook; edit: sequence-redundant "now" removed from step 4.
- Frozen tokens preserved: spawn-lane parenthetical (1, byte-identical), `normalize.ts` path, `admin-create-resume-state` (2), `awaiting_operator_resume` (4), `subroutines`, `user_confirmation` (3), `user_confirmation.proceed` (3), `workflow_state` (3), `## Phase Contracts` substring.
- Why behavior cannot change: ordering is carried by the numbered sequence; spawn-lane paragraph untouched.

#### .claude/workflow/orchestrator/state-and-modes.md

- Shape: reference; edit: expiring word "currently" removed from the gate-list introducer.
- Frozen tokens preserved: `spawn_gate`, `checkpoint_gate` (2), `pending_halt`, `parallel_override`, `pending_log_read`, `awaiting_operator_resume`, `workflow_state`, `test-verify`.
- Why behavior cannot change: list introducer only; the gate list untouched.

#### .claude/workflow/orchestrator/verification.md

- Shape: reference/how-to hybrid; edit: expiring word "now" removed from the opening sentence. File path unchanged (canonical evidence path in CROSS_CHECK_MATRIX).
- Frozen tokens preserved: `test-verify` (4), `subroutines` (1).
- Why behavior cannot change: pure timelessness fix; layer definitions and headings untouched.

#### Batch 2 files verified conformant, zero edits

- `extension-composition.md` — numbered imperative derivation steps, condition-before-instruction; examples byte-frozen.
- `delegation.md` — clean decision tree; spawn-lane table rows untouchable by the spawn-lane rule.
- `domain-routing.md` — three tight sentences plus fallback; contract-value tables frozen. Skill-name verification: the file embeds 17 backticked skill names (plan wording said 18) and all 17 resolve to `.claude/skills/<name>/` directories.
- `blueprint-call.md` — crisp numbered drive rule, condition-first.
- `batching.md` — prose-only constraint; all thresholds byte-identical; 70K/30K contradiction reported to escalation, not resolved.
- `craftsmanship.md` — explanation shape; deliberately rhetorical principle prose; edits would be taste.
- `handoff-drafting.md` — describe-only reference; `v1` vocabulary is contract-scoped (kept).
- `workspace-activation.md` — short declarative ownership reference.
- `resume-round-trip-example.md` — YAML byte-frozen; narration minimal; step 7 is a spawn-lane sentence.
- `spec.md` — root overview, cosmetic caution; headings and gate table are frozen vocabulary; version/date lines are metadata fields, not expiring prose.

Expiring words kept as contract-frozen: `v1` contract vocabulary in `handoff-drafting.md` ("v1 behavior", "v1 pass-through" ×2, "the v1 owner") and `extension-composition.md` ("V1 is insert-or-skip only").

## Spawn-Lane Diff-Review (Stage 2, cross-file)

Enumerated every spawn-lane parenthetical in editable workflow prose (fixtures excluded): 23 occurrences.

- 20 occurrences of the full coordinated-triple form ``(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose; normalized at PreToolUse to the framework `Task` enforcement lane via `.claude/hooks/infrastructure/enforcement/normalize.ts`)`` across 12 files (orchestrator.md, patterns.md, skill-shape-contract.md, compact-boundary-resume.md, delegation.md, handoff-schema.md ×3, halt.md ×2, interaction-checkpoints.md, input-resolution.md ×2, parallel.md ×5, invoke-contract.md, resume-round-trip-example.md) — all byte-identical.
- 3 occurrences of the short form ``(`Agent` in current Claude Code, `Task` in legacy/framework-internal prose)`` (invoke-contract.md:130, mini-blueprint-plan.md:54 and :129) — all byte-identical to each other; kept as a deliberate local variant because the immediately following sentence names the normalize layer and path, so appending the full tail would duplicate it within the same paragraph.
- Full + short = 23 = every `` (`Agent` in current Claude Code`` match; no third variant, no drifted shared core exists. Nothing normalized; zero spawn-lane edits made.

### Batch 3 — heavy contract runbooks (commit `b67c62a6`)

Cheap pair plus `test-parallel-execution-mandate.ts` (11/11) green; frozen-token snapshot diff against Stage 1: empty. Four files edited (5 changed lines), five verified conformant or fully frozen.

#### .claude/workflow/orchestrator/halt.md

- Shape: how-to/reference runbook; edit: the planned duplicate-heading fix — H2 `## HALT Response Protocol` renamed `## Missing-Input HALT` (matches the sibling class-named H2 `## SPAWN_LANE_UNAVAILABLE`).
- Frozen tokens preserved: spawn-lane parenthetical (2), normalize.ts path (3), `.spec/shared/business/` (11), `handoff-schema`, `PARALLEL_EXECUTION_MANDATE_VIOLATION` (2), `SPAWN_LANE_UNAVAILABLE` (5); `<a id="spawn-lane-unavailable"></a>` anchor and signal-format blocks untouched.
- Why behavior cannot change: grep confirmed no anchor `#halt-response-protocol` and no inbound reference to the H2 anywhere under `.claude/`; the H1 remains at line 1; the snapshot has no entry for this heading, so the heading is not machine-matched.

#### .claude/workflow/orchestrator/input-resolution.md

- Shape: how-to runbook; edits: two expiring-status rewrites (manifest fallback note made timeless; identical manifest-first decision rule restated without the transient "manifests are being added" claim).
- Frozen tokens preserved: all 19 snapshot tokens exact (spawn-lane parenthetical ×2, normalize.ts ×2, `$schema`, `.spec/shared/business/` ×4, `any_of`/`exactly_one`/`one_of`, `handoff-schema` ×2, `handoff-v1`, `handoff.subroutines`, `operator_invariant_refs`, `outputs.ownership`, `PROCEED` ×2, `skill-dependencies.yaml` ×6, `Step 1.5` ×3, `subroutines` ×11, `user_confirmation` ×2, `user_confirmation.proceed`, `verified_inputs`).
- Why behavior cannot change: both sentences state the identical decision rule; no examples, tables, or commands touched.

#### .claude/workflow/orchestrator/invoke-contract.md

- Shape: how-to (canonical procedure); edit: "currently" removed from the native-Skill refusal rationale.
- Frozen tokens preserved: all 25 snapshot tokens exact, including `### Parallelizable Skills Required Infrastructure`, priority slot `19`, `skill-invocation-non-canonical` ×2, spawn-lane parenthetical; every "Inline execution is never a permissible fallback." kept.
- Why behavior cannot change: the refusal rule is stated unconditionally; only the expiration-dated adverb in the rationale was dropped.

#### .claude/workflow/patterns.md

- Shape: pattern reference; edit: "Currently wired blueprints:" → "Wired blueprints:".
- Frozen tokens preserved: spawn-lane parenthetical, normalize.ts, `Handoff ($ARGUMENTS):` ×2, `parallel_mode: internal`, `parallelizable: true`, `subroutines`, `unit_execution`, `unit_execution.batching`.
- Why behavior cannot change: list-introducer edit only; the three blueprint paths unchanged.

#### Batch 3 files verified conformant or frozen, zero edits

- `handoff-schema.md` — nav-only lane; nav/Scope block already clean; the only other legal edit (uniform example-heading phrasing) would rename headings, which the batch heading-stability rule forbids — left as-is and reported.
- `parallel.md` — every borderline candidate is frozen or load-bearing (fences, thresholds, two runtime-embedded frozen headings, five spawn-lane sentences, dated `**Source:**` provenance lines).
- `interaction-checkpoints.md` — dominated by safety repetition whose softening is exactly the known mandatory/optional escalation; control tokens frozen.
- `mini-blueprint-plan.md` — already timeless and front-loaded; short-form spawn-lane variants frozen.
- `phase-decomposition-rules.md` — 34 rule-ID'd imperative lines; clean.

### Batch 4 — orchestrator.md and skill-shape-contract.md, cosmetic-only (commit `20cd2b96`)

Cheap pair green plus `bun run hooks:selftest` exit 0 immediately after the edit, per plan. Frozen-token snapshot diff against Stage 1: empty.

#### .claude/workflow/orchestrator.md

- Shape: root overview/runbook index; edit: expiring word "currently" removed from the native-Skill parity rationale (line 9) — same pattern as the batch 3 `invoke-contract.md` fix.
- Frozen tokens preserved: spawn-lane parenthetical (1), normalize.ts path (1), `SPAWN_LANE_UNAVAILABLE` (2), `PARALLEL_EXECUTION_MANDATE_VIOLATION` (1), `context: fork` (3), trigger-map rows and all runbook links untouched; "Inline execution is never a fallback." kept.
- Why behavior cannot change: the refusal of the native `Skill` lane is stated unconditionally in `invoke-contract.md` (rule `skill-invocation-non-canonical`); dropping the adverb removes only an expiration date from the rationale sentence.

#### .claude/workflow/skill-shape-contract.md — zero edits

Reference contract shape: 15 frozen citation anchors (renames are contract amendments), coordinated spawn-lane parenthetical, deliberate issue-deferral records (issues 02–08), and dispatch tables that are contract values. Free prose is already austere and describe-only; no legal cosmetic edit found that survives the deletion test.

## Dedup-Cluster Outcomes (Stage 2, standalone-load gate)

No cross-file dedup was performed. Every identified duplicate cluster fails the standalone-load dedup gate: each runbook is loaded independently by the trigger map, so removing a copy would strand a standalone load without the rule. Kept duplicates and reasons:

- "Inline execution is never a (permissible) fallback" ×4+ across orchestrator.md, invoke-contract.md, mini-blueprint-plan.md — safety repetition asserted by prose-matching tests; explicitly kept per Non-Goals.
- Spawn-lane parenthetical ×23 (20 full + 3 short) — coordinated-triple contract wording; see Spawn-Lane Diff-Review above.
- Blueprint/Direct mode definitions in spec.md `## Modes`, state-and-modes.md `## Modes`, delegation.md `## How Selection Works` — three standalone entry surfaces; phrasing divergence is real but consolidation needs a canonical-home decision → recorded as a deferred finding in the plan's Review Addendum.
- Phase-completion criteria in state-and-modes.md and verification.md, and the near-verbatim "Explicit Verification Phases" section in both — same standalone-load failure; deferred finding.

## Index-Row Updates

None required: no file was added, renamed, or removed, and no file's purpose changed; `grounding.index` rows for `.claude/workflow/**` remain accurate.
