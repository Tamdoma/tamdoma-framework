# Lint rule for orphaned test bodies (#1062)

## Question

Q1. Which existing Biome rule fails an orphaned `("title %s", fn);` statement?
- L1: `suspicious/noUnusedExpressions` at `"error"`. Probe 2026-12-13: it flags the orphan, and B's probe flags all 16 historical orphans in `7be24fe431^`. Cost: later discarded-value statements such as `cond && fn();` must be rewritten.
- L2: `complexity/noCommaOperator` at `"error"`. Already a recommended warning. Cost: fails the working helper at `.claude/hooks/tests/validate-video-intake.test.ts:178` and misses a lone discarded callback.
- L3: a grit plugin beside `.claude/scripts/file-url-pathname.grit` matching only a parenthesized title-plus-function statement. Cost: new code to keep, misses other cut shapes.

Q2. Over which files does the rule apply?
- S1: the whole lint scope, one line under `linter.rules`. Probe 2026-12-13: zero hits in 1968 files.
- S2: test files only, through an `overrides` block. Cost: more config, same result today.

Q3. Do the `.mjs` tests join lint?
- C1: add `.claude/**/*.test.mjs` to `files.includes`. Probe 2026-12-13 with the rule at error: 1972 files, exit 0. Covers `.claude/skills/dev-build-astro/test/site-url-env.test.mjs:19-24`, the one non-TS `test.each`. Cost: the other recommended rules now also apply to four `.mjs` files (they pass today).
- C2: leave includes as they are. Cost: that `test.each` file stays unchecked.

### Carries

- Intake: `/home/ivan/Work/infra/tamdoma/framework/issues/chart/reachable-lessons/INTAKE.md` `## Source: Tamdoma/tamdoma-framework#1062`.
- Session signposts (A's picks under Full autopilot): fix causes with what exists; no new tests where a current check catches the defect; no new guard code where removal or an existing tool works; stop only before side effects.
- Operator, 2026-12-12: "For testing failures, see if we got rid of those tests before you start fixing and adding them. We removed a lot of garbage test in the past 2-3 days. I don't want the framework to get bloated again. Think about every problem from the systems thinking point of view."
- Operator: "you don't have to refix what's already been actually fixed". The 16 historical orphans are already repaired.
- Map facts: `bun run lint` (`package.json:13`) runs in `framework:verify:cheap` (`package.json:184`), the repo's `checks.cheap`. `.claude/hooks/tests/lint-error-level.test.ts` requires warnings alone to stay green and copies `biome.json`. `.test.js` files fail Biome parsing and stay out (Off route).
- The lesson line `learnings/LESSONS.md:4` stays. It also covers mechanisms this rule cannot see.
- Related fork: `forks/upgrade-serving-version.md` (independent).

## Findings

Merged notes and rebuttal: `slots/merged/lint-orphan-rule-notes-1.md` (batch `lint-orphan-rule-notes-1`, rebuttal `lint-orphan-rule-rebuttal-1`, both skipped relabelling, seat B). Map evidence: `slots/merged/map.md` M1-M15.

- Both seats pick L1, S1, C1 independently.
- B's probes, 2026-12-13, biome 2.5.13: the rule flags all 16 historical orphans in `7be24fe431^`, a lone arrow, a title plus function reference and short-circuit shorthand. Intact `test.each` and `if (cond) fn();` pass. With S1 and C1, an orphan appended to a scratch copy of `site-url-env.test.mjs` fails at line 36, exit 1.
- A's probes, 2026-12-13: rule at error over the whole scope, exit 0 in 1968 files. With `.claude/**/*.test.mjs` added, 1972 files, exit 0. `.claude/**/*.test.js` gives 25 parse errors (Off route).
- Rebuttal: the proof must include the clean whole-checkout lint and an `.mjs` negative control, not the TS replay alone. Accepted. No standing dissent.

## Charting proofs

- Biome rule flags the orphan. Command: `npx --no-install biome lint --only=suspicious/noUnusedExpressions .claude/hooks/tests/zz-orphan-probe.test.ts` on a temp file holding `("orphan case %s", async (v: number) => { expect(v).toBe(1); });` inside a `describe`. Identity: local checkout, no credentials. Version: @biomejs/biome 2.5.13, main `3a145c8fd0`. Date: 2026-12-13. Result: one `lint/suspicious/noUnusedExpressions` diagnostic at 4:3. Repo config at `--diagnostic-level=error`: exit 0. Cleanup: temp file removed, absence checked. Limits: severity was the rule default, so the exit code under `"error"` is shown by the next entry, not this one.
- Rule at error over the lint scope. Command: temporary `biome.json` edit setting `linter.rules.suspicious.noUnusedExpressions: "error"`, then `npx --no-install biome lint --diagnostic-level=error .claude integrations shared`; again with `.claude/**/*.test.mjs` added to `files.includes`; again with `.claude/**/*.test.js` added. Identity: local checkout. Version: biome 2.5.13, main `3a145c8fd0`. Date: 2026-12-13. Result: 1968 files exit 0; with `.test.mjs` 1972 files exit 0; with `.test.js` 25 parse errors. Cleanup: `biome.json` restored from a copy, `git diff --stat biome.json` empty. Limits: proves today's checkout is clean under the rule, not that a planted orphan fails under `"error"` (B's scratch probe in Findings shows exit 1 for an `.mjs` orphan; the leaf's own recorded run proves it on its head).

## Taken

A's pick under Full autopilot, 2026-12-13, not operator words: L1, S1, C1.

`biome.json` sets `linter.rules.suspicious.noUnusedExpressions` to `"error"` over the whole lint scope and adds `.claude/**/*.test.mjs` to `files.includes`. The existing `bun run lint` in `framework:verify:cheap` then fails an orphaned body. Proof: clean `bun run lint` on the checkout; in scratch, one historical broken file from `7be24fe431^` and one `.mjs` orphan each fail with the `lint/suspicious/noUnusedExpressions` diagnostic; scratch discarded, no permanent test.

Reason: an existing rule names the defect exactly, and the check already runs at every seat and merge. Decided by signposts 2a and 3a (no new guard code, no new tests) and the evidence above. Rejected: L2 (breaks `validate-video-intake.test.ts:178`, misses a lone callback), L3 (new code that misses a lone callback), S2 (extra globs for no current failure), C2 (leaves the Astro `test.each` lane unchecked). No trap from the taken signposts returns.
