---
skill: "[prefix]-[skill-name]"
task: "[brief task description]"
started: "[ISO8601]"
completed: "[ISO8601]"
status: success | partial | failed
result: DONE | PARTIAL | FAILED  # terminal outcome; coverage residue => PARTIAL
coverage: complete  # or { residue: [obligation, ...] } naming each skipped obligation
units: []  # one entry per dispatched unit: { unit_id, result, outputs?, findings? }
inventory: []  # literal repo paths this run produced or reused — never patterns
local_plans: []  # subroutine ids actually used, if any
written: <n>
failed: <n>
warnings: <n>
---

# Execution Log: [Work Name]

## Summary

[1-3 sentences describing what was accomplished. Be specific about outcomes, not just activities.]

## Deliverables

[List all files created or modified]

- `/.spec/[category]/deliverables/[skill]/[filename].md`

## Decisions

[Key decisions that affected output - one line each]

- **[Decision]:** [brief rationale]

## Handoff

[Critical info for orchestrator/next skill - keep brief]

- [What's next or incomplete]
- [Key assumptions to verify]

## Status

**[COMPLETE / PARTIAL]** — [If partial: what remains]

---

<!--
TWO-TIER LOG STRUCTURE

MINI LOG (above) - Mandatory, target: ~500 chars
- Summary, Deliverables, Decisions, Handoff, Status
- This is what the orchestrator reads

DETAIL LOG (below or separate file) - Optional
- Per-page metrics tables
- Evidence tables (SEO scores, etc.)
- Verbose issue descriptions
- Only include if needed for audit trail

If including detail section below, add:
  Detail: (inline below)

If detail is large (>1000 chars), write to separate file:
  Detail: /.spec/[category]/logs/[skill-name]/[date]-[task]-detail.md
-->

## Detail (Optional)

[Skip this section for simple skills. Include for complex multi-item deliverables.]

### Per-Item Metrics

| Item | Path | Sections | Status | Notes |
|------|------|----------|--------|-------|
| [Name] | [path] | [#/#] | ✓/⚠️ | [notes] |

### Issues Encountered

- [Issue and resolution, or "None"]

### Completeness Verification

| Metric | Expected | Actual | Status |
|--------|----------|--------|--------|
| Items | [X] | [Y] | ✓/⚠️ |
| Sections | [varies] | [verified] | ✓/⚠️ |
| Placeholders | 0 | [count] | ✓/⚠️ |
