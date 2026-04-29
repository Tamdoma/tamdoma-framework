# Testing Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## When `target_skill = test-review-code`

### Summary Table Present
- **Rule:** Report includes Summary table with severity counts and verdict
- **Check:** Search for "Summary" heading with table
- **Severity:** High

### Findings Use Prefixes
- **Rule:** Findings use Issue/Suggestion/Nit/Question prefixes
- **Check:** Verify prefix pattern matches severity
- **Severity:** Medium

### Critical/High Have Evidence
- **Rule:** Critical/High findings include file:line and evidence
- **Check:** Spot-check Critical/High for path:line format
- **Severity:** Critical

### Verdict Follows Rules
- **Rule:** Verdict matches finding counts (Critical>0 => block)
- **Check:** Compare verdict to severity distribution
- **Severity:** Critical

### Files Reviewed Documented
- **Rule:** Report lists files reviewed with paths
- **Check:** Search for "Files Reviewed" section
- **Severity:** Medium

---

## When `target_skill = test-audit-deliverable`

### Report Sections Complete
- **Rule:** Report has Summary, Findings by severity, Deliverables Reviewed, Specification Sources, Handoff Notes
- **Check:** Verify all 5 sections present
- **Severity:** High

### Four Dimensions Assessed
- **Rule:** Summary table shows all 4 dimensions (Completeness, Quality Criteria, Category Rules, Principle Adherence)
- **Check:** Verify 4-row summary table
- **Severity:** High

### Verdict Follows Rules
- **Rule:** Verdict matches stated rules (Critical>0 => fail, High>0 => needs-revision)
- **Check:** Compare verdict to finding counts
- **Severity:** Critical

### Findings Have Evidence
- **Rule:** Each finding includes specific evidence (path, line, quoted content)
- **Check:** Spot-check findings for evidence
- **Severity:** High

### Rule Pack Applied
- **Rule:** Category rule pack was loaded and applied
- **Check:** Verify rule pack path in Specification Sources
- **Severity:** High

---

## When `target_skill = test-audit-technical-seo`

### Mode Correctly Detected
- **Rule:** Report documents mode (planning vs validation) based on scope parameter
- **Check:** Verify mode matches scope input
- **Severity:** High

### Planning Mode: Meta Mapping Complete
- **Rule:** If planning mode, meta mapping covers all IA pages with titles/descriptions
- **Check:** Compare page count in mapping vs IA
- **Severity:** Critical (if planning mode)

### Planning Mode: Length Guidance Met
- **Rule:** Titles 50-60 chars, descriptions 150-160 chars
- **Check:** Sample check title/description lengths
- **Severity:** High (if planning mode)

### Validation Mode: Findings Have Evidence
- **Rule:** Critical/High findings include URL, header, or code snippet
- **Check:** Spot-check Critical/High for evidence
- **Severity:** Critical (if validation mode)

### Validation Mode: Severity Appropriate
- **Rule:** Not all findings marked same severity (indicates poor calibration)
- **Check:** Review severity distribution
- **Severity:** Medium (if validation mode)

### Recommendations Reference Skill
- **Rule:** Fix recommendations specify implementation skill (astro or sveltekit)
- **Check:** Search recommendations for skill reference
- **Severity:** Medium

---

## When `target_skill = test-audit-backlink-portfolio`

### Required Deliverables Exist
- **Rule:** Deliverables exist at expected paths per Output section
- **Check:** Verify file paths
- **Severity:** Critical

### Execution Log Exists
- **Rule:** Log exists at `/.spec/testing/logs/test-audit-backlink-portfolio/`
- **Check:** Verify log file path
- **Severity:** High

### No Placeholder Text
- **Rule:** No placeholder patterns in deliverables
- **Check:** Scan for placeholder patterns
- **Severity:** Critical

### Handoff Notes Complete
- **Rule:** Handoff Notes has Completed, Decisions, Open
- **Check:** Verify all 3 items
- **Severity:** Medium

---

## Universal Testing Rules

### Execution Log Exists
- **Rule:** Log exists at `/.spec/workspaces/[workspace]/logs/testing/[skill]/`
- **Check:** Verify log file path
- **Severity:** High

### No Placeholder Text
- **Rule:** No [TBD], [TODO], placeholder patterns in deliverables
- **Check:** Scan for placeholder patterns
- **Severity:** Critical

### Handoff Notes Complete
- **Rule:** Handoff Notes includes Completed, Decisions, Open
- **Check:** Verify all 3 items
- **Severity:** Medium
