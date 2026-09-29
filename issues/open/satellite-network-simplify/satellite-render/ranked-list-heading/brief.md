# Brief: ranked-list-heading

## What
`firstRankedListItem` in `test-audit-satellite-network/scripts/audit-core.ts` finds the ranked list in real renderer output. It locates the ranked section the way the current frozen renderer marks it, not by the literal section key `ranked-list`. A correctly placed rank-placement client link then passes the payload check.

## Why
live-replay's labelled run 15 halted at network-build:

```text
HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit:
CLIENT_LINK_PAYLOAD_MISSING {planned 13, present 12,
 missing: [{slug drain-specialists, route /drain-specialists,
 reason position_mismatch}]}
```

`audit-core.ts:827` matches `h2.text.trim() === 'ranked-list'`. Real renders emit the heading `Ranked list`, so the lookup returns null and every rank-placement page fails. The anchor is correctly in the first `<li>` of the ranked `<ol>`. The audit fixtures hand-write `<h2>ranked-list</h2>`, so the tests never saw real output. Evidence: `issues/open/satellite-network-simplify/satellite-route/live-replay/implementation/report.md`, blocker #9.

## Credentials
None. All proof runs offline on fixtures.

## Done-criteria
1. A page rendered by the current frozen renderer with `site_placement: rank` and the client anchor in the first ranked `<li>` passes the payload check.
2. The same rendered page with the anchor outside the first ranked `<li>` still fails with `position_mismatch`.
3. The tests for criteria 1 and 2 use HTML produced by the real renderer, not hand-written headings.
4. The test-audit-satellite-network tests, `bun run test:audit-satellite-network`, `bun run test:satellite-fixture-network`, `bun run hooks:typecheck` and `bun run framework:verify` pass.
