# Sub-brief 1: gate bridge verification (unit U1)

## 1. Goal

Implement plan decision D2: the `external_cmp` grant in the script-execution verifier self-verifies its dispatch, so a CMP bridge that never applies the dispatched consent update fails the gate naming the bridge. Also retire the 2026-10-29 lesson in the same commit. Leaf: emdash-consent-gate, criterion 3 (gate half).

## 2. Numbered acceptance criteria

1. On a deny-first `external_cmp` config, the grant eval dispatched in `verify-script-execution.js` measures the page's `dataLayer`: it reads `window.dataLayer.length` (guarded `(window.dataLayer||[])` so a page without one cannot throw), dispatches `window.dispatchEvent(new CustomEvent('consent_update', {detail: {analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'}}))`, then scans the re-read `(window.dataLayer||[])` slice from the measured start for an array-like entry with `[0]==='consent'`, `[1]==='update'` whose `[2]` matches every dispatched key. It evaluates to `'dispatched'` when found, `'no_update'` otherwise. Shape follows the existing `consentAcceptExpression` slice scan (read it first, mirror its style).
2. The `external_cmp` grant branch (currently `else { consentReport.grant = { step: grantStep, result: 'dispatched' } }`) reads the eval stdout: `'dispatched'` records `grant.result 'dispatched'` AND sets `consentReport.coverage = 'bridge'`; `'no_update'` finishes with exit 1, stderr `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge: <config path>: consent_update dispatch did not queue a consent update granting the offered scope`, report reason `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: bridge`; any other output fails as `SCRIPT_EXECUTION_ADAPTER_FAILED` mirroring the simple_banner unexpected-result path.
3. `coverage: 'bridge'` is no longer assigned where the config is read — delete that pre-assignment (`consentReport.coverage = 'bridge'` in the `denyFirst && consent.mode === 'external_cmp'` block). It is recorded only on a proven dispatch.
4. `bun run test:script-execution-gate` exits 0, all 18 cases passing including the two new/updated ones already in the table (`external-cmp-bridge-fail`, `external-cmp-document-listener-fail`) and the unchanged positive leg `external-cmp-pass`. The test commit is already on the branch (planning commit `4f675352dd`); do not edit any test, fixture or the stub — they are locked. A case staying red after your correct implementation is a mismatch, not a test fix.
5. `learnings/LESSONS.md` loses exactly the one line beginning `- A stubbed consent transition and a first-paint provider pass do not prove browser event delivery.` (2026-10-29); `learnings/history/2026-10-29-event-target-proof-scope.md` gains the single line `Applied 2026-12-01 by .claude/skills/dev-build-astro/scripts/verify-script-execution.js (external_cmp self-verifying dispatch): the gate now proves the dispatch queues a consent update and refuses a bridge that never fires` — the historical case text is unchanged.

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` — the file you edit. Read the `consentAcceptExpression` constructor, the deny-first grant block, the `assertConsentCase` helper and the report machinery before editing.
- `.claude/skills/dev-build-astro/scripts/fixtures/script-execution-gate/bin/blepsis.mjs` — the stub's new window-target modeling (read-only context: how `'dispatched'`/`'no_update'` answers arise).
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` `external_cmp` row — the written contract.
- `learnings/LESSONS.md` and `learnings/history/2026-10-29-event-target-proof-scope.md` — the lesson you retire.
- The implement-issue skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js`
- `learnings/LESSONS.md`
- `learnings/history/2026-10-29-event-target-proof-scope.md`

No preceding worker output consumed; no shared test resource. Worker worktree created at leaf commit `4f675352dd20a31ff32799ddc6b7bd27f25608ae`.

Interfaces you use, unchanged: `runAdapter(['eval', target, expression])` returning `{status, stdout, stderr}`; `finish(report(...), exitCode, stderrLine)` inside `verifyScriptExecution`; the existing `consentAcceptExpression(expected)` as the style mirror.

## 5. Do-not, reasons and exceptions

- Do not edit any fixture, the stub adapter, the self-test case table, or any `*.test.ts` — tests are locked after planning; a wrong or red planned test returns as a mismatch with evidence. Exception: none.
- Do not change the provider polls, the simple_banner grant path, the ads-on-consent case sequence, or the noop/probe logic — criterion 3 is scoped to the external_cmp bridge verdict. Exception: none.
- Do not touch `gate-script-execution.ts`, `verify-consent-lifecycle.js`, `quickref.md`, or the EmDash fixtures — sibling units own them. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 4f675352dd20a31ff32799ddc6b7bd27f25608ae` and make the unit's returned commit once.
- Run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity (simpler single command, configured runner, read or edit tool), never around a secret, `.env` or grant rule — when no permitted formulation answers, return a mismatch with the denial text verbatim; name no env file path on a command line; a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command, and you read only this brief, so the rule reaches you only here; there is no exception.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep ... | xargs kill`); stop a run with `akrogon stop-run <run-id>` or return it as stuck. Reason: the pattern matches every leaf's runs on the host.

## 6. Ordered steps

1. Read the verifier sections listed above and the stub.
2. Add the self-checking dispatch expression (a small constructor or inline literal matching the existing style) and rewrite the `external_cmp` grant else-branch per criteria 1–3.
3. Delete the coverage pre-assignment.
4. Run `bun run test:script-execution-gate` (targeted command, section 7); expect all pass. If `external-cmp-pass` fails while the fail cases pass, your coverage/dispatch logic is inverted or the expression mismatches — fix your code, never the test.
5. Retire the lesson per criterion 5.
6. Commit everything as ONE commit on top of `4f675352dd` with message `fix(script-execution): external_cmp dispatch self-verifies; document-listener bridges refused` (or equivalent), body naming criterion 3 and the lesson retirement. No `Test-Change` trailer is needed: your diff touches no path matched by the test-file rule — verify with `git show --name-only` that no `fixture`/`test` path appears.
7. Fill section 8 and return.

Advisory size: 3 files, under 15 turns.

## 7. Commands

- `bun run test:script-execution-gate` — the unit's targeted command. Run it from the worker worktree root after `bun install` if `node_modules` is absent (install with `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`).
- No other command; A runs criterion proofs and checks separately.

## 8. Done-when, evidence and report

Done when `bun run test:script-execution-gate` exits 0 with all cases passing and the lesson diff is in the same commit. Command output you keep goes through `akrogon run-check --name <label> -- <cmd>` citing the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log. Paste at most a short excerpt in the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
