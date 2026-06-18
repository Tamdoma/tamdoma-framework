# strategy-7r-audit - Series Index

Parent seed: `issues/open/7r-framework.md`

## Execution Legend

- `p` in `<NN>p-...` = parallelizable within its dependency wave.
- `s` in `<NN>s-...` = sequential; run after the prior numbered issue or named dependency.

## Phases

### 01-knowledge-extraction

- Parallelization claim:
  - files_disjoint: each leaf owns a largely disjoint 7r-extract source-document set and writes a distinct `_shared/libraries` output doc; 02p is the sole reader of `audience-concept-substrate.md`, 03p the sole reader of the blueprint + phase-input-map. The one shared source is `dev-build-report/` (SKILL.md + report-build-guide.md), read by both 05p and 06p under a documented passage-level ownership partition: 05p owns the cross-R synthesis-reasoning laws (VOC-distillation-as-spine, 7R×channel prescription, synthesis honesty law, SEO-is-one-slice priority); 06p owns the report document craft (deliverable→section synthesis map, 17-section spine, services-catalog doctrine, report-language rule, trust-placement, `.foryou`, headlines, branding). 07s reconciles the partition (verifies no double-capture and no dropped passage). No other source file is read by two leaves.
  - runtime_independent: static knowledge authoring, no execution or runtime coupling between leaves
  - acceptance_independent: each leaf is verified for fidelity against only its own source documents; no two leaves share an acceptance surface
- Dependency barrier before next phase: 02-knowledge-integration runs only after all 01-knowledge-extraction leaves are complete

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 01 | p | persuasion-doctrine | `01-knowledge-extraction/01p-persuasion-doctrine/` |
| 02 | p | substrate-ontology | `01-knowledge-extraction/02p-substrate-ontology/` |
| 03 | p | journey-canon | `01-knowledge-extraction/03p-journey-canon/` |
| 04 | p | intel-method | `01-knowledge-extraction/04p-intel-method/` |
| 05 | p | execution-method | `01-knowledge-extraction/05p-execution-method/` |
| 06 | p | craft-principles | `01-knowledge-extraction/06p-craft-principles/` |

### 02-knowledge-integration

- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase
  - runtime_independent: sequential single-leaf integration phase
  - acceptance_independent: sequential single-leaf integration phase
- Dependency barrier before next phase: 03-machinery-build runs only after coherence-and-landing is complete

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 07 | s | coherence-and-landing | `02-knowledge-integration/07s-coherence-and-landing/` |

### 03-machinery-build

- Parallelization claim:
  - files_disjoint: sequential build phase: 08s workspace+blueprint precedes 09s strategy-skills (skills bind to the blueprint phases)
  - runtime_independent: sequential build phase; the blueprint must exist before its skills are authored against it
  - acceptance_independent: sequential build phase; 09s acceptance depends on the 08s blueprint contract
- Dependency barrier before next phase: 04-deliverable-and-qa runs only after strategy-skills is complete

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 08 | s | workspace-and-blueprint | `03-machinery-build/08s-workspace-and-blueprint/` |
| 09 | s | strategy-skills | `03-machinery-build/09s-strategy-skills/` |

### 04-deliverable-and-qa

- Parallelization claim:
  - files_disjoint: sequential phase: 10s reference-audit precedes 11s integration-qa
  - runtime_independent: sequential phase; the reference audit must exist before the integration QA verifies the whole build
  - acceptance_independent: sequential phase; 11s acceptance spans the whole build including 10s
- Dependency barrier before next phase: none (final phase)

| Order | Mode | Leaf | File |
|-------|------|------|------|
| 10 | s | reference-audit | `04-deliverable-and-qa/10s-reference-audit/` |
| 11 | s | integration-qa | `04-deliverable-and-qa/11s-integration-qa/` |

