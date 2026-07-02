# Implementation Ledger

Issue root: `issues/open/polish-framework-quality/02-skills/11p-polish-test-skills/`

This ledger is the Stage 1 inventory for implementation. `implementation/plan.md` remains the judge file; this file records baselines, frozen tokens, parity notes, and deferred findings.

## Stage 0 Baseline

Worktree: `issues/worktrees/polish-test-skills`

| Gate | Result | Notes |
| --- | --- | --- |
| `bun run test:audit-design-impeccable` | pass | 18 fixture cases passed. |
| `bun run test:audit-pbn-network` | pass | 44 fixture cases passed, including `INSUFFICIENT_SITES`. |
| `bun run test:content-quality` | pass | 52 fixture cases passed. |
| `bun run test:proper-noun-consistency` | pass | 8 fixture cases passed. |
| `bun run framework:verify` | pass | Full framework gate passed. Existing `contracts: warn` lines under `test-audit-backlink-portfolio` were non-failing baseline output. |

## Runner Classification

| Skill | Classification | Runner |
| --- | --- | --- |
| `test-audit-design-impeccable` | runner-backed | `bun run test:audit-design-impeccable` |
| `test-audit-pbn-network` | runner-backed | `bun run test:audit-pbn-network` |
| `test-content-quality` | runner-backed | `bun run test:content-quality` |
| `test-verify` | runner-backed | `bun run test:proper-noun-consistency`; additional `framework:verify` coverage |
| `test-audit-7r` | prose-only | `framework:verify` shape scan only |
| `test-audit-backlink-portfolio` | prose/script mixed, no leaf family runner | `framework:verify` includes Ahrefs runner tests and contract warnings |
| `test-audit-deliverable` | prose-only | `framework:verify` shape scan only |
| `test-audit-technical-seo` | prose-only | `framework:verify` shape scan only |
| `test-review-code` | prose-only | `framework:verify` shape scan only |

## Part II Body-Prose Disposition

| Skill | Disposition |
| --- | --- |
| `test-audit-7r` | Body prose preserved with no provably-identical de-hedge identified; frontmatter description only, report status/severity prose kept frozen. |
| `test-audit-backlink-portfolio` | Body prose preserved with no provably-identical de-hedge identified; pass-2 HALT contract and validation wording kept byte-identical. |
| `test-audit-deliverable` | Body prose conforms after adding the `finalize/check-merge` pointer; duplicate verdict tables remain because each distinct load path needs its own contract. |
| `test-audit-design-impeccable` | Body prose preserved with no provably-identical de-hedge identified; anti-AI HALT prose and waiver-order contracts kept frozen. |
| `test-audit-pbn-network` | Body prose preserved with no threshold, halt-code, schema, or wrapper-command change; Part I work is recorded in parity notes. |
| `test-audit-technical-seo` | Body prose preserved because the severity-order and threshold-summary spans need operator resolution before any safe semantic edit. |
| `test-content-quality` | Body prose preserved with no provably-identical de-hedge identified; `CONTENT_DEPTH_FLOORS`, advisory-only behavior, and report contracts kept frozen. |
| `test-review-code` | Body prose conforms after the fact-only embedded template version alignment; criteria overlap with quality standards remains inventoried, not rewritten. |
| `test-verify` | Body prose preserved with no provably-identical de-hedge identified; handoff-driven verification and `PASS`/`FAIL` contracts kept frozen. |

## Verdict Vocabulary

