# Design: spec-restore

## Binding decisions, verbatim
From issues/chart/merge-flow/forks/sandbox.md, Taken, operator 2026-10-11 `1a | 2a | 3a`:
- Q1 1a: delete `resetTestSpecRoot`. `setTestSpecRoot` returns a restore that puts the previous value back. All 11 callers (7 hooks tests, 4 satellite-network v2 tests) move to it in one commit, found by grep. spec-sandbox-paths.test.ts asserts restore. No test-mode branch in production code. Reason: removes the only API that drops the sandbox. Foreclosed: resolver refusal under a test marker (B), hook refusal in index.ts.
- Binding pitfall removals: callers fixed in one commit (hooks tests are not typechecked, tsconfig.hooks.json:14-16). A child env built from scratch is caught by the Q2 sensor.
Excluded here: Q2 (owned by checkout-sensor), Q3 (done, d78282a71 on main).

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md
- The restore is proven by the existing spec-sandbox paths test, which gains the before-set and before-absent cases. No new runner.
- The fresh-clone criterion is the real boundary: the defect only showed in a fresh checkout.
- No test-mode branch enters production code.
- Proof of criterion 3: fresh clone, `bun install --frozen-lockfile`, `bun run hooks:selftest`, then `test ! -e .spec`. `.spec/` is gitignored (.gitignore:4), so git status cannot show it. (B,C)
- Some hooks tests save and restore the variable inline (unit-outcome-spine.test.ts:128, step-commit.test.ts:117, batch-scripts.test.ts:733). They pin CLAUDE_PROJECT_DIR to a temp root and stay out of scope. (C)

## Leaf architecture
- Owned: `.claude/hooks/infrastructure/paths.ts` (setTestSpecRoot signature, resetTestSpecRoot removal), the 11 callers:
  - .claude/hooks/tests/{slot-render-fit,spec-sandbox-paths,frontmatter-fence-closure,session-lease-held,context-paging-walk,deliverable-verification,validation-profile}.test.ts
  - .claude/workspaces/seo/satellite-network/test/v2-{resume,bindings,close-order,parallel}.test.ts
- Interface: `setTestSpecRoot(specRoot: string): () => void`. The returned function restores the exact previous state and resets the workspace cache.
- Hooks tests are not typechecked (tsconfig.hooks.json:14-16), so the grep, not tsc, is the completeness check.
- Excluded: run-with-root-state-guard.ts (checkout-sensor), hooks/index.ts ensureSpecExists.
