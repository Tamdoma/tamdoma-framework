# Small truths — rebuttal (slot B, disagreement only)

Date: 2026-12-02

## Q4 #985 · Switch from `a` to `d` (concede to C)

- **Point:** Merged notes list B under `a` and record `Differ: B says the 2026-09-18 probe proves the denial; C says it proves it only for an untrusted workspace.`
- **Position:** Withdraw `a` and join `d` (leave the four batch skills' `allowed-tools` unchanged; fix `_template/SKILL.md` and `parallel.md` to state that `!` startup lines are permitted by `Bash(bun:*)` in `.claude/settings.json` and `allowed-tools` lists only the tools the worker's own steps use).
- **Evidence (2026-12-02):** Verified `.claude/hooks/tests/fixtures/mockup-bundle/recordings/mockups-b1/session.json` (2026-10-09 direct `claude -p --allowedTools Skill` dispatch of `design-variant-batch` succeeded with `tier_check.pass: true` while `.claude/skills/design-variant-batch/SKILL.md` carried `allowed-tools: [Read, Write]`, unchanged in git history) and git history of `.claude/settings.json`: commit `149aa5ffe1` (`2026-10-05`, *after* the 2026-09-18 probe) added `Bash(bun:*)` to `permissions.allow` (pinned by `.claude/hooks/tests/page-line-contract.test.ts`). That explains both why 2026-09-18 failed and why live direct dispatch works without adding `Bash` to `allowed-tools` — avoiding a contradiction with `test-check-batch` / `design-variant-batch` bodies that forbid Bash.

## Q6 #960 · Hold `a` over C's single-runner `b`

- **Point:** C picks `b` (zero-case failure only) on `render-paragraph-coverage` only.
- **Position:** Keep `a` on both runners (or at minimum apply the zero-case guard to `image-slot-coverage` as well before `runCanonicalHandoffFixture()`).
- **Evidence (2026-12-02):**
  1. In `.claude/skills/_shared/libraries/render-paragraph-coverage/scripts/verify-fixtures.ts` (`fixtureDirectories`), accepting a leaf `root` is 1 line (`if (existsSync(join(root, 'expected.json'))) return [root];`) and makes the exact per-fixture CLI workers wrote in `render-coverage-shapes` work instead of bouncing them to build a temp parent directory.
  2. Scratch probe of `.claude/skills/_shared/libraries/image-slot-coverage/scripts/verify-fixtures.ts` (`fixtureDirectories` + `runCanonicalHandoffFixtureBody`) with `--fixtures-root <leaf-dir>` collected 0 fixture cases and failed with a misleading `ENOENT` on `<leaf-dir>/all-resolved-pass/fixture.json`. Leaving `image-slot-coverage` untouched leaves both leaf-dir and empty-dir invocations failing with that unrelated error instead of running the leaf (`a`) or reporting zero fixtures (`b`).

## Q9 #976 · Concede missing-`late_token` stub; hold `b` note on `.temp` names

- **Point (coverage):** Merged notes record B saying the existing stub tests cover all three repaired cases, while C flags that `oversize-handoff` without `late_token` is not covered.
- **Position:** Concede to C — add the 3-line missing-`late_token` stub test in `.claude/workflow/scripts/check-context-acceptance.test.ts` when deleting `OLDEV` so no schema-invalid check is lost.
- **Evidence (2026-12-02):** Verified `.claude/workflow/scripts/check-context-acceptance.ts` (`oversize-handoff` schema check pushes `'oversize-handoff requires late_token'` when `late_token` is absent) and `check-context-acceptance.test.ts` (both existing `oversize-handoff` tests pass `{ late_token: 'TOKEN-X' }`, so neither exercises that branch).
- **Point (`a` vs `b`):** Merged notes cite `session.json`, `meta.json`, and `README.md` mentioning the old `.temp` names against `b`.
- **Position:** Still slightly prefer `b` (`CONSUMER` and `RUN_REL` under `.temp/capture-analysis-validation/`, matching the script's own receipt path) because `capture-analysis-validation.ts` (`main`) regenerates `session.json` and `meta.json` on recapture, `verify-analysis-completion.ts` reads only `run-artifacts/`, and keeping `consumer-pass-two-review` / `.temp/pass-two-review-notes/run` leaves closed-leaf slugs in the permanent script (the subject of #976) for the same 2-line edit. Update the two `.temp/` path mentions in `kit/fixtures/recordings/pass-two-review-notes/README.md` `## Consumer` only if taking `b`; no strong objection if A takes `a` to leave the README untouched.
