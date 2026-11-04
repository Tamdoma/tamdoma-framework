# Plan: fair-share-candidates

Slot A synthesis from `brief.md` and `design.md`. Both openers pick candidate lists through one shared selector in `dilutor-opener.ts`: pass 1 exact capacity matching over the whole run, pass 2 round-robin extension from leftover capacity, every offered URL reserved, per-site disjoint lists including pending ideas, exhaustion halts before any write with per-filter counts.

## Decisions

- D1 (selector shape, locked Q3): one exported function `selectSwapCandidates(ideas, pendingBySite, tally)` in `dilutor-opener.ts`. `ideas` is the run's `SwapCandidateIdea[]` ordered config-site then replace-URL; each carries `site_id`, `replace_url`, `eligible` (the first citing page's eligibility order, already intersected by the caller over every citing page) and `linked` (URLs already linked on the citing pages). `pendingBySite` is `site_id -> pending dilutor_refresh candidate_urls` from `pendingIdeas(ctx.ledger, siteId)` (open entries only). `tally` is `loadSwapContext`'s projected tally (saved carriers plus pending candidate reservations). An edge `(i, u)` exists when `u ∈ eligible_i`, `u ≠ replace_url_i`, `u ∉ linked_i`, `u` is in no pending list of `site_id_i`, and `maySiteTakeUrl(baseTally, site_i, u)` — the one predicate where a saved or reserved carrier takes `u` free. Returns `{ lists, exhausted }`: `lists` keyed `${site_id}/${replace_url}` -> ordered candidate URLs; `exhausted` lists uncovered ideas with the four per-filter counts.
- D2 (pass 1 capacity model): max flow, src → idea(1) → (site,url)-cap-1 → url-slot(cap `3 - |carriers|`, only when the idea's site is not a carrier) → sink; carrier-site edges go (site,url) → sink directly (cap 1, bypasses the slot). Per-(site,url) cap-1 enforces the disjointness rule; url-slot cap enforces the 3-site projected cap; the bypass realizes "a site already carrying uses none". Dinic with fixed adjacency order (idea order, then each idea's `eligible` order) is the deterministic tie-break; the exact assignment is recorded from the first green run.
- D3 (pass 2): round-robin over ideas in run order; each turn appends the first `u` in `eligible_i` order that is not in `list_i`, is no other same-site idea's list or pending list member, and `maySiteTakeUrl` on the evolving tally; a successful append `admitDilutorUrls(tally, site_i, [u])`. Terminates after a full round with no append. Every append reserves (K2/K7).
- D4 (exhaustion diagnostics, 3a): when any idea is uncovered by pass 1, pass 2 does not run. The caller halts once naming every exhausted (site, replace_url) with four counts computed per idea against pass-1 state: `eligible_on_citing_pages` (eligible size), `after_linked` (drops replace_url and linked), `after_cap` (drops `!maySiteTakeUrl` on the base tally — includes same-site pending-list exclusions), `after_reserved` (pool URLs with a pass-1 reservation by another site — always 0 at uncovered ideas because a free slot would have been matched; emitted uniformly so the format is fixed).
- D5 (pending-pair skip before selection): both mains skip an idea whose `(site, replace_url)` already has a pending `dilutor_refresh` on `ctx.ledger`, exactly `rebalance-dilutors`'s current `pendingIdeas` skip moved before the selector; the `ideasFor` in-locker re-checks stay. Predeploy gains the same skip (its existing `ideasFor` check remains as the locked-ledger re-check).
- D6 (`REBALANCE_SAME_CANDIDATES` stays meaningful): the comparison runs on the final deterministic list; identical inputs give an identical ordered list under D2/D3, so an identical list still means "same pool, same outcome" and a differing list still names a changed pool worth retrying. No change beyond the new selection.
- D7 (idea building moves up): both mains build `(site, replace_url, eligible, linked)` for every idea in the run before the ledger write, call the selector once, halt on any exhausted idea, then `admitDilutorUrls` every offered URL into `ctx.tally` and `recordSwapIdeas` unchanged. `eligibleByKey` lookup and the `*_FIT_PAGE_MISSING` halts stay in the caller when building `eligible`.
- D8 (tests): red-first per standing design. New selector test file `dilutor-opener-select.test.ts`; new and rewritten cases in `predeploy-dilutor-swap.test.ts` and `rebalance-dilutors.test.ts` reusing their `stageNetwork` helpers (`makeRepo`/`writeConfig`/`writeLedger`/`writeSitemap`/`writePageFile`/`writeDilutorsJson`/`writeEligibility`/`runMain`). Commits adding a case to an existing file carry the `Test-Change: <path> <added case; no existing expectation changed>` trailer; commits rewriting existing expectations cite brief/design and the red reproduction.
- D9 (docs): no doc change. `dilutor-choice.md` describes the choice unit, not selection; runbook lines 47/49 stay accurate (same halts, same remedy); `write-satellite-content/SKILL.md` only tables the unit. No agent or human doc affected.

