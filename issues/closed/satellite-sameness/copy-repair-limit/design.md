# Design: copy-repair-limit

## Binding decisions, verbatim

### sameness-rules (issues/chart/satellite-sameness/forks/sameness-rules.md)

#### Taken

A's picks under autopilot, 2026-10-28. Not operator words.

4. #465: Remove the per-page lifetime limit: delete checkCopyRepairLimit, recordCopyRepairs and the verify.md sentence. Existing rows stay inert; the schema field stays optional so old ledgers validate. The leaf states plainly that churn protection becomes the prose round bound in common-boilerplate.md HALT Protocol, not a mechanical cap (C). Reason: per-page memory from past detectors is the defect class; deletion removes it, a clear command keeps a hand step for every future detector fix. Rejected: clear subcommand, detector-version field, finding-text match. Dissent: none (C switched to remove).

Carry: the limit came from A's autopilot pick in issues/chart/satellite-copy-variety/forks/copy-check.md (2026-10-26), not operator words.

Split: six parallel leaves under one issue `satellite-sameness`, no blocked-by.

Ownership here: item 4. Excluded: items 1 (qa-disjoint-draws), 2 (anchor-visible-target), 3 (reader-focused-copy, which owns verify.md step 2 Judge wording), 5 (content-prune-replan), 6 (contact-form-profiles).

## Standing design

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

- Bug fix: criterion 1 is shown red on the base and green after, through the existing verify-network fixtures (test:satellite-network or the write-satellite-content verify tests that already exercise the limit).
- Delete a false or outdated expectation with its reason: the existing test asserting the lifetime halt and the same-body re-emit exception is deleted or rewritten, citing this decision.
- No model or outside call.

## Leaf architecture

Owned surfaces: `.claude/skills/write-satellite-content/scripts/verify-network.ts` (delete checkCopyRepairLimit, recordCopyRepairs, COPY_ITEM_CODES if unused, and their call sites); `.claude/skills/write-satellite-content/subroutines/phases/verify.md` (step 4 sentence on VERIFY_COPY_REPAIR_LIMIT); tests asserting the limit.

State relied on: `copy_repairs` is optional in `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` site_ledger and in `satellite-ledger.ts` CopyRepairRecord; both stay, so legacy ledgers validate. Open for the plan: any other reader of `copy_repairs` (status report, ledger CLI) found by grep; a reader that only displays rows may stay.

Exclusions: no clear subcommand, no detector-version field, no row migration; the schema field is not removed; no new mechanical round counter.
