# Worker brief 3 — U3: contract text for the footer action entry

Worktree: `/home/ivan/.akrogon/worktrees/framework/footer-action-entry-u3` (detached at the leaf head; edit and commit there only).

## 1. Goal

Implement plan decision D8 of `footer-action-entry`: the five contract docs state the footer link-or-action union, the closed action list `["consent-open"]`, that projections and menus skip action entries, and that a footer action entry renders as `<button type="button" data-consent-open>` opened by the banner or CMP wiring. A doc-assertion record lands in the canonical fixture harness.

## 2. Acceptance criteria

1. `.claude/skills/design-create-compositions/kit/contracts.md` Navigation Spec Schema section: the footer `links[]` entries are the union `{label, href: string}` or `{label, href: null, action}` with `action` from the closed list `["consent-open"]`; both/neither/unknown refused; `action` refused on desktop items. Show one action entry in the example footer.
2. `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` Gate 5 gains a step verifying the footer union and the closed action list (refuse both/neither/unknown, refuse `action` on desktop items).
3. `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` states a footer link with `href: null` and a listed `action` renders `<button type="button" data-consent-open>` while route links render anchors.
4. `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` Footer chrome section states `{label, action}` entries are carried unchanged into `site-chrome.json`, and the canonical projection inputs (county-grouped-cities slice and related-page-routes input slice, Step 2.6 list item 6) skip action entries.
5. `.claude/docs/canonical-data-sources.md`: the `county-grouped-cities` and `related-page-routes` input-slice cells state footer action entries are skipped; the agent-mediated fixture list gains `pass-related-page-routes-footer` (seven -> eight fixtures).
6. `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md`: the consent reopen control is a footer-rendered `<button type="button" data-consent-open>`; `simple_banner` wiring reopens the banner on it, `external_cmp` wiring opens the CMP on it.
7. `verify-canonical-data-source-fixtures.js` gains a `footer-action-contract-docs` record asserting the doc text above (see section 6 step 2).

## 3. Read-first list

- `.claude/skills/design-create-compositions/kit/contracts.md` — Navigation Spec Schema section (~line 270) and its Validation Rules.
- `.claude/skills/design-create-compositions/subroutines/finalize/composition-validator.md` — Gate 5 numbered steps (~line 197).
- `.claude/skills/dev-build-astro/libraries/typed-nav-rendering.md` — dispatch table at top; add the footer rule in the same register.
- `.claude/skills/dev-build-astro/subroutines/prep/shared-data-prepass.md` — Footer chrome paragraph (~line 232) and canonical projection list item 6 (~line 170).
- `.claude/docs/canonical-data-sources.md` — projection table (~line 39), related-page-routes paragraph (~line 64), fixture list (~line 84).
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — Dispatch Mode Closure table (~line 168) and Verifier detection shape (~line 186).
- `.claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js` — `pass-flat-link-list` record shows the doc-assertion pattern (`assert(/regex/.test(doc))`).
- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` — `NAVIGATION_ACTIONS`, the landed code this text documents.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Six doc files above: minimal added lines stating the union, the closed list, projection/menu skip, and the `data-consent-open` render rule; keep each file's existing register and brevity. No framework footer template exists; docs describe site-side behavior only.
- `verify-canonical-data-source-fixtures.js`: one new `record('footer-action-contract-docs', () => { ... })` block asserting on the five doc files (use `fs.readFileSync(path.join(repoRoot, '<doc path>'), 'utf8')` + regex asserts, following `pass-flat-link-list`). Owned paths: the six docs plus that one record block. Shared test resource: `canonical-fixtures` command below. Chunks that must land first: U1's nav-lib commit (already landed on your base).

## 5. Do-not, reasons and exceptions

- Do not edit `lib/navigation/index.js`, `verify-nav-closure.js`, fixtures, or `build-seed.ts`: code is locked by U1/U2; a doc that contradicts the landed code is a mismatch returned to A.
- Do not edit `content-extraction.md` or `page-assembly-finalize.md`: plan names six docs only; a real contradiction found there is a mismatch, not an edit.
- Do not change the `pass-flat-link-list` record or any existing record/fixture: planned tests are locked.
- Do not add new records beyond `footer-action-contract-docs`, and do not turn doc checks into wording-police beyond the listed assertions: only union, closed list, skip, and `data-consent-open` are asserted.
- Do not run `akrogon verify` or the full `checks` suite: A owns those.
- Restating: return a mismatch with evidence to A instead of changing scope or editing locked files; the only exception is a revised brief from A authorizing it.

## 6. Ordered steps

1. Edit the six doc files per section 2 (criteria 1–6). Keep diffs small: a sentence or a bullet per site.
2. Add `record('footer-action-contract-docs', () => { ... })` to `verify-canonical-data-source-fixtures.js` asserting: `contracts.md` contains `consent-open` in the Navigation Spec Schema region; `composition-validator.md` mentions `consent-open` inside Gate 5; `typed-nav-rendering.md` and `consent-lifecycle.md` each contain `data-consent-open`; `shared-data-prepass.md` states action entries are carried and skipped by projections; `canonical-data-sources.md` footer-reading projections name the skip and list `pass-related-page-routes-footer`. Use anchored regexes like `pass-flat-link-list` does (criterion 7).
3. Run `bun install --frozen-lockfile --backend=copyfile`, then the command in section 7; it must exit 0 with `[PASS] footer-action-contract-docs`.
4. Commit the seven files on the detached HEAD with a message `docs(footer-action-entry): footer action union contract text`; report the commit ID.

Advisory size: 7 files, under 30 turns.

## 7. Commands

```sh
node .claude/skills/dev-build-astro/scripts/verify-canonical-data-source-fixtures.js
```

Must exit 0, run via `akrogon run-check` as below.

## 8. Done-when, evidence and report

Done when the command passes on the committed head of your worktree and the commit ID is returned. Keep command output through `akrogon run-check --name canonical-fixtures -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; read cited logs with `akrogon log <path>`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
