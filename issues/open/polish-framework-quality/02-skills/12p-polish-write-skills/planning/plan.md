# Planning Brief

Parent seed: `issues/open/polish-framework-quality.md`
Series: `issues/open/polish-framework-quality/`
Phase: `02-skills`
Issue root: `issues/open/polish-framework-quality/02-skills/12p-polish-write-skills/`

## User Intent Snapshot

Polish write-* skills (~15.3k lines).

- Requested change: bring all `write-*` (6 skills) folders up to quality-standards Parts I–II with content contracts preserved.
- Outcome sought: identical content contracts and validators with deduplicated prose.
- Why this matters now: content methodology prose is long-form and duplication-prone; clarity here shapes every written deliverable.
- Constraints and exclusions: seed Operator-Locked Decisions bind; humanizer-contract rules and validator-matched strings frozen.
- Decision trigger: operator grill rounds locked all forks (2026-07-01).

## Observed Symptom

Content skills with long methodology prose and duplicated humanizer guidance.

Concretely: `write-content`, `write-draft-landing-copy`, `write-draft-pitch-copy`, `write-network-link-plan`, `write-pbn-content`, `write-pbn-drip-cadence` — long methodology bodies that partially restate `_shared/libraries/humanizer-validator` rules and each other's section guidance.

## Expected Behavior

Identical content contracts and validators with deduplicated prose.

Observable end state: `test:content-quality` and related runners green; humanizer pass-1 rule statements and any validator-matched phrasing byte-identical; writer-facing section contracts unchanged.

## Scope Of The Leaf

.claude/skills/write-*/** excluding fixtures.

Named surfaces: the 6 skill folders (SKILL.md, subroutines, libraries, scripts). Fixture corpora excluded.

## Non-Goals

- No content-rule changes (humanizer thresholds, paragraph-structure rules, link-plan constraints are behavior).
- No frontmatter edits except `description`.
- Dedup against `_shared` (leaf 05) is cross-leaf: where write-* prose restates shared-library rules, this leaf may only replace restatement with a reference to the shared source if the restated text is verbatim-duplicated and the shared source is untouched — otherwise defer.

## Deliverables

- Polished methodology prose with parity notes; evidence-backed dedup ledger; deferred findings; index-row updates where purposes changed.

## Inputs Reviewed

Parent seed, quality-standards, reference-index write-* rows, package.json content runners.

## Findings

- Humanizer-validator (leaf 05) machine-enforces some prose rules these skills restate — restatements that drift are the incorrect-documentation hazard Part II §5 warns about; the dedup lane above is the fix that stays behavior-safe.
- `write-pbn-drip-cadence` backs the admin-pbn-drip wrapper (leaf 06) — cross-leaf halt/alias tokens frozen.

## Recommended Direction

Part II for methodology prose; evidence-backed dedup against _shared libraries.

Expansion: per skill — description tune-up, Part II pass (front-loading, one term per concept, quantified guidance with frozen thresholds), replace verbatim restatements of shared rules with references, parity notes throughout.

## Decision Framing

- Reference-instead-of-restatement threshold: how close must duplication be to qualify as verbatim — consultants set the evidence bar per case.
- Inherited decisions settled; not re-opened.

## Detailed Checklist

Workstream A — inventory:
- [ ] Enumerate the 6 skills; map validator-matched strings and shared-rule restatements with diffs as evidence; baseline `test:content-quality` and affected runners.

Workstream B — prose polish:
- [ ] Part II pass per skill; thresholds and rule statements frozen; hedging trimmed only where meaning is provably identical.
- [ ] Verbatim restatements replaced with references per the dedup lane; each with cited evidence.

Workstream C — script polish:
- [ ] Part I pass on any scripts; parity notes.

Workstream D — verification and preservation:
- [ ] Content runners plus repo gates green; frozen-token grep-diff empty; dedup ledger complete; deferred findings recorded.

## Acceptance Criteria

All gates green including content-quality runners; parity note per changed file.

Checkable: runners exit 0; validator-matched-string diff empty; every dedup carries verbatim evidence.

## Constraints And Exclusions

Humanizer-contract rules and validator-matched strings frozen.

Binding operator-locked decisions: 1, 2 (description exemption), 4, 5, 6, 7, 8, 9, 16, 19, 20 (see seed).

## Done Means

All 6 write skills conform or carry justifications, runners are green, and content contracts are unchanged.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/quality-standards.md`
- `package.json`
- `.claude/skills/_shared/libraries/humanizer-validator/INDEX.md`
- `.claude/skills/_shared/libraries/humanizer-validator/SKILL.md`
- `.claude/skills/write-content/SKILL.md`
- `.claude/skills/write-content/kit/contracts.md`
- `.claude/skills/write-pbn-content/SKILL.md`
- `.claude/skills/write-pbn-content/scripts/content-weaver-contract.ts`
- `.claude/skills/write-pbn-drip-cadence/SKILL.md`
- `.claude/skills/write-pbn-drip-cadence/scripts/run-drip-cadence.ts`
- `.claude/workflow/skill-shape-contract.md`
- `.claude/hooks/infrastructure/enforcement/rules/library-injection.ts`
- `.claude/hooks/tests/test-library-injection.ts`
- `issue-series-structure.md` - the structural reference this series materialization honors.

## Doc/Code Tensions

- The brief's shorthand "humanizer-validator rules" resolves to humanizer-contract pass-1 rules plus paragraph-structure rules enforced by `.claude/skills/_shared/libraries/humanizer-validator/`; implementation should freeze the source contracts and the validator-matched strings, not treat the validator as the prose source of truth.
- `write-content` advertises selected unit subroutines in its input variants, while the current library-injection rule blocks `context_loading.mode: legacy_full` skills when `handoff.subroutines` is non-empty; dedup that replaces repeated unit-level humanizer prose with references must first prove the execution path loads the referenced libraries, otherwise canonicalize the repeated text or defer.

## Addendum Log

- Materialized from `issues/open/polish-framework-quality.md`; grill rounds 1–4 plus the Phase-02 round bound this brief (2026-07-01).
