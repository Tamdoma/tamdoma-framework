# Design: lint-orphan-expressions

## Binding decisions, verbatim

### lint-orphan-rule (issues/chart/reachable-lessons/forks/lint-orphan-rule.md)

A's pick under Full autopilot, 2026-12-13, not operator words: L1, S1, C1.

`biome.json` sets `linter.rules.suspicious.noUnusedExpressions` to `"error"` over the whole lint scope and adds `.claude/**/*.test.mjs` to `files.includes`. The existing `bun run lint` in `framework:verify:cheap` then fails an orphaned body. Proof: clean `bun run lint` on the checkout; in scratch, one historical broken file from `7be24fe431^` and one `.mjs` orphan each fail with the `lint/suspicious/noUnusedExpressions` diagnostic; scratch discarded, no permanent test.

Reason: an existing rule names the defect exactly, and the check already runs at every seat and merge. Decided by signposts 2a and 3a (no new guard code, no new tests) and the evidence above. Rejected: L2 (breaks `validate-video-intake.test.ts:178`, misses a lone callback), L3 (new code that misses a lone callback), S2 (extra globs for no current failure), C2 (leaves the Astro `test.each` lane unchecked). No trap from the taken signposts returns.

### split (issues/chart/reachable-lessons/forks/split.md)

A's pick under Full autopilot, 2026-12-13, not operator words: P1. Each report has its own owner and closes on its own land. Decided by the evidence (no dependency, no shared file) and the standing value of speed. Rejected: P2 (ties two closes together and puts a report on a leaf that does not fix it), P3 (one review across two unrelated surfaces).

### Excluded

`upgrade-serving-version` (H0) belongs to the `upgrade-recovery-version` issue and does not apply here.

/home/ivan/.akrogon/releases/29d8ed949d363deadeb54bd5583edf64b57cdc7d/skills/chart-issues/assets/standing-design.md

Current interpretation for this leaf:
- Proof order: criterion 1 is the existing `bun run lint` command, which `checks.cheap` already runs. Criterion 2 is a recorded run through `akrogon run-check`: a throwaway scratch lint tree kept outside the worktree, holding the leaf worktree's `biome.json`, `package.json` and `.claude/scripts/file-url-pathname.grit` plus the two orphan files (the TypeScript one is the pre-repair `.claude/skills/dev-cf-workers-deploy/test/wrangler-replay.test.ts` from `7be24fe431^`, orphan at line 103; the `.mjs` one is a copy of `.claude/skills/dev-build-astro/test/site-url-env.test.mjs` with one orphaned title-plus-callback statement appended), linted with the repo's own installed Biome. Red before: the same run with the base's `biome.json` exits 0 with no diagnostic. Green after: non-zero exit with the `lint/suspicious/noUnusedExpressions` line on each orphan statement. Quote both.
- Keep rule and fixed bug: no new test, case or step joins the suite. `.claude/hooks/tests/lint-error-level.test.ts` already proves error-level wiring and copies `biome.json`, so it picks the change up with no edit.
- Lesson: the rule stops only the partial-cut shape. `learnings/LESSONS.md:4` also covers whole-invocation removal, duplicated describes and per-file count checks, so this leaf does not stop the lesson on every path and keeps the line and history file unchanged.

## Leaf architecture

- Owned surface: `biome.json` only.
- Change: add `"suspicious": { "noUnusedExpressions": "error" }` under `linter.rules` beside `recommended` and `a11y`, and add `".claude/**/*.test.mjs"` to `files.includes` before the `"!**/node_modules"` exclusion.
- Consumers of the changed config: `bun run lint` (`package.json` `lint`), which `framework:verify:cheap` runs; `.claude/hooks/tests/lint-error-level.test.ts` `scratchLintTree`, which copies `biome.json`. Warnings stay non-fatal because only this one rule is raised. Open for the plan: confirm `lint-error-level.test.ts` stays green on the leaf head.
- Exclusions: `.claude/**/*.test.js` stays out (25 parse errors at charting, no `test.each`; chart Off route). No `overrides` block. No change to `check-test-census.ts` or any `package.json` script. No change to `learnings/`.
- Charting facts: zero rule hits across the lint scope on main `3a145c8fd0` with and without the `.test.mjs` include (fork `## Charting proofs`). If the leaf head shows a hit, the flagged file is outside this leaf's ownership: report its path and line and end the pass `failed` for an owner. Never edit the flagged file and never relax the rule.
- Open for the plan: the scratch tree layout for criterion 2, reusing `lint-error-level.test.ts`'s copy-plus-symlinked-`node_modules` approach.
