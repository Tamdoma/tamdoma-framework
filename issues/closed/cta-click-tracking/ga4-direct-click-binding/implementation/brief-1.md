# Worker brief 1 — GA4-direct handler doc rewrite (U1)

## 1. Goal

Rewrite section "2. Add Custom Event Handlers" of `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` so the generated `Analytics.astro` binds every `tracking.custom_events` entry with `on: click` to its own selector and event name, per plan decisions D1, D2, D3. Owned path: that file's section 2 only.

## 2. Acceptance criteria

- The section's astro fenced block contains one `<script is:inline define:vars={{ debug, customEvents }}>` whose body is plain JS with no Astro templating inside (the test extracts the body verbatim and runs it in a page after `const debug`/`const customEvents`).
- The section tells the generator that `customEvents` is `tracking.custom_events` read from `analytics_config_path` at build time (each entry `{name, selector, on, params}`), passed to `define:vars`; the frontmatter does not gain it — `src/data/analytics.public.json` holds no custom events.
- One delegated `click` listener: for each entry with `on === 'click'`, `target.closest(event.selector)`; a matched element emits `gtag('event', event.name, params)` once per activation. Entries with other `on` values bind nothing from this listener.
- Params: for each `params` key `<param>_attr`, emit gtag param `<param>` (key minus the `_attr` suffix) with the attribute's value read on the matched element; an absent attribute omits the param.
- For `cta_click` additionally emit `cta_location` (matched element's `data-cta-location` attribute, default `unknown`) and `cta_text` (matched element `textContent.trim()`).
- Label rule: when `target.closest('label')` exists and `label.control` is inside the same matched target element, skip the click entirely (the forwarded click on the control counts the activation once). Apply per matched event.
- `gtag` stays behind `typeof gtag !== 'function'` guard; `debug` logging is kept in the same style.
- The Validation checklist line "Custom event handlers use event delegation" stays true; the "Note: `generate_lead` is emitted by the thank-you page seed." line stays.

## 3. Read-first

- Worktree: `/home/ivan/.akrogon/worktrees/framework/ga4-direct-click-binding-u1`
- `.claude/skills/dev-build-astro/subroutines/analytics/ga4-direct.md` — the file to edit (section 2 only).
- `.claude/skills/dev-build-astro/test/ga4-click-binding/run.js` — how the test extracts the snippet (regex: astro fenced block under `### 2. Add Custom Event Handlers`, then `<script is:inline define:vars={{ ... }}>` … `</script>`).
- `.claude/skills/dev-build-astro/test/ga4-click-binding/e2e/binding.spec.ts` and `events.json` — the locked expectations the snippet must satisfy.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file changed: `ga4-direct.md` section 2 (heading `### 2. Add Custom Event Handlers` through before `### 3.`). Keep the section's intro sentence updated to match the new binding. Fixture `customEvents` list the spec runs:

```json
[
  { "name": "cta_click", "selector": "[data-track-cta]", "on": "click", "params": { "location_attr": "data-cta-location" } },
  { "name": "interest_click", "selector": ".track-interest", "on": "click", "params": { "topic_attr": "data-interest" } },
  { "name": "lead_submit", "selector": "form", "on": "submit", "params": {} }
]
```

Expected emissions: `cta_click` → `{location:'hero'|..., cta_location, cta_text}`; `interest_click` → `{topic}`; `lead_submit` → nothing on click. Composed script the test runs: `const debug = false; const customEvents = <json>;\n` + the script body.

## 5. Do-not, reasons and exceptions

- Do not edit tests, fixtures, `package.json`, or any file outside `ga4-direct.md` — owned surface is one doc section; a test that stays red with correct code is a mismatch returned to A, not a test fix.
- Do not expand selectors or validate them — the gate (U2) refuses unwritable selectors; `closest` never throws because refused selectors never reach the page.
- Do not add a second listener or per-event listeners — one delegated listener keeps SPA compatibility and the once-per-activation count.
- Do not bind `on` values other than `click` in this listener — other events are out of scope.
- Exception to any exclusion: a revised brief from A.

Reasons restated: scope is one doc section; tests are locked; selector validity is enforced upstream; single delegated listener preserves activation counting.

## 6. Ordered steps

1. Read `ga4-direct.md` fully; note current section 2 contents (about 2 files' worth of reading, under 8 turns).
2. Rewrite section 2 per section 2's criteria.
3. Run the targeted command below; it must pass all 9 spec cases. If it is red and your snippet is correct per the spec expectations, return a mismatch with the failing case names instead of editing the test.

## 7. Commands

From the worktree root, keeping output through run-check:

```
akrogon run-check --name u1-e2e -- node .claude/skills/dev-build-astro/test/ga4-click-binding/run.js
```

(First run installs `@playwright/test` in a tmp fixture; budget a few minutes.)

## 8. Done-when, evidence and report

Section 2 rewritten, `u1-e2e` exits 0 with `ga4-click-binding: ok` and a trace.zip listed. Commit only `ga4-direct.md` with message `fix(analytics): bind ga4-direct handler to configured click events` on the worktree's detached HEAD; report the commit ID and the `check u1-e2e: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
