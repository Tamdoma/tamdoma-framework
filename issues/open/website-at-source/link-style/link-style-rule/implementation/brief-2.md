# Brief 2: link-style finding in measure-text-contrast.ts (WCAG 1.4.1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/link-style-rule-u2` (detached at commit `2e9c28f993`)

## 1. Goal

Add one finding to `measure-text-contrast.ts` (plan D2): a body-copy `a[href]` with no underline and under 3:1 contrast against its block text fails the route (WCAG 1.4.1). Buttons, `role="button"`, headings and whole-block links are excluded.

## 2. Acceptance criteria

1. `bun test --isolate ./.claude/skills/test-verify/test/link-style-findings.test.ts` passes: the fixture's `an undetectable link` and `a low-contrast link` each produce one `state: 'fail'` finding per viewport (4 total), and nothing else fails.
2. `bun test --isolate ./.claude/skills/dev-build-astro/test/link-style-rule.test.ts -t "contrast checker"` passes: the script source contains the container list `p, td, th, dd, blockquote, figcaption` and `closest('main')`.
3. `bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts -t "dependsOn"` still passes (the file still declares its `dependsOn`/`settings` keys).
4. Links parse-failure paths emit `state: 'unresolved'` with the parse reason, never `fail`.

## 3. Read-first list

- `.claude/skills/test-verify/scripts/measure-text-contrast.ts` — `collectPageEvidence()` (in-page collector pattern, `selectorFor` helper), the `measure()` route loop where `page.evaluate` runs, `evaluateElement`, `resolveProducer`.
- `.claude/skills/test-audit-satellite-network/scripts/contrast-core.ts` — `parseColor`, `contrastRatio` already imported by the script.
- `.claude/skills/test-verify/test/link-style-findings.test.ts` and `scripts/fixtures/text-contrast/link-style/dist/index.html` — the proof and its planted cases (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Edit only `.claude/skills/test-verify/scripts/measure-text-contrast.ts`:

- Add a module constant for the container list (the same list the canonical rule's `:where(...)` argument carries, minus `main`): `p, td, th, dd, blockquote, figcaption` — the source text must contain that literal list string so the shared-list test passes.
- Add an in-page `collectLinkEvidence()` running alongside `collectPageEvidence` (a second `page.evaluate`): for each `a[href]`, in scope when `closest('main')` and `closest('p, td, th, dd, blockquote, figcaption')` both match; excluded when it carries `role="button"`, has an `h1`–`h6` ancestor, or is not a text-inline link (computed `display` not starting with `inline`, visible `background-color` alpha > 0, or `border-style` not `none`/`hidden`). Record per in-scope link: `selector` (reuse `selectorFor`), `excerpt` (link text), `color`, `text-decoration-line`, the container's computed `color` (`blockColor`), `dataSection`.
- In the same per-route loop, evaluate each link: if `text-decoration-line` lacks `underline` and `contrastRatio(linkColor, blockColor) < 3` push a `state: 'fail'` `Finding` (`ratio` = the computed ratio rounded like `evaluateElement`, `threshold: 3`, `reason` naming WCAG 1.4.1, `producer` via `resolveProducer`). A `parseColor` failure pushes `state: 'unresolved'` with its reason.
- No schema or report-shape change; findings reuse the existing `Finding` type.

Owned paths: `measure-text-contrast.ts` only. No shared test resource (fixture and test are committed inputs, read-only). Worktree creation commit: `2e9c28f993`.

## 5. Do-not, reasons and exceptions

- Do not edit either test file or the fixture: planned tests are A's; a wrong or red planned test returns a mismatch.
- Do not add `li` to the container list, add hover states, or change any existing contrast/overlay/unresolved behavior — locked design.
- Do not skip `role="button"`, heading, or whole-block exclusion logic: the criterion names them and the fixture plants each.
- Do not run any `git stash` subcommand: worktrees share one stash. To set work aside, make a WIP commit, then `git reset --soft 2e9c28f993` and create the single returned commit before returning.
- Return a mismatch with evidence instead of changing scope or the `Finding` shape; the exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Add the constant + `collectLinkEvidence()` + the in-loop evaluation (criteria 1-4).
3. Run the criterion-1 command; confirm exit 0 with exactly the two planted violations flagged per viewport.
4. Run the two remaining targeted commands (criteria 2-3).
5. Commit only `measure-text-contrast.ts` as one commit.

Advisory size: 1 file, under 10 turns.

## 7. Commands

```bash
akrogon run-check --name u2-link-finding -- bun test --isolate ./.claude/skills/test-verify/test/link-style-findings.test.ts
akrogon run-check --name u2-checker-list -- bun test --isolate ./.claude/skills/dev-build-astro/test/link-style-rule.test.ts -t "contrast checker"
akrogon run-check --name u2-dependsOn -- bun test --isolate ./.claude/skills/test-verify/test/text-contrast-reuse.test.ts -t "dependsOn"
```

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the diff touches only `measure-text-contrast.ts`, and the targeted outputs are pasted (criterion 1 report shows verdict fail with 4 fail findings).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
