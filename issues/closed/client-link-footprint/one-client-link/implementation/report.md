# Implementation report: one-client-link

Base: `c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f` (includes merged
`repair-shutdown-deploy`, so plan D12 ran in place with no hold).
Head: `dd1eca170`. 13 commits, 143 files, +22565/−1140 (bulk is the frozen
1.1.0 bundle + re-recorded renderer expectations). No `issues/` paths on the
branch; `renderers/1.0.0/` untouched (both verified by diff). Delegated mode,
10 briefs, 6 waves; all worker worktrees removed.

## Changed files and reasons

- u1 `52f7c5063` (D1/D2/D11): 0.6.0 config schema (whole
  `link_payload_config` deleted, anchor defaults 0.6316/0.2632/0.1052/0),
  both example configs, workspace README line, fixture-network control +
  blueprint fixture configs, cast fixture literal, new 0.2.0 link-plan schema,
  new `anchor-allocation.md`. `satellite-ledger.ts` verified no-op.
- u2 `9f9a276f8` (D3/D4/D5): allocator compiles 0.2.0 and emits per-placement
  links; `planSitePlacements` + `assignSiteAnchors` in network-plan; planned
  total = site count; peers read 0.2.0 summaries; appended pages dilutors-only
  via extracted helper; placement/anchor/halt unit tests; arch-plan SKILL.md.
- u3 `48df904c3` (D6/D7): brief `client_link` optional, evidence
  `client_anchor_text`, body-only brief mapping, invention fallback deleted,
  `injectClientLink` no-op, `effectiveClientAnchor`, manifest/evidence record
  emitted text, plan bytes never rewritten (asserted), QA throws gone, writer
  fixtures to 0.2.0/0.6.0, owned writer tests.
- u5 `353cc298c` (D6-verify/D8/D10-authored): verify invention literals gone,
  authored per-placement checks (I5 host match), rank no-link = failure even
  with recorded refusal, 4 negatives, topn ranked-list marker (+ anatomies
  example), post-weave/probe/repair/page-kind/SKILL/kit docs, batch SKILL
  literal command (optional link + draft override, run verbatim twice).
- u6 `48dfad191` (D10-audit): `checkLinkPayload` rewritten to per-route
  planned-vs-rendered counts (extras fail), QA density check deleted,
  `AUDIT_RULES` table kept, 24-case fixture matrix, audit SKILL + subroutine
  docs. Halt code stays `CLIENT_LINK_PAYLOAD_MISSING` (negative-suite compat).
- u7 `d2ca33457` (D12): shutdown reader accepts 0.1.0 + 0.2.0 (footer = all
  routes, home/rank = planned page only, no-link route rejected), 0.2.0
  3-site proof fixture, real `runTeardown` removal proof; 0.1.0 bytes
  unchanged; `shutdown-core.ts` untouched; version doc updated.
- u4 `76a2a4aed` (D9-code): site-dist footer link only on footer placement
  with planned URL + text; authored-footer extraction deleted (now
  `RAW_HTML_IN_PAGE`); dist unit tests.
- u9 `ce2defcd3` (root-cause repair, plan notes 2026-09-28): generator swaps
  uncovered-group questions for undrawn covered records (no RNG change,
  byte-identical when aligned) + regression test. Unblocks fixture builds.
- u10 `1d0ad95e8` (D9-freeze): fixture-ctx reconciles run-root inputs
  (orphan drop, footer strip, client-link reconcile, covering bodies);
  1.1.0 bump + freeze; 1.1.0 + refreshed 1.0.0 goldens (1.0.0 bundle bytes
  untouched); contrast/upgrade test updates.
- u8 `673149158` (D13-e2e): `one-client-link-e2e.test.ts` + runner + 6 fixture
  files; real CLIs end to end on a 6-site network; closing grep sweep (zero
  stale v2 claims; remaining hits verified current-truth/legacy).
- B-direct `27554d0e5`: finalize.md notes link-plan never rewritten (u3 made
  the old sentence false).
- B-direct `1ab991221`: 0.6.0 stamp follow-ups in satellite-config-gate test
  (+ surgical 1-line checksum update), satellite-ledger-core test,
  domain-purchase fixture.
- B-direct `dd1eca170`: restored `AnchorDistribution` export, 0.2.0 drift
  stub, enum-inventory entry for the 1.1.0 asset copy.

## Commands run with pasted results and artifact paths

Blocking checks (final head):

```text
$ AKROGON_BASE=c52e78ff… bun run hooks:parity → Ran 17 tests, 0 fail
$ AKROGON_BASE=c52e78ff… bun run contracts:verify → contracts: ok
```

E2E (plan criterion 8 artifact):

```text
$ bun test ./.claude/skills/arch-plan-satellite-network/test/one-client-link-e2e.test.ts
(pass) one-client-link e2e: six-site network, mixed placements, real verify and audit [10.2s]
1 pass, 0 fail
```

