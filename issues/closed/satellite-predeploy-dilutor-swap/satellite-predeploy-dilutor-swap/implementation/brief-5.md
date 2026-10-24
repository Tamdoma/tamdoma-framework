# Sub-brief 5: verify/finalize swap chain (plan W2.U2)

Worktree: /home/ivan/.akrogon/worktrees/framework/satellite-predeploy-dilutor-swap-u5

## 1. Goal

Plan decisions D5, D6, D7, D8: content-verify owns the pre-deploy swap path end to end — a tolerant choice validity check survives the body rewrite, a swap-apply pass records the `applied` outcome and writes `dilutors.json`, repair briefs project the resolved choice as `applied` so `assemble-page`'s real swap path runs, and `finalize-network` shares the same resolution helper. Depends on sub-brief 1 (landed). Runs alongside sub-brief 6 (`assemble-page` upsert); the criterion-4 chain test only goes fully green after both land — your targeted runs may stop at `ASSEMBLY` failures in that one test, report that state, do not edit the test.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "dilutor swap"` reaches at least the `ASSEMBLE` step: pass 2 repair brief carries `outcome.status === 'applied'` with `dilutor_url === NEW_A` and `slugs === ['page-01']` (currently fails here — the red point). After sibling unit 6 lands, A expects the whole chain green including pass-3 `repairs: []`, `dilutors.json` swap and ledger `applied` outcome; implement D7/D8 so all of that is in your diff, not deferred.
2. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` whole file green apart from possibly the criterion-4 test's assemble step (sibling unit 6 owns that half — note its last failing line in your report).
3. `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts` whole file green — the deployed finalize swap path is byte-for-byte behavior-identical (same swaps, same outcomes, same `NO_REPLACEMENT_CHOSEN` reject).
4. `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts` (or whichever file covers `prepare-briefs`' `isValidChoiceFile` caller — find it with `fffind`) green after the signature adaptation.

Planned tests are committed; you write and edit no test. A red or wrong planned test is a mismatch.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `isValidChoiceFile`, `ChoiceFile`, `ideaSlug`, `buildUpdateBlock`; home of the new shared helpers.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `loadSite`/`SiteCtx` (~199-340), `updateFindings` (~815-870), `repairBrief` (~1035-1145), `main` (~1150+), `hashOfPage`/`siteBody`, `atomicWrite` (~220), `openCycleSite`/`updateNetworkLedger`/`setIdeaOutcome` imports already present.
- `.claude/skills/write-satellite-content/scripts/finalize-network.ts` — `resolveCycleSite` (~259-310), `applyDilutorSwaps` import, `atomicWriteIfChanged` (~85).
- `.claude/skills/write-satellite-content/scripts/prepare-briefs.ts` — `isValidChoiceFile` call site (~487).
- `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` — `applyDilutorSwaps(linkPlan, dilutors, swaps)`, `loadDilutors`/`parseDilutors`, `DilutorSwap` type.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — the criterion-4 test at file end plus the existing swap tests (~1200, ~1310) that must stay green.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-links.md` — one added line.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

`update-units.ts` — two new exports:

- `export function choiceSourceState(source: { slug: string; body_sha256: string }, body: string | null, replaceUrl: string, dilutorUrl: string): 'unchanged' | 'swapped' | 'unknown'` — `unchanged` when `body` is a string whose `sha256` equals `source.body_sha256`; `swapped` when `body` is a string that links `dilutorUrl` (via `bodyLinks`) and does not link `replaceUrl`; else `unknown`. (`sha256`/`bodyLinks` come from `content-weaver-contract`.)
- `isValidChoiceFile(choice, idea: { cycle_id: string; idea_id: string; candidate_urls: string[]; replace_url: string }, bodyOf: (slug: string) => string | null): boolean` — same structural checks plus: `dilutor_url === null` → all sources must classify `unchanged`; non-null → every source must classify `unchanged` or `swapped` (never `unknown`).
- `export interface ResolvedDilutorEntry { choice: ChoiceFile | null; swap: { page_slugs: string[]; replace_url: string; dilutor_url: string } | null; applied: boolean }` and `export function resolveDilutorEntry(contentDir: string, cycleId: string, entry: CycleIdea, bodyOf: (slug: string) => string | null): ResolvedDilutorEntry` — for `dilutor_refresh` only: reads `update-choices/<cycleId>/<idea_id>.json`, returns `{choice:null, swap:null, applied:false}` on absent/unparseable/invalid file; non-null `dilutor_url` → `swap` with `judged_sources` slugs; `applied` = every judged source classifies `swapped`; `choice` carries the parsed file when structurally valid.

`finalize-network.ts` `resolveCycleSite`: replace the inline validity+applied logic with `resolveDilutorEntry` — non-null `dilutor_url` → push `swap` and `applied`-outcome when `applied`; `dilutor_url === null` → keep the `NO_REPLACEMENT_CHOSEN` rejected write. `hashOf(site, slug)` becomes a `bodyOf` returning the parsed body string (adjust the tiny helper or wrap it). Behavior must stay identical — `finalize-network.test.ts` pins it.

