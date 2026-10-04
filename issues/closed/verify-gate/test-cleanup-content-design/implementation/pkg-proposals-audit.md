# W2-U6 package.json proposals (I3)

Owned script lines (edited this unit, within rights):
- test:audit-design-impeccable: appended `&& bun test ./.claude/skills/test-audit-design-impeccable/test/` (runs the new D7 criterion-3 test).
- test:variant-review: appended `&& bun .claude/skills/test-audit-design-impeccable/kit/scripts/check-review-summary.ts --self-test` (wires a previously unwired owned check).
- test:ahrefs-env-runner: broadened to `bun test ./.claude/skills/test-audit-backlink-portfolio/scripts/test/` (keeps ahrefs-runner.test.ts, adds the D7 aggregation test).

Never edited (shared-owned): test:ahrefs-client, test:redirect-continuity.

## Proposals

- add test:backlink-kit-smoke — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/kit-smoke-check.py`
  - Reason: documented in kit/INDEX.md as the check to run after editing kit entries; currently unwired. Converted to per-row collect-all (D7). ~1 s. Operator-level; wiring unit decides chain membership.
- add test:backlink-canonical-pull-fixture — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-canonical-pull-fixture.py`
  - Reason: 23 asserts over the canonical-pull fixture tree (normalisation round-trip, schema, quota docs, taxonomy determinism). Unwired, green. Single-scenario suite.
- add test:backlink-diff-fixture — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-diff-fixture.py`
  - Reason: 9-case diff-vs-prior-run fixture verification incl. determinism. Unwired, green, collect-all after D7 conversion.
- add test:backlink-disavow-tail-build — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-disavow-tail-build-fixtures.py`
  - Reason: 7-case disavow-tail fixture verification. Unwired, green, collect-all after D7 conversion.
- add test:backlink-single-cohort-benchmark — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-single-cohort-benchmark-fixture.py`
  - Reason: legacy-golden byte mirror + generated benchmark parity for the 0ddfa95e8 pipeline. Was baseline red (stale golden after 570e12344); repaired and green. Collect-all after D7 conversion.
- add test:backlink-toxicity-spam-kits — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-toxicity-and-spam-signals-kits.py`
  - Reason: toxicity-rules/spam-signals kit integrity incl. patent bindings and SKILL registration. Unwired, green. Single-scenario suite.
- add test:backlink-validation-fixtures — `python3 .claude/skills/test-audit-backlink-portfolio/scripts/verify-validation-fixtures.py`
  - Reason: 42-case validation fixture corpus (source-citation, anti-ai-smell, cross-cutting) + pass-2 proof. Unwired, green, already collect-all.
- add test:backlink-promotion-smoke — `bun .claude/skills/test-audit-backlink-portfolio/scripts/smoke-promotion.ts`
  - Reason: promotion/promote-block/cumulative-disavow E2E over canonical fixtures; depends on python3 for the validation verifier it shells out to. Unwired, green. Sequential single-scenario.
