# Review A: satellite-upgrade-recovery

Base: `bce7309df1aff2ff5d0820e3bb148f1d16939a59`
Reviewed head: `361100c5ccaa550e469ca065c44f92a7557edd89`

## Verdict: nits

## What was reviewed

Diff `bce7309df...361100c5c` against plan D1–D7, brief criteria 1–3, and the locked design (Q1 1a, Q3 3a).

- `variant-assignment.ts`: upgrade-listed built target now plans `to_version` unconditionally; the matches-neither halt and its dead `recordVersion` read are gone; `buildRecordVersion` keeps its non-target caller; step-2/2b/3/4/5 untouched, matching the design's kept list.
- `render-sites.ts`: `recordPrepassFailure` appends one failed `network-build` entry (`code: message` error field, `site_id` = `RenderNetworkHalt.siteId` else null, `input_hash` identical to the end-of-run expression) then rethrows; `RENDERER_VERSION_UNAVAILABLE` deferral to the per-site loop is preserved; `dev_source` appends nothing and still rethrows; the operator-intent write between planFavicons and the prepass is untouched. `assertBodyBindings` stays outside the wrapped region, per criterion wording.
- Tests are real-boundary (e2e `renderSites` through the fixture runner; unit `ensureNetworkAssignments` on temp roots) with no mocks of the unit under test. Criterion coverage: every clause of all three done-criteria is asserted, including file bytes unchanged, sibling file never written, zero-entry ledger deltas for dev_source and deferred RVU.
- `akrogon verify` receipt on head: green (`check-cheap-1792741905554-2076869.log`, head `361100c5c`).

## Doc check

No `AREA.md` in the diff. `.claude/skills/dev-render-satellite/SKILL.md` claims verified live: "Records site-render and network-build ledger receipts" (l.6), "network-build entry per run" (l.133), "Failures write failed ledger entries" (l.144) — all accurate, now covering the pre-loop halt case. No documented behavior changed.

## Evidence

- `check va-unit-recovery: 0 .../check-va-unit-recovery-1792741854772-2060141.log` — 3/3 on head.
- `check e2e-upgrade-recovery: 0 .../check-e2e-upgrade-recovery-1792741863103-2065448.log` — 2/2 on head; halts lane legs show exactly one failed entry with `site_id` "site-4" for planFavicons and null for prepass halts, zero for devSource/deferredRvu.
- `check va-full: 0`, `check run-render-sites-full: 0`, `check favicon-e2e-full: 0`, `check photo-gate: 0`, `check profile-assignment: 0` — all on head.
- Red-on-base evidence in plan.md matches the observed base failures (matches-neither halt; zero ledger entries).

## Nits

- **N1 — prepass-halt ledger entries are invisible to the named status consumer.** `recordPrepassFailure` writes `site_id: null` for `VariantAssignmentHalt` (the halt carries no site field), but `cast-satellite-status-report/scripts/gather-network-state.ts:224` builds each site's halt reason from `phase_log` entries with `entry.site_id === site.site_id` only. For the prepass halt class (module drop, profile unknown, unlisted mismatch — and a hypothetical mid-upgrade recovery halt), the failed entry exists in the ledger yet the site's STATUS row keeps showing the previous halt. Deferred because: the locked design resolves `site_id` as "the halt's site when it carries one, else null" and `VariantAssignmentHalt` carries none; the design's consumer note ("reads the latest failed entry as the halt") over-promises what the consumer reads, but fixing that needs `VariantAssignmentHalt` to carry a site — a shared-type change outside this leaf's locked scope. Promotion evidence: a revised criterion or product requirement that STATUS attribute prepass halts to their site.

## No Fixes

Every criterion is proven on head, the design's kept/excluded surfaces are respected (non-target branch byte-unchanged; photo-gate inherits through the shared prepass with its own failure path untouched), and the four favicon tree assertions were narrowed by exactly the deliberate ledger write with no other loosening.
