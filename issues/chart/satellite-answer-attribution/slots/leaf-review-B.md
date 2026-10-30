# Slot B leaf-review disagreement

## F1. Criterion 5 forbids a halt that the binding design preserves

The final clause says the audit “no longer halts `ANSWER_AUTHOR_SHAPE_INCONSISTENT` or `CLIENT_ORIGIN_VIOLATION` for any input.” This cannot pass while preserving `checkDilutorProvenance`, as the binding decision and design require. That function still raises `CLIENT_ORIGIN_VIOLATION` when a manifest client link targets another origin.

Limit the criterion to removing the two client-derived **answer-author** checks. Keep the unrelated client-link origin failure valid. No production change to dilutor provenance is needed.

Evidence, better-than-training, inspected 2026-10-29: `.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1846` checks a client link's origin and line 1847 raises `CLIENT_ORIGIN_VIOLATION`. Binding source, `issues/chart/satellite-answer-attribution/forks/answer-attribution.md`, Taken Q3, explicitly says `checkDilutorProvenance` is unchanged. Draft source, `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/7d895bfa-bea4-4c22-8d78-6ed972a78f96/scratchpad/satellite-answer-attribution/local-qa-answer-attribution/brief.md`, Done-criteria 5, contains the conflicting universal prohibition.