| Skill | Frozen vocabulary | Primary surfaces |
| --- | --- | --- |
| `test-audit-design-impeccable` | `pass`, `fail`, `requires-calibration`, `VALIDATION_BLOCKED`, `RULE_SCHEMA_MISMATCH`, `hard-fail` | `SKILL.md`, `subroutines/validation/anti-ai-design-smell.md`, `test/run-fixtures.ts` |
| `test-audit-pbn-network` | `pass`, `fail`, `skipped`, `blocked`, `completed`, `failed`, `INSUFFICIENT_SITES`, `NETWORK_COMPARISON_FAILED` | `scripts/audit-core.ts`, `test/run-fixtures.ts`, `data/*.schema.json` |
| `test-content-quality` | `pass`, `fail`, `quarantined`, `skipped`, `advisory`, `MISSING_INPUT`, `INVALID_HANDOFF`, `INVALID_UNIT_SPECS` | `scripts/content-quality-core.ts`, `scripts/content-depth-core.ts`, `scripts/proper-noun-core.ts` |
| `test-verify` | `PASS`, `FAIL`, `unresolved`, `ambiguous`, `found` | `scripts/verify-proper-noun-consistency-fixtures.ts`, `scripts/test-meta-content-coverage.ts`, `scripts/verify-invariant-adherence-fixtures.ts` |
| `test-audit-deliverable` | `pass`, `fail`, `needs-revision`, `PASS`, `FAIL`, `PARTIAL`, `High`, `Medium`, `Low`, `Critical` | `SKILL.md`, `subroutines/reporting/qa-report.md`, `kit/qa-report.md`, `subroutines/finalize/check-merge.md` |
| `test-audit-technical-seo` | `pass`, `needs-work`, `critical-issues`, `fail`, `error`, `warning`, `review-needed`, `Critical`, `High`, `Medium`, `Low` | `libraries/severity-classification.md`, `kit/audit-report-template.md`, `subroutines/validation/spider-findings-triage.md` |
| `test-review-code` | `approve`, `block`, `fix-required`, `Issue:`, `Suggestion:`, `Nit:`, `Critical`, `High`, `Medium`, `Low` | `SKILL.md`, `subroutines/reporting/validate-verdict.md`, `subroutines/reporting/classify-findings.md` |
| `test-audit-backlink-portfolio` | `VALIDATION_BLOCKED`, `RULE_SCHEMA_MISMATCH`, `pass`, `fail`, `warning`, `error`, `review-needed` | `subroutines/validation/anti-ai-smell.md`, `scripts/verify-validation-fixtures.py`, `scripts/run-ahrefs.ts` |
| `test-audit-7r` | Existing report status/severity prose remains frozen where used as report contract. | `SKILL.md` and subroutines |

### Cross-Skill Inconsistency Appendix

- Deliverable QA uses `pass|fail|needs-revision`, while its merge check uses `PASS|FAIL|PARTIAL`.
- Technical SEO uses both `pass|needs-work|critical-issues` and a separate summary bullet saying `pass|fail`.
- Technical SEO spider triage uses `error|warning|review-needed`, creating a second vocabulary inside the same skill.
- Review-code uses `approve|block|fix-required`, unlike deliverable and technical SEO verdicts.
- Test-verify fixture scripts use uppercase `PASS|FAIL`; content-quality uses lowercase `pass|fail`.
- These inconsistencies are preserved and handed to leaf 18. No implementation step may harmonize them in this leaf.

## Frozen Map

The following literals are frozen. Grep-diff at closeout must show them unchanged unless the implementation plan explicitly allows a fact-only correction.

| Token | Surface |
| --- | --- |
| `HALT: VALIDATION_BLOCKED: anti-ai-design-smell: pass-2 runtime cannot enforce structured output` | `test-audit-design-impeccable/subroutines/validation/anti-ai-design-smell.md`; fixture expectation in `test/run-fixtures.ts` |
| `HALT: VALIDATION_BLOCKED: anti-ai-smell: pass-2 runtime cannot enforce structured output` | `test-audit-backlink-portfolio/subroutines/validation/anti-ai-smell.md`; validation fixtures |
| `RULE_SCHEMA_MISMATCH` | Anti-AI smell validators |
| `_schema_version: "3.0.0"` | Test-skill frontmatter |
| `_schema_version: '1.0.0'` and JSON schema `const: "1.0.0"` | PBN audit report and comparison payloads |
| `CONTENT_DEPTH_FLOORS` | `test-content-quality/scripts/content-depth-core.ts` |
| `RECOMMENDED_DEFAULT_PENDING_CALIBRATION` | `test-audit-pbn-network/scripts/audit-core.ts`; fixture inputs |
| `binds_to_pass == 1` and `binds_to_pass: 1` | Anti-AI smell prose and fixtures |
| `INSUFFICIENT_SITES` | PBN network comparison skip fixture and output |
| `NETWORK_COMPARISON_FAILED` | PBN network comparison blocked output |
| `runNamedCheck` fallthrough behavior | `test-audit-pbn-network/scripts/audit-core.ts` |
| `textVector`, `structuralHash`, `checkLlmTic` | PBN heuristic engines |
| `pass|fail|needs-revision` | Deliverable QA report surfaces |
| `PASS|FAIL|PARTIAL` | Deliverable `subroutines/finalize/check-merge.md` |
| `pass|needs-work|critical-issues` | Technical SEO report template |
| `block|fix-required|approve` | Review-code verdict surfaces |

## Pinned Cross-Leaf Imports

