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

Concretely: `orchestrator.md` plus 15+ runbooks under `orchestrator/` (startup, invoke-contract, handoff-schema, parallel, halt, verification, state-and-modes, extension-composition, blueprint-call, mini-blueprint-plan, compact-boundary-resume, delegation, domain-routing, input-resolution, interaction-checkpoints, batching), `skill-shape-contract.md`, `patterns.md`, templates, and guides — with the canonical-spawn-lane explanation repeated in at least three places.

## Expected Behavior

Identical orchestration contracts with clearer runbook prose.

Observable end state: every contract phrase hooks or tests match (canonical-lane wording, halt codes like `SPAWN_LANE_UNAVAILABLE`/`PARALLEL_EXECUTION_MANDATE_VIOLATION`, Phase Contracts vocabulary) byte-identical; `contracts:verify` and `test-workflow-forbidden-phrases` green; runbook meaning unchanged.

## Scope Of The Leaf

.claude/workflow/**/*.md only.

Named surfaces: all 46 markdown files under `.claude/workflow/`. Scripts (leaf 04), fixtures (excluded), yaml/json registries (`skill-dependencies.yaml`, `state-machine.json` — machine surfaces, frozen) are out of the edit set.

## Non-Goals

- No contract semantics changes; no runbook-trigger-table restructuring that changes when runbooks are read.
- No dedup that removes deliberately-repeated safety wording where a hook test asserts it (test-workflow-forbidden-phrases and normalize-canonicalization tests match prose).
- No edits to `orchestrator.md`'s coordinated-triple wording legs.

## Deliverables

- Polished runbook prose with parity notes; evidence-backed dedup of repeated explanations (reference instead of restatement where safe); deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards Part II, orchestrator.md and runbook trigger map, reference-index Workflow section, hooks tests that match workflow prose.

## Findings

- `test-workflow-forbidden-phrases.ts` and `test-normalize-agent-canonicalization.ts` grep workflow prose — their matched strings are this leaf's hardest frozen tokens; extract them into the frozen-token map first.
- The canonical-spawn-lane paragraph appears near-verbatim in `orchestrator.md`, `framework-overview.md` (leaf 14), and `llm-context.md` (leaf 14) — cross-leaf dedup is out; in-leaf repetition across runbooks may reference the orchestrator.md source where evidence is verbatim.
- Runbooks are procedure-shaped (Diátaxis how-to): Part II §9 says action-only, condition-before-instruction — the primary rewrite lens.

## Recommended Direction

Part II throughout; the normalize.ts coordinated-triple wording stays intact.

Expansion: build the frozen-token map from hook tests; rewrite each runbook as a clean procedure (imperative steps, front-loaded conditions, one term per concept); dedup only in-leaf and only with verbatim evidence.

## Decision Framing

- Which repeated explanations are load-bearing repetition (kept per Part II §5's strategic-repetition allowance) versus drift-prone duplication (referenced) — consultants decide per instance with the hook-test map in hand.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — frozen-token map:
- [ ] Extract every workflow-prose string matched by hooks/tests/scripts; record as the leaf's freeze list.
- [ ] Baseline: `contracts:verify`, `hooks:selftest` (prose-matching tests), `framework:verify` green.

Workstream B — prose polish (per file):
- [ ] Part II pass: procedure shape, imperative steps, condition-before-instruction, terminology consistency with llm-context vocabulary.
- [ ] Evidence-backed in-leaf dedup; deletion-test trims with evidence.

Workstream C — verification and preservation:
- [ ] Gates green; frozen-token grep-diff empty; runbook trigger map rows still accurate; parity notes complete; deferred findings recorded.

## Acceptance Criteria

contracts:verify and framework:verify green; parity note per changed file.

Checkable: gates exit 0; prose-matching hook tests green; frozen-token diff empty.

## Constraints And Exclusions

Phase Contract vocabulary, halt codes, and forbidden-phrase-tested wording frozen.

Binding operator-locked decisions: 1, 2, 4, 5 (clarity wins; teaching voice N/A here — runbooks are reference/procedure), 7, 8, 16, 20 (see seed).

## Done Means

All workflow prose conforms to Part II or carries justifications, every prose-matching test is green, and orchestration contracts are unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/quality-standards.md`
- `.claude/workflow/orchestrator.md`
- `.claude/docs/llm-context.md`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

The canonical-spawn-lane explanation is triplicated across leaf 13 and leaf 14 surfaces; cross-leaf dedup is deferred to the closeout leaf's consistency pass.

The 43-versus-46 file-count tension is resolved: `rg --files` skips hidden directories by default and misses three git-tracked scaffolds under `.claude/workflow/.spec-template/`, while a hidden-inclusive walk returns 46. The implementation baseline must name a hidden-inclusive discovery command (`git ls-files` or `find`); the 46 tracked files partition into 9 excluded fixtures, 3 `.spec-template` template scaffolds, and 34 prose-editable files.

Live workflow prose also contains contract-adjacent contradictions surfaced during rebuttal grounding, including batching's >70K trigger versus >30K blocked threshold and checkpoint mandatory/optional wording; treat these as escalation/deferred-finding candidates, not silent prose-polish fixes.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-03 round bound this brief (2026-07-01).
