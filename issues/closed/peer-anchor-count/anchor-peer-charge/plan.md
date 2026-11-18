# Plan: anchor-peer-charge

Sources: `brief.md`, `design.md` (same folder). Bug: `assignSiteAnchors` counts peer draws twice — once inside `deficit(type)` via `usedSoFar` (fed from `usedByPeers`), again via `peerCapacity` subtracted in `poolLeft`, `partialLeft`, `brandedLeft`. The fix removes the second charge.

## Read-first

- `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` — `assignSiteAnchors` (lines ~519-586), `peerState` (~291), `usedByPeers` construction (~1473), `checkDrift` (~346-422, the `04-content/link-plan.json` page-entry branch).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `largestRemainder`, `ANCHOR_ORDER` (`['branded','partial_match','naked','exact_match']`), `allocateSiteLinks` (which page carries `client_link` and `anchor_summary`).
- `.claude/skills/arch-plan-satellite-network/anchor-allocation.md` — the doc describing the allocation; no peer-charge sentence exists there yet.
- `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` — existing anchor unit tests (~2305-2375), `setupNetwork`/`pushCycle`/`publishAll`/`planError` helpers, snapshot-write pattern at ~2002-2020.
- `learnings/history/2026-10-29-drift-locked-plan-values-fix-at-consumer.md` — lesson 245: snapshot-covered plan values are drift-locked; exactly the PLAN_DRIFT surface this leaf's open question probes.
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts`, `deployed-set.ts` — snapshot coverage = current revision under `deployed/<site>/revisions/<rev>/tree/`; snapshot existence alone marks the network live.

## Decisions

- D1: `deficit(type) = max(0, desired - usedSoFar)` is the only peer charge. `poolLeft = poolDeficit`, `partialLeft = deficit('partial_match')`, `brandedLeft = min(poolLeft, deficit('branded'))`, `nakedLeft = min(poolLeft - brandedLeft, deficit('naked'))`. `peerCapacity` is kept only for the home-site halt's `peerCapacity.home === 0` clause (D2); `affectedCapacity` stays for the halt payload. No other use remains.
- D2: keep `peerCapacity.home === 0` in the `partial_match needs a home site` halt (design correction, C over D,E): halt only when the network has no home site anywhere. Reason kept verbatim: a config shift after peers drew can leave a partial deficit with a peer home.
- D3: the two exhaustion halts gain the recovery sentence: `unplaceable('rank sites need branded; change anchor_distribution or the affected set')` and `unplaceable('footer sites need branded or naked; change anchor_distribution or the affected set')`. The `partial_match needs a home site` and `exact_match has no placement` reasons stay verbatim (criterion 3 pins the first; the second is a config defect, not an exhaustion).
- D4: function comment rewritten to "peers' recorded anchor_summary already spent part of the deficit through usedSoFar; affected sites take what is left"; the stale "Peers spent deficit in doc order …" inline comment is deleted (its rule no longer exists). `anchor-allocation.md` step 2 gains one sentence: peers' recorded `anchor_summary` sums subtract from desired counts once; placements are not charged. `SKILL.md` has no peer-charge text — no edit.
- D5 (design open question, resolved): a live update replan trips `PLAN_DRIFT` on `04-content/link-plan.json` for a snapshot-covered affected site whose recorded anchor differs from the corrected derivation — `checkDrift` compares snapshot link-plan page entries canonical-equal. Sites without a published snapshot (`currentSnapshot` → null) get no `checkDrift` call and update silently with the corrected anchor. Recorded limitation: a deployed network whose recorded plans carry the double-charged anchor halts `PLAN_DRIFT` on the first update cycle over those sites; recovery is operator-side (correct or remove the stale snapshot record), not a planner fallback — drift-locked values stay drift-locked per lesson 2026-10-29. Proven on a fixture only (design bound); no client network is touched.
- D6: the existing test `anchor fallback beyond the deficit cycles placeable types, never exact_match` is rewritten per design/signpost 4a: its `peerCapacity`-charged expected map pinned the double charge. It now asserts the corrected assignments, desired network totals, and that every affected home lands a placeable type.
- D7: proof boundary. Criteria 1-4 are `assignSiteAnchors` unit proofs (call it with `placements`, affected `siteIds`, `usedSoFar` = what `runPlan` builds from peer `anchor_summary` sums — the real boundary for the allocator). The PLAN_DRIFT question is an e2e `runPlan` fixture proof (snapshot coverage is a `runPlan` property).

## Interfaces

None new. Unchanged: `assignSiteAnchors` signature; `runPlan` still builds `usedByPeers` from `peerState().drawnAnchors` and is the only peer count.

## Waves

Serial-solo: a single unit; no workers.

- U1: `.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts` (`assignSiteAnchors` body + comments), `.claude/skills/arch-plan-satellite-network/anchor-allocation.md`. Tests already committed (below). Docs affected: `anchor-allocation.md` (one sentence). Agent docs: none.

## Test checklist (committed before product code, one commit)

All in `.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts` (existing file; `Test-Change` trailer names added cases + rewritten case, no other expectation changed):

1. `the #631 shape: drawn peers leave one branded, and an affected rank site takes it` — criterion 1. Placements: 6 sites = 1 affected rank + 5 peers (4 footer + 1 home, so the open partial deficit holds the kept clause); every peer's recorded anchor_summary sums to 1 — `usedSoFar = {branded:3, partial_match:2}`; mix gives desired `{4,1,1}` on 6 sites, branded deficit exactly 1. Asserts `anchors.get('site-r') === 'branded'`, `anchors.size === 1`. (Corrected under review-B F1: an earlier shape left deficit 2 and let peers draw 2 of 5 anchors, violating the one-anchor-per-site summary contract.)
2. `peers holding every desired branded halt the affected rank naming anchor_distribution` — criterion 2. Placements: 1 affected rank + 5 peer footers; `usedSoFar = {branded:5}` = desired branded. Asserts `ANCHOR_MIX_UNPLACEABLE`, `rank sites need branded`, `anchor_distribution`, `affected`.
3. `a partial_match deficit with a peer home but no affected home plans; with no home anywhere it halts` — criterion 3, two cases. (a) affected {1 rank, 1 footer}, peers {1 home drew partial, 2 footer}; partial deficit 1 → returns, valid assignments. (b) same but the home peer becomes a footer and `usedSoFar.partial_match` drops to 0 → halts naming `partial_match needs a home site`.
4. `spent peers leave the deficit for affected sites: counts reach desired and home leftovers stay placeable` — criterion 4 + rewritten fallback test (two scenarios inside one test: 8-site fixture A {2 footer + 2 home peers drew 4 branded; 4 affected homes} asserts the corrected `[partial,partial,branded,naked]` map and totals reaching desired; 11-site fixture B {6 peers drew 5 branded + 1 partial; 5 affected homes} asserts totals, every assignment placeable, never `exact_match`). No-peers case is already covered by `anchor mix: rank takes branded …`; suite-green is covered by criterion 4's suite command.
5. `an update replan halts PLAN_DRIFT on a snapshot-covered link-plan whose recorded anchor differs` — design open question D5. e2e: `setupNetwork(twoCityConfig)` → `runPlan` → `publishAll` → mutate only `site-1`'s snapshot-tree `04-content/link-plan.json` (the `client_link`/`body_link_planning` anchor fields to `exact_match`, `anchor_summary` to `exact_match:1`) and restamp `snapshot.json` `tree_hash` → `pushCycle` site-1 → `planError` asserts `PLAN_DRIFT` + `04-content/link-plan.json` + the linked page slug. Mirrors the pooled-slug snapshot-write pattern.