## Read-first paths

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — shared load/write spine; the selector lands here.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — idea building + filters to move behind the selector.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — same, plus targets/keepers and pending skip.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `DilutorTally`, `admitDilutorUrls`, `maySiteTakeUrl`, `projectedDilutorTally`, `dilutorKeepers`, `DILUTOR_MAX_SITES_PER_URL`.
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts`, `rebalance-dilutors.test.ts`, `run-in-process.ts` — fixture spine.
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` `applyDilutorSwaps` — consumer requiring disjoint same-site lists.
- `learnings/LESSONS.md` — no dilutor lesson applies; 2026-09-13 bun-test `./` prefix applies to proof commands.

## Needed interfaces

```ts
interface SwapCandidateIdea {
  site_id: string;
  replace_url: string;
  eligible: string[];   // first citing page order, caller-intersected
  linked: ReadonlySet<string>;
}
interface SwapCandidateExhausted {
  idea: SwapCandidateIdea;
  counts: { eligible_on_citing_pages: number; after_linked: number; after_cap: number; after_reserved: number };
}
function selectSwapCandidates(
  ideas: SwapCandidateIdea[],
  pendingBySite: ReadonlyMap<string, string[][]>,
  tally: DilutorTally
): { lists: Map<string, string[]>; exhausted: SwapCandidateExhausted[] }
```

## File/criterion checklist

Serial-solo run: every wave holds one unit.

- Wave 1 — U1 tests (owns `.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts`, `predeploy-dilutor-swap.test.ts`, `rebalance-dilutors.test.ts`): all cases below, committed red before product code. No shared test resource (each test builds its own tmp repo).
- Wave 2 — U2 selector (owns `dilutor-opener.ts`): `selectSwapCandidates` + the pass-1 max-flow + pass-2 round-robin + counts. Lands after U1.
- Wave 3 — U3 wiring (owns `predeploy-dilutor-swap.ts`, `rebalance-dilutors.ts`): mains build ideas incl. the D5 skip, call the selector, halt on D4 counts, `admitDilutorUrls` then `recordSwapIdeas`. Lands after U2 (imports its export).

Doc line: no agent or human doc changes (D9).

## Criterion → observation → proof

### C1 (brief 1): seven citing never-deployed sites, one dead URL, enough under-cap URLs

