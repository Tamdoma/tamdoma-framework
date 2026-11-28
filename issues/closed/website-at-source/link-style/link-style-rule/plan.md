# Plan: link-style-rule

Slot A synthesis, 2026-11-24. Sources: `brief.md`, `design.md` (kit-chrome taken 3a + corrections), live checkout at `/home/ivan/.akrogon/worktrees/framework/link-style-rule`.

## Decisions

- **D1 — One canonical rule, two homes.** Selector (specificity 0,1,1, beats a carried `a { color: inherit; }` at 0,0,1 in the same layer):

  ```css
  :where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class]) {
    color: var(--role-link, currentColor);
    text-decoration: underline;
  }
  ```

  Home A: `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html`, inside its existing `<style>` block after the `.text-role-*` utilities (template CSS is unlayered; position is free because the 0,1,1 selector wins on specificity). Home B: new `.claude/skills/dev-build-astro/kit/pattern-link-styles.css`, the rule inside `@layer components` like `pattern-motion-styles.css`, imported into `src/styles/app.css` as `@import "./link-styles.css" layer(components)` placed after the `variant.css` import line in `tailwind-setup.md` step 2 (file copied to `src/styles/link-styles.css`, mirroring `pattern-motion-styles.css` -> `motion.css`). `li` is excluded from the container list (locked).

- **D2 — Checker finding in `measure-text-contrast.ts`.** The in-page collector gains a second pass over `a[href]` elements: in scope when `closest('main')` and `closest('p, td, th, dd, blockquote, figcaption')` both match; excluded when the element carries `role="button"`, sits inside `h1`–`h6`, or is not a text-inline link — computed `display` not starting with `inline`, or a visible `background-color` (alpha > 0) or a non-`none` `border-style` (covers button-styled and whole-block links). For each in-scope link it records computed `text-decoration-line`, link color, and the containing block element's color. Node side: a link with no `underline` in `text-decoration-line` and `contrastRatio(linkColor, blockTextColor) < 3` (same `contrast-core` helpers) emits one `state: 'fail'` finding per route/viewport/scheme carrying `selector`, `excerpt` (link text), `ratio`, `threshold: 3`, `reason` naming WCAG 1.4.1, and `producer` resolved through the existing `resolveProducer`. Unparseable colors emit `state: 'unresolved'` with the parse reason, never fail. The container list string in the checker equals the rule's `:where(...)` argument minus `main` (`p, td, th, dd, blockquote, figcaption`); the C1 test pins this identity.

- **D3 — Doc and pattern removals (exactly these edits).** `tailwind-integration-reference.md`: delete the `@layer base { a { text-decoration: none; } }` example (repoint the wrong-vs-right contrast at the unlayered `a { color: inherit; }` violation the surrounding prose already names) and delete the `.my-content :global(a) { color: var(--role-link); text-decoration: underline; }` scoped-recovery line (the components-layer rule makes it redundant). `content-separation-patterns.md` and `content-rendering-helpers.md`: delete the `'[&_a]:underline [&_a]:text-role-link'` line from `contentAreaClasses` and `contentAreaClassesTight` in both files (four deletions total). `tailwind-integration.md` line 125: change "link" to "links in running text are restored by the shared components-layer rule" wording — it currently teaches prose classes/`contentAreaClasses` as the link restoration path. `prose-a:text-role-link` stays everywhere (locked); `text-role-link` on buttons/CTAs/nav stays — it is a role utility, not a body-link restoration.

- **D4 — Open for the plan resolved.** Typography plugin emits `.prose :where(a)` rules into `@layer utilities` — confirmed in Buffalo's built `dist/_assets/section-content.*.css` (`prose a` rule sits after `@layer utilities` at ~36.4k offset; the `:where(main p,...) a:not([class])` rule sits in `@layer components` at ~9.8k). Utilities outranks components, so `prose-a:text-role-link` still wins and stays. Kit filename: `pattern-link-styles.css` -> `link-styles.css` (motion-file naming precedent). No `app.css` template exists — `tailwind-setup.md` is the only order-bearing surface (design B L1).

