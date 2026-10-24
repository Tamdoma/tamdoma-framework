# brief-1: styles.ts for satellite-renderer-1-10-3 (U1, wave 1)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-renderer-1-10-3-u1

## 1. Goal

Implement plan decisions D1, D2, D3 and the stylesheet half of D4 in `.claude/skills/dev-render-satellite/templates/styles.ts` only: prose overflow-wrap, per-scheme `.bg-surface-*` foregrounds, the open phone menu as a flex column under its own toggle, and the hero photo/scrim rules the markup wave (U2) will emit.

## 2. Numbered acceptance criteria

1. `tokensToStylesheet` output passes `bun test ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts -t 'long unbreakable word'` (li no longer overflows its box at 360).
2. `bun test ./.claude/skills/dev-render-satellite/test/scheme-foreground.test.ts -t 'computed colors'` passes: computed `color` of `text-role-{body,heading,muted,link}` inside `bg-surface-{base,card,elevated}` equals the active scheme's `--fg-<scheme>-<surface>-<role>` in light and dark.
3. `bun test ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts -t 'links'` passes: per menu kind x header variant x {360,390}, toggle and every nav link are visible, non-overlapping, hit-testable and tappable on the open menu.
4. Emitted `.bg-surface-card` rules remain overridden by `.body-card.bg-surface-card, .hero-side.bg-surface-card, .hero-band-card.bg-surface-card` (later source order kept).
5. themeMode `light`/`dark` single-scheme emission is byte-shaped like today for the surface block: exactly one scheme's `.bg-surface-*` rules, no extra media query. `themeMode: both` emits the dark rules inside the same `@media (prefers-color-scheme: dark)` block as the dark `:root` decls.
6. Desktop (>=70rem) menu rendering unchanged: no new rules outside the existing `@media (width < 70rem)` block except the hero additions and the prose wrap.
7. `bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts --self-test` still fails only on the hero positive + wrong-scrim negative (U4's lane) — your additions must produce no *new* findings beyond the already-recorded ones, i.e. the hero literal colours are exactly `.hero-has-photo{...background-color:#fff}` and `.hero-scrim{...background:rgba(0,0,0,.65);--fg-heading:#fff;--fg-muted:#fff}`.

## 3. Read-first list

- `.claude/skills/dev-render-satellite/templates/styles.ts` (the whole file; `schemeDecls`, `SURFACES`, `ROLES`, the `<70rem` media block).
- `.claude/skills/dev-render-satellite/scripts/tokens-css.ts` — `ParsedTokens.schemes`, `SchemeName`, `resolveHex`, `assertSemanticCarrierPair`.
- `.claude/skills/dev-render-satellite/test/phone-chrome.test.ts` — the criterion-8 eval (`linkRectsEval`) for what "below the toggle" measures.
- `.claude/skills/dev-render-satellite/test/viewport-fit.test.ts` criterion 5 (the long-word case).
- `.claude/skills/dev-render-satellite/test/scheme-foreground.test.ts` — `expectedColor` shows the alias contract.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/skills/dev-render-satellite/templates/styles.ts` only. No other files, no test edits. Chunks that must land first: none (wave 1). Later waves consume: U2 emits `<section class="hero ... hero-has-photo">` with first child `<img class="hero-bg">` then a `.hero-scrim` div wrapping the copy container; U3 emits nothing you consume.

Concrete changes (all inside `tokensToStylesheet`):

- D1: append `overflow-wrap: anywhere` to the `.text-role-body` and `.text-role-heading` emission rules. Leave `.text-role-muted` and `.text-role-link` unwrapped (code/pre and anchors keep current behavior).
- D2: emit `.bg-surface-<surface>` per scheme. The primary scheme's three rules stay top-level where they are. When `tokens.themeMode === 'both'`, emit the dark scheme's three rules inside the SAME `@media (prefers-color-scheme: dark) { ... }` block that carries the dark `:root` decls — i.e. add a second ruleset line after the `:root` block inside that media, not a separate media block. Each scheme's rules map `background: var(--bg-<scheme>-<surface>)` and `--fg-<role>: var(--fg-<scheme>-<surface>-<role>)`. Keep `.body-card.bg-surface-card ...` later in the file so it still wins.
- D3 (inside the existing `@media (width < 70rem)` block, replacing the current `.site-menu > nav` fixed rules):
  - `.site-menu[open] { position: fixed; inset: 0; z-index: 60; display: flex; flex-direction: column; align-items: flex-end; }` — DOM order (summary, then ::details-content/nav) puts the toggle first, links flow below it; z-index 60 clears the z-index-50 sticky chrome.
  - `body[data-header-variant="brand-right"] .site-menu[open] { align-items: flex-start; }`
  - `body[data-header-variant="brand-center"] .site-menu[open] { align-items: center; }`
  - `.site-menu[open]::details-content { flex: 1; min-height: 0; display: flex; flex-direction: column; align-self: stretch; }`
  - `.site-menu > nav { flex: 1 1 auto; min-height: 0; overflow: auto; padding: 1rem; margin: 0; }` — remove `position: fixed; z-index: 1; max-height: 100dvh; transition` from the open layout (the details element now owns the fixed box). Keep the closed-state behavior: nav is hidden by UA details semantics when closed; verify the emitted nav rule does not make a closed menu visible (existing tests cover it).
  - `.site-menu.menu-drawer > nav { width: 22rem; max-width: 85vw; }` (drop top/left/bottom — flex positions it), `.site-menu.menu-overlay > nav { align-self: stretch; }`, `.site-menu.menu-sheet > nav { align-self: stretch; }`.
  - Keep the `@media (prefers-reduced-motion: reduce)` transition rule or drop it if the transition property no longer exists — smallest correct diff; do not keep a transition targeting nothing.
- D4 stylesheet half (the hero keeps its normal padding — the photo fills the whole padded hero; the scrim is a tight box around just the copy):
  - `.hero-has-photo { position: relative; background-color: #fff; }`
  - `.hero-has-photo .hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }`
  - `.hero-scrim { position: relative; z-index: 1; display: inline-block; background: rgba(0,0,0,.65); --fg-heading: #fff; --fg-muted: #fff; padding: 1rem 1.5rem; }`
  - Update `.hero-plain > .container` and `.hero-plain > .container > *` selectors to `.hero-plain .container` and `.hero-plain .container > *` (the scrim may sit between section and container on photo pages).
  - The exact literal spellings above are contractual: the allowlist allowance (U4) binds `background-color: #fff` on `.hero-has-photo`, `background: rgba(0,0,0,.65)` and `--fg-heading|--fg-muted: #fff` on `.hero-scrim`. No `background-color` longhand on `.hero-scrim`, no other literals.

## 5. Do-not, reasons and exceptions

- Do not touch `render-page.ts`, `site-dist.ts`, `context.ts`, any test file, or `check-colour-allowlist.ts` (U4 owns it) — wave isolation; markup lands in wave 2, and a shared path would collide on cherry-pick.
- Do not add new emitted classes beyond `.hero-has-photo`, `.hero-bg`, `.hero-scrim` and the menu rules listed — the committed tests name exactly these.
- Do not use `overflow-wrap` on `.text-role-muted` — code blocks must keep horizontal overflow per the plan.
- Do not move `.bg-surface-*` dark rules into a separate media block — the test and the design bind them to the existing dark `:root` media.
- Do not edit or "fix" the red tests — a test that stays red after correct code is a mismatch you return, not a test fix.
- Restated: return a mismatch with evidence for any scope/interface change; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile` under the worktree flock idiom if node_modules is absent (check first: `ls node_modules/.package.json`); setup: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read styles.ts; apply D1, D2, D3, D4 per section 4.
3. Run each command in section 7; iterate until green.
4. Commit only styles.ts. Return the report.

Advisory size: 1 file, under 30 turns.

## 7. Commands

- `akrogon run-check --name u1-wrap -- bun test ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts -t 'long unbreakable word'`
- `akrogon run-check --name u1-scheme -- bun test ./.claude/skills/dev-render-satellite/test/scheme-foreground.test.ts -t 'computed colors'`
- `akrogon run-check --name u1-menu -- bun test ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts -t 'links'`
- `akrogon run-check --name u1-menu-regress -- bun test ./.claude/skills/dev-render-satellite/test/phone-chrome.test.ts -t 'criterion 1'`
- `akrogon run-check --name u1-allowlist -- bun .claude/skills/dev-render-satellite/scripts/check-colour-allowlist.ts --self-test`
- Also green-required: `akrogon run-check --name u1-viewport-suite -- bun test ./.claude/skills/dev-render-satellite/test/viewport-fit.test.ts` (full file, guards the table/photo criteria your wrap rule could regress).

Do NOT run `bun test` on the whole test dir, `akrogon verify`, hero-photo.test.ts (its markup doesn't exist yet — red is expected and not yours), or the audit test in scheme-foreground.test.ts beyond the 'computed colors' filter (the audit test passes only if your alias work is right; you may run it but it is not your gate — A runs it at proof time. Actually: DO run `akrogon run-check --name u1-audit -- bun test ./.claude/skills/dev-render-satellite/test/scheme-foreground.test.ts -t 'audit'` and treat it as required-green, since per-scheme rules are the whole fix).

## 8. Done-when, evidence and report

All section-7 commands exit 0 (u1-allowlist may exit 1 but ONLY with the two already-recorded failures: positive "hero scrim literals" findings and negative "hero scrim wrong scrim value" unmet — any different failure is yours to fix). Commit on detached HEAD: `feat(satellite-renderer-1-10-3): styles — prose wrap, per-scheme surface foregrounds, menu column, hero photo/scrim rules`. Cite each `check <label>: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
