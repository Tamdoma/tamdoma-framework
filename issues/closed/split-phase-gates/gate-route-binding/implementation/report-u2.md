# U2 report — contracts:verify gate-route check

Commit: 225d86727d619491bd2df126d25af65418753ad3

## Acceptance criteria

1. Gates naming a route absent from the skill's SKILL.md routes map fire findings naming skill, gate id, and route — proved by T62.
2. Entries carrying routes with phases or phase fire a finding — proved by T63 (both spellings).
3. routes present but empty or not a string array fires a finding — proved by T64 (empty, scalar, mixed member).
4. Findings exit nonzero and print; clean tree prints contracts: ok — findings fold into the existing skillFrontmatter channel, which already drives exit 1 and per-finding printing; real tree prints contracts: ok, exit 0.
5. Entries without routes produce no findings — proved by T65; all five real verification-gates.json files (phases/phase-bound) stay clean, real-tree run produced zero gate-route findings.
6. New cases run on setupFixture trees; real tree produces zero new findings — T61-T65 added, all on setupFixture.

Changed files and reasons:
- .claude/workflow/scripts/contracts-verify.ts — added collectVerificationGateFindings + checkVerificationGatesFile + readSkillRouteNames; wired findings into the skillFrontmatter channel in verifyContracts (sanctioned fold, no new report field, no toExitCode/runCli changes).
- .claude/hooks/tests/contracts-verify.test.ts — added gatesFile/gatesReport fixture helpers and T61-T65 covering criteria 1, 2, 3, 5 plus a positive-route case.

Tests run:
- bun test ./.claude/hooks/tests/contracts-verify.test.ts — 66 pass, 0 fail (3 new tests red before implementation, green after).
- bun run hooks:typecheck — clean.
- AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 bun run hooks:parity — 23 pass, 0 fail.
- bun run contracts:verify / bun .claude/workflow/scripts/contracts-verify.ts on the real tree — contracts: ok, exit 0, zero gate-route findings (pre-existing subroutine warnings only, unrelated).
- Deliberate-break evidence: swapped a declared route for a bogus one in the T61 fixture — T61 went red; reverted, back to green.

Known limitations:
- A gate entry carrying both routes and phases reports only the exclusivity finding; naming checks on that entry are skipped (mutually exclusive binding invalid anyway).
- A malformed verification-gates.json emits a does-not-parse finding instead of crashing the verifier.
- Idempotent: this worktree still has phases-bound gates, so the check is a no-op until U1 lands routes bindings.

Unverified criteria: none
