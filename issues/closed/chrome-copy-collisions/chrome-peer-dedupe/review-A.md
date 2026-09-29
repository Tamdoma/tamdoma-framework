# Review A: chrome-peer-dedupe

- Base: `b88dbad71ecea9f5b21dfd529c323e55f705cb30`
- Reviewed head: `c9cd273ecee2e8857beb39152293964012b06312` (branch `chrome-peer-dedupe`, worktree clean)
- Debate artifacts: none (`debate: no`); no positions-A/rebuttal-A to weigh.

## Criteria

- C1 (imports comparison, no reimplementation): `dedupe-chrome.ts` imports `compareChromeStrings` and `normalizeChromeString`; grep shows import lines plus call sites only, no local normalize/match logic. PASS.
- C2 (4 identical bodies, real repair lane, only colliding fields change): new verify test builds 4 affected sites sharing `not_found.body`, produces 4 `chrome` repairs each with exactly the 3 peer items, `colliding_fields: ['not_found.body']` and 3 `peer_strings`; simulated rewrite then real `checkChromeRepeat` passes and all other fields byte-identical. PASS.
- C3 (sub-4-word labels allowed): `isRepeatable` filters on `normalizeChromeString(...).split(" ").length >= 4`; unit test covers 1/3-word boundary and the `Menu`/`The page moved` repeats; verify test with default shared short chrome yields `repairs: []`. PASS.
- C4 (instruction states rule): `chrome-copy-instruction.md` line 10 states the 4-or-more-words peer rule with the short-label exemption; enforcement sentence names `chrome_copy_repeat`. PASS.
- C5 (`bun run hooks:verify` exit 0): rerun below, PASS.

## Verification evidence (rerun at reviewed head)

- `bun test` on dedupe-chrome, verify-network, chrome-repeat, chrome-copy tests: 61 pass / 0 fail.
- `bun run hooks:parity`: 17 pass / 0 fail. `bun run contracts:verify`: `contracts: ok` (pre-existing test-audit-backlink-portfolio warnings only).
- `bun run hooks:verify` (full): exit 0 — typecheck, selftest, parity, context-loading scan, mojibake scan, image-prop-wiring all PASS.
- `skills:typecheck` is not a configured check and already fails at base in `dev-render-satellite/render-page.ts` (26 errors, none in this diff); plan's no-wiring note confirmed correct.
- Doc paths named in the two changed subroutine pages all exist (`chrome.schema.json`, `chrome-copy.ts`, `chrome-copy-instruction.md`).

## Findings

N1 (nit): `findChromeCollisions` drops both the left and right entry per hit, so a normalized value shared k-fields-by-m-fields emits min(k,m) pairs, not every colliding field. Repro: A `footer_line` vs B `footer_line`+`strapline` sharing "Shared words across the whole network" reports only B's `footer_line` in `colliding_fields`; B's `strapline` stays equal and needs a second verify+repair round. Plan D1 reads "drop that left field" (left-side only enumeration), so this is a deviation from the planned algorithm. Verdict-weight: the repair contract stays correct (`colliding_fields` only ever names this site's fields, `peer_strings` only names peer values), convergence still holds because the loop reruns verify, and no done criterion demands single-round enumeration — cost is one extra repair cycle on a corner shape. Nit, not Fix.

N2 (nit): `repair-chrome.md` intro still says items name "site, route and field"; `chrome_copy_repeat` details carry site+field only, no route. Cosmetic wording drift.

## Notes for merge

- Peers contribute strings and never receive items (`affectedById` guard), mirroring `repeatFindings`; missing/unparseable chrome skips the cross-site pass while `checkChrome` covers the per-site finding (missing file still halts whole verify, pre-existing behavior).
- `chrome` kind already in `content-verify` ROUTE_KINDS, so repair routing needed no route change. `peer_strings` covers only colliding peer fields, so a rewrite could collide with a non-colliding field on a peer — same pattern as N1, converges next round.

## Re-check after check.fix r1 (head 36e53a6f3)

Repair diff vs prior reviewed head `c9cd273ec`: removes `right.splice(...)` from `findChromeCollisions` (only the matched left entry drops per hit, per plan D1), rewords the `repair-chrome.md` items sentence, adds one unit case for two same-value fields on one site.

- N1 confirmed fixed: my probe shape (A `footer_line` vs B `footer_line`+`strapline`, same normalized value) now emits all three directional rows; every colliding field on each site lands in `colliding_fields`, so one repair round ends clean.
- N2 confirmed fixed: `repair-chrome.md` now says items name site and field, with `chrome_copy_invalid` items additionally naming the route.
- New test is a real assertion on `findChromeCollisions` output, no mocks. 44 tests pass (dedupe-chrome 6, verify-network 38); `hooks:verify` rerun exits 0 at `36e53a6f3`.
- No defect introduced by the repair: peer-side duplicates now resolve to the map's last matching entry per hit (a leftover peer duplicate stays unreported until its owner or the peer rewrites, converging in the next round — acceptable, same semantics as before).

## Verdict: ready

Initial verdict was nits; re-check verdict is ready (B's F1 fixed, both my nits resolved, checks green at `36e53a6f3`).

## Merge record

- No outstanding changes; clean rebase onto `origin/main` `b5d232e1c` (no conflicts). Prior reviewed head `36e53a6f3`, resolved head `335404c3d`. The rebase lands on top of live-replay's #14 narrowing — `compareChromeStrings` signature unchanged and now carries the same 4-word `isRepeatable` filter, so the dedupe-layer filter no-ops exactly as plan D2 predicted.
- Rebased-head checks (`AKROGON_BASE=b5d232e1c`): `hooks:parity` 17/0; `contracts:verify` contracts: ok (pre-existing test-audit-backlink-portfolio warnings only); `hooks:selftest` 1947/0; touched-area tests 66 pass / 0 fail across dedupe-chrome, verify-network, chrome-repeat, chrome-copy; `hooks:verify` exit 0.
