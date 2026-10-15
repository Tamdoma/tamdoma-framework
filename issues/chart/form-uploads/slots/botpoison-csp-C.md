# Blind Notes — Slot C (`form-uploads` / `botpoison-csp`)

## Runtime CSP Surface of `@botpoison/browser` (Inspected Before Q1/Q2)

Inspected live bundle `https://unpkg.com/@botpoison/browser` (`@botpoison/browser@1.1.0`, `dist/index.js`, 4,358 bytes, read 2026-10-15):
- **`script-src` (`script`):** Loading `<script src="https://unpkg.com/@botpoison/browser" async></script>` issues a `GET` to `https://unpkg.com/@botpoison/browser`, which 302-redirects on the **same origin** (`https://unpkg.com`) to `/@botpoison/browser@1.1.0/dist/index.js`. Requires `https://unpkg.com` in `script-src`.
- **`connect-src` (`fetch`):** On form submit, the SDK makes **only two `fetch()` calls**, both `POST` to hardcoded `const d = "https://api.botpoison.com"`:
  1. `POST https://api.botpoison.com/challenge` (`Content-Type: text/plain`, `Accept: application/json`)
  2. `POST https://api.botpoison.com/session` (`keepalive: true`)
  Requires `https://api.botpoison.com` in `connect-src`. It makes **zero** `fetch`/XHR calls to `https://unpkg.com`.
- **No Worker, WASM, `eval`, iframe, or style directives needed:** The `"sundial"` proof-of-work algorithm (`R`, `x`, `M` in `dist/index.js`) runs on the main thread using `crypto.subtle.digest("SHA-256", ...)` and `BigInt` modular squaring (`o = o * o % e`), yielding every 20,000 iterations via `setTimeout(..., 0)`. It does **not** use `Worker` (`worker-src` / `blob:`), `WebAssembly` (`wasm-unsafe-eval`), `eval` (`unsafe-eval`), `<iframe>` (`frame-src`), or inline styles (`style-src`).
- **`form-action` (`form`):** After solving the challenge, the SDK writes `<input type="hidden" name="_botpoison" value="...">` and calls `HTMLFormElement.prototype.submit.call(form)`. This navigates to `<form action="https://submit-form.com/<id>">`, which responds with a `302` redirect to the form's `_redirect` (`<site_url>/thank-you/...`) or `_error` (`<site_url>/form-error/`). Requires both `https://submit-form.com` and `'self'` in `form-action`.

---

## Q1: Keep loading the Botpoison SDK from `unpkg` (and add `https://api.botpoison.com` to `connect-src`) vs. self-host the SDK?

### 1. Pick, reason, and cost
- **Pick: 1a — Keep loading `@botpoison/browser` from `https://unpkg.com/@botpoison/browser`, keep `https://unpkg.com` in `script-src`, and replace `https://unpkg.com` with `https://api.botpoison.com` in `connect-src`.**
- **Reason:** Matches the normative Formspark contract (`.claude/skills/_shared/libraries/formspark/INDEX.md:132-138`), official Formspark and Botpoison documentation, and `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:48,147-160`. It is a 2-line change in `write-policy.ts` (`script-src` -> `https://unpkg.com`, `connect-src` -> `https://api.botpoison.com`) that touches zero consumer templates or build pipelines and avoids freezing the challenge solver algorithm (`algo: "sundial"`, `version: "1.1.0"`).
- **Cost:** Pages with a Botpoison form depend on `unpkg.com` at load time and carry `https://unpkg.com` in `script-src`.

### 2. Rejected option and reason
- **Rejected: 1b — Self-host the Botpoison SDK so CSP adds only `https://api.botpoison.com` in `connect-src`.**
- **Reason:** `@botpoison/browser@1.1.0` sends `version: "1.1.0"` in `POST https://api.botpoison.com/challenge` and throws `Botpoison: this version cannot solve "<algo>" challenges. Upgrade @botpoison/browser.` if the server rotates its challenge algorithm (`P = "sundial"` in `dist/index.js`). Vendoring or pinning a local copy risks breaking form submissions across already-built sites whenever Botpoison updates its challenge protocol, and requires changing `formspark/INDEX.md:132-138`, `forms/formspark.md:64-66`, and Astro kit wiring for no runtime simplification.

### 3. Evidence
- `better-than-training` · `https://unpkg.com/@botpoison/browser` and `https://unpkg.com/@botpoison/browser/package.json` (`@botpoison/browser@1.1.0`, read 2026-10-15) · The 4.3 KB bundle hardcodes `var d="https://api.botpoison.com"`, `POST`s to `${d}/challenge` and `${d}/session`, runs SHA-256 + `BigInt` squaring on the main thread without Web Workers or WASM, and throws on unknown `challenge.payload.algo`.
- `better-than-training` · `https://documentation.formspark.io/setup/spam-protection.html#botpoison` and `https://botpoison.com/documentation/getting-started/html/` (read 2026-10-15) · Both official docs specify `<script src="https://unpkg.com/@botpoison/browser" async></script>` with `<form data-botpoison-public-key="...">`.
- `better-than-training` · `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:48,147-160` and `.claude/skills/_shared/libraries/formspark/INDEX.md:132-138` (read 2026-10-15) · `write-policy.ts` currently emits `BOTPOISON_ORIGIN = 'https://unpkg.com'` for both `script-src` and `connect-src`.

