# Plan: csp-effective-policy-check

Debate off (`debate: "no"`); synthesized directly from brief, design, and live surfaces. Dependency `csp-contribution-compiler` is merged: `directive-model.ts`, `compile.ts`, `write-policy.ts`, `.build-origin.json` csp block, and spine stages 1-6 exist in this worktree.

## Decisions

- D1: One new module `.claude/skills/_shared/libraries/csp/effective-policy.ts` owns the effective-policy rule and is the leaf's check surface. It imports `directive-model.ts` (the shared vocabulary: `CspDirective`, `RequestKind`, `requestKindToDirective`) and reuses the CSP parser contract already proven in `integrations/lens/review-csp-contract.ts` (`parsePolicy`, `parsePolicyList`, `parsePolicyOccurrences`) instead of writing a third parser. The evaluation-side vocabulary (`script-src-elem`, `style-src-elem`, `style-src-attr`, `media-src`) lives in `effective-policy.ts` as a chain table; `CspDirective`/`CSP_DIRECTIVES` stay unchanged because the contribution vocabulary and the evaluatable directive space are different sets (a served policy may name `media-src` even though no producer contributes it).
- D2: Finding shape is `{ route, request_url, request_kind, directive, policy_source: 'header' | 'meta', verdict }` per design, plus `detail` for the review-origin grant case (names the origin and directive, criterion 2).
- D3: Request collection lives in `effective-policy.ts` as `collectRequests(distRoot, baseUrl)` using `node-html-parser` (already a repo dependency, used by deploy-core.ts). Collector surface: `script[src]`, `link[rel=stylesheet|preload|preconnect|icon]`, `img[src|srcset]`, `iframe[src]`, `video/audio/source/track` media, `embed[src]`, `object[data]`, `form[action]`, inline `style` attributes and `<style>` blocks, plus `url()`/`@import` in `dist` CSS files. URLs resolve against `baseUrl` + route; external = different origin (or `//host` protocol-relative to a different host). Scheme-relative data/blob and same-origin URLs produce no external finding (they fall under `'self'`, which the evaluator still honors).
- D4: Fallback chains are CSP3 chains declared in `effective-policy.ts` per evaluation kind (element vs attribute vs base): `script-src-elem -> script-src -> default-src`, `style-src-elem/style-src-attr -> style-src -> default-src`, `media-src -> default-src`, etc. The first directive present in a policy governs; absent directives inherit. This satisfies criterion 3's restrictive-specific-directive case by construction.
- D5: Multi-policy semantics: every occurrence (header policies via `parsePolicyList` for comma-joined lists, plus each meta CSP on the page) is enforced; a request blocked by any occurrence yields a finding naming that occurrence. `frame-ancestors`/`sandbox` inside meta policies are ignored per CSP spec.
- D6: "No review-only grant ships" = the production policy text (header and meta) must not contain the review origins from `review-csp-contract.ts` (`REVIEW_SCRIPT_ORIGIN`, `REVIEW_STYLESHEET_ORIGIN`, `REVIEW_API_ORIGIN`, both `workers.dev` URLs). Violation finding names origin + directive. This is checked on the policy itself, independent of page requests (the raw production policy never contains the Lens grant; the serve-time overlay adds it).
- D7: CLI `scripts/check-effective-policy.ts` under the same csp library, matching `write-policy.ts` conventions. Two modes: `--built` (`--dist-root <dir> --base-url <url>`) and `--served` (`--capture <file.json>`, optionally `--dist-root`/`--requests` for request inventory). Prints findings JSON; exit 1 when any `blocked`/`review_grant` finding, 2 on usage/parse error. Named missing-input errors for a missing/empty/non-published `dist_root` (dist-root Taken rules apply: no fallback to project root).
- D8: Capture format for served mode (committed under `fixtures/csp-spine/recordings/stage-8/`): `{ provenance: { source, date, command, revision_hint }, routes: [{ path, status, headers: Record<string,string>, body_file? }], expected_policy }`. `expected_policy` asserts criterion 6's CSP-equality for Worker-generated responses that have no collectible page requests.
- D9: `security-audit.md`: replace the "Analytics CSP Completeness Check" oracle (current :149-161) with the effective-policy check — codebase mode runs `check-effective-policy.ts --built --dist-root <published build>`; live-site mode evaluates the served response's CSP plus meta policies against collected requests. Input table: `analytics_config_path` dropped (the `csp_hints` oracle it fed no longer exists; the config still feeds the compiler at build time), `dist_root` added. `test-audit-technical-seo/SKILL.md` :66 and `whole-skill-validation.md` :77 updated to match (both still describe `security.csp_hints`, now stale).
- D10: Go-live check: in `runGoLive` (`deploy-core.ts`), after `collectCustomDomainReadiness`/`assertReadyCustomDomain` and before `completed_at` write, fetch each `liveness_routes` URL on the canonical host and compare the served `Content-Security-Policy` header (comma-list normalized) against `csp.header` in the project's `.build-published.json` (published build identity). Mismatch halts `GO_LIVE_CSP_MISMATCH` naming route + expected vs served policy; absent `.build-published.json` or `csp.header: null` halts `GO_LIVE_CSP_IDENTITY_MISSING` — a site that shipped no policy is a named condition, not a skip. Deploy handoff gains no new input: `project_root` already locates `.build-published.json`.
- D11: Spine stages: replace the two `test.todo`s in `csp-spine.test.ts`. Stage 7 runs `check-effective-policy.ts --built` over `fixtures/csp-spine/site/dist` (via existing `ensureBuiltSite()`) and asserts zero findings; a seeded blocked-request case (policy minus the YouTube grant) asserts the check fails naming `frame-src`. Stage 8 replays `recordings/stage-8/capture.json`; committed content is hand-written until the live run lands, shaped on the door proof's three response kinds (`/` 200 `_headers` CSP, `/index.html` 307 `_headers` CSP, a Worker-first route with its own CSP), labelled `hand-written` in `provenance.source`. Red case: a served policy blocking a request the built check allowed fails. `stages.json` updated: stage 7 `mode: "real"`, stage 8 `mode: "recording"` with provenance naming the capture file and its hand-written/live status.
- D12: Live run (`fixtures/csp-spine/scripts/live-worker-proof.ts`, operator-adjacent, not in `hooks:selftest`): build the fixture site (`write-policy.ts` + `bun install --frozen-lockfile` + `bun run build`), assemble a scratch deploy dir = emitted `wrangler.jsonc` shape (`name` renamed to `tamdoma-csp-proof-<date>-<id>`, `assets.directory` = built `dist`) plus a `main` proof worker setting `Content-Security-Policy` from `csp-policy.json` on `run_worker_first: ["/dyn"]`. Deploy with `bunx wrangler@4.148.0 deploy` (wrangler OAuth login from `/home/ivan/.config/.wrangler/config/default.toml`, grant G2). GET `/`, `/index.html`, `/dyn`; assert page responses carry the `_headers` CSP and `/dyn` carries the compiled policy with no review origin; save the raw capture (status line + headers per route, source/date/command) to the leaf folder and `recordings/stage-8/capture.json`. Cleanup: `wrangler delete --name <name> --force`, then absence read-back three ways: `wrangler deployments list --name <name>` not-found, `wrangler deployments list` (account Worker list) lacks the name, public URL 404 on recheck. Evidence recorded to the leaf folder.
- D13: `bun install` in the worktree before running tests (lesson 2026-09-30 / 2026-10-05: absent node_modules poisons tsc and real-import checks).

