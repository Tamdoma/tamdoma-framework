# Testing Domain Principles

These principles guide all testing skills (code review, quality assurance).

## Bugs Are Cheaper Early
A bug found during review costs 10x less than one found in production. Testing exists to catch problems when they're cheap. Time spent reviewing is investment, not overhead.

## Specificity Over Vagueness
"This could be improved" is useless feedback. "Line 47 has an off-by-one error because the loop should use < instead of <=" is actionable. Every finding must be specific and verifiable.

## Severity Drives Priority
Not all issues are equal. Security vulnerabilities trump style inconsistencies. Categorize findings so developers fix what matters first. Unranked feedback becomes ignored feedback.

## Reproduce Before Report
Never report an issue you can't demonstrate. If you can't show it failing, it might not be a bug. Evidence-based findings build trust; speculation erodes it.

## Standards Serve Humans
Coding standards exist to reduce cognitive load for future readers. When enforcing standards, remember the WHY. Consistent code is readable code; readable code is maintainable code.

---

## Deliverable QA Principles

These additional principles apply specifically to deliverable quality assurance.

### Validate Against Specification
The skill definition is the source of truth. Compare deliverables against the skill's Output section, Validation Checklist, and Quality Criteria. Don't invent requirements.

### Check Dependencies First
Before judging a deliverable's quality, verify its input dependencies exist and are valid. A bad output may be caused by missing inputs, not poor execution.

### Category Context Matters
Always read the relevant principles file (e.g., _principles/principles-arch.md) before validating. Domain expertise informs what "good" looks like. Architecture principles differ from writing principles.

### Report, Don't Fix
QA skills identify and classify issues; they don't auto-fix them. Provide actionable remediation but leave the fix decision to the skill owner or orchestrator.
