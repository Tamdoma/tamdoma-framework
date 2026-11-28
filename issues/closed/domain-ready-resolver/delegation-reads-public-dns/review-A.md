# Review A: delegation-reads-public-dns

Slot A initial review, 2026-11-25. Reviewed base `880da6e233` (origin/main after the implement-pass refresh), head `a77625b0a7cba5286635d459cb8d4d374d9cfea8`. Worked blind; no contact with B.

## Scope read

Diff `origin/main...HEAD`: 18 files, 4 commits (`a4eaa90fa5` tests, `062301ff7f` wave 1, `196225c8ed` wave 2, `a77625b0a` typed-binding repair). Read whole: `domain-purchase-core.ts`, `domain-ready.ts`, `transport.ts`, `offline-cloudflare/index.ts`, both test suites' full diffs, all three docs diffs, all trim diffs. Read `plan.md` including implementation notes, `design.md`, `implementation/report.md`, ponytail.md, and the live `queryOne`/`queryDns` classification source.

## Verdict: ready

No Fix found. One Nit below.

## Findings

### Nits

- **N1 — resolver boundary behavior in the dual-failure/one-set rendering is stringly.** Concern: the MISMATCH and UNVERIFIED messages render `addresses` wire strings comma-joined with no space (`x.ns.other-dns.com.,y.ns.other-dns.com.`), so two sets inside one message are machine-per-resolver but visually dense. Deferred because D5 locks exactly this rendering (`comma-joined as returned`), the tests assert it, and no consumer parses the message — parsing surfaces are `site_outcomes[].code` and `context.resolver_outcomes`, both structured. Promotion evidence: an operator or downstream reader shown to machine-parse the message text.
- **N2 — leaf-scope checks never exercise `network-deploy`/`wrangler-replay`/`run-satellite-update-replay` end to end with the new seam behavior.** Concern: the leaf `checks` config runs only `cheap`; the satellite replay drives existing-mode adoption through the seam but only runs in the merge lane. Deferred because (a) the seam answers type 2 and the zone listing from the same `state.zones` rows, so delegation always matches by construction, (b) criterion 6 exercises exactly the production wiring (CLI, seam, both resolver endpoints) and passes, (c) the merge lane runs the full suite with its own base pass, so a regression there is caught at merge rather than silently. Promotion evidence: a merge-lane red traceable to adoption under the replay.

### Fix candidates examined and rejected

1. **Empty `Answer` array misread as a mismatch**: rejected — `queryOne` classifies zero matching answers as `no-answer` (`addresses.length === 0` branch), so an empty set cannot enter the `answered` list. Verified in live `transport.ts` source.
2. **`positive` outcome map dropping sibling outcomes**: rejected — D1 makes one single-resolver call per resolver, so `queryDns`'s sibling-drop never applies and every resolver's outcome is recorded exactly once. Criterion 1's pass record asserts both attempts including the NXDOMAIN one.
3. **Verdict reachable only when BOTH resolvers answer**: rejected — `answered.some(...)` passes on any single matching set; criterion 1 tests exactly one-NXDOMAIN-plus-one-matching.
4. **Stale docs**: rejected — all three subroutine docs rewritten consistently with the implementation (two resolvers, either-resolver match, both halt codes, 5000 ms cap, no polling); grep finds no remaining `resolveNs`/`offlineResolveNs`/`dns` call-kind reference in docs or production TypeScript. No `AREA.md` files exist in the diff.
5. **Model-choice or wording-matching steps**: none added; tests assert codes, structured context keys and fixed reference strings only.
6. **A test mocking the unit under test**: none — criterion 6 runs the real CLI as a child process with no injected dependency; the seam is the standing offline twin, not a leaf-invented mock of `adoptExistingZone`.
7. **Report-vs-proof currency**: the final head's only delta over the domain-ready-proof head is a type annotation in `run-fixtures.ts`, which `domain-ready.test.ts` does not import; the fixtures proof was re-run green on the final head (`check impl-proof-fixtures-final: 0`), and `akrogon verify` is green on the committed head.

## Verification evidence

- Leaf verify: `verify leaf a77625b0a7cba5286635d459cb8d4d374d9cfea8: green` (verify keeps its own receipt; cheap log `implementation/check-cheap-1795574163582-112656.log` exit 0 — this is criterion 5's typecheck proof).
- Criteria 1–4: `check impl-proof-fixtures-final: 0 implementation/check-impl-proof-fixtures-final-1795574175705-127267.log` on the final head.
- Criteria 2/6: `check impl-proof-domain-ready: 0 implementation/check-impl-proof-domain-ready-1795573907777-37724.log` (inputs unchanged by the final repair commit).
- Transport/seam suites: `check impl-proof-transport-seam: 0 implementation/check-impl-proof-transport-seam-1795573932225-37978.log` (same).
- Red-check history inside implement: the `noImplicitAnyLet` red on `196225c8e` was leaf-caused (the plan-pass test's own untyped binding), judged inside the leaf diff, repaired in `a77625b0a` and re-verified green — not a candidate for known-red; the judgment is recorded in `implementation/report.md`. No red check with no cause in the leaf diff arose during this review; no retry or known-red run was needed.
- No paid sessions, no covered operations, no `.env` handling, no fixtures created: review read artifacts and code only, so no checks were rerun (verdict evidence exists green on the reviewed head; the rerun trigger — a code change, missing evidence or a specific concern — did not fire).

## Docs sweep

Changed-behavior docs (verify-activation, adopt-existing-zone, per-network, the domain-ready.ts header) are the pages describing this behavior and all read true against the implementation. One wrong-claim scan across the domain-purchase and pages-deploy skill trees for the deleted vocabulary found nothing. No `AREA.md` in the diff. No deleted files besides code.

## Lessons

`learnings/LESSONS.md` untouched by the diff; no lesson removal to audit. No reusable lesson found in this review.