| Import | Owner leaf | Consumers in this leaf | Re-run trigger |
| --- | --- | --- | --- |
| `.claude/hooks/infrastructure/paths` `resolveRepoPathField` | leaf 01 | `test-audit-pbn-network/scripts/audit-core.ts`; `test-content-quality/scripts/content-quality-core.ts` | PBN runner, content-quality runner, `hooks:typecheck` |
| `.claude/workspaces/seo/satellite-network/lib/origin` `normalizeOrigin` | leaf 15 | `test-audit-pbn-network/scripts/audit-core.ts`; `test-audit-pbn-network/test/run-fixtures.ts` | PBN runner |
| `_shared/libraries/humanizer-validator` | leaf 05 | `test-content-quality` runner scripts | content-quality runner, proper-noun runner |
| `_shared/libraries/impeccable-design-contract/INDEX.md` | leaf 05 | `test-audit-design-impeccable` skill and fixtures | design-impeccable runner |

## Criteria Inventory

| Criterion | `quality-standards.md` position | Skill surface | Conflict |
| --- | --- | --- | --- |
| Behavior preservation | Part III freezes machine-parsed text, fixture assertions, schemas, paths, and observable behavior. | All nine test skills | No conflict; binding constraint. |
| No broad fallback behavior | Operator layer forbids success-shaped fallbacks. | Existing PBN `runNamedCheck` pass-shaped fallthrough and min-sites skip | Conflict exists, preserved as deferred defect. |
| Restructure within boundary | Part III allows internal split with imports updated and behavior preserved. | PBN `audit-core.ts` facade split | No conflict if facade and gates stay green. |
| Agent prose explicitness | Part II favors direct, non-hedged instructions and contradiction removal. | Prose-only skills | No conflict; thresholds and verdict tokens remain frozen. |
| Test assertion freeze | Part III freezes fixture expected values. | All runner-backed skills | No conflict; no expected-value changes allowed. |

## Operator Escalations

Raised from Stage 1:

- `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md:101`: `High > 3` is subsumed by later `High > 0`; reading A is a redundant row, reading B is an intended stricter priority band that needs reordering. Preserved unchanged unless operator answers before Stage 3 reaches this span.
- `.claude/skills/test-audit-technical-seo/libraries/severity-classification.md:166`: bullet says `5+ Medium`, while the table says `Medium > 10` and `High > 0 AND Medium > 5`; reading A is stale prose, reading B is a separate simplified summary. Preserved unchanged unless operator answers before Stage 3 reaches this span.

## Parity Notes

| File | Change | Parity note |
| --- | --- | --- |
| `.claude/skills/test-audit-pbn-network/scripts/audit-core.ts` | Stage 2a IO extraction behind the existing `audit-core.ts` facade. | Public imports remain on `./audit-core`; `readHandoff`, `sha256`, and `stableJson` are re-exported; `runNamedCheck`, preflight halt codes, `INSUFFICIENT_SITES`, heuristic engines, report shapes, and wrapper imports are unchanged. The deliberate `audit-core.ts` to `audit-io.ts` facade cycle is safe because `AuditHalt` usage in `audit-io.ts` is deferred to call time. `bun run test:audit-pbn-network` and `bun run hooks:typecheck` passed immediately after extraction. |
| `.claude/skills/test-audit-pbn-network/scripts/audit-io.ts` | New internal IO helper module for `readHandoff`, `readConfig`, JSON/text writes, hashing, tree walk, phase-log append, command output, and runtime package version lookup. | Bodies were moved from `audit-core.ts` without changing call sites or observable output. `audit-io.ts` imports `AuditHalt` from the facade intentionally until the deferred checks/report split can break the cycle. PBN fixtures passed after the move. |
| `.claude/skills/test-audit-7r/SKILL.md` | Frontmatter `description` only. | Description clarifies existing dispatch/deliverable behavior without changing inputs, outputs, subroutines, or verdict tokens. |
| `.claude/skills/test-audit-backlink-portfolio/SKILL.md` | Frontmatter `description` only. | Description clarifies the existing setup/pull/analysis/review scopes; validation contracts and pass-2 HALT strings remain byte-identical. |
| `.claude/skills/test-audit-deliverable/SKILL.md` | Frontmatter `description` only. | Description names the existing `pass`, `fail`, and `needs-revision` contract without changing report templates or verdict tables. |
| `.claude/skills/test-audit-design-impeccable/SKILL.md` | Frontmatter `description` only. | Description clarifies existing impeccable-design-contract loading and waiver order; anti-AI HALT prose and fixture expectations are unchanged. `bun run test:audit-design-impeccable` passed. |
| `.claude/skills/test-audit-pbn-network/SKILL.md` | Frontmatter `description` only. | Description clarifies existing per-site and network comparison behavior; no schema, halt, threshold, or wrapper command changed. `bun run test:audit-pbn-network` passed. |
| `.claude/skills/test-audit-technical-seo/SKILL.md` | Frontmatter `description` only. | Description clarifies existing planning, validation, and spider modes; severity tables and escalated ambiguous spans are unchanged. |
| `.claude/skills/test-content-quality/SKILL.md` | Frontmatter `description` only. | Description names existing proper-noun and content-depth advisory behavior; `CONTENT_DEPTH_FLOORS`, advisory-only behavior, and report contracts are unchanged. `bun run test:content-quality` passed. |
| `.claude/skills/test-review-code/SKILL.md` | Frontmatter `description`; embedded example version aligned from `2.0.0` to `2.1.0`. | Description clarifies existing three-pass review flow and verdict vocabulary; the example version now matches frontmatter and does not change verdict rules. |
| `.claude/skills/test-verify/SKILL.md` | Frontmatter `description` only. | Description clarifies existing handoff-driven verification checks and `PASS`/`FAIL` outcomes; proper-noun fixture runner passed. |
| `.claude/docs/reference-index.md` | Added a row for `.claude/skills/test-audit-pbn-network/scripts/audit-io.ts`. | Required for a new file under indexed scope; row describes the internal helper module and points back to `audit-core.ts` and quality standards. |

