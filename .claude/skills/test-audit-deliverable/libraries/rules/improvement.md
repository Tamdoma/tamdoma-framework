# Improvement Category Rules

Rules are organized by target skill. Apply only rules matching the `target_skill` being validated.

---

## General Improvement Skill Checks

### Minimal Scope
- **Rule:** Improvement deliverables must stay within the requested repair or refinement scope.
- **Check:** Compare changed files and outputs against the handoff objective.
- **Severity:** High if unrelated behavior or broad refactors are introduced.

### Verification Evidence
- **Rule:** Improvement work must include objective verification for the changed behavior.
- **Check:** Confirm logs cite the command, test, or manual check that proves the issue is fixed.
- **Severity:** High if verification is absent or only asserted.

### Regression Notes
- **Rule:** Improvement reports must call out remaining risk when a full regression run is not performed.
- **Check:** Verify skipped checks are named with the reason they were not run.
- **Severity:** Medium if omitted.