- **D5 — Suite wiring.** `package.json` gains `test:sb-link-style = bun test --isolate ./.claude/skills/dev-build-astro/test/link-style-rule.test.ts`, appended to `test:sb-arch-selftests`. `link-style-findings.test.ts` lands in `.claude/skills/test-verify/test/` which `test:meta-content-coverage` already runs by directory glob — no package change needed for it. No `merge_checks` additions; proof lives on the criterion commands only.

- **D6 — Commit split.** Test commit: `test/link-style-rule.test.ts`, `test-verify/test/link-style-findings.test.ts`, `scripts/fixtures/text-contrast/link-style/dist/index.html`, `package.json` script + `test:sb-arch-selftests` entry. No `Test-Change` trailer — both are new test files, not cases added to existing files. Product commit: kit CSS, template rule, `tailwind-setup.md` import line, `measure-text-contrast.ts` link pass, D3 doc edits.

- **D7 — Conflict note for review.** None found between brief and locked design. Design's two "Open for the plan" items resolved (D4). Standing dissent (C) on kit-chrome 1a/2a belongs to the chrome/band leaves, excluded here.

- **D8 — Model-choice reading (criterion 3).** Criterion 3 ("no framework reference teaches removing link underlines; only `prose-a:text-role-link` left") is a reviewable choice record, not a count-with-named-source: the plan names the files the reviewing seat reads (`tailwind-integration-reference.md`, `tailwind-setup.md`, `tailwind-integration.md`, `content-separation-patterns.md`, `content-rendering-helpers.md`, component patterns under `design-create-components/`) and no test pins an expected text match. The 3:1 in criterion 2 is a named outside standard (WCAG 1.4.1 per `wcag-contrast.md` "Links" row + design standing-design interpretation), not a model choice.

## Read-first paths

