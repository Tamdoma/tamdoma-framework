# Fork notes: cover-rule (slot C)

Independent position on `forks/cover-rule.md` (`Tamdoma/tamdoma-framework#1008`).

---

## Q1 · Which covering window does each unfixed planned page get?

### Pick, reason, and cost
- **Pick:** **1a — Least-used covering opening** (with one shared `pickLeastUsed(pool)` helper over `openingCounts: Map<string, number>` so fixed windows, planned pages, and non-planned pages run on a single selection primitive).
- **Reason:**
  - Directly removes three pieces of special-case code in `assignRankedWindows` (`.claude/skills/_shared/libraries/ranked-window.ts:41-44, 76-99`): `coverWindow`, `fixedCovers`, and `coverTarget`.
  - One rule produces distinct openings first (count `0` wins in `candidates` order), respects fixed peer openings (fixed windows increment `openingCounts`), and balances repeats evenly once distinct covering openings are exhausted (Signpost 2a).
  - For the #1008 shape (`n = 11`, `clientRank = 4`), sorted `candidates` puts covering windows in order `{4,5}`, `{3,5}`, `{2,5}`, `{1,5}`. Three unfixed planned pages receive `{4,5}`, `{3,5}`, `{2,5}` — all covering rank 4, all distinct openings. A 4th gets `{1,5}`, and a 5th wraps cleanly to `{4,5}`.
  - For tail-adjacent mid-rank clients (e.g., `n = 6, clientRank = 4` or `n = 11, clientRank = 11`), sorted `candidates` puts the full 5-item window (`{2,5}` / `{7,5}`) ahead of the clamped 3-item stub (`{4,3}` / `{9,3}`) that `coverWindow` previously forced.
  - Using the same `pickLeastUsed` over `nonCovering` (falling back to `candidates` when `nonCovering` is empty) also simplifies the non-planned branch while remaining byte-identical whenever unused non-covering openings remain.
- **Cost:**
  - Replaces `usedOpenings: Set<string>` with `openingCounts: Map<string, number>` (same O(1) lookup, negligible complexity).
  - On tail-adjacent mid-rank orders where `rank + 4 > n` (e.g., `n = 6, rank = 4`), the first planned page shifts from the old `coverWindow` 3-item stub (`{4,3}`) to the first covering candidate (`{2,5}`); existing shipped briefs remain unaffected because fixed windows are preserved (Signpost 5a).

### Rejected options
- **1b (First unused covering opening, else `coverWindow(rank)` every time):** Keeps `coverWindow` alive even though every `coverWindow(rank, n)` is already an element of `candidates`. Worse, on repeat overflow (e.g., 6 planned pages with 4 covering openings) it stacks every repeat onto a single opening (`3, 1, 1, 1`) instead of balancing (`2, 2, 1, 1`), and on tail-adjacent ranks it falls back to a clamped 3-item window when 5-item covering candidates exist. Two rules where 1a needs one.
- **1c (Cycle `k mod m` over covering candidates):** Ignores fixed windows. If a deployed peer site already holds covering candidate `0` (e.g., `{4,5}`), an update cycle with one new affected planned page (`k = 0`) assigns `{4,5}` and collides with the peer even when `{3,5}`, `{2,5}`, `{1,5}` are unused, breaking fixed-window opening reservation (`prepare-briefs.ts:823-826`). Also requires a separate counter `k` parallel to opening tracking.

