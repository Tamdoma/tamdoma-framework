# Implementation report: shared-cause-repair-rule

Serial-solo run (plan.md D6): one unit, A implemented, no workers, no sub-briefs.

## Changed files and reasons

- `.claude/skills/dev-build-astro/subroutines/targeted/failing-checks.md` — added the shared-cause rule paragraph as an indented continuation of step 3 (plan D1/D2).
- `.claude/skills/dev-build-astro/subroutines/targeted/rendered-review.md` — identical paragraph, same position.
- `.claude/hooks/tests/shared-cause-repair-rule.test.ts` — new criterion-1 proof (commit `25c4049242`, before product code); one extractor fix in `cbc5eb043b` (section boundary must skip the subroutine file's own frontmatter `---` markers; no expectation changed).

## Commits

Pre-rebase SHAs (base `4e5832fe2c`): `25c4049242` test, `cbc5eb043b` rule, `6e16d04558` Test-Change citation, `7424f5a000` B's check.repair for F1 (category in report).

Rebased onto `origin/main` `63828a52f399` (refresh during check.fix; prior base `4e5832fe2c`, prior head `7424f5a000`; handed-off head `aa456a023f`). Current commits:

- `9a2b45c939` test(shared-cause-repair-rule): prove both repair subroutines carry the shared-cause rule
- `ce797ccab6` fix(shared-cause-repair-rule): fail outside-cause findings instead of page-file workarounds
- `99480b506f` chore(shared-cause-repair-rule): cite planned-test extractor fix
- `aa456a023f` fix(shared-cause-repair-rule): name cause category in failed reports (B's F1 repair)
- `3beb0a551d` fix(shared-cause-repair-rule): drop prose-wording assertions for dispatch coverage (check.fix F2 repair, before `25c4049242`/`9a2b45c939` test form)

Base: `63828a52f399bd44c004c629c3e7df91b89a3ca4`. Head: `3beb0a551d`.

## Commands and proof results

| Command | Head | Result |
|---|---|---|
| `bun test --timeout=30000 --isolate ./.claude/hooks/tests/shared-cause-repair-rule.test.ts` (red at planning) | plan-time, `25c4049242` | red: `targeted/failing-checks carries a shared-cause paragraph` expected > 0 received 0 — `check criterion1-rule-rendered-red: 1 implementation/check-criterion1-rule-rendered-red-1795204431861-2083815.log` |
| same command | `cbc5eb043b` | green: 1 pass, 47 expect() — `check criterion1-rule-rendered-green: 0 implementation/check-criterion1-rule-rendered-green-1795204518662-2120742.log` |
| `bun run hooks:verify` | `cbc5eb043b` | green, exit 0 — `check criterion2-hooks-verify: 0 implementation/check-criterion2-hooks-verify-1795204693135-2177820.log` (contracts:verify warnings are pre-existing fixture warnings, not failures) |
| `akrogon verify` (checks receipt) | `cbc5eb043b` | green — `verify leaf cbc5eb043be4c40d1690b49ae7bb75e22c4d4782: green` |
| `bun test --timeout=30000 --isolate ./.claude/hooks/tests/shared-cause-repair-rule.test.ts` (F2-corrected dispatch form) | `3beb0a551d` | green: 1 pass, 4 expect() — `check criterion1-dispatch: 0 implementation/check-criterion1-dispatch-1795205141861-2645032.log` |
| `bun run hooks:verify` (post-repair rerun) | `3beb0a551d` | green, exit 0 — `check criterion2-hooks-verify: 0 implementation/check-criterion2-hooks-verify-1795205261722-2649740.log` |
| `akrogon verify` (post-repair receipt) | `3beb0a551d` | green — `verify leaf 3beb0a551df53ea1c4673bb74e1efbf5783446a2: green` |
| `bun install --frozen-lockfile --backend=copyfile` | worktree setup | 803 packages installed; first test run had failed on missing `js-yaml` |

## Done-criteria

1. Both subroutines carry the identical rule paragraph after step 3, naming the applicable of the three cause categories, the file, missing behavior, line-when-shown (else import or supplied finding/data citation), the not-a-repair sentence, and no remedy lane. Instruction semantics proven by the reviewing seat's diff read; mechanical dispatch coverage (each kind selects its mapped subroutine) green on head via the F2-corrected test.
2. Model-choice reading (plan D5): the worker's outside-cause `failed` behavior has no recording and stays unproven until a live render-verify repair round; mechanical half proven by `bun run hooks:verify` green and `akrogon verify` green — injected repair context fits existing bounds.

## Known limitations / unverified

- Live repair-worker behavior under the rule is unproven in this leaf by the criterion's own wording (no recording exists; next live render-verify round exercises it).
- No grants, env values, paid or live calls used.
