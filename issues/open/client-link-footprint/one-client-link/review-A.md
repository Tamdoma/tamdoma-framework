# Review A: one-client-link

Base: `c52e78ff52af8cadbfbdb4ccf6bb232e6bf4a27f` — reviewed head: `dd1eca170`
(13 commits, 143 files). No `issues/` paths, `renderers/1.0.0/` untouched,
`write-network-link-plan/` untouched (verified by diff names). No AREA.md files
in the diff. `debate: no`, so no positions/rebuttals to read.

## Verdict: ready

## Evidence

- D1: config schema const `0.6.0`, `link_payload_config` deleted whole,
  `local_qa` allOf guards kept, anchor defaults 0.6316/0.2632/0.1052/0;
  `picker_seed` field confirmed present; PlanConfig type and examples updated.
- D2: new `schemas/link-plan.schema.json` matches I1 verbatim incl. the rank
  if/then; legacy schema byte-identical (absent from diff).
- D3/D4: `planSitePlacements` + `assignSiteAnchors` implement review->rank,
  `ceil(sites/5)` footer via `hashOrder('|footer-site')`, halts
  `INSUFFICIENT_FOOTER_CANDIDATES`/`RANK_TOPN_PAGE_MISSING`/
  `HOME_PAGE_MISSING`/`ANCHOR_MIX_UNPLACEABLE`; peer charging reads the 0.2.0
  `anchor_summary`; `plannedTotal` = site count; leftover homes fill in
  ANCHOR_ORDER as documented.
- D5: allocator compiles the new schema, optional `client_link`, per-placement
  emission, `allocateDilutors` extracted for appended pages (dilutors only,
  `usedUrls` exclusion); QA/CTA code gone.
- D6: brief schema drops `client_link` from required + `qa_client_cta`;
  `clientLinkFor` maps body placements only, invented fallback gone; verify
  repair briefs carry no invented link.
- D7: `injectClientLink` no-ops without a body link; `effectiveClientAnchor`
  resolves phrased partial text; parity assertions filter to planned body
  links and compare against the draft-override anchor; manifest records the
  emitted text found in the assembled body; link-plan file never rewritten.
- D8: `page-kind-topn_list.md` marker + ranked-list body_link_host;
  `## ranked-list` / `firstRankedListItem` heuristic matches the fixture
  anatomy; rank with no link is a verify `client_link_missing` finding.
- D9: `RENDERER_VERSION` 1.1.0, modules.json bumped, `site-dist.ts` emits the
  footer link only on `site_placement === 'footer'` with planned URL + text;
  `extractAuthoredFooter`/`AUTHORED_*` deleted, authored `<footer>` now hits
  `RAW_HTML_IN_PAGE`; `renderers/1.1.0/` frozen, 1.0.0 untouched.
- D10: verify `authoredClientLinkFindings` with I5 host match (equal or
  subdomain, repeats and bare-URL citations counted) per placement;
  `checkLinkPayload` rewritten to per-route planned-vs-rendered (extras fail,
  site + routes named); `checkQaLinkPlan` deleted; remaining `auditRuleFor`
  use is `checkLocalQaSchema` entity placement per D10.
- D12: shutdown reader accepts 0.2.0 — footer all pages, home the `home`-kind
  page, rank `rank_topn_slug`; no-link planned route rejects as shape; all
  eight evidence paths exist on disk.
- D13: placement unit tests cover 1/5/6/10/11 -> 1/1/2/2/3, determinism, all
  four halts; e2e runner drives real CLIs for prepare-briefs, assemble,
  finalize, verify, frozen render.js 1.1.0, and check-link-payload on the
  6-site fixture (init/plan in-process; their CLI path is unit-covered);
  writer replaced by checked-in bodies only, per design standing rule.
- Doc sweep: closing greps clean — `qa_client_cta`/`body_link_rate` hits are
  negative tests asserting absence plus the untouched record tool; "exactly
  one … client" claims are per-site (current truth); batch SKILL literal
  command run verbatim, correct output with and without `client_link`.
- Checks (this review): `AKROGON_BASE=c52e78ff… bun run hooks:parity` 17 pass
  0 fail; `contracts:verify` ok (warnings are pre-existing in untouched
  test-audit-backlink-portfolio files). `network-plan.test.ts -t 'placement
  counts'` and `link-allocator.test.ts -t 'footer: every page'` pass.
- Report claims verified: `phase-close.test.ts` 3 failures reproduced
  identical on this leaf (file untouched in the diff — pre-existing);
  `/tmp/one-client-link-e2e-TEieHm` exists with per-site audit outputs;
  `git status` clean.

## Notes (non-blocking)

- N1: `finalize-network.ts` still imports the imported `LinkPlanFile` type
  alongside the new `LinkPlanDoc` read shape (used once as a cast for
  `applyDilutorSwaps`). Cosmetic typing seam only; runtime unaffected.
- N2: e2e init/plan stages run in-process via `runInit`/`runPlan` rather than
  through the script CLIs; downstream stages and audit run as real CLIs, and
  `network-plan.test.ts` exercises the CLI entry. Coverage intact.
- N3: `test:satellite-fixture-network` stays red as an accepted, reported
  limitation (recorded model fixtures cover a superseded page set; needs a
  re-record leaf). Not a configured check.

---

## Re-check r1 (head `3367e855c`, repair diff `dd1eca170..3367e855c`)

Verdict stays **ready**.

- `assignSiteAnchors`: leftover-home fallback now cycles placeable types
  (`branded`/`partial_match`/`naked`) so `exact_match` can never be emitted;
  comment updated. New regression test locks the peer-skew case (8 sites,
  used 4 branded, 4 affected homes all on the fallback cycle). Verified:
  `bun test network-plan.test.ts -t 'anchor'` → 3 pass 0 fail.
- `link-resolution.ts`: footer-planned pages without `client_link` (appended
  pages) resolve with the site's footer link borrowed from a linked page;
  a footer plan with no linked page still rejects as off-shape; home/rank
  unchanged. Fixture gains a footer `new-article` appended page; proof
  expected slugs updated. Verified: `link-resolution.test.ts` 10 pass 0 fail.
- `finalize-network.ts`: dropped the shadow `LinkPlanDoc` and the cast now
  that `LinkPlanFile` already types the 0.2.0 shape (my N1 resolved).
- e2e test: removed a dead `afterAll` stub.
- Blocking checks at repair head: `hooks:parity` 17/0, `contracts:verify` ok.
- Nit (new, non-blocking): `rmSync` import now unused in
  `one-client-link-e2e.test.ts`.

No blocking finding introduced by the repair.