### Evidence
- **Tier 1** — `.claude/skills/_shared/libraries/ranked-window.ts` `coverWindow` (`:41-44`), `assignRankedWindows` (`:46-102`), `openingKey` (`:38-39`), `windowContains` (`:33-34`), `checkRankedList` (`:113-184`), inspected 2026-12-03: `coverWindow` is private and only called at `:90`; every `{ start: min(rank, max(1, n-2)), length: min(5, n-start+1) }` is already generated in `candidates` (`:61-65`); `fixedCovers` (`:76, 81, 88`) and `coverTarget` (`:87-91, 93`) are the exact root cause of #1008; `checkRankedList` (`:166-182`) already handles covering windows (in-list link) and stored excluding windows (prose link) with no changes needed.
- **Tier 1** — `.claude/skills/write-satellite-content/scripts/assemble-page.ts` `assemble` (`:510-526`) and `.claude/skills/write-satellite-content/subroutines/targeted/page-kind-topn_list.md` (`:21, 29`), inspected 2026-12-03: both already accept any covering `ranked_window` and keep the excluding-window prose path for stored briefs.
- **Tier 2** — `issues/chart/ranked-window-coverage/INTAKE.md` (`#1008`) and `forks/signposts.md` (Signposts 1a, 2a, 5a), 2026-12-03.

### Pitfalls and removals
- **Pitfall 1: `clientRank === 0` (client missing from `order`) yields an empty `covering` pool.** At `ranked-window.ts:74`, `order.indexOf(clientName) + 1` returns `0` when absent; `candidates.filter(c => windowContains(c, 0, n))` is `[]`, so picking min over it would return `undefined`.
  - *Removal:* Guard planned-page pool selection with `covering.length > 0` (equivalently `clientRank >= 1`); fall back to `nonCovering.length > 0 ? nonCovering : candidates`, matching current behavior.
- **Pitfall 2: Short orders where every candidate covers the client (`nonCovering` is empty, e.g., `n = 4, rank = 4` or `n = 5, rank = 3`).** If an unfixed non-planned page precedes an unfixed planned page in `group`, a single-pass loop lets the non-planned page claim `candidates[0]` before the planned page.
  - *Removal:* Assign unfixed planned pages before unfixed non-planned pages (two tiny filters over `group`, or a two-pass loop), so planned pages always take candidate-order priority on short orders while still avoiding fixed openings.
- **Pitfall 3: Stale comment in `ranked-window.ts:3-4`.** The file header still says "one planned page covers the client's earned rank".
  - *Removal:* Update the header comment in `ranked-window.ts:1-7` alongside the code change so the contract comment matches the implementation.
- **Pitfall 4: Fixed window with `length === 3` at `start = s` has a 3-provider `openingKey`, while candidate `{ start: s, length: 5 }` has a 4-provider `openingKey` (`ranked-window.ts:38-39`).** Because the keys differ in length, a fixed `{4,3}` does not increment the count for `{4,5}`. This is pre-existing `openingKey` behavior, not new to 1a; note it and do not widen `openingKey` semantics unless a separate defect requires it.

### Questions the fork does not ask
1. Should `pickLeastUsed` also govern non-planned pages on repeat overflow (replacing `candidates.find(!used) ?? candidates.find(!contains) ?? candidates[0]`), unifying both page types onto one 5-line helper? (Recommended: yes — zero behavior change when unused non-covering windows exist, and cleaner + fairer when they overflow.)
2. On short orders where `nonCovering` is empty (`n <= 5` with mid/tail client), should planned pages claim before non-planned pages so planned pages keep candidate-order priority? (Recommended: yes.)

---

## Q2 · Do prep and verify keep their own inventory builders?

