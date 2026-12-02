# Sub-brief 2: consent-lifecycle bridge target enforcement (unit U2)

## 1. Goal

Implement plan decision D3: `verify-consent-lifecycle.js` requires the `consent_update` bridge listener to be registered on `window`, refusing `document` and element targets. Leaf: emdash-consent-gate, criterion 3 (lifecycle half).

## 2. Numbered acceptance criteria

1. `CMP_BRIDGE_LISTENER_PATTERN` in `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` becomes `/(?:^|[^\w$.])(?:window\.)?addEventListener\(\s*['"]consent_update['"]\s*,/g` — accepting `window.addEventListener` and bare `addEventListener` (which IS `window.addEventListener` in a page script), refusing `document.` and element receivers. The leading-context group starts the match one character early; verify `hasListenerBlock` still extracts the listener body correctly (its `indexOf('(', match.index)` finds the same paren — confirm by reading it, no change expected).
2. `bun run test:sb-consent-lifecycle` exits 0 with all 21 cases passing, including the already-added `external_cmp-document-listener-fail` expecting exit 1 and the unchanged positive leg `external_cmp-denied-pass` expecting exit 0. The test commit is already on the branch; do not edit any test or fixture — they are locked. A case staying red after your correct implementation is a mismatch, not a test fix.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` — the file you edit: read `CMP_BRIDGE_LISTENER_PATTERN`, `hasListenerBlock` and `hasCmpBridge` before editing.
- `.claude/skills/dev-build-astro/scripts/fixtures/consent-lifecycle/external_cmp-denied-pass/dist/index.html` (positive) and `external_cmp-document-listener-fail/dist/index.html` (refusal case) — read-only.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` `external_cmp` row — the written contract (already says `window`).
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` — one regex line, plus its adjacent comment if it describes the old target-agnostic behavior.

No preceding worker output consumed; no shared test resource. Worker worktree created at leaf commit `4f675352dd20a31ff32799ddc6b7bd27f25608ae`.

## 5. Do-not, reasons and exceptions

- Do not edit any fixture, self-test case table, or any `*.test.ts` — tests are locked after planning; a wrong or red planned test returns as a mismatch with evidence. Exception: none.
- Do not change any other check in the file (default blocks, simple_banner wiring, cosmetic-marker logic) — scope is the bridge target only. Exception: none.
- Do not touch `verify-script-execution.js` or the EmDash fixtures — sibling units own them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 4f675352dd20a31ff32799ddc6b7bd27f25608ae` and make the unit's returned commit once.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule — when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command; there is no exception.
- Do not stop any process by command-line pattern; stop a run with `akrogon stop-run <run-id>` or return it as stuck. Reason: the pattern matches every leaf's runs on the host.

## 6. Ordered steps

1. Read the file sections listed above.
2. Change the regex and any adjacent stale comment.
3. Run `bun run test:sb-consent-lifecycle`; expect all pass. If `external_cmp-document-listener-fail` passes the checker (exit 0), your regex still matches `document.` — fix the regex.
4. Commit as ONE commit on top of `4f675352dd`, message `fix(consent-lifecycle): consent_update bridge must listen on window` (or equivalent), body naming criterion 3. `verify-consent-lifecycle.js` is matched by the test-file rule (it lives under no test/fixture segment — verify with `git show --name-only`; if no test path appears, no `Test-Change` trailer is needed).
5. Fill section 8 and return.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun run test:sb-consent-lifecycle` — the unit's targeted command. Run it from the worker worktree root after `bun install` if `node_modules` is absent (install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`).
- No other command; A runs criterion proofs and checks separately.

## 8. Done-when, evidence and report

Done when `bun run test:sb-consent-lifecycle` exits 0 with every case passing. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line. Paste at most a short excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
