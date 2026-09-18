# Brief 6 — check.fix round 1: review findings repair

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-mpa-generation`
Base: `0bde7fe637326d74c36e718787f5623dc61b7549` · Reviewed head: `778bf8468`

## 1. Goal

Repair the one Fix and three cheap Nits from `review-A.md` and `review-B.md` (both in the issue dir). Do not weaken any criterion or test.

## 2. Acceptance criteria

1. `run.js` gates array includes `motion-coverage` invoking `scripts/verify-motion-coverage.js` with the fixture path, and `bun run test:mpa-navigation` exits 0 with 15 gates listed.
2. `kit/pattern-astro-config-template.mjs` no longer mentions `ClientRouter.js`; the comment still explains why `inlineStylesheets` matters.
3. `arch-create-analytics-config/kit/quickref.md` SPA Tracking example no longer pairs `spa_mode: false` with the `astro:page-load` listener output.
4. `test/mpa-navigation/.astro/` is untracked and ignored; `git status` shows no `.astro/` files staged or tracked after the repair.

## 3. Read-first list

- `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` (gates array, ~line 100)
- `.claude/skills/dev-build-astro/verification-gates.json` (`"id": "motion-coverage"` entry for the canonical invocation)
- `.claude/skills/dev-build-astro/scripts/verify-motion-coverage.js` (usage/args)
- `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` line ~93
- `.claude/skills/arch-create-analytics-config/kit/quickref.md` lines ~53–66
- `.claude/skills/dev-build-astro/test/mpa-navigation/.gitignore`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list

1. `run.js`: add `['motion-coverage', 'node', [path.join(scriptsDir, 'verify-motion-coverage.js'), here]]` to the gates array. Check `verification-gates.json` for the canonical arg shape first; `verify-motion-coverage.js <project_path>` is the expected form — confirm by reading the script's usage.
2. `pattern-astro-config-template.mjs:93`: replace the `ClientRouter.js` comment with an accurate one, e.g. `// This prevents: document → styles.css chain` or equivalent describing the render-blocking chain without the router.
3. `quickref.md`: in the SPA Tracking section, change the example to `spa_mode: true` (the section is explicitly for client-side navigation; `false` contradicts the shown listener output). Keep the `# MPA default` comment only if it still reads correctly — simplest is `spa_mode: true` with a comment like `# true triggers astro:page-load listener`.
4. `test/mpa-navigation/.gitignore`: add `.astro/`. Then `git rm -r --cached .claude/skills/dev-build-astro/test/mpa-navigation/.astro` from the worktree root so the four generated stubs leave the index.

## 5. Do-not

- Do not rename the `mockup-shim` fixture (N4): A explicitly noted the churn is not worth it.
- Do not touch any other gate, fixture, or doc.
- Do not weaken the Playwright spec or any verifier.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: only the four changes above; anything larger is a mismatch return.

## 6. Ordered steps

1. Read `verify-motion-coverage.js` usage → add gate to `run.js` (criterion 1).
2. Fix the comment in `pattern-astro-config-template.mjs` (criterion 2).
3. Fix the `spa_mode` example in `quickref.md` (criterion 3).
4. Add `.astro/` to fixture `.gitignore`, `git rm -r --cached` the tracked stubs (criterion 4).
5. Run the commands in section 7.

Advisory: ~4 files, under 16 turns.

## 7. Commands

```
cd /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/astro-mpa-generation
bun run test:mpa-navigation
AKROGON_BASE=0bde7fe637326d74c36e718787f5623dc61b7549 bun run hooks:parity && bun run contracts:verify
```

`test:mpa-navigation` rebuilds the fixture and runs Playwright + all gates; expect `motion-coverage=pass` in the final gate line and exit 0.

## 8. Done-when, evidence and report

All four criteria hold; `test:mpa-navigation` exits 0 listing 15 gates; parity/contracts pass. Paste the gate summary line and parity/contracts results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