## Read-first

1. `.claude/skills/_shared/libraries/csp/directive-model.ts` — shared vocabulary (do not widen `CspDirective`; see D1).
2. `.claude/skills/_shared/libraries/csp/compile.ts` + `scripts/write-policy.ts` — policy file shape `CspPolicyFile`, CLI conventions.
3. `integrations/lens/review-csp-contract.ts` — `parsePolicy*`/`parsePolicyOccurrences`, review origin constants, overlay (`reconcilePolicy`).
4. `.claude/hooks/tests/csp-spine.test.ts` — `ensureBuiltSite`, `runWritePolicy`, `scratchDir`, stage table, `test.todo` slots for 7-8.
5. `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` :149-161 — oracle being replaced; `test-audit-technical-seo/SKILL.md` :66, `subroutines/phases/whole-skill-validation.md` :77 — stale `csp_hints` claims.
6. `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` — `runGoLive` (~:2938, `collectCustomDomainReadiness`/`assertReadyCustomDomain` exit point, `loadBuiltHeaders` :1233), `runPrep` `dist_root` shipping (:1843), probe/review-CSP patterns (:1900-2050).
7. `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — `.build-published.json` shape: `{ site, base, built_root, build_id, routes, csp: { header, contributions_sha256 } }`.
8. `.claude/hooks/tests/fixtures/csp-spine/` — `stages.json`, `recordings/README.md` conventions, `site/` fixture, `scripts/capture.ts` pattern.
9. `learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — plan/proof artifacts belong in the registered checkout's issues tree, not the worktree.
10. `readiness.yaml` grants — G2 bound: one Worker, `tamdoma-csp-proof-*` names, workers.dev only, deleted in the same run, never custom domains/zones/routes.

