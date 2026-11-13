# Brief U1 — verify-form-delivery library (website-form-closure)

Worktree: `/home/ivan/.akrogon/worktrees/framework/website-form-closure-u1` (detached at the leaf's committed HEAD; install deps there first: `bun install --frozen-lockfile --backend=copyfile`).

## 1. Goal

Build the shared check `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts`: a library + CLI that serves a built `dist` locally under its `_headers` CSP in headless Chromium, fills and submits every in-scope form, and fails unless a submit sends exactly one POST to the form's own `action` (with `_botpoison` when the form uses Botpoison). Plan decisions D1–D6, D11, D12.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist_root>` exits 0 on pass, 1 on findings, 2 on usage; prints one JSON report to stdout.
2. Report shape: `{ dist_root, policy_status: "headers" | "no_headers", pages: string[], findings: Finding[], violations: Violation[], aborted_requests: string[], skipped_forms: SkippedForm[], limits: string }`. `Finding = { page, form_index, form_action, reason, detail, violations }`. `Violation = { violatedDirective, blockedURI }`. `SkippedForm = { page, form_index, reason }`.
3. Reasons (distinct, locked by the tests): `form_action_blocked`, `no_post`, `multiple_posts`, `wrong_action`, `missing_botpoison_field`, `unfillable`, `submit_timeout`, `navigation_timeout`, `helper_error`.
4. The committed test file `verify-form-delivery.test.ts` (already on this HEAD) passes end to end; it is the criterion proof — do not edit it.
5. `package.json` gains `"test:form-delivery": "bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/"` next to `test:cf-workers-deploy`, and `framework:verify:core` gains `test:form-delivery` beside `test:cf-workers-deploy`.

## 3. Read-first list

- `verify-form-delivery.test.ts` in your unit dir — the contract; read all 14 cases.
- `botpoison-browser-1.2.0.js` in the same dir — the committed recording (served for `unpkg.com/@botpoison/browser*`).
- `.claude/skills/_shared/libraries/csp/effective-policy.ts` — `readHeaderPolicies(distRoot): Map<route, ReviewCspPolicyOccurrence[]>` where `policy.policy.text` is the CSP header value; `pageFiles`/`cssFiles` route enumeration (import `pageFiles` if exported, else enumerate `**/*.html` into routes yourself matching `/` ← `index.html`, `/a/b/` ← `a/b/index.html`, `/x` ← `x.html`).
- `.claude/skills/_shared/libraries/static-http.mjs` — `resolveStaticFile(root, pathname)` for file lookup and its `LENS_MOCKUP_CONTENT_TYPES` import from `integrations/lens/mockup-types.ts` (same import for MIME).
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `launchTestBrowser(chromium, { headless: true, env })`, `mintBrowserRuntime(prefix)`, `removeBrowserRuntime({link, dir})`.
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` lines ~2095-2110 — how this repo launches `chromium` via dynamic `import("@playwright/test")` + `launchTestBrowser`.
- `ponytail.md` in the implement-issue skill folder.
- The real SDK reply validator (read the recording): `/challenge` POST returns JSON `{ payload: { nonce: string, modulus: string(base64), squarings: number } }`, `algo` absent or `"sundial"`; `/session` POST accepts anything, returns 200.

## 4. Change list and needed interfaces

New file `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts`:
- `export interface CspViolation { violatedDirective: string; blockedURI: string }` (names as tests use).
- `export interface FormFinding { page: string; form_index: number; form_action: string; reason: string; detail: string; violations: CspViolation[] }`.
- `export interface FormDeliveryReport { dist_root: string; policy_status: "headers" | "no_headers"; pages: string[]; findings: FormFinding[]; violations: CspViolation[]; aborted_requests: string[]; skipped_forms: { page: string; form_index: number; reason: string }[]; limits: string }`.
- `export async function verifyFormDelivery(distRoot: string): Promise<FormDeliveryReport>`.
- CLI: `import.meta.main`-style guard; `bun <file> <dist_root>` prints `JSON.stringify(report)` to stdout; exit 1 when `findings.length > 0` or the run itself fails (`helper_error` finding also counts), 2 on missing arg, 0 on pass. `limits` string states provider-side acceptance is outside scope.

Server: own `node:http` server (do NOT modify `static-http.mjs`). Lookup via `resolveStaticFile`. For each served HTML route, look up `readHeaderPolicies(distRoot).get(route)` and send each occurrence's `policy.text` as a separate `Content-Security-Policy` response header line (repeated headers = intersected policies). Missing `_headers` → no CSP headers, `policy_status: "no_headers"`. `content-type` via the mockup-types map, `text/html` for `.html`.

Interception (`context.route("**/*")`): same-origin → `route.continue()`; `unpkg.com` path starting `/@botpoison/browser` → fulfill recording; `api.botpoison.com` POST `/challenge` → fulfill 200 JSON `{ payload: { nonce: "fd-" + hex, modulus: <base64>, squarings: 5 } }` (no `algo`); `api.botpoison.com` POST `/session` → fulfill 200; `submit-form.com` → record and fulfill 200; any other external URL → `route.abort()` + push URL to `aborted_requests`.

Violation collection: `context.exposeBinding("__fdViolation", (_, v) => violations.push(v))` plus `addInitScript` registering a `securitypolicyviolation` listener pushing `{ violatedDirective: e.violatedDirective, blockedURI: e.blockedURI }` — installed before the first navigation (a blocked request never reaches interception; page state after submit is lost).

Forms: per page, evaluate document forms. In-scope = resolved `action` is absolute `https:` and method is `post` (absent method = GET → skipped `get_method`; any `input[type=file]` → skipped `file_input`). Fill required inputs by `type`: text/search/url → "Test", email → `lead@example.test`, tel → `+15551234567`, number → "1", textarea → "Test", checkbox/radio required → check the first, select required → first non-empty option; `disabled` fields or a form that cannot be submitted → `unfillable`. Submit with `form.requestSubmit()`.

Verdict per form: observe `page.on("request")` POSTs (succeeded or failed — a CSP-blocked POST never fires, which is the #587 signal). Exactly one POST equal to the action URL (normalized compare) → pass; zero → `no_post` unless a same-page violation names `form-action` (then `form_action_blocked`) — either way attach the page's violations to the finding; >1 POST → `multiple_posts`; one POST to a different URL → `wrong_action`; `data-botpoison-public-key` present and the POST body's fields lack `_botpoison` → `missing_botpoison_field`. Navigation timeout (30 s) → `navigation_timeout`; submit wait timeout (15 s) → `submit_timeout`. After exactly one POST, allow ~1 s quiet window to catch a second POST before closing the page. A violation on a passing page or a formless page is only reported. Every page visited once, serially; `pages` lists visited routes. Fill/submit evaluate throwing → `unfillable` or `helper_error` as appropriate.

Timeouts and browser: `mintBrowserRuntime("form-delivery-")`, `env: { TMPDIR: runtime.dir }`, `browser.close()` + `removeBrowserRuntime` in `finally`. Trace on (`context.tracing.start({ screenshots: true, snapshots: true })`), no video; discard the trace (don't start trace chunks / don't save).

Edit `package.json` per criterion 5.

Prerequisites: none (wave 1). Owned paths: the library file, package.json. Shared test resource: none.

## 5. Do-not, reasons and exceptions

- Do NOT edit `verify-form-delivery.test.ts` or any existing test — planned tests are A's; a wrong or red-on-correct-code expectation returns a mismatch.
- Do NOT edit `static-http.mjs`, `effective-policy.ts`, `browser-owner` or any shared file outside your owned paths — other gates consume them; return a mismatch if you believe a fix is needed there.
- Do NOT modify deploy-core.ts, blueprints, subroutine docs — other units own them.
- No live network: never fetch Botpoison/Formspark; the recording and fabricated replies stand in by design.
- No new dependencies; `playwright` 1.63.0 is installed.
- Keep the CLI output a single JSON object on stdout; diagnostics go to stderr.

Exception: a revised brief from A authorizes any scope change; otherwise return a mismatch naming the conflict, evidence and smallest correction.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Read the test file and SDK recording; write `verify-form-delivery.ts`.
3. Run the targeted command (section 7); iterate until the 14 tests pass. Real Chromium is used — expect ~30-60 s.
4. Commit only your owned changes on the worktree HEAD (message: `feat(form-delivery): verify-form-delivery check library`).

Advisory size: ~3 files, under 40 turns.

## 7. Commands

Targeted: `akrogon run-check --name u1-form-delivery-tests -- bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` — cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

All 14 tests pass under the cited check line; package.json wired; commit ID returned.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
