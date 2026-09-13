# Brief: sanctioned-register

## What
One per-workspace register of approved deviations that every verify gate reads and downgrades against.

## Why
Report sanctioned-canon-invisibility. Approvals live in scattered per-skill waivers, so gates keep failing on decisions the operator already made.

## Done-criteria
1. A schema under `.claude/skills/_shared/schemas/` defines `sanctions.yaml` (rule id, scope, authority, justification, date), modeled on the impeccable exceptions file; the file lives in the workspace spec folder and is written by hand only.
2. A shared resolver under `_shared/libraries/` loads it; test-verify, composition-coverage and the impeccable audit consult it and downgrade a matching failure to WARN citing the entry. No entry ever suppresses a finding.
3. `.claude/workflow/orchestrator/verification.md` states the precedence: register entry beats gate default, nothing beats a hard contract error.
4. Fixtures: a failing gate with a matching entry warns; without it fails; a malformed register fails validation.
