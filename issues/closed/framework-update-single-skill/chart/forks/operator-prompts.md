# Operator prompts

## Question
Q5 · Which operator prompts does the one skill keep?

### Carries
- Lock: the committed-only AT_RISK confirmation binds to one exact SHA pair and is never persisted (admin-pre-update-check/SKILL.md:56-58).
- Related: forks/commit-boundary.md.

## Findings
- Existing prompts: (1) committed-only AT_RISK aggregate confirm (pre-update-check SKILL.md:47-55); (2) unbumped schema content confirm (schema-sync SKILL.md:38-43); (3) minor version show-diff confirm (SKILL.md:58-60); (4) major version migration decisions (:61); (5) origin URL prompt with skip when origin is absent (fetchmerge SKILL.md:29).
- (A) Proposed: keep 1, 2, 4; make 3 report-only because the upstream schema is already in the candidate tree; turn 5 into a reported setup error.
- (B rebuttal) Keep 3 and 5: minor confirmation is a required gate today and the pre-commit boundary of Q2 makes it meaningful again; fetchmerge explicitly supports proceeding without origin. Any removal is an operator decision, not agreement.
- (both) `run-version-check.ts` analyzes versions only; no data migration exists in code, so "schema sync" applies version evidence and gates, nothing else.

## Taken
2026-09-18 operator: `5a`. All five prompts stay: committed-only AT_RISK confirm, unbumped-schema confirm, minor show-diff confirm, major migration decisions, origin URL prompt with skip. Foreclosed: dropping minor confirm and the origin prompt.