## Needed interfaces

- `effectivePolicy(policies: ReviewCspPolicyOccurrence[], requestKind: EvaluationKind): { governingDirective: string | null; allowedSources: string[] }` — per design signature (`policies[], requestKind -> allowed sources`).
- `checkRequest(policies, request: { url, kind }) -> Finding | null` — chains + URL source matching (`'self'`/`'none'`/wildcard/scheme/`unsafe-inline` semantics; `'unsafe-inline'` only for script/style element+attr kinds, never URL grants).
- `collectRequests(distRoot, baseUrl) -> { route, requests[], metaPolicies[] }[]` and `readHeaderPolicies(distRoot) -> per-route header policy occurrences` (simple `_headers` glob matching: `/*` and exact paths).
- `checkEffectivePolicy(targets) -> Finding[]` — the audit/spine entry surface.
- CLI: `check-effective-policy.ts --built --dist-root <dir> --base-url <url>` | `--served --capture <capture.json>`.

## Work units (waves)

Wave 1 — up to 3, disjoint:

- U1 `csp/effective-policy.ts` + `scripts/check-effective-policy.ts` (owns `.claude/skills/_shared/libraries/csp/effective-policy.ts`, `.claude/skills/_shared/libraries/csp/scripts/check-effective-policy.ts`; new test file `.claude/hooks/tests/csp-effective-policy.test.ts`). Covers criteria 1-3 mechanics at CLI boundary: fixture `dist` pass, Lens-origin production header fail naming origin+directive, restrictive specific directive fail, multi-policy (header+meta / two headers) blocked-by-either fail, review-origin grant fail. No shared resources; no dependencies.
- U2 `csp-spine.test.ts` stages 7-8 + `stages.json` + `recordings/stage-8/capture.json` (hand-written). Owns those paths. Depends on U1's CLI (prerequisite lands first → Wave 2).
- U3 security-audit doc + SKILL.md + whole-skill-validation.md doc claims (owns `security-audit.md`, `test-audit-technical-seo/SKILL.md`, `whole-skill-validation.md`). Depends on U1's CLI contract → Wave 2.
- U4 go-live served-policy check in `deploy-core.ts` + `runGoLive` wiring + `go-live.md` note + deploy-core tests (owns `deploy-core.ts` region + `.claude/skills/dev-cf-workers-deploy/test/` additions). Depends on U1 (shared evaluator/parse reuse) → Wave 2.
- U5 live-run script + proof artifacts + stage-8 recapture (owns `fixtures/csp-spine/scripts/live-worker-proof.ts`, leaf `implementation/` proof dir, `recordings/stage-8/capture.json` recapture). Depends on U1 + U2 (capture format + CLI) → Wave 3.

So: Wave 1 = U1; Wave 2 = U2, U3, U4 (disjoint paths, no shared test resource); Wave 3 = U5.

## Doc checklist

