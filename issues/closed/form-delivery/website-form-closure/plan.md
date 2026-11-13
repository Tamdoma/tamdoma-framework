# Plan: website-form-closure (slot A, plan.synthesis)

Sources: `brief.md` (7 done-criteria), `design.md` (binding decisions). No brief/design conflict found. No credentials named by the design; `akrogon status` shows no `Missing:` lines, no grants, no env names. No paid or live launch in this leaf: proofs are local bun tests plus the committed SDK recording; no operator blocker.

## Read-first paths

- `.claude/skills/_shared/libraries/csp/effective-policy.ts` — `readHeaderPolicies`, `pageFiles`, `ReviewCspPolicyOccurrence`, `headerPatternMatches`.
- `.claude/skills/_shared/libraries/browser-owner/index.mjs` — `launchTestBrowser`, `mintBrowserRuntime`, `removeBrowserRuntime`.
- `.claude/skills/_shared/libraries/static-http.mjs` — `resolveStaticFile` (reuse for file lookup only; `serveStatic` untouched per design).
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runBringUp` (~line 3185), `runReviewDeploy` (~line 2659), `runGoLive` (~line 3814), `assetsDirectoryFor`, `BringUpDependencies` (~line 2775), `ReviewDeployDependencies` (~line 1580), `GoLiveDependencies` (~line 1561), `resolveDeployPathField` (absolute config path).
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — fixture machinery (`fixturePaths`, `writeDistPages`, `fixtureRegistry`, `prepareConfirmedGoLiveConfig`, `prepareLiveGoLiveFixture`, `fixtureFetch`).
- `.claude/skills/dev-build-astro/subroutines/phases/setup.md` — "Pre-build CSP policy" compile contract (referenced, not copied).
- `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` — `csp-freshness` pre-check reads the same flags.
- `.claude/skills/dev-build-astro/SKILL.md` — `build-verify` route; `.claude/skills/dev-build-astro/kit/ownership-record.md`.
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`, `.claude/workspaces/global/blueprints/_template.md`, `.claude/extensions/redirect-continuity/extension.yaml`.
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`.
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts` + `.claude/workflow/scripts/contracts-verify.ts` — every phase must be classified in Phase Contracts; route keys validated.
- `docs/reference-index.md`, `learnings/LESSONS.md` (read; no matching active lesson for this mechanism).

## Decisions

D1. New shared library `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts`: `export async function verifyFormDelivery(distRoot: string): Promise<FormDeliveryReport>` plus CLI `bun <file> <dist_root>` (exit 0 pass, 1 findings, 2 usage). Report shape: `{ dist_root, policy_status: "headers" | "no_headers", pages: string[], findings: FormFinding[], violations: CspViolation[], aborted_requests: string[], skipped_forms: SkippedForm[], limits: string }`. `FormFinding = { page, form_index, form_action, reason, detail, violations }`. Reasons: `form_action_blocked`, `no_post`, `multiple_posts`, `wrong_action`, `missing_botpoison_field`, `unfillable`, `submit_timeout`, `navigation_timeout`, `helper_error`. Distinct per criterion 2.

D2. Serving: the library runs its own `node:http` server (not `serveStatic`, unchanged). File lookup reuses `resolveStaticFile`. CSP attached per route: `readHeaderPolicies(distRoot)` returns `Map<route, ReviewCspPolicyOccurrence[]>`; the server sends each `occurrence.policy.text` as a separate `Content-Security-Policy` response line (repeated header = intersected policies, matching `checkPoliciesForRequests` any-occurrence semantics). Route for a request is the pathname. No `_headers` -> no header sent; report `policy_status: "no_headers"`. MIME via existing `LENS_MOCKUP_CONTENT_TYPES` map pattern (same import static-http uses) or minimal type map; prefer importing `MIME` from `integrations/lens/mockup-types.ts` for parity.

D3. Browser: `launchTestBrowser(chromium, { headless: true, env })` with `mintBrowserRuntime("form-delivery-")` as TMPDIR; `removeBrowserRuntime` and `browser.close()` in `finally`. Violation collection: `context.exposeBinding("__fdViolation", ...)` + `addInitScript` installing a `securitypolicyviolation` listener before first navigation, pushing `{ violatedDirective, blockedURI }` serialized. Playwright trace on (`context.tracing.start`), no video.

