# Slot B: Botpoison CSP blind notes

Read 2026-10-15, checkout HEAD `28d1f011c`. No other slot notes or this fork's Findings read. No provider writes or test submissions performed. The SDK reads below are real public HTTP GETs, not a working-form proof.

## Q1 — SDK delivery

**Pick, reason and cost.** Keep CDN delivery and repair its typed contributions. It preserves the existing static SDK submitter and avoids a second asset-copy/bundling process. For the SDK actually served today, use `script-src https://unpkg.com` and `connect-src https://api.botpoison.com`. Remove the Botpoison producer's unjustified unpkg connect grant, preserving other producers' contributions. CDN delivery still depends on unpkg availability. Recommend an explicit tested-version URL as a separate choice below, because the existing URL floats.

**Rejected option.** Self-hosting is valid but larger than this repair: install/version the package, emit its browser entry, change the exact library snippet and prove automatic form binding. It removes the CDN request but does not remove the API dependency. Botpoison's own documentation recommends npm installation generally, so this recommendation deliberately favors the framework's existing static wiring and smaller change over that general advice. Do not replace the SDK's submit listener with custom AJAX in either option.

**Evidence, tier and date.** All read 2026-10-15.

- Operator tier: permitted `INTAKE.md`, operator asks for the simplest safe implementation. Static submitter remains the locked behavior.
- Better-than-training, repository: `.claude/skills/_shared/libraries/formspark/INDEX.md:132-138` requires the CDN tag and automatic binding. `csp/scripts/write-policy.ts:147-158` currently grants unpkg for both script and fetch. `csp-authority/forks/csp-owner.md`, Taken, assigns forms/anti-bot contributions to forms.yaml and compilation to the build owner.
- Better-than-training, provider implementation: GET [the exact existing URL](https://unpkg.com/@botpoison/browser) resolved to [1.1.0/dist/index.js](https://unpkg.com/@botpoison/browser@1.1.0/dist/index.js), 4,257 bytes, SHA-256 `f37abbd7cf5c38bc8e16477da162e55c752b4606a4a7e45c2ce74c518d9d0351`. I read the complete browser bundle and the [npm package](https://registry.npmjs.org/@botpoison/browser/-/browser-1.1.0.tgz). It performs POSTs to `/challenge` and `/session` on api.botpoison.com. The latter is a keepalive request whose errors are swallowed. It then uses native form submission. It contains no Worker, Blob, importScripts, WebAssembly, eval or additional resource origin. Those findings apply to this version, not every future response from the floating URL.
- Better-than-training, provider docs: [Botpoison browser library](https://botpoison.com/documentation/libraries/botpoison-browser/) recommends npm while also supporting the exact CDN tag. [Formspark spam protection](https://documentation.formspark.io/setup/spam-protection.html#botpoison) documents that static form binding.
- Practitioner search: searches for Botpoison CSP, worker/blob requirements and Formspark CSP found no relevant named independent deployment account stronger than the provider implementation. I relied on provider code, not unrelated CAPTCHA advice.

Runtime permission inventory for **1.1.0**:

| Use | Source | Directive |
| --- | --- | --- |
| CDN SDK | https://unpkg.com | script-src, or an effective script-src-elem if separately imposed |
| Challenge and session POSTs | https://api.botpoison.com | connect-src |
| Native Formspark POST | Declared action origin, normally https://submit-form.com | form-action |
| Site success/error destinations | Current page origin, when redirects return there | form-action 'self', Q2 |
| Self-hosted alternative SDK | Current page origin | script-src 'self' instead of unpkg |

No SDK-driven worker-src, blob:, frame-src, img-src, style-src, unsafe-eval or wasm-unsafe-eval grant is justified by the inspected version. Its crypto.subtle and BigInt computation need no new CSP permission. Do not add submit-form.com to connect-src for a native form POST. Existing framework inline posture is a separate lock, not a Botpoison requirement.

**Pitfalls and removal.** R1: a future floating SDK can add a new capability or endpoint. A tested version pin and deliberate upgrade proof remove that drift, at the cost of maintaining the pin. R2: header inspection misses failed challenge/session requests and restrictive secondary policies. The door's real-browser proof must use the actual SDK, generated enforced headers, every enforced meta/header policy, and capture both API requests and CSP violations. A deliberate denied-API case must fail the proof. Static SDK-load stubs alone are insufficient. R3: CDN unavailability remains a cost of this choice. Self-hosting is the alternative if removing that dependency matters enough to accept its build ownership.

**Questions this fork does not ask.** Q3: retain the floating URL, or pin the exact tested CDN release? Recommend pinning, explicitly amending INDEX's exact snippet. The current “pinned snippet” comment does not pin a version. Also identify who updates that pin. Q4: the larger upload work must declare its same-origin fetch permission: adding an explicit connect-src means default-src 'self' no longer supplies that permission. This CSP repair should preserve declared same-origin contributions, but should not pretend Botpoison itself fetches same-origin or implement upload policy here.

## Q2 — Same-origin form redirects

**Pick, reason and cost.** Yes. Every declared form should contribute `form-action` source `self` alongside its declared action origin. Emit this in formsContributions, independent of Botpoison, with normal deduplication. It supports same-origin success and error destinations without embedding a preview hostname. Its cost is allowing submission/navigation to any same-origin URL, rather than only the two status paths. That is a reasonable origin-level policy consistent with the existing action-origin model.

**Rejected options.** Action origin only leaves the reported redirect blocked. Hardcoding the production or staging hostname creates environment drift. Dropping form-action or allowing all HTTPS destinations removes the useful restriction. Enabling AJAX to avoid navigation violates the static-submit lock. Conditional self only for Botpoison incorrectly ties redirect policy to spam protection.

**Evidence, tier and date.** All read 2026-10-15.

- Operator tier: #246 in permitted INTAKE reports Chrome blocking the return redirect. This is supplied incident evidence, not my reproduction.
- Better-than-training, repository: `write-policy.ts:136-142` contributes only action origin. `.claude/skills/_shared/subroutines/forms/formspark.md:78-83` emits success and error URLs from site_url. `csp/compile.ts:48-52` already renders bare `self` correctly and `:59-71` deduplicates contributions. `csp/directive-model.ts:69-84` correctly gives form-action no default-src fallback. No compiler redesign is needed.
- Better-than-training, primary sources: [Formspark redirection](https://documentation.formspark.io/customization/redirection.html) documents both control fields. [CSP3 form-action](https://www.w3.org/TR/CSP/#directive-form-action) checks form-submission requests against the source list, whose [matching algorithm](https://www.w3.org/TR/CSP/#match-request-to-source-list) uses current URL and redirect count. This supports explicit destination allowance, but does not substitute for browser-specific redirect proof.

**Pitfalls and removal.** R4: `self` means the page's current origin, not the configured canonical origin. A preview page whose emitted hidden redirect points to production still has a cross-origin redirect. Prove the actual hidden values and final URLs on both preview and production. If they differ, record a separate redirect-target decision rather than silently allow every host. R5: proof of success only misses `_error`. Use a disposable, explicitly authorized form to prove a valid submission and a controlled rejection, preserving `_append=false` and avoiding real client notifications. R6: adding a permissive second CSP does not override an existing restrictive policy. Test the effective intersection, and let workers-deploy-run own header persistence through review/go-live. Zero declared forms must add no form/Botpoison contributions.

**Questions this fork does not ask.** Q5: should preview forms return to their current preview origin or canonical production? Current generation uses site_url, so the answer cannot be assumed from 'self'. Q6: which disposable Formspark/Botpoison identity, permitted notification destination and cleanup grant will the door use for success/error proof? These are pending proof prerequisites, not authorization to submit to a client form. No API key, submission or deploy was used in these notes.
