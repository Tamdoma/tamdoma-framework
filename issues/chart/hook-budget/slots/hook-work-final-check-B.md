# Slot B final-shape defects

HEAD `4561e7959c`, checked 2026-10-29.

1. **FC-B1 — Legacy bootstrap can repeat the original timeout.** Q1 puts an unbounded historical read inside the first admission. Moving it outside the state lock does not move it outside PreToolUse's 8s timeout. If the hook dies before persisting its checkpoint, the next admission repeats that bootstrap. Substring filtering reduces cost but does not bound history size. E2: settings.json PreToolUse Skill timeout; pretool-skill.ts runAdmission calls reconciliation before admission checks. E3: #476/#479 document long-session admission timeouts. The proposed reset path needs the same recovery rule.

   **Replacement:** “Bootstrap records without a checkpoint, and reconstruct checkpoints invalidated by shrink/replacement, through an explicit outside-hook reconcile command before admission; admission names that recovery command and remains blocked until reconstruction finishes, rather than retrying an unbounded historical scan.”

2. **FC-B2 — Build binding cannot be mandatory for every gate result.** Q3 says results bind to the current build, but some declared gates run before any build exists. E2: design-create-design-system/verification-gates.json checks tokens.yaml on default/satellite/targeted routes; arch-create-analytics-config gates check declared deliverables. skill-completion.ts runVerificationGates currently uses gateBuild(usesDist), explicitly omitting build binding for gates that do not inspect dist. A universal current-build requirement introduces a new prerequisite and misses artifact freshness for these consumers.

   **Replacement:** “Bind results to the attempt, applicable gate identity and inspected artifact revisions; require the published-build binding only for gates that inspect dist, preserving pre-build and non-build gates without creating a build prerequisite.”