Run output left inspectable at `/tmp/one-client-link-e2e-TEieHm` (lane run;
exit 0). Worker run reported footer=[site-3,site-5], rank=site-2:
`topn-list-ember`, home=[site-1,site-4,site-6], 78 routes asserted, verify
`pass` with 0 findings, six `check-link-payload.ts` exits 0, rerun
byte-identical plans/sitemaps, phrased partial anchor "a trusted plumbing
partner for the valley" (≠ title, ≠ suggestion).

Affected suites (final head unless noted):

```text
arch-plan dir: 95 pass, 0 fail (incl. placement 1/5/6/10/11→1/1/2/2/3, halts, 0.5.0→SATELLITE_CONFIG_INVALID)
writer dir: 135 pass, 3 fail — phase-close.test.ts, reproduced identical on clean base c52e78ff5 (pre-existing, unrelated)
anatomy dir: 6 pass, 0 fail (incl. swap regression + red-verify via stash)
shutdown link-resolution: 9 pass; shutdown-proof: SHUTDOWN_PROOF PASS; decommission fixtures: 26/26 PASS
audit run-fixtures: 130 PASS, 0 FAIL (exit 0; incl. 24 client-link cases)
render-satellite: 33 pass; renderer-expectations: 1.0.0 + 1.1.0 reproduce, source-drift clean, old-pin + removed-module PASS
renderer-colour: allowlist + self-test PASS
blueprint, cast, domain-purchase, gate (6/6), ledger-core (12/12), prepare-briefs-live-plan: all PASS
tsc over the 13 touched scripts: no new errors (2 planner errors fixed in dd1eca170; remaining 5 are pre-existing in untouched regions, verified against base text)
```

Worker changed-test commands (each wave pick): `hooks:parity` 17/0 +
`contracts:verify` ok after every cherry-pick (12 picks, no conflicts).

## Known limitations

- `test:satellite-fixture-network` fails at `per-site-audit`
  (`route_page_missing` on fresh routes): recorded model fixtures
  (04-content/07-build) cover a superseded page set and rule, and the 0.6.0
  config re-rolled all `configHash` seeds. Regenerating them needs model
  re-authoring → proposed follow-up re-record leaf. Recorded fixtures
  deliberately untouched (also avoids collision with in-flight
  readable-outbound-links). Not in leaf checks.
- `write-satellite-content/test/phase-close.test.ts`: 3 failures reproduced
  identical at clean base; untouched area, left alone.
- `exact_match_anchor_pool` still required though unconsumed at exact_match 0
  (plan open limitation, kept).
- 1.0.0 renderer expectations golden re-recorded with frozen 1.0.0 bytes on
  current inputs (bundle untouched); old→new file sha recorded in u10 report.
- u2 notes: planned partial text is the sitemap niche (writer owns phrasing);
  peer placement trusted without drift check. u6 notes: home anchor text not
  compared (writer-phrased); ranked-list located via `## ranked-list` + first
  `<ol>`; hostname-only match. u5 notes: verify reads plan pages/placement
  without schema re-validation.

## Unverified criteria

- None. AC1–AC10 each have the evidence above except AC8's fixture-network
  adjacent suites, which are covered by the accepted limitation (the AC8
  command itself is green with its artifact path recorded).

## Review notes (plan conflicts, behavior unchanged)

- D1 code name corrected: the 0.5.0 halt on the plan path is the existing
  `SATELLITE_CONFIG_INVALID` (`_MISMATCH` lives only in `readSatelliteConfig`,
  which plan never calls). Recorded in plan Implementation notes.
- Anchor doc "move" resolved per design-wins rule: legacy
  `anchor-distribution.md` untouched, new `anchor-allocation.md` under
  arch-plan (plan D11).
- Owned surfaces extended by one file outside the plan: `generate-sitemap.ts`
  invariant repair (brief-9), required by the seed re-roll; no-churn proof in
  u9 report.

## Repair round 1 (check.fix)

Before: `dd1eca170`. After: `3367e855c` (worker commit `ed96f0464`, brief-r1).
F1 fixed (fallback cycles placeable types only; lane repro now assigns
branded/partial/naked/branded, no exact) with peer-skew regression test.
F2 fixed (footer link-less pages resolve via the site footer link; zero-linked
plan still shape-rejects) with unit tests + extended 0.2.0 proof fixture
(re-baked dist hash, full proof green on lane). N1 (LinkPlanDoc deleted,
LinkPlanFile typed, cast dropped) and N2 (dead e2e sweep lines deleted) done.
Lane evidence: planner 23/0, link-resolution 10/0, finalize 11/0, e2e 1/0,
SHUTDOWN_PROOF PASS, hooks:parity 17/0, contracts:verify ok.
