# Cheap checks: final-shape check, slot C, 2026-10-10

Disagreements and missing pieces only. Framework paths at HEAD b7ff45e46, akrogon paths absolute, practitioner tier, read 2026-10-10.

## F1. 2a: the `else` fallback hides a missing or stale AKROGON_BASE at merge

- AKROGON_BASE is `git merge-base HEAD <tracking ref>` (/home/ivan/Work/infra/akrogon/src/config.ts:252-254). It reaches a seat as a process env var set at seat start (src/next.ts:407) and is printed by `akrogon config` only inside a worktree (src/config.ts:296). merge-issue/SKILL.md:41 "refresh AKROGON_BASE from akrogon config" is a prose step with no mechanical check.
- Today the only mechanical presence check is the `:?` guard in `test_changed` (issues/config.yaml:12). Under 1a `test_changed` is covered, so at merge nothing asserts the variable, and the gate runs inside `framework:verify` with whatever the seat process carries: the seat-start value (pre-rebase branch point) or nothing. With 2a's fallback an absent value silently becomes `merge-base main HEAD` on a local `main` that A found 9 commits behind (X4). A stale value widens the diff to sibling schema changes (my rebuttal R2), not a self-compare, so the failure is a false demand, surfaced only if someone reads the recorded base.
- Missing piece: the gate fails when AKROGON_BASE is unset unless an explicit `--base <ref>` is passed for standalone use at the root checkout. Recording the base stays. This keeps "standalone keeps a defined base" without a silent branch at merge.

## F2. 1a: `hooks:parity` runs twice inside fast and twice per seat

- `hooks:parity` runs enforcement-parity.test.ts (package.json:9), which sits under ./.claude/hooks/tests and so also runs inside `hooks:selftest` (package.json:8). fast = cheap + selftest runs that file twice; a seat running `test_changed` then `selftest` does too. Pre-existing in today's fast (package.json:166), and the round 3 4a double-run assertion (verify-aliases.test.ts:285-287) covers core scripts only.
- Missing statement: either keep parity in cheap as the workers' 1.5 s signal and say the double run is accepted, or drop it from cheap since A, B and merge run selftest. The Taken says neither.
