# U4 report: go-live served-policy check (plan D10)

Commit: 4cccb770d — csp: verify served policy against published build identity at go-live (U4) (carries the required Test-Change trailer). Detached-HEAD worktree, base 0b980618.

## What changed

After assertReadyCustomDomain and before the completed_at config write, runGoLive reads <project_root>/.build-published.json, requires csp.header, fetches each config.worker.liveness_routes (default ["/"]) URL on https://<canonical_host>, normalizes served and expected policy text via parsePolicyList from integrations/lens/review-csp-contract.ts (directives serialized as name + sources joined "; ", policies joined ", "), and halts on the first non-matching route.

- Mismatch or unusable served header (non-200, absent, unparseable, transport failure) → GO_LIVE_CSP_MISMATCH with route, url, status_code, expected_policy, served_policy context.
- Missing file, malformed JSON, or absent/null/empty csp.header → GO_LIVE_CSP_IDENTITY_MISSING naming identity_path. No silent skip; identity is read before any route fetch.
- Dry-run / unconfirmed early return records csp_served_policy: { skipped: true, reason: "dry_run" | "cutover_not_confirmed" }, same position as liveness_check and custom_domain_readiness skips.
- Fetch is injected via the new optional GoLiveDependencies.fetchServedCsp seam (default globalThis.fetch), matching the probeReviewWidget optional-dependency pattern; no network in tests.

## Changed files and reasons

- .claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts — PUBLISHED_BUILD_IDENTITY_FILE const, normalizeServedCspText, readPublishedCspHeader, verifyServedCsp helpers; fetchServedCsp seam on GoLiveDependencies; wiring + evidence param in runGoLive; parsePolicyList/ReviewCspPolicy import.
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/contracts.ts — new CspServedPolicyCheck union; csp_served_policy required field on GoLiveEvidence.
- .claude/skills/dev-cf-workers-deploy/scripts/libraries/halt-codes.ts — appended GO_LIVE_CSP_MISMATCH, GO_LIVE_CSP_IDENTITY_MISSING.
- .claude/skills/dev-cf-workers-deploy/data/deploy-error.schema.json — same codes appended to error_code enum (write-time DeployError validation requires it).
- .claude/skills/dev-cf-workers-deploy/data/deploy-log.schema.json — csp_served_policy added as required field + cspServedPolicy $def on the create go_live branch only (join go_live branch untouched); required because writeJsonAtomic validates with additionalProperties: false.
- .claude/skills/dev-cf-workers-deploy/kit/quickref.md — appended the two codes; the existing parity test asserts every HALT_CODES entry appears there.
- .claude/skills/dev-cf-workers-deploy/subroutines/phases/go-live.md — one line documenting the cutover check and both halt codes.
- .claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — four new tests (match on every route, mismatch halt with context, missing identity halts before any fetch, dry-run skip records without fetching); csp_served_policy assertions on the existing dry-run, unconfirmed-preview, and greenfield tests; .build-published.json fixture written by prepareLiveGoLiveFixture/prepareConfirmedGoLiveConfig/prepareEmdashGoLiveFixture (and inline for the two tests that skip those helpers); fetchServedCsp seam injected into the five confirmed-path tests that stub createCfRestClient; inline evidence literal in the halt-enum parity test gained the new field.

Beyond the brief's listed owned paths I touched data/deploy-error.schema.json, data/deploy-log.schema.json, and kit/quickref.md — all three are mechanically enforced by existing tests (writeJsonAtomic schema validation, deploy error schema halt enum matches runtime halt codes), so the change fails without them.

## Tests run

- bun install — clean (599 packages).
- bun test ./.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts — 271 pass, 0 fail (325.9s; suite is legitimately long, two earlier runs died on infra stream failures mid-run, not test failures).
- export AKROGON_BASE=0b980618412a2ebfcf487598b5076bba53050d0c && bun run hooks:parity — 23 pass, 0 fail.
- bun run contracts:verify — ok (pre-existing warnings in unrelated skills only).
- tsc --strict on deploy-core.ts, contracts.ts, halt-codes.ts — clean. The test file carries 245 pre-existing strict-mode errors at baseline; my additions raise the count to 255 with the same union-narrowing style the file already uses (accessing fields on GoLiveEvidence | JoinGoLiveEvidence); tests still run green under bun.
- Deliberate-break proof: with implementation files stashed and the new tests kept, bun test -t 'go_live' fails 7 tests — csp_served_policy absent from evidence, GO_LIVE_CSP_MISMATCH/GO_LIVE_CSP_IDENTITY_MISSING never thrown. Restored; 29/29 go_live tests pass.

## Known limitations

- Per brief do-not: runJoinGoLive is untouched; JoinGoLiveEvidence has no csp_served_policy field and join-mode go-live does not verify served CSP.
- Policy equality is order-sensitive after whitespace/source-list normalization (byte equality of csp.header modulo formatting). A served policy with reordered directives would halt as a mismatch; _headers emission serves the file verbatim, so this is the intended strictness.
- A transport failure fetching a route is recorded as served_policy: null + error and halts as GO_LIVE_CSP_MISMATCH — routes were already proven reachable by readiness, so any failure is a real divergence.

## Unverified criteria

None — all acceptance criteria are covered by the green tests listed above, including AC4 dry-run skip, AC6 cases, and AC7's doc line.
