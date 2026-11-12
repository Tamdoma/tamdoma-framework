---
worker: 2
unit: U2
commit: 042178b70b
check: "check u2-build: 1 implementation/check-u2-build-1794415080372-1823486.log"
status: mismatch
---

# Worker 2 — U2: build gate in renderSites + docs

## Changed files and reasons

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` — seated the gate verbatim per brief §4: `gateNetworkText` (artifactRoot/ledger/config/workedSiteIds=targets/rendererUpgrade) immediately after the `assertBodyBindings` try/catch and before `resolveTargetVersions`; `writeDesignRequests` only when `inputFailures` is empty; `RenderNetworkHalt` `NETWORK_TEXT_INPUT` over `NETWORK_TEXT_REPEAT`. Imports for `gateNetworkText`, `gateReport`, `writeDesignRequests` added in the file's existing style.
- `.claude/skills/dev-render-satellite/SKILL.md` — one sentence in the halt-list line adding `NETWORK_TEXT_REPEAT`/`NETWORK_TEXT_INPUT` and their seat.
- `.claude/workspaces/seo/satellite-network/runbook.md` — one Rework-table row mapping `NETWORK_TEXT_REPEAT` to the carrier-named entry phase (cycle-pages via `/satellite-republish`, photo via corrected placements reply).

## Tests run

- `bun run skills:typecheck` — exit 0.
- `akrogon run-check --name u2-build -- bun test --isolate ./.claude/skills/dev-render-satellite/test/text-gate.test.ts` — **5 pass / 2 fail**:
  `check u2-build: 1 implementation/check-u2-build-1794415080372-1823486.log`

## Mismatches (locked surfaces, outside U2's files)

Per brief §5 (a red test after correct seating is a mismatch return), the two reds trace to surfaces U2 does not own:

- **M1 — gate.ts widens the required set beyond plan D3.** `gateNetworkText` computes `required = workedSiteIds ∪ writable ∪ builtSiteIds`, where `writable` is every *affected* non-live site. Plan D3 defines the required set as `workedSiteIds ∪ builtSiteIds` — `writable` is a caller-side concern (D10/D11 pass it through `workedSiteIds`). With `--sites site-3,site-4`, affected building site-8 lands in `writable`, becomes required+live, and its dropped `home-display.json` emits `NETWORK_TEXT_INPUT`. Reproduced directly: `gateNetworkText({workedSiteIds:['site-3','site-4']})` on the fixture returns `inputFailures:[{siteId:'site-8',file:'site-8/04-content/home-display.json',reason:'missing'}]`. Fails test "an unbuilt non-worked site with a missing late source does not refuse" (criterion 3b).
- **M2 — locked fixture writes `not_found.return_link: 'Home'` identically on all 10 sites.** `return_link` is a label field: `findChromeCollisions` flags it at any word count, so `gateNetworkText` returns 81 carrier chrome pairs on the intended-clean network — `NETWORK_TEXT_REPEAT` on every build that survives to the gate. This independently fails the same test's `not.toContain('NETWORK_TEXT_REPEAT')` assertion and the design-lane test's final clean-build assertions. The fixture's other chrome fields carry per-site text (`'Footer line for ' + spec.siteId`, `'Menu ' + spec.siteId`); only `return_link` is identical, so it reads as an overlooked constant. The alternative (the gate exempting label-field pairs) contradicts the shipped `verify-network`/short-label-variety semantics D5 mirrors.
- **M3 — the design-lane test is unpassable on this HEAD regardless.** `runDesignPrep` exits through `emitPlanOnly` (the fixture stages no `00-network/homepage-directions.json`), so `homepage-design-blocked.json` is `[]` not `['site-9']` and `network-plan.json` lands in the handoffs dir the test expects empty. The cleared-repeat half also needs plan D11's G7 recompute inside `design-prep.ts` (U4b owns it; `grep` finds no `gateNetworkText`/`designReasonsForSite` there). Test "the gate-written request blocks a spent carrier and a cleared repeat emits no repair then builds past the gate" needs U4b's code plus fixture directions to pass.

## Known limitations

- The seat is committed and green on criteria 1-2, 4 (request-write side), 6 and 8; tests covering criterion 3b and criterion 5 stay red until M1-M3 resolve (gate.ts required-set fix per D3, fixture `return_link` distinctness, and U4b's design-prep G7 + directions staging).
- `resolveRendererVersion` is called by the gate for every required site before `resolveTargetVersions`; for a `renderer_upgrade` pinning a fresh site below `PACKAGE_MIN_RENDERER` it halts `SITE_PACKAGE_VERSION_UNSUPPORTED` at gate time — earlier than the post-gate package pre-pass would. Same code path, same halt, earlier seat (consistent with D1's before-any-write ordering).

## Unverified criteria

- Criterion 3b (unbuilt non-worked missing source) — fails on M1 (and M2).
- Criterion 5 (cleared repeat emits no repair; build proceeds) — fails on M2 and M3.
- All other brief §2 criteria verified by the run above (5 tests green).