- `.claude/skills/test-audit-technical-seo/subroutines/validation/security-audit.md` — oracle replaced (D9).
- `.claude/skills/test-audit-technical-seo/SKILL.md` :66 — `analytics_config_path` description updated.
- `.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-validation.md` :77 — stale `csp_hints` claim corrected.
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` — one line: served CSP of the published build identity is verified at cutover.
- `.claude/hooks/tests/fixtures/csp-spine/stages.json` + `recordings/README.md` — stage 7/8 modes + provenance.
- `.claude/hooks/tests/csp-spine.test.ts` header comment — stages 7-8 description updated.
- No other agent docs affected.

## Verification mapping (done-criterion → proof)

| # | Proof | Command | Catches | Size | Rerun trigger |
|---|-------|---------|---------|------|---------------|
| 1 | stage 7 green on fixture `dist` | `bun test ./.claude/hooks/tests/csp-spine.test.ts` | collector misses a real request / evaluator over-blocks | minutes (fixture build) | any change under `libraries/csp/` or fixture site |
| 2 | unit test: production header containing a Lens origin fails naming origin+directive | `bun test ./.claude/hooks/tests/csp-effective-policy.test.ts` | review-grant scan absent or finding lacks origin/directive | seconds | D6 code change |
| 3 | unit tests: restrictive specific directive overrides allowing fallback; two-policy block | same file | fallback-chain order wrong; multi-policy union instead of intersection | seconds | D4/D5 change |
| 4 | unit test: `reconcilePolicy` admits Lens requirements while raw policy fails D6 | same file (imports contract) | overlay regression / production policy polluted | seconds | contract or D6 change |
| 5 | docs diff + `contracts:verify` | `bun run contracts:verify` + grep `csp_hints` in the three docs | stale oracle instructions left live | seconds | doc edits |
| 6 | live-run evidence under leaf `implementation/` + stage-8 capture | `bun .claude/hooks/tests/fixtures/csp-spine/scripts/live-worker-proof.ts` then `bun test ./.claude/hooks/tests/csp-spine.test.ts` | emitted config serves wrong/absent CSP on page or Worker responses | minutes + live network | deploy-emitter or worker header-path change; re-run before leaf close |
| 7 | capture files carry source/date/command + status+headers per route | inspection + stage-8 test asserting `provenance` fields | capture without replayable provenance | seconds | capture format change |
| 8 | live-run log shows delete + three absence reads | evidence file from U5 | cleanup skipped or unverified | part of live run | live rerun |
| 9 | spine stages 7-8 execute in selftest | `bun run hooks:selftest` | `test.todo` left behind, stage not wired | minutes | CI standard |

Blocking checks for merge: `bun run hooks:parity`, `bun run contracts:verify` (checks.test), `bun run hooks:selftest` (spine included). The live Worker run is not a merge requirement per design; its capture lands in stage 8 when run.

## Risks / notes for review

- R1 (open limitation): request collection is static HTML+CSS analysis; runtime JS `fetch` calls are not collectable. Fetch-kind grants (analytics connect-src, botpoison) are asserted as policy-surface coverage instead — a real limitation preserved, matching the brief's "requests the pages make".
- R2: `_headers` route matching is simplified (`/*` + exact paths); the fixture uses `/*` only. Placeholder/splatter patterns are out of scope.
- R3: brief-vs-design wording — brief says the check "confirms the policy allows every external request" and "no review-only grant ships"; design adds the published-identity reading for audit/go-live. Design wins where they differ (documented per skill rule).
- R4: `security-audit.md`'s live-site mode has no `dist_root`; served-mode evaluation still applies the D6 review-grant rule to the served policy, which is the intended "served policy of the published identity" reading for live URLs.
- Credential check: readiness declares the wrangler OAuth file at `/home/ivan/.config/.wrangler/config/default.toml` (exists; `wrangler whoami` authenticated and listed the account set including the grant account). `akrogon status` shows no `Missing:` lines. No env values were read or printed. No blockers.

## Implementation notes (check.fix round 1, 2026-10-08)

- F1 repair refines D7's CLI contract (no locked decision changed; the binding
  dist-root Taken already requires named empty/unpublished errors):
  `check-effective-policy.ts` takes `--project-root <dir>`, required if and
  only if `--dist-root` is supplied (both `--built` and `--served` modes).
  The dist root is validated with dist-dir.js `assertDistRoot(projectRoot,
  distRoot)`; `DIST_ROOT_NOT_FOUND` / `NOT_DIRECTORY` / `EMPTY` /
  `FOREIGN_BUILD` surface as named exit-2 errors. Callers updated: spine
  stage 7 passes `--project-root SITE`, security-audit.md quotes the new
  invocation, CLI tests gain project/identity fixtures. The project root is
  never guessed from the dist location (custom/outside-project roots).
- F4 repair restores live-worker-proof.ts absence read (b) as the authenticated
  account Worker list enumeration required by criterion 8 and grant G2's
  `absence_check`; the re-delete substitute is removed. Criterion 8's outcome
  is unchanged.