### Pick, reason, and cost
- **Pick:** **2a — Keep both.**
- **Reason:**
  - The shared algorithm (`assignRankedWindows`) already has one implementation in `.claude/skills/_shared/libraries/ranked-window.ts`, satisfying Signpost 3a.
  - Inspecting `prepare-briefs.ts:827-852` and `verify-network.ts:525-555` side by side reveals **four real behavioral differences**, not just `fixedWindow`:
    1. **`fixedWindow` semantics:** Prep clears `fixedWindow` to `null` for affected sites (`prepare-briefs.ts:846-848`) because it is re-planning them; verify fixes `briefWindowAt` on *every* site (`verify-network.ts:548-549`) because it is checking committed pages against what prep wrote (falling back to `printedWindow` only for non-affected brief-less peers).
    2. **Staged `planRoot` resolution:** Prep routes `sitemap.json` and `link-plan.json` through `resolve(...)` (`planFile(opts?.planRoot, ...)`, `prepare-briefs.ts:747-751, 833, 836`) for predeploy re-plan forecasting while reading existing briefs/pages from `artifactRoot`. Verify has no staging overlay.
    3. **Error tolerance on peers:** Prep fails fast if a present `sitemap.json` is invalid or a peer `.md` fails to parse (`prepare-briefs.ts:310-313, 834-835`). Verify wraps `loadSitemap` in `try/catch { continue; }` (`verify-network.ts:531-535`) and `printedWindow` in `try/catch { return null; }` (`verify-network.ts:509-517`) so an unbuilt or malformed peer never halts verification.
    4. **Module boundary / purity:** `_shared/libraries/ranked-window.ts` is a pure library importing only `markdown-it`, `node-html-parser`, and `./ranked-list` (`:9-11`). Extracting an inventory builder there would drag filesystem I/O and 4+ skill contracts (`sitemap-contract`, `link-plan-contract`, `satellite-ledger`, `content-weaver-contract`) into `_shared/libraries`.
  - Both builders are ~25 lines and already call the single shared `assignRankedWindows`. Merging them into a callback-parameterized helper would stack indirection onto two small, clear, differently-specified loops and violates both the operator's simplicity instruction and #1008's scope.
