# Leaf review: domain-ready-resolver / delegation-reads-public-dns (Slot C)

The twin's new type 2 behavior (exact `state.zones[].name` match, trailing dots, honoring `controls.doh[name]`) matches `offlineWorld` in `.claude/workflow/scripts/run-satellite-update-replay.ts` and has no conflict. Disagreements on the draft leaf:

1. **Proof does not reach a key part (`brief.md` Criterion 5):**
   Criterion 5 proves *"every former caller and test double compiles without it"* via `cheap` (its typecheck steps). In `tsconfig.skills.json`, `"exclude"` omits `".claude/**/*.test.ts"` and `".claude/**/test/**"`, so `framework:verify:cheap` (`skills:typecheck`, `hooks:typecheck`, `fingerprint:typecheck`) never typechecks `offline-cloudflare/index.ts` or any of the touched test doubles (`cf-transport.test.ts`, `self-test.test.ts`, `redeploy-reconcile.test.ts`, `domain-ready.test.ts`, `run-fixtures.ts`, `deploy-core.test.ts`, `shutdown-core.test.ts`). Criterion 5's proof needs those test runs (or explicit typechecking of the touched test files) alongside `cheap`.

2. **Wrong interface (`design.md` Leaf architecture — Tests):**
   `design.md` says of `dev-cf-pages-deploy/test/deploy-core.test.ts` and `test/shutdown-core.test.ts`: *"drop the `resolveNs` member from their registered transports"*. Neither file registers a `CloudflareTransport`; both define `mock.module("node:dns/promises", () => ({ lookup: ..., resolveNs: ... }))`. The edit drops `resolveNs` from that `node:dns/promises` module mock.

3. **Wrong interface (`design.md` Leaf architecture — Consumers / Open for the plan):**
   `design.md` frames the DoH `fetcher` handed to `queryDns` as *"the real global fetch"*. In `.claude/skills/dev-cf-pages-deploy/test/offline-cloudflare/index.ts` (`PRELOAD`), `queryDns` spreads `{ fetcher: offlineFetch, ...input }`, so `input.fetcher` overrides `offlineFetch`. `adoptExistingZone` must pass `cloudflareTransport().fetch` evaluated at call time (matching `dev-cf-pages-deploy/subroutines/validation/liveness/index.ts` `queryAddresses`), not a captured real `globalThis.fetch`, so both the offline seam and test-patched `globalThis.fetch` intercept DoH calls while staying separate from the Cloudflare API `fetcher`.

4. **Proof-vs-claim mismatch (`brief.md` Criterion 6) and uncaptured fixtures (`readiness.yaml`):**
   - Criterion 6 claims *"the offline satellite replay's existing-domain adoption still reaches `domain_ready`"* while proving it via *"the offline seam's own self-test and the domain-ready suite under the seam."* `dev-cf-domain-purchase/test/domain-ready.test.ts` does not currently install `offline-cloudflare` (its CLI test uses a custom pending-zone `dispatch.ts` preload), and running `scripts/domain-ready.ts` under `installOfflineCloudflare` proves `domain-ready.ts` existing-mode adoption against the replay's `OfflineWorld` shape rather than running `run-satellite-update-replay.ts` itself. Narrow the criterion wording to `domain-ready.ts` existing-mode adoption under the offline seam (which the stated proof actually exercises).
   - `brief.md` Criterion 1 requires tests *"driven by recorded DoH NS replies"* (and `design.md` requires committing real captures under `_shared/libraries/cf-transport/test-fixtures/doh/`), while `readiness.yaml` states `limits: ... fixtures not yet captured`. Capture the two unauthenticated NS fixtures before handoff (as `deploy-lane` did in `public-liveness.md`) or note explicitly that the implementer is expected to perform the unauthenticated capture live.

5. **Wrong signposts path (`design.md` Binding decisions):**
   `design.md` cites `issues/chart/satellite-batch-state/forks/signposts.md` instead of `issues/chart/domain-ready-resolver/forks/signposts.md`.