- `.claude/skills/design-create-mockup/kit/pattern-mockup-template.html` — `<style>` block home for the rule; `--role-link` is bound per `.bg-surface-*` class in the same block.
- `.claude/skills/dev-build-astro/kit/pattern-motion-styles.css` — the kit-file shape to mirror (entire file inside `@layer components`).
- `.claude/skills/dev-build-astro/subroutines/phases/tailwind-setup.md` — step 2 lists `app.css` imports in order; gains the `link-styles.css` line after `variant.css`.
- `.claude/skills/dev-build-astro/libraries/motion-mount-guide.md` — kit-file -> `src/styles/` copy convention.
- `.claude/skills/dev-build-astro/libraries/tailwind-integration.md` — mandatory contract; line ~125 teaches the preflight-restore path this leaf amends.
- `.claude/skills/dev-build-astro/libraries/tailwind-integration-reference.md` — Cascade Layers section (underline-removal example), Preflight And Prose (`:global(a)` recovery), lines ~141 and ~239.
- `.claude/skills/dev-build-astro/libraries/content-separation-patterns.md` (lines ~570, ~587) and `.claude/skills/dev-build-astro/subroutines/phases/content-rendering-helpers.md` (lines ~67, ~83) — the `[&_a]:underline [&_a]:text-role-link` restorations to delete.
- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` — collector (`collectPageEvidence`), `resolveProducer`, `dependsOn` list (the script is already keyed to itself via `import.meta.path`; the in-page change rehashes stored verdicts automatically).
- `.claude/skills/test-verify/test/text-contrast-reuse.test.ts` — CLI-boundary test pattern (tmpdir site, `--composition-maps-path`, report assertions).
- `.claude/skills/design-create-design-system/libraries/wcag-contrast.md` — Links row: 4.5:1 plus underline OR 3:1 vs surrounding text (the outside standard).
- `docs/reference-index.md`, `issues/config.yaml` (`checks.cheap`, `merge_checks.verify`); `learnings/LESSONS.md` — no live lesson covers this mechanism.

## Interfaces needed

```ts
// inside measure-text-contrast.ts — link evidence collected in-page
interface LinkEvidence {
  selector: string;          // same selectorFor() helper
  excerpt: string;           // link's own text
  color: string;             // computed link color
  decorationLine: string;    // computed text-decoration-line
  blockColor: string;        // nearest p/td/th/dd/blockquote/figcaption color
  dataSection: string | null;
}
```

`LinkEvidence` + one `Finding` push per violating link; no schema or report-shape change.

## Waves

Three units, disjoint owned paths, no shared test resource beyond the committed fixtures (read-only), no intra-wave dependency. **Wave 1 holds U1, U2, U3.**

| Wave | Unit | Owns |
|------|------|------|
| 1 | U1: canonical rule + homes + import line | `design-create-mockup/kit/pattern-mockup-template.html`, `dev-build-astro/kit/pattern-link-styles.css` (new), `dev-build-astro/subroutines/phases/tailwind-setup.md`, `dev-build-astro/test/link-style-rule.test.ts` (test commit) |
| 1 | U2: contrast-checker link finding | `test-verify/scripts/measure-text-contrast.ts`, `test-verify/scripts/fixtures/text-contrast/link-style/dist/index.html` (test commit), `test-verify/test/link-style-findings.test.ts` (test commit) |
| 1 | U3: doc and pattern removals | `dev-build-astro/libraries/tailwind-integration-reference.md`, `dev-build-astro/libraries/tailwind-integration.md`, `dev-build-astro/libraries/content-separation-patterns.md`, `dev-build-astro/subroutines/phases/content-rendering-helpers.md`, `package.json` (suite wiring — lands with U1's test file commit) |

Doc impact: `tailwind-integration.md`, `tailwind-integration-reference.md`, `tailwind-setup.md`, `content-separation-patterns.md`, `content-rendering-helpers.md`. No agent doc affected. `wcag-contrast.md` untouched (it already states the standard).

## Criterion proofs

### C1 — Unclassed link takes link color + underline from kit CSS and mockup template, even under a carried `a { color: inherit; }`

Observation: the real boundary is the file text of both homes plus the setup doc's import order; before = no rule exists in either file (red: kit file absent, template lacks the selector); after = identical `:where(main p, main td, main th, main dd, main blockquote, main figcaption) a:not([class])` selector with `color: var(--role-link, currentColor)` and `text-decoration: underline` in both files, kit file inside `@layer components`, and `link-styles.css` imported after `variant.css` in `tailwind-setup.md`. Failure caught = #841's invisible body links shipping in the next site. Command (seconds, rerun on any edit to rule, kit file, template, or setup doc):

```
akrogon run-check --name c1-link-rule -- bun test --isolate ./.claude/skills/dev-build-astro/test/link-style-rule.test.ts
```

Red at planning: `ENOENT` reading `kit/pattern-link-styles.css` (file does not exist) plus the template-side assertions. Traced conditions, each asserted in-file: (a) identical container list in all three carriers — a drifted list in any file fails the literal-match assertions; (b) `a:not([class])` form — a classed or bare `a` selector breaks the literal match; (c) `color: var(--role-link, currentColor)` + `text-decoration: underline` declarations — a missing declaration fails the declaration assertions; (d) `link-styles.css` import positioned after `variant.css` — a reordered or missing import line fails the index comparison. Granular red for (a)–(d) shown in implement by editing the landed files, not committed — the planning-phase red is the missing-rule state itself.

### C2 — Contrast pass fails a non-underlined body link under 3:1 vs its block text; passes underlined, 3:1+, button-styled, heading, whole-block, role-button, `li`, and non-`main` links

Observation: the real boundary is the built-page DOM measured by the real CLI over a synthetic fixture dist; before = exit 0 with zero link findings (the check does not exist); after = exit 1 with exactly the two planted violations flagged once per viewport (4 fail findings: `an undetectable link`, `a low-contrast link`), no fail finding on the seven planted passes. Failure caught = WCAG 1.4.1 violation on a shipped route. Command (minutes — Playwright launch, rerun on any edit to the script or fixture):

```
akrogon run-check --name c2-link-finding -- bun test --isolate ./.claude/skills/test-verify/test/link-style-findings.test.ts
```

Red at planning: zero link findings vs expected 4 (feature absent; `res.status` 0, `verdict: pass`). Traced conditions and deliberate-break evidence (temporary stubs in `measure()`, reverted with `git checkout` after each run, never committed):

- Break A (flag every `a[href]`, ignore containers/exclusions): expected the 2 violating excerpts, got 10 per viewport — `Header link out of scope`, `a button-styled link`, `a contrasting link`, `a heading link`, `a list-item link`, `a role-button link`, `a whole-block link card`, `an underlined link` all flagged. Covers the `main`-scope, container-list, heading, whole-block, role-button, button-shape, underline-disjunction and 3:1-boundary conditions. Kept: `check c2-link-finding-breakA: 1 implementation/check-c2-link-finding-breakA-1795500379679-2147181.log`.
- Break B (flag every in-container link, ignore underline + ratio): expected the 2 violating excerpts, got 6 per viewport — `an underlined link`, `a contrasting link`, `a button-styled link`, `a role-button link` flagged (the latter two sit inside `<p>`). Confirms the container list alone cannot stand in for the underline-or-3:1 disjunction, and that the `main p`-only in-container form alone would still over-flag the button-shaped in-paragraph exclusions — the real implementation must also keep the role/display/background/border exclusions. Kept: `check c2-link-finding-breakB: 1 implementation/check-c2-link-finding-breakB-1795500386888-2157878.log`.

### C3 — No framework reference teaches underline removal; only `prose-a:text-role-link` remains (model-choice record)

Reading per D8: no test or count proves this. The reviewing seat reads `tailwind-integration-reference.md`, `tailwind-setup.md`, `tailwind-integration.md`, `content-separation-patterns.md`, `content-rendering-helpers.md` and the `design-create-components` component-pattern files. What stays unproven mechanically: that no other framework text reintroduces a link-class or underline-removal pattern (reviewer's judgment, recorded in the review file). The C1 test's literal-selector assertions incidentally keep the rule's form pinned, but prose content is a choice record.

## Kept runs

Recorded at plan.synthesis (all intended reds):

- `check c1-link-rule: 1 implementation/check-c1-link-rule-1795500350867-2100601.log` — 5 fail: `ENOENT` on `kit/pattern-link-styles.css` (x2), template rule absent, `tailwind-setup.md` import line absent, checker container-list literal absent. A first run at `check-c1-link-rule-1795500342470-2039458.log` failed on `js-yaml` absent — `node_modules` was missing; resolved by the configured `bun install --frozen-lockfile --backend=copyfile` setup step.
- `check c2-link-finding: 1 implementation/check-c2-link-finding-1795500354131-2106250.log` — real pipeline ran; `res.status` 0 (verdict pass, no link findings) vs expected 1: feature absent.
- `check c2-link-finding-breakA: 1 implementation/check-c2-link-finding-breakA-1795500379679-2147181.log` — deliberate break: 10 flagged excerpts/vport vs expected 2.
- `check c2-link-finding-breakB: 1 implementation/check-c2-link-finding-breakB-1795500386888-2157878.log` — deliberate break: 6 flagged excerpts/vport vs expected 2.

Test commit on leaf branch: `23af462283 test(link-style): body-link rule and contrast-finding proofs (#841)` — both new test files, one new fixture, `package.json` `test:sb-link-style` script + `test:sb-arch-selftests` entry; no `Test-Change` trailer (new files, not cases in existing ones).

## Implementation notes

- 2026-11-24: `pattern-link-styles.css` is unlayered and nothing else — the `@import "./link-styles.css" layer(components)` clause assigns the layer (a wrapper inside the file nests `components.components`, whose `color` loses to a carried bare `a { color: inherit; }` in direct `components`, proven on a real Buffalo cascade). The kit file is the canonical home of the container list; the template and the checker copy the same list string (named once, reused: asserted identical by the C1 test).
- 2026-11-24: link-finding comparison runs at full precision — the raw `contrastRatio` result is both the predicate input and the reported `ratio`; the reason string prints `toFixed(4)`. A `toFixed(3)` before `< 3` let a real 2.9998:1 link pass (run output `review-b-link-threshold`).
