# Sub-brief 3: EmDash fixture bridges move to window (unit U3)

## 1. Goal

Implement plan decision D4: the consent bridge listener in the EmDash test fixtures moves from `document` to `window`, in the 4 source files and all 18 committed `dist` HTML pages. Leaf: emdash-consent-gate, criteria 1–3. The written contract (`dev-build-astro/subroutines/analytics/consent-lifecycle.md` `external_cmp` row) says the bridge listens on `window`; the fixtures are the wrong copy.

## 2. Numbered acceptance criteria

1. Exactly the string `document.addEventListener('consent_update'` becomes `window.addEventListener('consent_update'` in each of the 22 files listed below — nothing else in any line or file changes (byte count per file changes by exactly `+1` per occurrence: `document` → `window` is −3, wait — no: `document.` is 9 chars, `window.` is 7, so each file's size drops by 2 bytes per occurrence; use content equality of the remainder as your check, not byte count).
2. After the edit, `grep -rl "document.addEventListener('consent_update" .claude/skills/dev-build-emdash/test/fixture .claude/skills/dev-build-emdash/test/fixture-root-routes` (run in the worker worktree root) prints nothing, and the same grep for `window.addEventListener('consent_update'` lists exactly the 22 files.
3. No other file in the repo changes.

The 22 files:

- `.claude/skills/dev-build-emdash/test/fixture/src/layouts/BaseLayout.astro`
- `.claude/skills/dev-build-emdash/test/fixture/src/pages/404.astro`
- `.claude/skills/dev-build-emdash/test/fixture-root-routes/src/layouts/BaseLayout.astro`
- `.claude/skills/dev-build-emdash/test/fixture-root-routes/src/pages/404.astro`
- `.claude/skills/dev-build-emdash/test/fixture/dist/404.html`, `about.html`, `categories/widgets.html`, `index.html`, `locations/north-town.html`, `locations/south-ville.html`, `products/widget-a.html`
- `.claude/skills/dev-build-emdash/test/fixture-root-routes/dist/3d-printing/amherst-ny.html`, `404.html`, `about.html`, `about/team.html`, `ants.html`, `bed-bugs/amherst-ny.html`, `bed-bugs.html`, `contact.html`, `index.html`, `products/skillet.html`, `services/termites/amherst-ny.html`

## 3. Read-first list

- One source file above (see the exact listener line) and one dist page.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` `external_cmp` row — the contract being followed.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths: exactly the 22 files above. Edit nothing else. No preceding worker output consumed; no shared test resource. Worker worktree created at leaf commit `4f675352dd20a31ff32799ddc6b7bd27f25608ae`.

## 5. Do-not, reasons and exceptions

- Do not reformat, rebuild, or regenerate any dist file — the `dist/` output is committed and compared byte-exactly by crawl-compare; only the listener target string changes. Exception: none.
- Do not touch `fixture-simple-banner` — it is a `simple_banner` fixture and has no consent_update bridge. Verify there is nothing to do there rather than touching it.
- Do not edit any test, verifier, or conversion script — sibling units own them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 4f675352dd20a31ff32799ddc6b7bd27f25608ae` and make the unit's returned commit once.
- Run commands unattended: no human prompts, no poll or sleep loops, slow commands once in the foreground with the tool timeout above their expected run time; re-express harness denials inside the same grant, never around a secret/`.env`/grant rule — no permitted formulation means a mismatch with the denial text verbatim; name no env file path on a command line; an undeclared needed value is a mismatch. Reason: no human answers a seat's command; there is no exception.
- Do not stop any process by command-line pattern; `akrogon stop-run <run-id>` or return as stuck.

## 6. Ordered steps

1. Confirm the 22 files each contain exactly one occurrence of the target string (`grep -c`); report a mismatch if any count differs.
2. Apply the single replacement in all 22 (a looped `sed -i "s/document\.addEventListener('consent_update'/window.addEventListener('consent_update'/"` over the file list is fine; verify no file gains any other change with `git diff --stat`).
3. Verify acceptance criteria 1–3.
4. Commit as ONE commit on top of `4f675352dd`, message `test(fixture): consent bridge listens on window per written contract` (or equivalent). The final trailer block carries one `Test-Change:` line per changed file — all 22 — in the form `Test-Change: <exact repo-relative path> brief line "the EmDash fixtures' document listeners are the wrong copy and move to window (B,C)": mechanical bridge-target move, no expectation changed`. Use exactly those reasons; the trailer rule requires one line per changed test-file path.
5. Fill section 8 and return.

Advisory size: 22 mechanical files, under 15 turns.

## 7. Commands

- No test command: the proof of this unit is the criteria grep pair plus A's end-to-end spine/route-fidelity runs. Run no test suite.

## 8. Done-when, evidence and report

Done when the grep pair verifies clean and the commit carries the 22 `Test-Change` trailers.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
