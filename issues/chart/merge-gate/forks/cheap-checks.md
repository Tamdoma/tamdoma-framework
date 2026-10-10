# Cheap checks

## Question
Do cheap checks run before merge through one fast entry or per suite?

### Carries
- [systemic structure](../../shared-contracts/forks/systemic-structure.md)

## Findings
- framework:verify:fast lacks schema-version-bumps (B) [map-merged](../slots/map-merged.md)
- 2026-10-10 exchange: slots/cheap-checks-{B,C,merged,rebuttal-B,rebuttal-C}.md
- better-than-training · issues/config.yaml:8-16: checks = parity, contracts, test (parity+contracts), test_changed (parity+contracts with AKROGON_BASE guard), selftest; merge_checks verify = framework:verify. package.json:166 fast = parity, selftest, contracts, 4 typechecks, lint, 2 secret-env validators; :163 rest-a holds test:schema-version-bumps. Changed: 6 of the 10 reported merge-only defects (lint x4, schema x2) are cheap checks no seat runs (A,B,C)
- better-than-training · akrogon implement-issue SKILL.md:53,55: workers get only the test_changed command, up to 3 at once. Changed: what test_changed runs decides worker-time coverage (B R1, C R1)
- better-than-training · measured 2026-10-10 at load 2.35/32 cores: 4 typechecks about 4.7 s, contracts 2.6 s, lint on declared roots 0.7 s, schema gate 0.03 s, secret-env 0.01 s; hooks:selftest 154.7 s in a recorded run (verify-lanes review-B.md:137-144) (B,C)
- better-than-training · `bun run lint` (`biome lint .`) exits 1 at any checkout holding issue worktrees or .temp copies (nested biome.json); `biome lint .claude integrations shared` (biome.json:10-19) exits 0 (C)
- better-than-training · schema-producer-gate.ts:94-98 compares against `git merge-base main HEAD`; a stale local main widens the diff to siblings' merged schema changes, giving a false demand (C rebuttal R2). B R3: a base change needs its own tests and a defined standalone base
- better-than-training · unit-outcome-evaluator failed in hooks:selftest, which seats already run (C). Residual merge-only class: motion-coverage-probes and log-facts-reader (C R3). The #207 classification is unverified intake (B R2)
- better-than-training · A 2026-10-10: local main fails validators:verify-secret-env-index, origin/main 26320418e passes (temp worktree, exit 0). Local main was 9 behind. Not a base-red
