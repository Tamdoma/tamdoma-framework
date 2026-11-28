# Brief 1: canonical link-style rule — mockup template + kit CSS + setup doc

Worktree: `/home/ivan/.akrogon/worktrees/framework/link-style-rule-u1` (detached at commit `2e9c28f993`)

## 1. Goal

Land the canonical body-link rule in its two carrier files and its `app.css` import line (plan D1, D4), so an unclassed link in running text gets link color and underline in both the mockup template and the built site.

## 2. Acceptance criteria

1. `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html` `<style>` block contains exactly one rule whose selector is `:where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class])` with declarations `color: var(--role-link, currentColor);` and `text-decoration: underline;`. `li` is not in the list.
2. New `.claude/skills/dev-build-astro/kit/pattern-link-styles.css` exists and contains the identical selector and both declarations, with the whole file wrapped in `@layer components { ... }` (shape of `pattern-motion-styles.css`).
3. `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md` step 2 gains one bullet `@import "./link-styles.css" layer(components)` exactly once, positioned after the `variant.css` bullet, with a short note that the file is copied from `kit/pattern-link-styles.css` to `src/styles/link-styles.css` — mirroring the `motion.css` bullet's wording.
4. `bun test --isolate ./.claude/skills/dev-build-astro/test/link-style-rule.test.ts -t "kit CSS|mockup|tailwind-setup"` passes. The test `contrast checker uses the same container list` stays RED in this worktree — that is U2's surface, not a mismatch.

## 3. Read-first list

- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html` — the `<style>` block; add the rule after the `.text-role-*` utilities block.
- `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` — the kit-file shape to copy (entire file inside `@layer components`, `:root` vars not needed here).
- `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md` — step 2 import list.
- `.claude/skills/dev-build-astro/test/link-style-rule.test.ts` — the test proving this unit (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `kit/pattern-mockup-template.html`: add one CSS rule (content verbatim):

  ```css
  :where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class]) {
    color: var(--role-link, currentColor);
    text-decoration: underline;
  }
  ```

- `kit/pattern-link-styles.css` (new file): the same rule inside `@layer components`, plus a one-line comment naming it the canonical container list copied to the mockup template and the contrast checker.
- `tailwind-setup.md`: one new import bullet after the `variant.css` bullet, naming `kit/pattern-link-styles.css` -> `src/styles/link-styles.css` and `@import "./link-styles.css" layer(components)` exactly once.

Owned paths: the three files above plus nothing else. No shared test resource. No preceding unit output consumed. Worktree creation commit: `2e9c28f993`.

## 5. Do-not, reasons and exceptions

- Do not edit `link-style-rule.test.ts` or any test: planned tests are A's; a wrong or red planned test returns a mismatch.
- Do not touch `measure-text-contrast.ts`, `tailwind-integration*.md`, `content-separation-patterns.md`, `content-rendering-helpers.md` or `package.json` — other units own them.
- Do not add `li`, hover rules, `font-weight`, `text-decoration-thickness` or `text-underline-offset`: the brief locks declarations to color + underline; the design's selector list is locked.
- Do not reorder existing `motion.css`/`variant.css` bullets in the doc, and add no second import line.
- Do not run any `git stash` subcommand: worktrees share one stash. To set work aside, make a WIP commit, then `git reset --soft 2e9c28f993` and create the single returned commit before returning.
- Return a mismatch with evidence instead of changing scope, an interface or the selector; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Create `kit/pattern-link-styles.css` (criteria 2).
2. Edit `pattern-mockup-template.html` `<style>` block (criterion 1).
3. Edit `tailwind-setup.md` step 2 (criterion 3).
4. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`, then run the criterion-4 test command; confirm green except the named checker test which stays red.
5. Commit only your three files as one commit.

Advisory size: 3 files, under 12 turns.

## 7. Commands

```bash
akrogon run-check --name u1-link-rule -- bun test --isolate ./.claude/skills/dev-build-astro/test/link-style-rule.test.ts -t "kit CSS|mockup|tailwind-setup"
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the diff touches only the three owned files, and the targeted test output is pasted (expect 3 pass, with the checker-list test skipped by the `-t` filter or red for U2's absent code — report which).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