D4. Request interception: one `context.route("**/*")`. Same-origin (server origin) -> continue. `https://unpkg.com/@botpoison/browser*` -> fulfill with committed recording `botpoison-browser-1.2.0.js`. `https://api.botpoison.com/challenge` -> fulfill 200 JSON built to the SDK validator: `{ payload: { nonce: <string>, modulus: <base64 string>, squarings: 5 } }` (no `algo`). `https://api.botpoison.com/session` -> fulfill 200. `https://submit-form.com` POST (and any request to a host equal to a discovered form action's host? — no: only submit-form.com per design) -> fulfill 200 empty and record. Every other external request -> `route.abort()` and append the URL to `aborted_requests`. Recorded POSTs (succeeded or aborted) are captured via `page.on("request")` for the verdict: a POST that never reached fulfillment because CSP blocked it never appears (K1), which is exactly the signal.

D5. Form scope + verdict: in-scope = `<form>` whose resolved `action` is absolute `https:` and `method` POST (or absent default? — design says method POST; absent method is GET, so out of scope as GET). Out of scope named in `skipped_forms` with reason `get_method` or `file_input`. Fill by `input type`/`required`: text/email/tel/url/search -> stable test values, `name` field -> "Test Lead", email -> `lead@example.test`, tel -> digits, textarea -> text, checkbox/radio required -> check first, select -> first non-empty option; hidden fields untouched. Submit via `form.requestSubmit()` inside `page.evaluate` (dispatches `submit` event, so the Botpoison SDK listener runs). Verdict per form: exactly one observed POST whose URL equals the form action (compared as normalized URL strings); zero -> `no_post` (with CSP violations on the page attached as cause, giving the #587 `form_action_blocked`/`connect-src` naming); >1 -> `multiple_posts`; POST to different URL -> `wrong_action`; `data-botpoison-public-key` form whose POST body lacks `_botpoison` -> `missing_botpoison_field` (SDK blocked -> native submit has no field, per consultant C). Fill/submit evaluate failure -> `unfillable`. `page.goto` timeout -> `navigation_timeout`; wait-for-submit timeout -> `submit_timeout`. Violations on a passing form's page or a formless page are reported only.

D6. Timeouts: navigation 30 000 ms; submit completion 15 000 ms (local serve; consultant run showed the real SDK cycle well inside it). POST matching wait: poll observed requests until deadline; when exactly one POST seen and page settled, allow a short quiet window (~1 s) so a second POST is caught.

D7. Deploy attachment in `deploy-core.ts`:
- `type VerifyFormDelivery = (distRoot: string) => Promise<FormDeliveryReport>` imported as type; default real implementation lazy-imports the library (`await import("../../_shared/libraries/form-delivery/verify-form-delivery")`) so dry runs and non-website calls never pay the browser import.
- Seam: `verifyFormDelivery?: VerifyFormDelivery` on `BringUpDependencies`, `ReviewDeployDependencies`, `GoLiveDependencies`.
- Scope guard helper `workspaceIsWebsite(projectConfigPath)`: `/(?:^|[/\\])\.spec[/\\]workspaces[/\\]website[/\\]infrastructure[/\\]deploy\.yaml$/` on the resolved absolute path.
- `runBringUp`: after `runEmdashBringUp` return, before `assertWranglerVersion`: `if (!dryRun && workspaceIsWebsite(handoff.inputs.project_config_path)) await runFormDeliveryGate(distRoot, "phases/bring-up", deps.verifyFormDelivery)` — `runtime` is `static` here by construction (emdash returned); keep the explicit runtime check for clarity? Traced: emdash returns above, so `runtime === "static"` is guaranteed; the workspace + dry guards are the live conditions. Design locks "skipped on runtime emdash" for go-live; bring-up's emdash branch returns before this point either way.
- `runReviewDeploy`: after `readProjectConfig`, `const dryRun` moved/fixed before `resolveTransportRemote`; guard `!dryRun && workspaceIsWebsite(...) && runtime static` — review-deploy has no join branch so the guard is its only scope.
- `runGoLive`: after the `!confirmed || dryRun` evidence return, before `assertUploadKitWorkingBytes`/`turnReviewModeOff`: `if (workspaceIsWebsite(...) && (config.worker.runtime ?? "static") === "static")`.
- Gate function: computes `distRoot = path.join(project_root, assetsDirectoryFor(config.worker))`; missing or empty dir (no entries) -> `halt("FORM_DELIVERY_DIST_MISSING", "...run the canonical build", phase)`; report with `findings.length > 0` -> `halt("FORM_DELIVERY_FAILED", summary, phase, { findings })`.
- Halt codes `FORM_DELIVERY_FAILED`, `FORM_DELIVERY_DIST_MISSING` added to `scripts/libraries/halt-codes.ts`, `data/deploy-error.schema.json` enum, `kit/quickref.md`, `SKILL.md` prose, `subroutines/phases/{bring-up,review-deploy,go-live}.md`.

D8. `phases/build-verify` guarded compile: insert a "Pre-build CSP policy" step immediately before Step 1 (`npm run build`), referencing the `phases/setup.md` contract. Gate: `csp-policy.json` exists at `<project_path>` AND handoff carries `forms_path`. Flags: `--forms <forms_path>` when file exists; `--analytics <analytics_config_path>` when file exists; `--font-delivery <font_delivery_path>` when file exists; never `--embed`. Before compile snapshot `csp-policy.json`, `public/_headers`, `src/emdash/csp-policy.json` when present; after compile parse new CSP header; when a directive's source set drops a previously granted source, restore the three files, report dropped `directive source` pairs, continue build. Frontmatter gains optional `forms_path`, `font_delivery_path`. No narrowing stop is locked: effective-permission comparison (directive/source), not producers.

D9. Blueprints + extension: `local-business-website`, `national-brand-website`, `ecommerce-website`, `global/_template` each add `development-build-verify` (`skill: dev-build-astro`, `checkpoint: false`, `scope: build-verify`, `route: build-verify`) immediately after `development-forms-declaration`, before `development-render-verify`, `inputs:` carrying `forms_path: /.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, `analytics_config_path: /.spec/workspaces/[workspace]/deliverables/architecture/analytics-config/[project]/analytics-config.yaml`, `font_delivery_path: /.spec/workspaces/[workspace]/deliverables/design/components/[project]/_font-delivery.json`. Phase Index and Phase Contracts tables updated (new phase classified; existing forms-declaration -> render-verify row repointed or split so every phase stays classified exactly once). `redirect-continuity/extension.yaml` `redirect-rebuild` gains the same three `inputs` keys. `kit/ownership-record.md` `phases/build-verify` row gains `development-build-verify` in fresh/resumed/offer columns.

D10. `remediation-coverage.md` INTEGRITY CHECK gains: after `npm run build`, on a static runtime (`worker.runtime` absent or `static` in deploy.yaml) run `bun .claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts <dist>`; findings FAIL the verification. EmDash branch unchanged.

D11. Botpoison SDK recording: `curl -sSL https://unpkg.com/@botpoison/browser@1.2.0/dist/index.js` committed as `botpoison-browser-1.2.0.js` beside the library with a header comment naming source URL and capture date (design: committed recording, re-captured, never hand-patched). The framework stub is NOT used (K5: it never touches api.botpoison.com, so connect-src is unexercised).

D12. Test script `test:form-delivery`: `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` added to `package.json` and to `framework:verify:core` beside `test:cf-workers-deploy`.

## Condition trace (done-criterion conditions x decisions)

- C1 "fails naming page, form, directive, blocked URL" (D4/D5): case = connect-src-omitted fixture; red shown by CLI absence (exit 2) then green after. Violation attachment condition "violations attach to failing form's page" (D3/D5): case = C1 report assertion. `with grant -> exit 0 after exactly one POST carrying _botpoison` (D4/D5): second half of C1 test; red = same missing CLI. Violation "count over holds" avoided: the two halves are distinct dists.
- C2 each reason (D5): one fixture per case; red shown as CLI absence for the aggregate test (the test fails before asserting individual reasons; recorded as the intended red). Risk noted: this shows CLI missing, not per-case detection. Mitigation: per-case assertions are independent `test()` blocks so each maps to a reason; after implementation each case is also mutated once locally during development review? — per lifecycle only the planning red is required; record per-case red via temporary edit of the verdict map for one representative case? Decision: the aggregate CLI-absence red is recorded per case; an additional temporary break of `multiple_posts` counting (ignore second POST) is shown red for that case at planning and reverted — proves the test observes the real boundary, not the CLI shell. Same for `wrong_action` (accept any POST URL) and `missing_botpoison_field` (skip field check) where cheap; others rely on CLI-absence red.
- C3 isolation (D4): case asserts `aborted_requests` contains the external URL and no `requestfailed` outside interception. Temporary break: fulfill all external requests instead of aborting -> aborted list empty -> red.
- C4 halt-before-mutation (D7): each route case asserts halt code and dependency-call order. Temporary break: move the gate after `resolveTransportRemote` (review) / after `turnReviewModeOff` (go-live) / after `assertWranglerVersion` (bring-up) -> the order assertion fails. `FORM_DELIVERY_DIST_MISSING` case is red without the gate at all.
- C5 skips (D7): dry-run, unconfirmed, emdash-runtime, non-website-config cases assert the seam is not called. Temporary break: remove `!dryRun`/confirm/workspace guards -> seam called -> red. Join paths: `runJoinBringUp`/`runJoinGoLive` return before the gate (traced at deploy-core.ts ~3177/~3829); review-deploy has no join branch (traced); recorded reason.
- C6 compile conditions (D8/D9): text-level (design: no model-run proof). Conditions — compile only when `csp-policy.json` exists and `forms_path` carried; flags only when files exist; restore-and-continue on narrowing; no `--embed` — are reviewed against the written text in this leaf's diff review, and `contracts:verify`/`skills:scan` prove blueprint shape. Recorded reason: agent-doc behavior not model-verifiable per design ("their limit is that no model run proves an agent follows the prose").
- C7 same: text-level.
- "no request leaves the machine" (D3/D4): `page.route("**/*")` is total for the context; playwright never bypasses its route API, so any external request either fulfills (the three named) or aborts; `aborted_requests` is the proof surface. SDK recording served locally, never fetched.
- "in-page state read afterwards is lost" (D3): violations recorded through the binding at event time, not read post-navigation.

## Units and waves

U1 — the check. Owns:
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.ts` (new)
- `.claude/skills/_shared/libraries/form-delivery/verify-form-delivery.test.ts` (new)
- `.claude/skills/_shared/libraries/form-delivery/botpoison-browser-1.2.0.js` (new, committed recording)
- `package.json` (`test:form-delivery` + `framework:verify:core` line)
Prereqs: none. Shared resource: none (its own server + browser).

U2 — deploy attachment + seam tests. Owns:
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts`
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts`
- `.claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json`
- `.claude/skills/dev-cf-workers-deploy/kit/quickref.md`
- `.claude/skills/dev-cf-workers-deploy/SKILL.md`
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/{bring-up,review-deploy,go-live}.md`
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts`
Prereqs: U1 (real-library route cases + type). Shared resource: `deploy-core.test.ts` sole owner.

U3 — producer + docs. Owns:
- `.claude/skills/dev-build-astro/subroutines/phases/build-verify.md`
- `.claude/skills/dev-build-astro/kit/ownership-record.md`
- `.claude/extensions/redirect-continuity/extension.yaml`
- `.claude/workspaces/website/blueprints/{local-business-website,national-brand-website,ecommerce-website}.md`
- `.claude/workspaces/global/blueprints/_template.md`
- `.claude/skills/test-verify/subroutines/verify/remediation-coverage.md`
Prereqs: none (text-level; the CLI path it names exists after U1 but the criterion does not execute it). Disjoint paths from U1/U2.

Waves: W1 = {U1, U3} (disjoint paths, no shared test resource, no interdependency) — two units max per wave rule satisfied. W2 = {U2} (needs U1's library for the real-run case and the exported type/report).

Consumers to verify (no edit): `dev-cf-workers-setup/scripts/setup-core.ts` smoke bring-up (enters the check on website + non-dry — correct by the path guard; confirm in diff review), `dev-build-emdash` `launch-core.ts`/`end-offer.ts` (join/emdash returns skip; traced), `run-formspark-build-wiring-proof.ts` (dispatches phases by name, asserts nothing after forms-declaration; new phase does not change its path), `post-build-gate` `csp-freshness` (reads same flag set).

Docs affected (one line each): build-verify.md, ownership-record.md, three website blueprints, global _template.md, extension.yaml, remediation-coverage.md, deploy SKILL.md, quickref.md, three deploy phases subroutines. Agents: none (no agent .md changes). README/AREA.md: none (new library sits under _shared/libraries, indexed implicitly by docs/reference-index "Skills" line).

## Done-criteria proofs

| C | Proof (real boundary, before/after, failure caught) | Command | Size | Rerun trigger |
|---|---|---|---|---|
| 1 | Test builds the #587 fixture dist (real `_headers`, real SDK recording, real Chromium, real form submit); before: blocked connect-src -> exit 1 naming `/` page, form, `connect-src`, `https://api.botpoison.com/challenge`; after: granted dist -> exit 0, observed exactly one POST to the action carrying `_botpoison`. Catches: CSP blocking the SDK's challenge (the shipped-#587 failure). | `akrogon run-check --name c1-form-delivery -- bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` | minutes | Rerun on any change to the library, SDK recording, or csp header serving; model-facing inputs: none; recording: committed `botpoison-browser-1.2.0.js`; consumers replaying: deploy-core seam cases. |
| 2 | Same file: per-reason fixture cases (`form-action 'self'` block; handler fetch-only zero-POST; submit plus fetch POST two-POST; POST to other URL; script-src-blocked SDK -> POST without `_botpoison`; non-fillable form; navigation timeout via unroutable route fixture; submit timeout via hanging fulfill? — submit timeout case uses a form whose action host is held by a never-resolving intercepted route) plus out-of-scope (GET, file input), violation-not-fatal, and no-_headers cases. Each asserts exit 1 and its reason, or exit 0 for the non-fatal/no-headers cases. Catches: silent deliverability regressions each named in the brief. | same `bun test` command (single suite) | minutes | Same as C1. |
| 3 | Same file: a page with `<img src="https://www.googletagmanager.com/x.png">` (or fetch to another host) asserts that URL in `aborted_requests` and that `api.botpoison.com`, `unpkg.com` SDK and `submit-form.com` requests were fulfilled locally (POST body observed). Catches: accidental live fetch (would hang/fail offline and pollute findings). | same command | minutes | Same. |
| 4 | `deploy-core.test.ts`: three route cases inject `verifyFormDelivery` fake returning findings (one) or observe `FORM_DELIVERY_DIST_MISSING` on absent/empty dist; assert halt code, phase, findings in details, and that `resolveTransportRemote`/`commitExactFiles`/`createCfRestClient`/`turnReviewModeOff`-equivalent deps were never called (order assertion via recorded dep calls). One case per route runs the real `verifyFormDelivery` over a tiny fixture dist (single form to `https://submit-form.com/f`, permissive `_headers`) through the seam. Catches: gate running after a mutation (the #587-class escape), missing-dist deploy proceeding. | `akrogon run-check --name c4-deploy-seam -- bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form-delivery"` | minutes | Rerun on deploy-core edits touching the three routes or the seam; model-facing inputs: none; recording: real library over fixture dist; consumer replay: runBringUp/runReviewDeploy/runGoLive fakes. |
| 5 | Same file: dry-run bring-up/review-deploy/go-live, unconfirmed go-live, emdash-runtime, non-website `project_config_path` (`.spec/workspaces/landing-pages/...`) cases assert the seam was never invoked; join bring-up/go-live covered by traced early returns plus existing join tests remaining green. Catches: scope creep into dry/unconfirmed/join/emdash/landing-pages runs. | same `bun test ... -t "form-delivery"` command | minutes | Same as C4. |
| 6 | Text-level criterion (design): proof = the written subroutine/blueprint/extension text reviewed in diff; `contracts:verify` + `skills:scan` + `sections:scan` prove the new phase/route/handoff table shape parses and every phase stays classified. Catches: malformed blueprint YAML, unclassified phase, unknown route key. | `akrogon run-check --name c6-contracts -- bun run contracts:verify` plus `akrogon run-check --name c6-skills-scan -- bun run skills:scan` | seconds/minutes | Rerun on blueprint/subroutine edits; model-facing inputs: none. |
| 7 | Text-level criterion: proof = the written `remediation-coverage.md` text reviewed in diff (run statement present, static-runtime guard, FAIL on findings, EmDash branch untouched). No executable check observes agent prose; recorded limitation per design. | diff review only; no command observes it | seconds | Any edit to that file. |

Existing coverage checked: `test:sb-forms-declaration`/`test:cf-workers-deploy` suites do not exercise CSP-under-submit or the deploy gate; `check-effective-policy.ts` is static analysis (no browser). Nothing existing proves criteria 1-5; 6-7 have no existing model-verifiable proof (limitation per design). `test:cf-workers-deploy` remains the repo runner for the seam cases and must stay green (existing calls inject the passing fake so unchanged paths keep passing).

Restart boundaries (slow-run): this is not a slow-run leaf; the longest proof is ~2-4 minutes of headless runs.

## Interfaces needed

- `verifyFormDelivery(distRoot: string): Promise<FormDeliveryReport>` — new export (D1).
- `launchTestBrowser`, `mintBrowserRuntime`, `removeBrowserRuntime` — exist.
- `readHeaderPolicies(distRoot): Map<route, ReviewCspPolicyOccurrence[]>` — exists.
- `resolveStaticFile(root, pathname)` — exists.
- `assetsDirectoryFor(worker)` — exists (deploy-core private).
- `LENS_MOCKUP_CONTENT_TYPES` — exists (`integrations/lens/mockup-types.ts` as `MIME` in static-http).
- `VerifyFormDelivery` seam keys on the three `*Dependencies` types — new.

## Open-for-plan answers (from design)

Q (design "Open for the plan"): how does the local server attach each route's header? -> D2: own server, `readHeaderPolicies` map lookup by request pathname, one `Content-Security-Policy` line per occurrence.
Q: timeout values -> D6: navigation 30 s, submit 15 s.

## Plan-pass check log

- `akrogon status website-form-closure` — no `Missing:` env lines; grants[] empty; proofs recorded above (K-proofs, consultant runs).
- No credential blockers; no grant-requiring operation in this leaf's proofs.

## Recorded reds (planning)

- `check setup-bun-install: 0` — worktree deps install, kept log `implementation/check-setup-bun-install-1794519844226-1776029.log`.
- `check c1-library-red: 1` — `bun test --isolate --timeout=120000 ./.claude/skills/_shared/libraries/form-delivery/` — all 14 tests fail with the CLI absent (exit 1, no report). Log `implementation/check-c1-library-red-1794519940645-1822419.log`. Intended red for criteria 1, 2 and 3 (each case maps to one `test()`; red = missing product behavior).
- `check c4-deploy-seam-red2: 1` — `bun test --isolate --timeout=60000 ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts -t "form delivery"` — the three halt cases (FORM_DELIVERY_FAILED and FORM_DELIVERY_DIST_MISSING per route) and the three real-check-through-seam cases fail because no seam exists; the skip cases pass trivially (key ignored). Log `implementation/check-c4-deploy-seam-red2-1794519987026-1827453.log`. Intended red for criterion 4 (halt before mutation) and the real-run clause.
- `check c5-skip-violation-red: 1` — temporary edit (since discarded): one unguarded `verifyFormDelivery` call inserted after `readProjectConfig` in each of `runBringUp`, `runReviewDeploy` and `runGoLive` (before the dry/confirm guards). All 16 filtered tests fail, including every skip case (`bring_up`/`review_deploy`/`go_live` dry, `go_live` unconfirmed, emdash runtime, landing-pages config path) — the violation is observed by each skip case. Edit reverted; `git diff deploy-core.ts` empty. Log `implementation/check-c5-skip-violation-red-1794520018833-1834031.log`. Temporary-edit red for criterion 5 conditions (no run on dry/unconfirmed/emdash/non-website).
- Traced-not-breakable: join bring-up/go-live return before the gate site in both functions (deploy-core.ts `runJoinBringUp`/`runJoinGoLive` returns at ~lines 3177-3180 and ~3829-3832); review-deploy has no join branch — no temporary edit needed for join skips. Existing join tests (`JOIN_HEAD_MOVED`, join dry/evidence cases) cover those returns staying put.

## Implementation notes (2026-11-12)

- IN1 (refines D7, test side): existing `deploy-core.test.ts` calls get the passing fake through one top-level `mock.module("../../_shared/libraries/form-delivery/verify-form-delivery", ...)` returning a passing report, so dry/unconfirmed/non-website paths stay byte-identical and non-dry website calls inject through the seam's default. New seam tests inject explicit fakes (and the real CLI via the saved `realSpawn`) so the injection plumbing itself is exercised. Functionally identical to editing every call; a much smaller diff.
- IN2 (refines D7): the `runBringUp` gate sits after the emdash return and before `assertWranglerVersion`; `runtime` is `"static"` by construction there, so the workspace + `!dryRun` guards are the only live conditions and no explicit runtime check is duplicated (trust-upstream rule). `runReviewDeploy` computes `dryRun` before `resolveTransportRemote` and gates `!dryRun && workspaceIsWebsite(...)`; `runGoLive` gates `workspaceIsWebsite(...) && runtime === "static"` after the `!confirmed || dryRun` return.
- IN3 (refines D4): interception matches on `url.hostname` — `unpkg.com` + path starts `/ @botpoison/browser` fulfills the recording; `api.botpoison.com` `/challenge` → validator-built JSON, `/session` → 200, anything else → abort; `submit-form.com` POST → fulfill 200 and record (other methods abort); every other external → abort + `aborted_requests`.
- IN4 (refines D2): content types reuse `LENS_MOCKUP_CONTENT_TYPES` from `integrations/lens/mockup-types.ts` like `static-http.mjs`.
