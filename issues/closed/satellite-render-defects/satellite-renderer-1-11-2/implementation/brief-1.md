# Brief U1 — open-menu opaque surface (plan D2/D3/D4, #382)

## 1. Goal

Make the open `.site-menu[open]` paint one opaque `card` surface over the whole viewport including its toggle row, keep the toggle's glyph and label on that surface's stamped foreground in light and dark schemes, and drop the per-variant `align-items` overrides — all inside the `@media (width < 70rem)` block of `templates/styles.ts`. Plan decisions D2/D3/D4.

## 2. Numbered acceptance criteria

1. `bun test -t "opaque" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` passes (planned tests, committed on HEAD; red before your change).
2. `bun test -t "foreground" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` stays green.
3. `bun test -t "closes from its own toggle" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` stays green (existing behavior).
4. `bun test -t "never covers" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` stays green.
5. `bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` stays green (no colour literal added; any `--fg-*` restamp must sit on a selector carrying a `.bg-surface-*` class).

## 3. Read-first list

- `.claude/skills/dev-render-satellite/templates/styles.ts` — the `@media (width < 70rem)` block (~lines 242–250), `SURFACES`/`ROLES`, `schemeDecls`, the `themeMode === 'both'` dark-media pattern used for `:root`/surface rules.
- `.claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts` — `checkColourDecl`: `background` must be `var(--token)` naming a `SATELLITE_COLOUR_PAIRS` row (`surface.card` has rest rows); `--fg-<role>` redefinitions are allowed only when the selector contains a `.bg-surface-*` class.
- `.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` — the committed `criterion 1 (#382)`/`criterion 2 (#382)` describes you must turn green/keep green. Read the `openSurfaceEval` probe before choosing exact CSS.
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Only `templates/styles.ts` changes, inside the existing `@media (width < 70rem)` block:

- `.site-menu[open]` keeps `position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: flex-end;` and gains `background: var(--bg-' + primary + '-card)` (`primary` is already in scope: `const primary: SchemeName = schemes[0]`).
- Delete the two override lines `body[data-header-variant="brand-right"] .site-menu[open] { align-items: flex-start; }` and `body[data-header-variant="brand-center"] .site-menu[open] { align-items: center; }`.
- Add `.bg-surface-card .site-menu[open] { --fg-body: var(--fg-<primary>-card-body); --fg-heading: …; --fg-muted: …; --fg-link: …; --fg-inverse: …; }` — the same five-alias block `schemeDecls` emits for `.bg-surface-card`; build it from `ROLES` like `surfaceRules` does rather than a hand copy.
- When `tokens.themeMode === 'both'`, emit the same two rules under a nested `@media (prefers-color-scheme: dark)` inside the phone media block, bound to `dark` instead of `primary`. Nest the `@media` lines inside the phone block (postcss parses nested media fine; the allowlist resolves a dark-media rule as dark scheme).
- Do not touch `siteMenu`/`navList` markup or any other rule.

Signatures in scope: `tokensToStylesheet(tokens: ParsedTokens, profile?: ProfileStyleAxes, faces?: readonly StylesheetFontFace[]): string`; `tokens.themeMode` is `'light' | 'dark' | 'both'`; `tokens.schemes` keys are `SchemeName`.

Owned paths: `templates/styles.ts` only. Prerequisites: none. Shared resources: none.

## 5. Do-not, reasons and exceptions

- No test edits — the planned tests are committed and owned by A; a test that stays red after correct code is a mismatch you return, never a test fix. Reason: A proves the criterion; exception: a revised brief from A.
- No markup changes in `render-page.ts` — plan D1 locked CSS-only; a `.bg-surface-*` class on the `<details>` would repaint closed phone and desktop chrome and fail criterion 2's parity arm.
- No colour literal anywhere — `check-colour-allowlist.ts` fails the leaf. Same exception: a revised brief.
- No `::details-content`, `nav`, desktop media block or unrelated edits — scope is the open-menu rules only.

Reasons and exceptions restated: scope creep or interface change returns a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read the three file slices above and the committed test describes.
2. Edit the phone media block per section 4.
3. Run setup once: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` from the worktree root.
4. Run each criterion-2 command; fix and re-run until green.
5. Commit `templates/styles.ts` on the detached HEAD with a `fix(...)` message.

Advisory size: 1 file, under 15 turns.

## 7. Commands

- `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — setup, once.
- `bun test -t "opaque" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts`
- `bun test -t "foreground" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts`
- `bun test -t "closes from its own toggle" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts`
- `bun test -t "never covers" ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts`
- `bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts`

Run every command from the worktree root. Output you keep goes through `akrogon run-check --name <label> -- <cmd>`; cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All section-2 criteria green and committed; return the commit ID and pasted command results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
