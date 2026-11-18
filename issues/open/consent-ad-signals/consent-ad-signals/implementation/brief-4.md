# U4: verify-script-execution.js consent cases + stub + package script

Worktree: `/home/ivan/.akrogon/worktrees/framework/consent-ad-signals-u4` (created at lane HEAD `f199e416a4`, detached, wave-1 commits included).

## 1. Goal

Plan decision D8 (criteria 2, 3): verify-script-execution.js reads actual consent state from the live browser via `blepsis eval` and runs the ordered consent case list; ads-off runs existing cases only, ads-on adds the seven consent cases; the package gains a `test:consent-ad-signals` script. The contract is `consent-lifecycle.md` on the lane HEAD — read it there.

## 2. Acceptance criteria

1. New AST predicate over page script bodies: `hasDataConsentReject` — a `[data-consent-reject]` literal referenced in an executable script. When `mode === 'simple_banner'` and it is absent → `CONSENT_LIFECYCLE_OPEN` review finding `simple_banner lacks data-consent-reject marker` (review, not blocking).
2. `blepsis eval` JS snippet (the `runBlepsis` `eval` arg, quoted for `sh -c`): reads `localStorage.getItem('analytics_consent')`, parses JSON if possible, treats `'granted'`/`'denied'` as legacy analytics-scope accept/reject, folds `window.dataLayer` entries where `e[0]==='consent'` and `e[1]` is `'default'` or `'update'` merging `e[2]` payloads in order, and returns a JSON string of `{choice: <parsed choice|null>, merged: {<four-signal map>}}`. `runBlepsis` failure → `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL`; unparseable output → `CONSENT_CHOICE_PARSE_FAIL`.
3. OFFERED: all four signals when `ad_signals` true; `["analytics_storage"]` otherwise.
4. ads-on ordered cases (in this order): `accept`, `accept_saved`, `reject`, `reject_saved`, `reject_scope_expand`, `accept_scope_change`, `legacy_granted` — semantics per `consent-lifecycle.md`'s stored-choice contract. ads-off keeps the existing `accept`/`reject`/saved cases only.
5. Failure lines: `SCRIPT_EXECUTION_CONSENT_CASE_FAIL: <case>` for wrong merged consent state; `SCRIPT_EXECUTION_CONSENT_REJECT_MISSING` for a missing reject marker on a reject case; `SCRIPT_EXECUTION_CONSENT_EVAL_FAIL`, `CONSENT_CHOICE_PARSE_FAIL` per criterion 2.
6. `scripts/fixtures/blepsis.mjs` stub: models the ads-off cases (accept/reject/saved) via its fixture map; `eval` returns a JSON string matching criterion 2's shape.
7. `test/consent-ad-signals.test.ts` green: all 6 ads-on fixtures pass their real-browser runs (accept→all granted, reject→all denied, saved-choice→applied, missing-reject→`SCRIPT_EXECUTION_CONSENT_REJECT_MISSING`, eval failure→`SCRIPT_EXECUTION_CONSENT_EVAL_FAIL`) and all 6 `*-fail` fixtures exit 1 with their expected token; all-6 `*-fail` cases also pass (their tokens fire).
8. `package.json` gains `"test:consent-ad-signals": "bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts"` next to the other test scripts.
9. `bun run test:script-execution-gate` green (fixture-map stub still passes existing cases).
10. `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` green (the check script's new behavior still emits the expected findings on that fixture page).

## 3. Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js` (whole file; `runBlepsis`, `readConsentState`/`consent` handling, the `mode`/`analytics` branches, `hasConsentAcceptMarker`, failure-token emit lines)
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` on lane HEAD (the contract — storage JSON `{scope, choice}`, legacy `'granted'`/`'denied'`, restore rules, `data-consent-reject`)
- `.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` (the real-browser test asserting your failure tokens)
- `.claude/skills/dev-build-astro/test/consent-ad-signals/adson-accept-pass/` and `adson-eval-fail/` (two representative fixture layouts — dist page shape, gtag stub, `.build-origin.json`)
- `.claude/skills/dev-build-astro/scripts/fixtures/blepsis.mjs` (the stub to extend)
- `package.json` test scripts block
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (this unit only):
- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js`
- `.claude/skills/dev-build-astro/scripts/fixtures/blepsis.mjs`
- `package.json`

Wave: 2. Landed-first chunks: U1 (config carries `privacy.consent.ad_signals`), U2 (`consent-lifecycle.md` contract), U3 (`verify-consent-lifecycle.js` page-level check) — all in your worktree. Shared test resources: `test:script-execution-gate`, `simple-banner.test.ts`, `test:consent-ad-signals` (yours alone).

Interface: `blepsis eval` output must be a JSON string — `JSON.stringify({choice, merged})`. `runBlepsis` is already the eval/exec helper in the file; reuse it. The consent fold is over `window.dataLayer` (array of arrays), `e[0]==='consent'`, `e[1]` in `{'default','update'}`, merge `e[2]` objects in order — same fold the fixtures' gtag stub maintains.

## 5. Do-not, reasons and exceptions

- Do not edit `verify-consent-lifecycle.js`, `run-fixtures.ts`, any file under `test/consent-ad-signals/` (fixture dirs), `test/consent-ad-signals.test.ts`, or `deferred-gates-enable.test.ts` — committed tests and other units' files.
- Do not write or edit tests; a test you believe is wrong returns a mismatch, never an edit.
- Do not run `git stash` (any subcommand) — one stash per repo. To set work aside: WIP commit, then before returning `git reset --soft f199e416a4` and one returned commit.
- Do not change the storage contract — it is `consent-lifecycle.md` on your HEAD; a discrepancy returns a mismatch, never a re-derivation.
- Do not change scope or interfaces — mismatch with evidence; the exception is a revised brief from A.
- Do not stop processes by command-line pattern (`pkill -f`, `killall`) — use `akrogon stop-run <run-id>` for a run you started.
- If a changed file is matched by the test-file path rule, end the commit message with `Test-Change: <exact path> <source and reason>` per changed old test file; `blepsis.mjs` under `scripts/fixtures/` may match — check `src/test-files.ts` (or its absence) before deciding; when in doubt carry the trailer.
- Real-browser runs use the local `blepsis` at `~/.local/bin/blepsis` — no paid or live operation.

Restated: three owned paths; committed fixtures/tests untouched; contract comes from the file, not memory.

## 6. Ordered steps

1. Read `consent-lifecycle.md` on your HEAD and the consent-ad-signals test + two fixtures.
2. Edit `verify-script-execution.js`: `hasDataConsentReject` predicate; the eval snippet + `CONSENT_*` findings; OFFERED; the ads-on ordered cases; ads-off keeps existing.
3. Extend `scripts/fixtures/blepsis.mjs` stub for the eval/ads-off-case shape.
4. Add `test:consent-ad-signals` to `package.json`.
5. `bun run test:script-execution-gate` → green.
6. `bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts` → green.
7. `bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts` → green (runs real blepsis + chromium; allow several minutes).
8. Commit once on the detached HEAD.

Advisory: ~3 files, under 40 turns.

## 7. Commands

Keep output via `akrogon run-check --name <label> -- <cmd>` from the worktree (deps are installed):
- `akrogon run-check --name u4-script-gate -- bun run test:script-execution-gate`
- `akrogon run-check --name u4-simple-banner -- bun test --isolate ./.claude/skills/dev-build-emdash/test/simple-banner.test.ts`
- `akrogon run-check --name u4-consent-ad-signals -- bun test --isolate ./.claude/skills/dev-build-astro/test/consent-ad-signals.test.ts`

## 8. Done-when, evidence and report

All three commands green. One commit on HEAD. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
