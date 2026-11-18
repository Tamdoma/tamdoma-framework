# Design: bun-test-path-args

## Binding decisions, verbatim

From issues/chart/test-proof-integrity/forks/test-path-args.md, `## Taken` (A's pick under full autopilot):

Binding decisions: the coverage check in `verify-aliases.test.ts` refuses a bun-test arg under a dot-directory without `./`, naming script and arg; proof uses a fixture manifest for the broken case, since `package.json` has none today (D). Live instruction lines under `.claude/` with the bare form are corrected; recording text stays; `dev-cf-pages-deploy/kit/quickref.md` belongs to `client-skill-verify` (B); the `built-link-orphans` plan is that leaf's (recorded only).

Reason: signposts 2a (repair the gate that is the only owner of the property) and 6a (the mixed form reproduces at head). Foreclosed: close without change.

Leaf-review correction: the leaves stay independent. The criterion exempts the `client-skill-verify` file by name instead of adding a `blocked-by` (E, B). Recording means files in `recording/` folders and recording `meta.json` fields, by D's count at head (D; C counted all 5 READMEs as live). (A,B,D,E)

Exclusions: `.claude/skills/dev-cf-pages-deploy/kit/quickref.md` (owned by `client-skill-verify`); `issues/open/built-link-orphans/` plan text; no new scanner over prose.

Standing design: /home/ivan/.akrogon/releases/5efc625d9624a30c7ff09e5ad2073449690a3eca/skills/chart-issues/assets/standing-design.md. Interpretation: the existing check is extended, not a new check; one good and one broken fixture case. The `learnings/LESSONS.md` line for `learnings/history/2026-10-03-bun-hidden-test-path.md` stays, because prose lines stay unguarded and the Retire clause is not met.

## Leaf architecture

- Owned: `.claude/hooks/tests/verify-aliases.test.ts` (`normalizeTestArg` and the coverage counting near lines 136 and 208-215 at 08e322db25). Header comments: `satellite-review-spine.test.ts:23`, `check-unit-outcome-proof.test.ts:22`, `arch-define-entity/test/business-name.test.ts:10`, `arch-define-entity/test/editorial-identity-e2e.test.ts:7`. The 2 `.claude/hooks/tests/fixtures/unit-outcome/**/README.md` files outside `recording/` folders. The plan re-greps at base. (A,C,D)
- Overlap: `verify-lane-limit` also edits `verify-aliases.test.ts` (runner-flag pins); textual only.
- Open for the plan: whether the check reads argument lists from `package.json` only, so a fixture manifest must be passed in; the plan picks the smallest seam (a function taking the scripts map).
