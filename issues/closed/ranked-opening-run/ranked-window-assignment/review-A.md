# Review A — ranked-window-assignment

Base: `e6b9a72ed7` (AKROGON_BASE). Reviewed head: `740ae07ff2` (9 commits + 1 trailer commit over `a2b1003dc7` red-tests).

## Verification evidence

- `akrogon verify` on `5b092d5a79` (pre-trailer head): `verify leaf …: green`; declared cheap check `check cheap: 0 implementation/check-cheap-1793876538680-915669.log`.
- Targeted: ranked-window.test.ts 12/12, prepare-briefs 50/50, verify-network 130/130, assemble-page 111/111, link-payload-core 3/3, run-fixtures --only client-link 30/30, cross-site-copy-rule 15/15, one-client-link-e2e 1/23 expects — all green on head.
- Test-Change trailers judged: 6 on the red-test commit (added describes/helpers, no expectation changes — verified against diff), 3 on the e2e commit (2 fixture deletions + runner cite on `740ae07ff2`). All cite real changes in this leaf.
- Broad ad-hoc suite: 24 fails identical on `origin/main` (parseSiteReview/reviewFreshness/readable-outbound-links) — pre-existing base red, no leaf cause; not blocking (the declared `checks` gate is green).

## Findings

### Fix 1 — prep's peer-fixed leg drops the printed-window fallback

`prepare-briefs.ts:780` — `fixedWindow: affectedSet.has(site_id) ? null : briefWindow(siteRootAbs, slug)`.

Plan D3's on-disk rule (which D3 states prep uses: "fixed = non-affected (peer) sites only, using the on-disk rule") has three legs: brief `ranked_window`, else the committed body's printed window via `rankedListItems`, else null. `verify-network.ts`'s `rankedInventory` implements all three (`briefWindowAt ?? printedWindow`). `prepare-briefs.ts`'s `briefWindow` implements only the brief leg.

Realistic source: a network whose `topn_list` pages were written before this leaf (the brief's own `dr-v-wellness-2026-11`) — briefs carry no `ranked_window`, bodies print rank-1 runs. On its next cycle, when such a site is non-affected (deployed peer) while a same-city site is affected and re-enters content prep, `briefWindow` returns null for every peer page. The peer's printed `{1,3}`+ opening registers nothing, so the affected site's assigned windows can claim the peer's opening run: two pages across the network print the same first four providers.

Consequence today: the exact defect this leaf exists to remove (shared openings across pages sharing an order) reproduces on the first real legacy run, in new briefs.

Criterion/gap hit: done-criterion 1 ("first four printed providers differ as far as the orders allow", "written peer windows are unchanged") and plan D3's prep fixed rule. No planned test covers a peer with printed-but-briefless windows; the peer test pins a brief-carrying peer only.

### Fix 2 — `link-rank-windows.json` documented at a per-site path; written at network root

`prepare-briefs.ts:796` writes `join(artifactRoot, 'link-rank-windows.json')` — network root (alongside `00-network/`, `<site_id>/`). `check-link-payload.md` Inputs lists `04-content/link-rank-windows.json` and audit `SKILL.md` echoes it in check-link-payload's key inputs. Every other input on that list (`04-content/link-plan.json`, `03-ia/sitemap.json`, `07-build/dist`) is a per-site relative path; an audit agent following the doc looks inside each site's `04-content/` where the file never exists.

Realistic source: the audit subroutine's own input list — the file this leaf introduced for agents to inspect the assignment. Consequence today: the documented input is a dead pointer for every audit run on a windowed network; the assignment record is invisible to the agent the doc is written for. Gap: wrong claim in a doc this leaf changed (check.review "a wrong claim … is a Fix"). Repair is doc-side: state the network-root path (e.g. `link-rank-windows.json` beside `00-network/`).

## Nits

- `checkRankedList` `excludes_client` for `window === null` (legacy): fires whenever the client is unidentifiable in the run, including `clientRank` inside the printed run with the item naming neither the client nor its link. Old assemble code only excluded on rank-outside-run; new adds the finding on already-broken legacy pages (a `wrong_provider` always co-fires). Reproduction exists only on a malformed legacy page that verify/assemble flags anyway; consequence is one extra repair item on the same repair lane. Promotion evidence: a real body where the extra finding sends a different repair than the old code.
- `assignRankedWindows` resolves an unset `clientName` to `order[0]` (head-of-order), not "no client rank". Matches the dossier invariant (client is always first) and every fixture; a future producer ranking the client elsewhere silently picks a wrong cover target. Promotion evidence: a dossier/order producer emitting the client at rank > 1 with no `clientName` on the brief.
- Empty `detail` findings emit as `code: ` (trailing separator) through `add()`; cosmetic and consistent with existing `add()` behavior.

## Verdict

`fix` — one behavior defect (Fix 1) and one dead doc pointer (Fix 2), both repairable in leaf surfaces.
