# Worker brief 2 — ga4-direct click-selector gate + schema line (U2)

## 1. Goal

Make `verify-gtm-import.js` refuse a `declined` + `ga4-direct` `analytics-config.yaml` whose click event selector `validateClickSelector` rejects, per plan decisions D4 and D8. Owned paths: `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` (import line + `resolveApplicability` ga4-direct path only) and `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` (one description line).

## 2. Acceptance criteria

- In `resolveApplicability`, on the `decision === 'declined'` + `container.type === 'ga4-direct'` path, after `readConfig` succeeds and before the existing `inapplicableOutcome` return: for each `config.tracking.custom_events` entry whose `on` is `'click'`, run `validateClickSelector(entry.selector)`; on `ClickSelectorError` add a diagnostic. Any findings return `{ findings }` (exit 1).
- Diagnostic code `GA4_DIRECT_CLICK_SELECTOR_INVALID`, emitted through the existing `diagnostic(code, filePath, reason)` helper against `configPath`; the reason names the event name and the refused selector (the self-test greps stderr for `GA4_DIRECT_CLICK_SELECTOR_INVALID`, `broken_click`, and `a[`).
- `validateClickSelector` is added to the existing `require('./click-selector.js')` line; `ClickSelectorError` is already imported there. Only `ClickSelectorError` catches the throw; anything else propagates.
- Only `on === 'click'` entries are checked (other `on` values are out of scope). Non-array or missing `tracking.custom_events` is tolerated (absent means nothing to check); an entry without a string `selector` or `on` is skipped.
- `config-schema.yaml`: the `custom_events.params` `description` line gains the `<param>_attr` mapping sentence (e.g. "each key <param>_attr maps attribute value to gtag param <param>; absent attribute omits it").
- No other function in `verify-gtm-import.js` changes; the self-test registrations added in the test commit (cases-array entry `declined-ga4-direct-click-selector-fail` and `verifyGa4DirectClickSelectorGate`) stay untouched.

## 3. Read-first

- Worktree: `/home/ivan/.akrogon/worktrees/framework/ga4-direct-click-binding-u2`
- `.claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js` — `resolveApplicability` (the `config.container.type === 'ga4-direct'` block near the end), `diagnostic`, `selfTest`.
- `.claude/skills/arch-create-analytics-config/scripts/click-selector.js` — `validateClickSelector`/`ClickSelectorError` API.
- `.claude/skills/arch-create-analytics-config/scripts/fixtures/gtm-import/declined-ga4-direct-click-selector-fail/` — fail fixture already committed.
- `.claude/skills/arch-create-analytics-config/kit/config-schema.yaml` around line 150 (`params` description).
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Two files. `verify-gtm-import.js`: extend the destructure on the `click-selector.js` require with `validateClickSelector`; in the `ga4-direct` block of `resolveApplicability`, collect findings from `tracking.custom_events` click entries and return `{ findings }` when non-empty, else keep the existing `inapplicableOutcome` result. `config-schema.yaml`: extend the `params` description only.

Interfaces (existing): `validateClickSelector(selector) → branches | throws ClickSelectorError`; `ClickSelectorError.message` is `selector <json>: <reason>`, `error.selector` is the raw selector; `diagnostic(code, file, reason)` returns the formatted line; `resolveApplicability` returns `{ findings }` | `{ passMessage }` | `{ offer }` | `{}`.

## 5. Do-not, reasons and exceptions

- Do not edit tests, fixtures, `package.json`, or any file outside the two owned paths — the fail/pass fixtures and self-test are already committed and locked.
- Do not validate non-click entries or expand the selector — the design limits the claim to `on: click` refusal; the import-file path (`inapplicableOutcome`) keeps its current semantics.
- Do not move the validation elsewhere — the refusal must happen inside `resolveApplicability` so the branch exits 1 before the pass message.
- Exception to any exclusion: a revised brief from A.

Reasons restated: fixtures and self-test are locked; scope is click selectors on the declined+ga4-direct path only; refusal belongs in applicability resolution.

## 6. Ordered steps

1. Read the listed sections of `verify-gtm-import.js` and `click-selector.js` (about 3 files' worth, under 10 turns).
2. Make the two edits.
3. Run the targeted command; it must print `[PASS] GTM import structural and fidelity fixtures verified` and exit 0. A red result with correct code is a mismatch returned to A with the failing line, not a test edit.

## 7. Commands

From the worktree root, keeping output through run-check:

```
akrogon run-check --name u2-gate -- node .claude/skills/arch-create-analytics-config/scripts/verify-gtm-import.js --self-test
```

## 8. Done-when, evidence and report

Both edits in, `u2-gate` exits 0. Commit only the two files with message `fix(analytics): refuse invalid ga4-direct click selectors at import gate` on the detached HEAD; report the commit ID and the `check u2-gate: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
