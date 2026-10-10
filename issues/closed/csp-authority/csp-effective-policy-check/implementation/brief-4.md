# Sub-brief 4: go-live served-policy check (plan U4, D10)

## 1. Goal

Extend `runGoLive` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` so a confirmed (non-dry-run) cutover verifies the served `Content-Security-Policy` on each liveness route equals the published build identity's `csp.header` in `<project_root>/.build-published.json`, and record the check in go-live evidence. Update `go-live.md` with one line.

## 2. Acceptance criteria

1. After `assertReadyCustomDomain` succeeds and before the `completed_at` config write/evidence, `runGoLive` fetches each `config.worker.liveness_routes` URL on `config.worker.canonical_host` (https) and compares the served `content-security-policy` header (comma-joined multi-policy normalized by whitespace) to `.build-published.json`'s `csp.header`.
2. Mismatch → `halt("GO_LIVE_CSP_MISMATCH", ...)` naming route, expected policy, served policy.
3. Missing `.build-published.json`, malformed JSON, or `csp.header` null/absent → `halt("GO_LIVE_CSP_IDENTITY_MISSING", ...)` naming the file. No silent skip.
4. The check is skipped (evidence records `csp_served_policy: { skipped: true, reason: "dry_run" }` or not-confirmed equivalent) on the dry-run/not-confirmed early return path — same place `liveness_check` gets its skipped reason.
5. `GoLiveEvidence` gains a `csp_served_policy` field recording routes checked + verdict; wire it through `writeGoLiveEvidence` params like `canonicalRedirectStatus`/`livenessCheck` are wired.
6. New tests in `deploy-core.test.ts` (extend existing go-live test structure, do not create a new file): served CSP equal → pass; mismatched served CSP → `GO_LIVE_CSP_MISMATCH`; missing published identity → `GO_LIVE_CSP_IDENTITY_MISSING`; dry_run path skips. Deliberate-break note: state what you saw red before the wiring existed.
7. `go-live.md` gains one line under its procedure: the served CSP of the published build identity is verified at cutover.

## 3. Read-first

- `plan.md` D10 — binding.
- `deploy-core.ts`: `runGoLive` (~line 2938 through its end), the `writeGoLiveEvidence` closure, `GoLiveEvidence`/`GoLiveHandoff` in `scripts/libraries/contracts.ts`, `collectCustomDomainReadiness`/`assertReadyCustomDomain`/`customDomainLivenessFromReadiness`, `halt()` + halt-code conventions, `createWranglerRunner`/dependency-injection pattern (the fetch needs a seam — check how `createGoLiveReadinessDependencies`/`GoLiveDependencies` inject boundaries and put the fetch behind that seam so tests stub it; do NOT fetch real network in tests).
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` — `.build-published.json` shape: `{ site, base, built_root, build_id, built_at, routes, csp: { header, contributions_sha256 } }` written to `project_root/.build-published.json`.
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — existing go-live cases and their dependency stubs; match that structure.
- `integrations/lens/review-csp-contract.ts` `parsePolicyList` — reuse for comma-joined header lists if normalization needs it (whitespace-normalize: split `;`, trim, join `; `).
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` — the one-line doc update.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths:
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (runGoLive + evidence type wiring + the fetch seam in `GoLiveDependencies`)
- `.claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts` (`GoLiveEvidence` field + any dependency type)
- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` (new cases)
- `.claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md` (one line)

Implementation shape (smallest correct): a `readPublishedCspHeader(projectRoot)` helper (fs read + JSON parse + return `csp.header`, missing → null-with-reason), a `verifyServedCsp({ canonicalHost, routes, expectedHeader, fetchFn })` helper returning per-route verdicts, both called from `runGoLive` behind the existing dependencies object. Keep the halt codes `GO_LIVE_CSP_MISMATCH` / `GO_LIVE_CSP_IDENTITY_MISSING` — add them to `halt-codes.ts` if that file enumerates codes (check it).

## 5. Do-not

- Do not touch `runPrep`, `runReviewDeploy`, the review-CSP probe block (:1900-2050), or `emit-deploy-config.md`.
- Do not add a handoff input — `project_root` locates `.build-published.json`.
- Do not eval effective policy per request kind here: go-live compares served-vs-published policy text equality only (the effective-policy check is the audit/stage boundary; per plan D10).
- Do not fetch the network in tests; inject the fetch.
- Do not change join-go-live (`runJoinGoLive`) — the check applies to the standard cutover path only (join path has its own evidence type; state it as a limitation if `GoLiveEvidence` there diverges).
- Exceptions only via a revised brief from A; on conflict return a mismatch with evidence.

## 6. Ordered steps (advisory: ~4 files, under 60 turns)

1. Read `runGoLive`, `GoLiveDependencies`, `contracts.ts` evidence types, `halt-codes.ts`, and the existing go-live tests.
2. Write the new test cases first (they'll fail — that's your before-proof; run and record the failure).
3. Implement helpers + wiring + evidence field + docs line.
4. `bun install` in your worktree; run the deploy test file; then the changed-test command.

## 7. Commands

```
export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts
```

## 8. Done-when, evidence and report

All ACs green, ONE commit with only owned paths. The commit MUST carry this trailer in its final trailer block because it changes an existing test file: `Test-Change: .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts added go-live served-CSP cases; no existing expectation changed`.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