`prepare-briefs.ts`: adapt the one `isValidChoiceFile` call to the new signature (pass a `bodyOf` reading the page body; `idea` now carries `replace_url`).

`verify-network.ts`:

- New per-site apply pass inside `main`'s `affected` loop, after `loadSite` and before the `checkPage` loop: for each pending `dilutor_refresh` of the site's open cycle, `resolveDilutorEntry(site.contentDir, cycleId, entry, (slug) => siteBody(site, slug)?.body ?? null)` —
  - `choice !== null && swap !== null && applied` → write the swap into `dilutors.json` via `applyDilutorSwaps(loadLinkPlan(...), loadDilutors(...), [swap])` then `parseDilutors` and atomic write only when content changed; patch the site's `weave-manifest.json`: for each swapped slug update its row's links (`replace_url`→`dilutor_url`, `anchor_text`→the anchor text found in the new body), `generation.body_sha256`/`anchor_judgments`/`anchor_judgments_body_sha256` from the current evidence file, and append/update `placed_dilutor_urls` (`site_id`, `page_slug`, `url`, `iso_timestamp` — preserve an existing row's timestamp, mint `new Date().toISOString()` for new rows); validate the manifest with the same ajv validator `loadSite` uses and atomic-write; refresh `site.manifest` in memory; then record `setIdeaOutcome({status:'applied', slugs, dilutor_url})` inside `updateNetworkLedger(networkLedgerPath(networkId), ...)`.
  - `choice !== null && choice.dilutor_url === null` (structurally valid null choice) → record `setIdeaOutcome({status:'rejected', reason:'NO_REPLACEMENT_CHOSEN', detail:'choice <id> chose null'})` the same way.
  - Re-read `inputs.ledger` (or keep a local mutable copy) after writes so `cyclesBySite`, `updateFindings` and `repairBrief` see post-apply outcomes. Apply only to entries whose idea is `dilutor_refresh` and `outcome.status === 'pending'`; a null-swap/invalid choice records nothing.
- `updateFindings`: the pending-`dilutor_refresh` loop drops the `choice.dilutor_url === null` arm (dead after the apply pass); `dilutor_swap_pending` is emitted per judged source whose `choiceSourceState` is `unchanged` and whose body still links `replace_url` — `swapped` sources emit nothing, `unknown` sources keep the choice stale via `choiceValid` already failing (see below). `choiceValid` reimplements on `isValidChoiceFile` with `bodyOf` (a `swapped`-source choice is now valid).
- `repairBrief` page-unit branch: when a pending `dilutor_refresh` has a resolved non-null choice (`resolveDilutorEntry`), include it in `pageIdeas` projected as `{ ...entry, outcome: { status: 'applied', slugs: <judged slugs that still contain this page's slug in swapSources sense — i.e. the judged source slugs ∩ {bucket.slug} gives the per-page truth: include the idea only when bucket.slug is among the idea's citing sources and project slugs as the judged slugs>, dilutor_url } }`. The test expects `slugs === ['page-01']` — the judged source slugs for that idea. This is a brief-side projection only; the ledger outcome is untouched. Keep applied-outcome entries and `swapSources` filtering as they are for other cases.
- `subroutines/targeted/repair-links.md`: add one line — a swap repair's evidence `applied_ideas` records the `dilutor_refresh` idea_id so the assemble `allEvidenced` guard short-circuits on rerun.

Owned paths: `update-units.ts`, `verify-network.ts`, `finalize-network.ts`, `prepare-briefs.ts`, `repair-links.md`.

## 5. Do-not, reasons and exceptions

- Do not touch `assemble-page.ts` — sibling unit 6 owns it; share nothing.
- Do not change `IdeaOutcome`/`UpdateIdea` types or the ledger schema — sub-brief 1 already landed the union.
- Do not write a new validator — extend `isValidChoiceFile` per D5; the projection in `repairBrief` must not write the ledger.
- Do not re-run `finalize` semantics differently: `resolveCycleSite` must produce byte-identical swaps/outcomes for the deployed path.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A. These exclusions stand because D5-D8 fix the shared contract that both finalize and the content-verify lane consume.

## 6. Ordered steps

1. `bun install`; implement `update-units.ts` helpers and adapt `prepare-briefs.ts` + `finalize-network.ts` (criterion 3-4 regression-safe first).
2. Implement the verify apply pass + `updateFindings` + `repairBrief` projection (criteria 1-2).
3. Add the `repair-links.md` line.
4. Run the commands in section 7; repair until criteria 2-4 hold; report the criterion-4 test's furthest green point.

Advisory size: 5 files, under 45 turns.

## 7. Commands

- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "dilutor swap"`
- `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`
- `bun test ./.claude/skills/write-satellite-content/test/finalize-network.test.ts`
- `bun test` on the `prepare-briefs` test file you identify.

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

Done when criteria 2-4 files are fully green and the criterion-4 test is green through pass-2's brief assertions (later steps may still fail on `assemble-page.ts`, owned by sibling unit 6 — report its last passing assertion). Commit all five files together; report the commit ID.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