## Criteria → proof mapping

Observed proof results (this pass, worktree head):

- C1 (rank plans with branded): test 1; `bun test --isolate --timeout=30000 -t '#631 shape' ./.claude/skills/arch-plan-satellite-network/test/network-plan.test.ts`. Red on the pre-fix allocator with the committed fixture: `ANCHOR_MIX_UNPLACEABLE ... needed {branded:1,naked:1} "reason":"rank sites need branded"` (check `t1-red-deficit1-v2`, exit 1); green under the fix (checks `t1-green-fixed`, `anchor-criteria-checkfix`, exit 0). Size: seconds. Rerun: any change to `assignSiteAnchors` or `largestRemainder`.
- C2 (exhausted-branded halt + recovery text): test 2; `-t 'desired branded'`. Red on head: halt fires but the message lacks `anchor_distribution` (check `anchor-criteria-red`, exit 1); green under the fix. Size: seconds.
- C3 (peer-home partial no-halt / no-home halt): test 3; `-t 'partial_match deficit'`. Case (a) fails on head through the footer-halt symptom of the same double charge (check `anchor-criteria-red`) and is red under the isolated clause violation (check `partial-home-clause-break`, exit 1 — clause deleted with the fix applied, message `partial_match needs a home site`); green under the fix with the clause kept. Case (b) halts on head and after. Size: seconds.
- C4 (fresh-parity + spent-peers totals + placeable-only + suite green): test 4 plus the existing suite. Red on head: fixture A receives `[branded, partial_match, naked, branded]` under the double charge vs the asserted `[partial_match, partial_match, branded, naked]` (check `anchor-criteria-red`, exit 1). Green under the fix: `anchor-criteria-green2`, and the whole skill suite `bun test --isolate --timeout=30000 ./.claude/skills/arch-plan-satellite-network/test/` — 290 pass, 0 fail, 13 files (check `skill-suite`, exit 0; network-plan.test.ts alone 113 pass in check `network-plan-suite`). Size: seconds for units, ~2 min for the suite.
- D5/Q1 (PLAN_DRIFT on recorded-anchor divergence): test 5; `-t 'recorded anchor differs'`. Green on head documenting unchanged drift semantics (check `plan-drift-q1-base`, exit 0). Deliberate-break red: skipping the `04-content/link-plan.json` drift compare completes the replan — `plan completed` instead of PLAN_DRIFT (check `plan-drift-q1-break`, exit 1). Size: <1 min.

## Decision-condition checks (temporary edits, run and discarded this pass)

- C3/D2: deleted `peerCapacity.home === 0` with the deficit fix applied → test 3 case (a) halted `partial_match needs a home site` (check `partial-home-clause-break`, exit 1). Without the clause the guard fires on every network whose partials all landed on peers; kept per the design correction.
- D5: skipped the `04-content/link-plan.json` branch in `checkDrift` → test 5's replan completed instead of halting (check `plan-drift-q1-break`, exit 1). The mutated page entry differs only in anchor fields; the canonical-equal compare is the observer.
- C1/D1: no temporary edit needed — head is already red under the double charge (the criterion's red-before/green-after shape).

## Grant/env notes

No grants, no env, no paid/live operations — every proof is a fixture unit test or an in-process `runPlan` on temp roots. `akrogon status` shows `env_names: []`; no `Missing:` lines. Lessons consulted: LESSONS.md line 245 (drift-locked plan values) — consistent with D5's recorded limitation, no transfer needed.
