# Review A — deploy-edge-report

Initial review, 2026-12-04, blind (no contact with B, peer review unread). Base `87591dd713`, reviewed head `d95c90b973`. Diff: 20 files, +1003/−43.

## Verification evidence

- `akrogon verify` receipt on `d95c90b973` is green (`check-cheap-1796348257530-3704883.log`), recorded in `implementation/report.md` — relied on, not rerun: no code change since and no specific concern.
- Criterion proof logs (`crit1/2/3-final`) read back: 100/140/147 tests green on `2262b8e52a`, with the test-only sweep commit on top that cannot reach product behavior; the lane-fast/lane-slow runs additionally cover the head tree.
- Live-surface trace, read directly on the head: `checkEdge` → `queryAddresses` (one round, never `resolveLivenessAddresses` — grep confirms no settle reference in the module) → `pinnedFetch` forwards `redirect: "manual"` and `signal` verbatim, so the real transport honors redirects-off; `AbortSignal.timeout` shared per probe across DoH round and address failover; bodies cancelled; every probe outcome caught inside the probe, `classifyResponse`/`URL.parse` cannot throw for the shapes involved — never-throw holds.
- Carrier trace: `runSingleSiteDeploy` → `{ log, edge }` with `edge: null` exactly on the hash-identical return and `recorded`-true finishes; `runPerSiteDeploy` unwraps `.log` so `run-per-site.ts` and fixture callers are unchanged; `reconcilePendingSite` returns `{ result, edge }` consumed only by `run-network.ts` (grep: no other consumers anywhere).
- Reply trace: `deployed` outcomes carry the fresh edge; `already_deployed` merges only `reconcileEdges` entries from finishes that ran the check this run; failed/not_ready outcomes are edge-null by construction; hash-identical and recorded-true lines stay byte-exact — confirmed by the green positive-control tests.
- Shutdown rewrite destructures `edge_check` off the receipt spread before rewriting; pitch path untouched.
- Schema: `edge_check` under `properties` only; strict `oneOf` unions with `additionalProperties: false`; negative controls in the test prove rejection, and the legacy/no-field case validates.
- No `AREA.md` in the diff (count 0); `docs/` holds no page describing these internals — SKILL.md catalog row, quickref clause and per-network clause were read against the implementation and match it. `edge-check.md` describes exactly what the module does, including exactness, skip precedence, shapes and rendering.

## Test-quality judgment

Tests sit at the smallest real boundaries: unit cases on the injected `doh`/`pinned` seams for verdict logic; the real lane through `laneFetch` (protocol now preserved — the seam fix is itself load-bearing for criterion 1, since a scheme-dropping seam would make the http probe indistinguishable); the spawned offline world for network/reconcile reply lines. No test mocks the unit under test. The positive-control exact-line assertions (passing edge, hash-identical, recorded-true) are live matchers: an unconditional or stale print flips them red. Planned tests run through the commands `plan.md` names, in order, with red evidence recorded at planning. The package.json runner lists the new test file. No planned test skipped, filtered or disabled anywhere in the diff.

The one test change beyond the planned tests — `validate-handoff-schema.test.ts` sweep gaining three bindings — is judged against its cited source: the leaf's new `validation/edge-check` subroutine manifest (itself required by scan-skill-shape, per design leaf architecture) declares artifact-root keys sibling-uniform with liveness/url-smoke/post-deploy; the sweep test is the designed review surface for exactly this expansion ("should match the reviewed semantic sweep"). Correction legitimate, commit carries the trailer, and the corrected test greens while still rejecting every other manifest shape.

## Comparison against brief/design

- Criteria 1–4 each have green proof at the planned boundary; every design pitfall (no settle loop, no fake pass, this-run carrier, no stale field after shutdown, legacy logs validate, parsed Location compare, only 301/308) traces to code + test.
- Exclusions respected: no setters, no AAAA/IPv6 change, no STATUS edge line, no retrofit, no live calls in tests.
- The `recorded` guard is byte-unchanged; `maybeHashIdenticalUpdate` runs nothing new; pitch and shutdown never call `checkEdge`.

## Findings

No Fixes.

### Nits

- **N1 — duplicated `EdgeProbeRecord` type.** `edge-check/index.ts` declares its own local `EdgeProbeRecord` (5 uses) shadowing the identical shape in `contracts.ts`, a leftover of the parallel-unit authoring constraint noted in its comment. Deferred because the shapes are structurally identical, the site is type-only (erased at runtime), and the schema validation gate plus full typecheck catch any drift today, so there is no consequence today; it would promote to a Fix if the two definitions actually diverged in a way typecheck or the schema gate misses, or if the type were re-exported as a public contract from the module.
- **N2 — `edgeFailureSummary` detail thinness for unresolved probes.** The reply suffix renders `www unresolved` without the resolver detail, so an operator sees the pointer but must open the deploy log for which resolver said what. Deferred because the plan locked exactly this rendering (`http unresolved` / `www unresolved`) as the one-line pointer with full detail in the log, and criterion 3's tests pin it; evidence to promote would be operator feedback that the pointer is insufficient in practice.

## Verdict

`ready` — no Fixes, two recorded Nits, every done-criterion proven green at its planned boundary on the reviewed head.

Base: `87591dd713`. Reviewed head: `d95c90b973`.