Observation: after `main` exits 0, the new cycle holds one pending `dilutor_refresh` per citing site, each `candidate_urls` non-empty, and the projected tally over saved files plus the ledger's pending candidate lists has no offered URL on more than 3 sites while the dead URL's saved carriers are unchanged. Catches: first-three-greedy starvation (#523 `PREDEPLOY_NO_CANDIDATES`). Size: seconds. Rerun: any change to `dilutor-opener.ts`, `predeploy-dilutor-swap.ts`, `dilutor-contract.ts`.

Tests:
- T1 (new, predeploy): 7 sites, each one citing page over DEAD, 7 zero-carrier candidates eligible to all. Assert exit 0, 7 ideas each non-empty, `projectedDilutorTally` recomputed over saved + ledger ≤ 3 sites for every URL in the run, every `04-content/dilutors.json` byte-identical. Red on main: site-4 starves (`PREDEPLOY_NO_CANDIDATES`), since sites 1–3 reserve every shared URL.
- T-direct matching+disjointness (new, `dilutor-opener-select.test.ts` d1): ideas s4 {P,Q}, s5 {P} with P,Q each at 2 carriers -> coverage forces s4->Q, s5->P. Red on main: export missing (module does not exist).

Condition trace (D1/D2):
- "one candidate whenever an assignment exists" — a matching covering every idea exists iff one URL each is assignable; max flow covers iff possible. Case: T1/T2 red on main. Temporary-edit check: remove the carrier-bypass edge in D2 and T5 goes red (recorded below).
- "no URL offered ends on more than 3 projected sites" — url-slot cap in D2 plus T1's recomputed tally assertion.
- "dead URL's existing carriers unchanged" — T1 byte-compare.

### C2 (brief 2): greedy pick would block a valid assignment

Observation: exit 0 and both ideas' `candidate_urls` non-empty with the split the deterministic algorithm returns (recorded at green). Catches: greedy order leaving the later site nothing. Size: seconds. Rerun: same as C1.

Test:
- T2 (new, predeploy): sites 1–4; site-3 eligible {A,B}, site-4 eligible {A}; A and B each saved on 2 non-citing carriers. Valid split is forced: site-4→A, site-3→B. Assert exit 0, site-4 list [A], site-3 list [B]. Red on main: site-3 takes [A,B], reserves both, site-4 halts.

### C3 (brief 3): rebalance fair share and same-site disjointness

Observation: exit 0; every non-keeper idea gets a non-empty `candidate_urls`; no two ideas of one site (including pending ideas held before the run) share a URL. Catches: whole-list reservation starving later sites (#510) and `applyDilutorSwaps` half-applied swaps (final-check B). Size: seconds. Rerun: same as C1.

Tests:
- T3a (new, rebalance): several over-cap URLs and a starved non-keeper in one run. U sits on s1-s5 (non-keepers s4,s5); V sits on s1,s2,s3,s5 (non-keeper s5). NEW_P, NEW_Q each saved on s6,s7 (one slot each). s4 eligible [U,P,Q] -> idea-U pool {P,Q}; s5 eligible [U,P,Q] -> idea-U pool {P,Q} (V ineligible), idea-V pool {U,P,Q} (U carrier-reuse, s5 saved-carries U). Red on main: s4's greedy list [P,Q] reserves both, s5's idea-U starves -> `REBALANCE_NO_CANDIDATES` (observed). Fixed: pass-1 splits P/Q between s4 and s5-U, s5-V takes U by bypass; pass-2 extends s5-V? No — s5's lists must stay disjoint, so s5-V stays [U] while s4 and s5-U extend. Assert exit 0, every non-keeper idea non-empty, s5's two idea lists share no URL; exact lists recorded at green.
- T3b (new, rebalance, pending disjointness): site-4 non-keeper for U, holds a pending idea reserving U_PEND; U's pool is {U_PEND, NEW_T}. Assert the new list is [NEW_T]. Red on main: pending candidates are offered to the new idea ([U_PEND, NEW_T]).
- T3c (rewrite, rebalance 'criterion 1 same-site arm'): site-4 sole non-keeper for U and U2, both saved on site-4 (carrier reuse offers the partner URL to each idea). New contract: disjoint lists — assert firstList[0]=U2, secondList[0]=U and the lists share no URL (pass-2 split recorded at green). Red on main: today both list [.., NEW_A, NEW_B] sharing NEW_A/NEW_B.
- T-append (rewrite, predeploy 'criterion 3'): the second failed URL's idea must not re-offer the pending idea's reserved URLs; after run 1 the fixture widens fit (new citation NEW_D bound into eligibility — the Q2 remedy path) so a free candidate exists, assert the second list is [NEW_D]. Red on main: second idea re-offers [NEW_A, NEW_B, NEW_C] which the pending idea reserved.
- T-direct d3 (new): two ideas on site s, one shared candidate u plus private options -> returned lists disjoint. Red on main: export missing.
- Existing 'criterion 2' test (a first site's reservation denies the second) stays: cap logic keeps that behavior green.

Condition trace:
- "no two ideas of one site share a candidate" — (site,url) cap-1 node in D2 (pass 1), the disjoint check in D3 (pass 2), pending lists excluded in D1. Cases: T3c, T3b, T-direct d3.
- "every offered URL is reserved" — D3 admits each append; T1's projected tally proves reservations land.

### C4 (brief 4): exhaustion halts before any write with per-filter counts

Observation: stderr names each exhausted site with `replace_url` and the four counts; ledger byte-identical. Catches: halting on the first exhausted site (hiding a second) and diagnostics without counts. Size: seconds. Rerun: same as C1.

Tests:
- T4a (new, predeploy): 6 config sites; sites 2, 4, 6 cite DEAD. site-2 pool {A} (A one free slot), site-4 pool {A,B} (B at-cap), site-6 pool {D} (D at-cap). Uncovered = site-4 and site-6; covered site-2 not named. Assert stderr names `site-4` and `site-6` (not `site-2`), shows `eligible_on_citing_pages=2` and `=1`, `after_cap=1` and `=0`, `after_reserved=0`, ledger byte-identical. Red on main: halts on first exhausted site (site-4) with the old message, no counts.
- T4b (extend, rebalance 'empty candidate set' test): keep site/URL asserts, add the four count fields in stderr (`after_cap=0`, `after_reserved=0`), ledger byte-identical. Red on main: no counts today.
- T-direct d4 (new): two ideas, no full matching -> `exhausted` names both with counts per filter. Red on main: export missing.

Condition trace:
- "names each exhausted site" — T4a asserts both sites; T-direct d4 asserts all uncovered ideas reported, not the first.
- "writes nothing" — ledger byte-compare in T4a/T4b.
- "counts after each filter" — count fields asserted.

### C5 (brief 5): a saved carrier is offered its URL without cap cost

Observation: exit 0 and the carrier's list contains its saved URL even at cap. Catches: carrier edges consuming slots (regression in the new model). Size: seconds. Rerun: same as C1. Keep-criterion: holds on main, so the condition-case red is shown by temporary edit (discarded, output recorded below).

Test:
- T5 (new, predeploy): site-4 saved-carries U on page-b, cites DEAD on page-a; U over cap (4 saved carriers) and eligible on the citing page; W also eligible. Assert exit 0 and site-4's list contains U (exact list recorded at green).
- Temporary edit for red: in `predeploy-dilutor-swap.ts`, replace `maySiteTakeUrl(ctx.tally, siteId, url)` with `!ctx.tally.has(url)` — site-4 loses U, assertion fails. Red output recorded below.
- T-direct d2 (new): carrier-site edge bypasses the slot; carrier idea takes its URL while a second idea takes the last slot URL. Red on main: export missing.

## Red-run record

All reds observed through `akrogon run-check` on the unmodified scripts (test commit `94957d943`, leaf branch `fair-share-candidates`).

- `check select-red: 1` (check-select-red-1793654157161-540586.log): `SyntaxError: Export named 'selectSwapCandidates' not found in module .../dilutor-opener.ts` — all five direct tests red on the missing export.
- `check predeploy-red: 1` (check-predeploy-red-1793654254451-543098.log) plus `check predeploy-red-2: 1` (check-predeploy-red-2-1793654309943-545122.log):
  - T1 fair-share: `HALT: PREDEPLOY_NO_CANDIDATES: site-4 has no eligible replacement for https://old.example/res` — sites 1–3 reserve every shared URL, site-4 starves (#523 reproduced).
  - T2 greedy-blocked: same halt — site-3's list [NEW_A, NEW_B] reserves both slots, site-4's {NEW_A}-only pool empties.
  - T4a exhaustion: stderr is `HALT: PREDEPLOY_NO_CANDIDATES: site-4 ...` only — site-6 never named, no count fields (halts on first exhausted site).
  - T5 carrier: green on main (keep criterion; temporary-edit red below).
  - Rewritten criterion-5 reservation test: green on main (contract unchanged for that scenario).
  - Rewritten criterion-3 append test (`check predeploy-red-3`, check-predeploy-red-3-1793654495487-550911.log): `Expected [NEW_D], received [NEW_A, NEW_B, NEW_C, NEW_D]` — the second idea re-offers URLs the pending idea already reserved for the site.
- `check carrier-bypass-red: 1` (check-carrier-bypass-red-1793654272942-543751.log): temporary edit replacing `maySiteTakeUrl(ctx.tally, siteId, url)` with `!ctx.tally.has(url)` in `predeploy-dilutor-swap.ts` turned T5 red — `Expected to contain "https://old.example/shared", Received ["https://new.example/w"]` — proving the carrier-reuse condition is covered. Edit discarded after the run.
- `check rebalance-red: 1` (check-rebalance-red-1793654267143-543478.log):
  - T3a: `HALT: REBALANCE_NO_CANDIDATES: site-5 has no eligible replacement for https://old.example/shared` — site-4's [P,Q] list reserves both free slots, site-5's U idea starves (#510 shape).
  - T3b pending disjointness: `Expected [NEW_T], received [U_PEND, NEW_T]` — a pending idea's reserved URL is re-offered to a new same-site idea.
  - T3c same-site arm rewrite: `Expected to not contain "https://new.example/a", received [shared, a, b]` — both ideas on site-4 share NEW_A/NEW_B today.
  - T4b counts: stderr has the old message `HALT: REBALANCE_NO_CANDIDATES: site-4 ...` with no `eligible_on_citing_pages=` fields.

## Done-mapping

- Criteria 1–5 each map to the tests above; `framework:verify:cheap` remains the blocking `checks` command over the whole change (named by the brief's `checks` scope — blocking checks `cheap` per repo config; run at merge).
- No new proof machinery: tests reuse `runMain`/fixture helpers; `akrogon run-check` wraps `bun test` which exists at base.

## Serial-solo note

Three units, each in its own wave (U2 imports nothing new but must exist before U3's imports resolve; U1 must land first as red tests). All waves single-unit -> serial-solo: A implements the plan itself.
