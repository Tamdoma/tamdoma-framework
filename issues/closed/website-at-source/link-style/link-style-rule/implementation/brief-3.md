# Brief 3: delete underline-removal teaching and per-component link restorations

Worktree: `/home/ivan/.akrogon/worktrees/framework/link-style-rule-u3` (detached at commit `2e9c28f993`)

## 1. Goal

Remove every framework reference teaching link-underline removal or per-component link restorations, keeping `prose-a:text-role-link` (plan D3). The components-layer rule U1 lands becomes the one restoration path; these doc edits delete the competing copies.

## 2. Acceptance criteria

1. `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md`: the `@layer base { a { text-decoration: none; } }` example is gone. The wrong-vs-right example pair is repointed so the violated pattern is the unlayered global selector the prose already names (e.g. an unlayered `a { color: inherit; }` shown as the breaking case, `@layer base { a { color: inherit; } }` as the fix). No remaining framework text in this file presents `text-decoration: none` on a plain `a` as the pattern to write.
2. `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md`: the scoped-recovery block `.my-content :global(a) { color: var(--role-link); text-decoration: underline; }` is gone; the `ul`/`ol` recovery lines may stay.
3. `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` and `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md`: the `'[&_a]:underline [&_a]:text-role-link',` line is removed from `contentAreaClasses` and `contentAreaClassesTight` in both files (4 deletions). Other lines of those arrays unchanged.
4. `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` line ~125 ("Tailwind preflight removes list, heading, link, and blockquote defaults..."): reword so links in running text are restored by the shared components-layer link rule (`kit/pattern-link-styles.css` via `link-styles.css`), while prose classes/`contentAreaClasses` still restore list, heading and blockquote defaults. No teaching of a per-component link class.
5. `grep -rn "a { text-decoration: none\|\[&_a\]" .claude/skills/dev-build-astro/libraries/ .claude/skills/dev-build-astro/subroutines/` returns no prose hits outside fixture/test files.

## 3. Read-first list

- `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md` — Cascade Layers (~line 130-145) and Preflight And Prose (~line 225-240) sections.
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` — Component And Prose Rules (~line 125).
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` — lines ~569-570, ~586-587.
- `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` — lines ~66-67, ~82-83.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths: the four markdown files above. No shared test resource, no preceding unit output. Worktree creation commit: `2e9c28f993`.

## 5. Do-not, reasons and exceptions

- Do not delete or reword `prose-a:text-role-link` anywhere: it is the locked surviving prose link class (typography-plugin links live in the utilities layer).
- Do not touch `text-role-link` on buttons, CTAs, skip links or nav — those are role classes on classed elements, not body-link restorations.
- Do not edit `typed-header-template.astro`, `typed-mobile-nav-template.astro` or any fixture/recording: nav `text-decoration: none` is chrome styling, outside this leaf.
- Do not edit tests, `measure-text-contrast.ts`, `pattern-mockup-template.html`, `pattern-link-styles.css`, `tailwind-setup.md` or `package.json` — other units own them or tests are A's.
- Do not run any `git stash` subcommand: worktrees share one stash. To set work aside, make a WIP commit, then `git reset --soft 2e9c28f993` and create the single returned commit before returning.
- Return a mismatch with evidence instead of deleting more or less than named; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Edit `tailwind-integration-reference.md` Cascade Layers example and Preflight And Prose recovery block (criteria 1-2).
2. Delete the four `[&_a]` lines (criterion 3).
3. Reword `tailwind-integration.md` line ~125 (criterion 4).
4. Run the criterion-5 grep; confirm clean.
5. Commit only the four files as one commit.

Advisory size: 4 files, under 16 turns.

## 7. Commands

```bash
akrogon run-check --name u3-link-prose -- sh -c 'grep -rn "a { text-decoration: none\|\[&_a\]" .claude/skills/dev-build-astro/libraries/ .claude/skills/dev-build-astro/subroutines/ ; test $? -eq 1'
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold, the diff touches only the four owned files, and the grep output is pasted showing exit 1 (no hits).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
