# Brief: prereq-fails

## What
Five required proofs that pass or skip when their prerequisite is missing fail instead, naming the prerequisite and how to provide it:
- .claude/skills/test-audit-satellite-network/test/run-fixtures.ts:3043-3046 (no Chrome binary returns pass)
- .claude/hooks/tests/manifest-enforcement.test.ts:433-451
- .claude/hooks/tests/csp-spine.test.ts:358-359 (skip selector) and :383-427, placeholder at :399-400 (B)
- integrations/tests/lens-closure-proof.test.ts:725-740
- .claude/hooks/tests/variant-count-proofs.test.ts:31-66
`.claude/skills/dev-cf-pages-deploy/test/smoke/real-cloudflare.test.ts` leaves merge coverage (today reached through test:cf-pages-deploy), and the reason is recorded beside it: it never calls Cloudflare and checks only env presence.

## Why
A required proof that returns pass when it could not run is a sensor that cannot go red. Prerequisites are prepared during charting, so a missing one on a gate host is a setup defect to surface, not a pass.

## Done-criteria
1. With its prerequisite removed, each of the five proofs fails with a message naming the missing prerequisite and how to provide it.
2. With the prerequisite present, each proof runs and passes. Prerequisites, checked present on this host 2026-10-11: Chrome at /usr/bin/chromium and /usr/bin/google-chrome-stable; unprivileged symlinks (Linux); the committed csp-spine stage-1 recording under .claude/hooks/tests/fixtures/csp-spine/recordings/stage-1; the committed variant-count recordings under .claude/workflow/scripts/recordings/variant-count-proofs/cases/{one-design,conflict}. (B)
3. test:cf-pages-deploy no longer runs the Cloudflare smoke file, and a comment or README line beside that file states why and that a real provider proof is separate work.
4. Routing skips that point to a required separate runner stay as they are.
