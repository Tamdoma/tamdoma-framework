# Design: host-version-floor

## Binding decisions, verbatim

Source: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/forks/scope.md`

### Answer

Operator 2026-10-04: "18a | 19a |"

- Q18 18a. Claude Code only. One sentence in `skill-shape-contract.md` beside the page-line rule: framework skills deliver context only under Claude Code. akrogon and blepsis skills are outside this exclusion. No Codex or Pi adapter.
- Q19 19a. Floor stays `HOST_VERSION_FLOOR = '2.1.280'` (`hooks/infrastructure/effort-guard.ts:10`), one constant. `pretool-skill.ts` reads the running version from the latest stamped line of the parent session transcript (`transcript_path`) and refuses a skill below the floor before the worker starts, with a reason naming the running version and the floor. Newer versions always pass. `claude --version` is not used. The live delivered-prompt check stays, and names `disableSkillShellExecution` and a `bashOutputMaxChars` below 28,000 when they cause a failure.
- Held disagreement (C): no pre-launch check. The after-run live check is enough, and the floor check belongs to the effort guard.

### Excluded here

- 18a's `skill-shape-contract.md` sentence: owned by paged-injection.
- The live check that names `disableSkillShellExecution` and `bashOutputMaxChars`: owned by delivery-live-check.
- Held disagreement (C): no pre-launch check. Recorded in the Answer above. The operator took 19a.

## Standing design

Installed path: `/home/ivan/.claude/skills/chart-issues/assets/standing-design.md`

- Cheapest sufficient test: hook tests on a fixture built from a real parent transcript cut at its Skill call (C: `~/.claude/projects/-home-ivan-Work-infra-tamdoma-framework--temp-proof-34b-consumer/53b5c1e7-812e-4424-9ffd-00f8795e59fd.jsonl`, Skill call at line 19, unstamped lines 0, 1, 9, 16, 17), with the version edited to below, at and above the floor, plus a copy with no stamp. No live run: 2.1.280 behavior was proven in the scope round (p9, p10).
- New behavior shows one deliberate break: lowering the comparison by one patch version must fail the "below floor" test.
- Missing evidence is never success. Criterion 3 matches the effort guard, which already treats a missing stamp as below floor (`.claude/hooks/infrastructure/effort-evidence.ts:205-208`) (C).

## Leaf architecture

Owned surfaces:
- `.claude/hooks/pretool/pretool-skill.ts` (or the module it calls): read `transcript_path` from the hook input, scan back to the latest line carrying a `version` stamp, compare with `compareVersions` against `HOST_VERSION_FLOOR`, refuse with the hook's existing deny shape.
- Reuse `compareVersions` and `HOST_VERSION_FLOOR` from `hooks/infrastructure/effort-guard.ts`. No second copy.
- Tests in `hooks/tests/`.

Exclusions: no change to the effort guard's own floor logic, no host install or upgrade step.

Line references were inspected at framework `89714d0ae`. origin/main was 26 commits ahead at handoff and none of those commits change the cited logic. If a line moved, find the same code by name.

Chart: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/CHART.md`. Peer leaf review: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/fork-context-size/slots/leaf-review-B.md`, `leaf-review-C.md`. Tags (A), (B), (C) mark lines changed by that review.