### 4. Pitfalls and what removes each
- **Leaving `https://unpkg.com` in `connect-src`:** If `https://api.botpoison.com` is added to `connect-src` without removing `https://unpkg.com` from `connect-src`, the production policy ships a dead `connect-src https://unpkg.com` grant, violating the `csp-authority` live-origins lock. *Removed by:* replacing the `connect-src` source with `https://api.botpoison.com` in `write-policy.ts:150-159` and asserting in `.claude/hooks/tests/csp-spine.test.ts` that `connect-src` contains `https://api.botpoison.com` and not `https://unpkg.com`.
- **Static effective-policy check missing Botpoison's runtime `fetch`:** `.claude/skills/_shared/libraries/csp/effective-policy.ts:297-352` (`collectHtmlRequests`) collects `<script src>` (`script`), not the runtime `fetch` triggered by `form[data-botpoison-public-key]`, so `check-effective-policy.ts` passed even when `https://api.botpoison.com` was missing. *Removed by:* teaching `collectHtmlRequests` (`effective-policy.ts:347-349`) to emit a `fetch` request for `https://api.botpoison.com/challenge` whenever a `<form>` has `data-botpoison-public-key`, plus a red test in `csp-spine.test.ts` that drops `https://api.botpoison.com` from `_headers` and asserts `check-effective-policy.ts` fails on `connect-src`.

### 5. Questions the fork does not ask
- Should `https://unpkg.com` be dropped from `connect-src` (kept only in `script-src`) since `@botpoison/browser` never `fetch`es from `unpkg.com`? (Yes — `csp-authority` requires only live origins per directive.)

---

## Q2: Does every declared form also get same-origin `form-action` (`'self'`), so the post-submit redirect to the site's thank-you and error pages is allowed?

### 1. Pick, reason, and cost
- **Pick: 2a — Yes: every `forms.yaml` with at least one form entry contributes `form-action` with `source: 'self'` (rendered as `'self'` by `compile.ts:49-53`) in addition to each entry's `action` origin.**
- **Reason:** In CSP3 (`.claude/skills/_shared/libraries/csp/directive-model.ts:69-85`), `form-action` has no fallback to `default-src`. Every Formspark form sets `_redirect` (`<site_url>/thank-you/...`) and `_error` (`<site_url>/form-error/`) (`.claude/skills/_shared/subroutines/forms/formspark.md:77-85`), and Chromium/WebKit enforce `form-action` against every post-submit 302/303 redirect target. Emitting `source: 'self'` works identically on `workers.dev` previews and custom production domains without hardcoding a hostname or leaking staging hosts into production headers.
- **Cost:** Forms on the site are permitted to submit to same-origin paths as well as the declared provider origin (`https://submit-form.com`).

### 2. Rejected option and reason
- **Rejected: 2b — Emit a concrete host origin from `site_url` or require a project `csp-embeds` note.**
- **Reason:** Embed notes (`write-policy.ts:222-243`) require a full URL (`urlOrigin`) and cannot emit `'self'` (`INTAKE.md:525`). Hardcoding a host origin either breaks `workers.dev` preview redirects or leaks preview/staging origins into production CSP headers (violating `csp-authority`).

### 3. Evidence
- `better-than-training` · W3C CSP Level 3 §6.4.1 `form-action` (`https://www.w3.org/TR/CSP3/#directive-form-action`, read 2026-10-15) and `.claude/skills/_shared/libraries/csp/directive-model.ts:69-85` · `form-action` does not fall back to `default-src` and governs form navigation requests across redirect chains in Chromium and WebKit.
- `better-than-training` · `.claude/skills/_shared/libraries/csp/scripts/write-policy.ts:41-46,136-143` and `.claude/skills/_shared/libraries/csp/compile.ts:49-53` (read 2026-10-15) · `BASELINE` has no `form-action`, `formsContributions` emits only `urlOrigin(entry.action)`, and `compile.ts` already quotes `source: 'self'` as `'self'`.
- `operator` · `issues/chart/form-uploads/INTAKE.md:500-526` (`#246`, observed on `archival-aesthetics` 2026-10-13) · Chrome blocked the post-submit redirect to `/thank-you/` when `form-action` contained only `https://submit-form.com`.

### 4. Pitfalls and what removes each
- **`check-effective-policy.ts` ignoring `_redirect` and `_error` targets:** `collectHtmlRequests` in `.claude/skills/_shared/libraries/csp/effective-policy.ts:347-349` only checks `form.getAttribute('action')`, not `<input name="_redirect">` or `<input name="_error">`, so `check-effective-policy.ts` does not fail when `form-action` omits `'self'`. *Removed by:* updating `collectHtmlRequests` (`effective-policy.ts:347-349`) to also push `('form', value, documentBase)` for `input[name="_redirect"][value]` and `input[name="_error"][value]` inside `<form>`, with a red test in `csp-spine.test.ts` that drops `'self'` from `form-action` and fails.
- **Playwright/browser test stubbing `submit-form.com` with `200 OK` instead of `302` redirect:** In `INTAKE.md:340-343`, the prototype test fulfills `**/submit-form.com/**` with `status: 200`, which never exercises Chromium's `form-action` redirect enforcement. *Removed by:* a done-criterion browser test where the page serves with the compiled `Content-Security-Policy` response header and the `submit-form.com` route returns a `302` redirect to the `_redirect` URL (`/thank-you/?form=...`), asserting zero `securitypolicyviolation` events and successful navigation to `/thank-you/`.

### 5. Questions the fork does not ask
- Should `collectHtmlRequests` in `.claude/skills/_shared/libraries/csp/effective-policy.ts:347-349` also inspect `<form> input[name="_redirect"]` and `input[name="_error"]` (as `kind: 'form'`) and `form[data-botpoison-public-key]` (as `kind: 'fetch'` to `https://api.botpoison.com/challenge`), and should `.claude/hooks/tests/fixtures/csp-spine/recordings/stage-8/capture.json` be updated in the same leaf so `bun run hooks:selftest` (`csp-spine.test.ts`) stays green?