Stage 2b abort record: attempted `audit-checks.ts` extraction crossed into post-audit/runtime helpers and produced a facade export mismatch before any semantic gate passed. The attempt was removed, the worktree was restored to the Stage 2a state, and `bun run test:audit-pbn-network` plus `bun run hooks:typecheck` passed again. Remaining `audit-checks.ts` and `audit-report.ts` extraction work, including breaking the deliberate `audit-core.ts` to `audit-io.ts` facade cycle, is deferred to leaf 18 or a follow-up polish leaf.

Stage 2d closeout: `run-ahrefs.ts`, `content-depth-core.ts`, content-quality/test-verify proper-noun scripts, local `walkMarkdown` copies, and CJS extractor surfaces were inventoried. No behavior-preserving edits were made: the Ahrefs competitor soft-fail behavior, `CONTENT_DEPTH_FLOORS`, advisory-only content-depth behavior, proper-noun source-record-key behavior, and local `walkMarkdown` duplication are intentionally preserved. Any further TS cleanup is deferred rather than broadened.

Deliverable verdict-surface closeout: four surfaces were verified (`SKILL.md`, `subroutines/reporting/qa-report.md`, `kit/qa-report.md`, and `subroutines/finalize/check-merge.md`). The three `pass|fail|needs-revision` report surfaces and the separate `PASS|FAIL|PARTIAL` merge surface were retained because removing any table would weaken a distinct load path. `SKILL.md` now points to `finalize/check-merge` for the cross-category CRITICAL escalation rule.

Verification completed so far:

- Stage 0 baseline: four family runners plus `bun run framework:verify` passed.
- Stage 2a: `bun run test:audit-pbn-network` passed; `bun run hooks:typecheck` passed.
- Stage 2b abort restoration: `bun run test:audit-pbn-network` passed; `bun run hooks:typecheck` passed.
- Stage 3 description/fact edits: four family runners passed.
- Frozen-token scan confirmed the ledger tokens still exist at their expected live surfaces.
- QA reviewer closeout: `bun run test:audit-pbn-network`, `bun run hooks:typecheck`, and `bun run framework:verify` passed in the worktree.
- QA repair closeout: reference-index row added, deliverable pointer added, Stage 2d/Stage 3 deferrals recorded, four family runners passed, and final `bun run framework:verify` passed.

## Deferred Findings For Leaf 18

- Cross-skill verdict vocabulary inconsistency across deliverable, technical SEO, review-code, content-quality, test-verify, and PBN.
- PBN `runNamedCheck` silent pass-shaped fallthrough.
- PBN network comparison `INSUFFICIENT_SITES` skip output for one-site networks.
- PBN heuristic-engine limitations remain unchanged.
- Technical SEO severity-classification path correction from the planning artifact: live file is `libraries/severity-classification.md`.
- Technical SEO severity ordering and threshold-summary ambiguity listed under Operator Escalations.
- Technical SEO `review-needed` triage vocabulary is not harmonized with report verdict vocabulary.
- Design-impeccable dead pass-2 path remains `VALIDATION_BLOCKED`.
- PBN `audit-checks.ts` and `audit-report.ts` extraction remainder after Stage 2b abort, including breaking the deliberate `audit-core.ts` to `audit-io.ts` facade cycle.