- **Cost:**
  - Two ~25-line inventory loops remain in `prepare-briefs.ts` and `verify-network.ts` (along with the 7-line `briefWindow` field reader in each), so any future change to `RankedPageInventory` fields must update both callers (caught immediately by TypeScript's typechecker on `RankedPageInventory`).

### Rejected options
- **2b (Merge into one shared builder taking the fixed-window source as an argument):** Parameterizing only `fixedWindow` is insufficient because `resolve` (`planRoot`) and `try/catch` vs fail-fast sitemap/page reads also differ. Parameterizing all four differences turns a 25-line loop into an over-abstracted multi-callback helper outside #1008's outcome, with no bug fixed and no real simplification gained.

### Evidence
- **Tier 1** — `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` `briefWindow`/`writtenWindow` (`:301-313`), `planFile` (`:747-751`), `planRun` inventory loop (`:827-853`), inspected 2026-12-03.
- **Tier 1** — `.claude/skills/write-satellite-content/scripts/verify-network.ts` `briefWindow`/`briefWindowAt`/`printedWindow` (`:494-517`), `rankedInventory` (`:525-555`), `checkPage` (`:809-825`), repair brief synthesis (`:2426-2428`), `main` (`:2550`), inspected 2026-12-03.
- **Tier 1** — `.claude/skills/_shared/libraries/ranked-window.ts` imports (`:9-11`), inspected 2026-12-03.
- **Tier 2** — `forks/signposts.md` (Signpost 3a) and operator instruction (2026-12-03).

### Pitfalls and removals
- **Pitfall 1: Silent drift on `RankedPageInventory` fields between prep and verify.** Both callers construct `RankedPageInventory` literals independently (e.g., `clientName` is currently optional on `RankedPageInventory` at `ranked-window.ts:27`, though both callers pass it).
  - *Removal:* TypeScript already enforces every required field of `RankedPageInventory` across both callers; keeping both callers passing `clientName` (and pinning prep + verify in Q3 tests) catches any drift without merging the builders.
- **Pitfall 2: Verify's brief-less legacy path (`affected` site with no recorded `brief.ranked_window`) relies on `assignRankedWindows` matching prep's rule.**
  - *Removal:* Both callers share `assignRankedWindows`, so updating the library updates both prep and verify in lockstep (confirmed by updating `verify-network.test.ts:7686-7757` in Q3).

### Questions the fork does not ask
1. Both inventory builders check `plan.site_placement === 'rank' && plan.rank_topn_slug === page.slug` (`prepare-briefs.ts:845`, `verify-network.ts:547`), while `prepare-briefs.ts:275-277` also reads legacy 0.1.0 `planned_topn_slug`. Confirm 0.1.0 `planned_topn_slug` fallback is intentionally left out of inventory builders (consistent with Signpost 5a: no migration layer).

---

## Q3 · What proves the leaf, and what happens to the tests that pin the defect?

### Pick, reason, and cost
- **Pick:** **3b** — library-boundary tests in `ranked-window.test.ts` **plus** `prepare-briefs` (and `verify-network`) suite updates on the existing synthetic satellite fixture network (`prepare-briefs.test.ts` and `verify-network.test.ts`), asserting that written briefs and `link-rank-windows.json` cover every planned page.
- **Reason:**
  - Live test inspection shows `3a` alone is **insufficient to even pass `bun run test:satellite-content`** (`package.json:145`), because **three existing downstream tests** outside `ranked-window.test.ts` also pin the old single-cover / `fixedCovers` defect and will fail immediately once `assignRankedWindows` is fixed:
    1. `prepare-briefs.test.ts:2749-2800` (`distinct openings, one covering planned window, non-topn briefs carry no window`) — asserts `expect(covering.length).toBe(1)` and `expect(new Set(openings).size).toBe(briefs.length)` across 3 planned pages with a rank-1 client.
    2. `prepare-briefs.test.ts:2864-2892` (`a legacy peer reserves its printed opening without a recorded window`) — puts a deployed peer on `1..5` (rank-1 client) and asserts an affected *planned* page (`site-1/top-open`) gets `window.start > 1` (not covering rank 1).
    3. `verify-network.test.ts:7686-7757` (`a pre-change network is checked against the network-wide assignment and its repair briefs carry windows`) — asserts the second brief-less planned page `site-2/top-b1` gets `{ start: 5, length: 4 }` instead of `{ start: 1, length: 5 }`.
  - Meanwhile, `prepare-briefs.test.ts` already runs `runPrep(repo)` on a multi-site satellite fixture network inside `describe('ranked window assignment', ...)` (`:2682-2944`), yet **zero tests in the repo currently assert on `link-rank-windows.json`** (`prepare-briefs.ts:865-875, 987-992`), which is the exact artifact named in #1008's reproduction.
  - Adding the #1008 shape (11 providers, client rank 4, 3 rank-placement sites -> 3 covering windows with 3 distinct openings in both briefs and `link-rank-windows.json`) inside `prepare-briefs.test.ts` costs ~20 lines in a test file that must already be edited, requires no new fixture harness, and proves the full producer path (`prepare-briefs.ts` -> `assignRankedWindows` -> briefs + `link-rank-windows.json`) alongside `verify-network.ts` agreement.
- **Cost:**
  - Touches three test files (`ranked-window.test.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts`) instead of one — unavoidable regardless, because `prepare-briefs.test.ts` and `verify-network.test.ts` fail without updates.
  - Negligible runtime addition (~100 ms inside `bun run test:satellite-content`).

### Rejected options
- **3a (Own test at the library boundary only):** Leaves `prepare-briefs.test.ts` (two tests) and `verify-network.test.ts` (one test) red under `test:satellite-content`, and leaves `link-rank-windows.json` completely unverified at the `prepare-briefs` producer boundary named in #1008's reproduction.

### Evidence
- **Tier 1** — `.claude/skills/_shared/libraries/ranked-window.test.ts` `page()` (`:17-26`, no `clientName` option yet), `distinct openings across pages sharing an order, one covering planned page` (`:45-72`), `fixed windows are preserved and occupy their openings` (`:79-102`, specifically `:94-101`), inspected 2026-12-03.
- **Tier 1** — `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` `describe('ranked window assignment')` (`:2678-2944`, specifically `:2749-2800` and `:2864-2892`), inspected 2026-12-03.
- **Tier 1** — `.claude/skills/write-satellite-content/test/verify-network.test.ts` `describe('legacy ranked windows')` (`:7660-7758`, specifically `:7731-7752`), inspected 2026-12-03.
- **Tier 1** — `.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` `page-brief byte baseline` (`:2953-2986`) + `test/fixtures/page-brief-baseline/site-3/top-a.json` (`:119-132`): single 2-provider `topn_list` page (`{ start: 1, length: 2 }`), verified unaffected.
- **Tier 1** — `.claude/skills/write-satellite-content/test/verify-network.test.ts` `describe('ranked window verification')` (`:7494-7658`) and `cross-site-copy-rule.test.ts` (`:184-199`): verified unaffected (excluding-window prose branch stays pinned for stored briefs).
- **Tier 1** — `package.json:145` (`test:satellite-content` script runs `write-satellite-content/test/` and `ranked-window.test.ts` together); repo grep across `write-satellite-content/test/` confirmed zero existing tests read `link-rank-windows.json`, inspected 2026-12-03.
- **Tier 2** — `issues/chart/ranked-window-coverage/INTAKE.md` (`## Reproduction`: "`link-rank-windows.json` gives a covering window to the first planned page only"), 2026-12-03.

### Pitfalls and removals
- **Pitfall 1: `ranked-window.test.ts`'s `page()` helper (`:17-26`) omits `clientName`, so every existing unit test implicitly tests only `clientRank = 1`.**
  - *Removal:* Add optional `clientName?: string` to `page()` and test both mid-rank (#1008: `n = 11`, `clientRank = 4`, 3 planned pages -> 3 covering windows with distinct openings `{4,5}`, `{3,5}`, `{2,5}`; 5 planned pages -> even repeat balancing; fixed peer covering rank 4 -> planned pages still cover rank 4 while avoiding the peer's opening) and `clientRank = 1` (multiple planned pages all get `{1,5}`, repeat accepted; fixed peer covering rank 1 still gives planned page `{1,5}`).
- **Pitfall 2: Rewriting `prepare-briefs.test.ts:2864-2892` (`a legacy peer reserves its printed opening without a recorded window`) carelessly could lose coverage of legacy-peer opening reservation.** Currently it puts a legacy peer on `1..5` (rank-1 client) and a single planned page on `site-1`; under the new rule a rank-1 planned page MUST repeat `{1,5}`, which no longer proves the peer's printed opening was reserved.
  - *Removal:* Split or adapt that test cleanly: (a) keep the peer-opening reservation proof with an *unplanned* affected page (or a mid-rank client where the peer printed `{4,5}` and the planned page takes `{3,5}` instead of colliding with `{4,5}`), AND (b) explicitly assert that a rank-1 planned page still covers rank 1 even when a legacy peer printed `1..5`.
- **Pitfall 3: Leaving `verify-network.test.ts:7686-7757` (`legacy ranked windows`) out of scope.** It expects `site-2/top-b1` (a planned page on rank-1 `ORDER8` printing 1..3) to be assigned `{ start: 5, length: 4 }`.
  - *Removal:* Update that test in the same leaf to expect `{ start: 1, length: 5 }` on `site-2/top-b1` (it still mismatches printed length 3 and still proves repair-brief synthesis with `ranked_window` + `client_link`).
- **Pitfall 4: Updating the `ranked-window.ts` implementation without checking `page-brief-baseline` or running the full `test:satellite-content` suite.**
  - *Removal:* Run `bun run test:satellite-content` as the leaf verification command (covers `ranked-window.test.ts`, `prepare-briefs.test.ts`, `verify-network.test.ts`, `assemble-page.test.ts`, and `cross-site-copy-rule.test.ts` together).

### Questions the fork does not ask
1. Confirm that the three downstream defect-pinning tests (`prepare-briefs.test.ts:2749-2800`, `prepare-briefs.test.ts:2864-2892`, and `verify-network.test.ts:7686-7757`) are explicitly listed as false-expectation rewrites in the leaf contract alongside the two tests in `ranked-window.test.ts`.
2. Confirm that "the satellite fixture network" in 3b means the existing `makeRepo()` + `runPrep(repo)` harness in `prepare-briefs.test.ts` (`describe('ranked window assignment')`) rather than creating a new fixture directory or running against a consumer repo.
