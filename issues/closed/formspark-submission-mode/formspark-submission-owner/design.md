# Design: formspark-submission-owner

## Binding decisions, verbatim
### formspark-submission-mode/forks/submission-owner.md · Taken
Operator 2026-09-18: "2a | 3a"
Two modes, one submission owner each, validator rejects mixed markup. Validation is deterministic browser tests with delivery unverified. Foreclosed: AJAX-only, live submissions.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md
Interpretation: the user-visible flow is the form submit, so the Playwright fixtures are the end-to-end verification and their trace is the artifact. Negative tests: challenge failure, HTTP failure, double click, mixed markup. No live submission, no real mail. Agent-owned; no human prerequisite.

## Leaf architecture
Owned surfaces: `_shared/libraries/formspark/INDEX.md:93-133`, `_shared/subroutines/forms/formspark.md` Step 3, `_shared/subroutines/validation/form-integration.md` (new check, PASS table), test fixtures under the validation subroutine's fixture directory.
Interfaces: `forms-config.md` `mode: static | ajax` and optional `spam_protection: botpoison` unchanged; validator verdict `MIXED_SUBMISSION_OWNER` with file and line.
Exclusions: `forms.yaml` location and merge (closed leaf forms-declaration-route); the consumer's renamed attribute; provider dashboard settings; CORS exposure of provider headers.
Dependencies: none.
Credentials: none for tests (SDK stubbed, network intercepted). A consumer's Botpoison public key and Formspark form id live in its forms config, not env.

