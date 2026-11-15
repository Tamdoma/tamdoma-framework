# U2 brief: live-site swap repair (opener + main + rebalance + docs)

## 1. Goal

Implement plan decisions D2, D5–D9, D11, D12 on the write path: `predeploy-dilutor-swap.ts <network_id> <failed_url>` repairs live sites — grouped `dilutor_refresh` ideas on open update-cycle entries carrying deployed baselines — through the shared `deployedEntryPlacement` function U1 lands in `.claude/skills/admin-satellite-republish/scripts/republish.ts`. Every read-only refusal runs before the first ledger write. Rebalance stays never-deployed.

## 2. Numbered acceptance criteria

1. `SwapContext` in `dilutor-opener.ts` gains `openEntrySites: ReadonlySet<string>` — site_ids holding a `state:'open'` entry in the last cycle's `sites` (computed from the already-loaded ledger in `loadSwapContext`).
2. `collectPendingSwapIdeas(ctx, citingPagesFor, pendingSites: ReadonlySet<string>)` iterates `pendingSites` (config order) instead of `ctx.neverDeployed`. For sites in `pendingSites` that are in `ctx.deployed`: a pending `dilutor_refresh` **without** `slugs` is always pushed to `fixed` (never `mutableIds`, never `ideas`) — same fixed record shape as a valid-choice pending; a pending **with** `slugs` uses the existing mutable/fixed split (`resolveDilutorEntry` on the withdrawal-subtracted entry). Update its doc comment (was "never-deployed sites' open-entry pending" → pending rules apply to `pendingSites`; a live slugs-less pending is fixed).
3. `needsSwapWrite(ctx, ideas, selected, pendingSites)` scopes its taint scan to open entries whose `site_id` is in `pendingSites` (today it scans all open entries). Its `missingOpenEntries` check stays on `ctx.neverDeployed`. Rebalance's tainted live entry must not trigger a write.
4. `recordSwapIdeas(ctx, opts)` gains two opts: `pendingSites: ReadonlySet<string>` and `liveEntries?: ReadonlyMap<string, { baseline: { revision: string; dist_tree_hash: string }; kind: 'add' | 'open' | 'new' }>` (the live citing sites that need rows, already placement-checked by the caller). Changes inside the mutate callback:
   a. Drain loop: only open entries whose `site_id` is in `pendingSites` drain.
   b. Append-mode site loop: iterate `[...ctx.neverDeployed, ...live]` in `ctx.config` order (live = `opts.liveEntries` keys). A never-deployed site keeps today's path (`baseline:'none'` row via `addOpenCycleSite` when no entry). A live site: skip when no `liveEntries` row exists for it (it may still hold an open entry — only drain+rewrites touch those); `addOpenCycleSite` an open row carrying `baseline_revision`/`baseline_dist_tree_hash` (deployed CycleSite variant, `ideas:[]`, `state:'open'`, caller's `suggestionsHash`) when it has no entry in the last cycle; a live site holding an open entry appends ideas via `appendCycleIdeas` as today. The `drainedOut`/`appending` filter logic applies to live sites identically.
   c. `receipt.unreplanned` = `drainedEmpty` filtered to `pendingSites` minus `replannedPairs` (drop the `ctx.neverDeployed.includes` scope), each entry gaining `cadence: boolean` = `record.slugs === undefined && ctx.deployed.has(record.site_id)`. `DrainedIdea` in `update-cycle.ts` gains `slugs?: string[]` populated from `entry.idea.slugs`; the `drainedEmpty` records carry `slugs` through.
   d. Create mode: rows = never-deployed sites (`baseline:'none'`) plus `liveEntries` sites (deployed baseline rows), all in `ctx.config` order. Live rows only appear in create mode when `liveEntries` names them (kind `open` or `new`); they get `opts.ideasFor(siteId, next)` ideas like other sites.
   e. `SwapIdeaReceipt` gains `affected_sites: string[]`, computed after the write from the post-write ledger via `affectedSites(next, ctx.config)` (capture `next` in the callback closure; `affectedSites` is already exported from update-cycle.ts — import it). `unreplanned` entries gain `cadence: boolean`.
5. `predeploy-dilutor-swap.ts` main reorders per plan D2:
   a. First `loadSwapContext` (read-only). Scan citing pages on **all configured sites** (not just neverDeployed) for `failed_url` body links (`citingSlugsFor` already scans a site's sitemap pages — run it for every site in `ctx.config`; guard `ctx.sitemaps.get(siteId)` for sites lacking recorded sitemaps — never-deployed sites keep today's behavior of requiring a sitemap when reached, since `recordedFitSites` filters; simply skip sites whose sitemap is absent).
   b. `PREDEPLOY_FIT_PAGE_MISSING` on every citing slug (every site's citing pages need eligibility rows — read them through `citingPagesFor`/`ctx.eligibleByKey`).
   c. `PREDEPLOY_URL_NOT_BOUND` — the existing `!alreadyWithdrawn && !ctx.boundUrls.has(failedUrl) && citingBySite.size === 0` check, where `citingBySite` now includes live citers.
   d. `liveCiting` = citing sites in `ctx.deployed`. For each, compute `openEntrySites.has(siteId)`; when absent read `currentSnapshot(networkId, siteId)` (imported from deployed-snapshot.ts) else pass `null` is wrong — pass the captured snapshot always for non-append sites: build `liveSnapshots: Map<string, {meta, tree_root}|null>` reading `currentSnapshot` **only** for live citing sites without an open entry (plan D11). Run `deployedEntryPlacement(ctx.ledger, networkId, siteId, liveSnapshots.get(siteId) ?? null)` for every live citing site — throws the read-only refusals (REFUSED/MISSING/MISMATCH/BUSY) or returns placement. Keep the returned `{kind,baseline?}` per site in `liveEntries` (only kinds `add`/`open`/`new`; `append` sites hold open entries and need no row).
   e. THEN the withdrawal write: move the existing `readNetworkLedger`/`alreadyWithdrawn`/`appendWithdrawal` block to here (after every read-only refusal). It stays dedupe/idempotent.
   f. Second `loadSwapContext` (fresh ctx; includes the withdrawal).
   g. Recompute `liveCiting`/`openEntrySites`/`pendingSites` on the fresh ctx? No — site sets can't change between the two loads in ways the caller must honor (the locked recheck inside recordSwapIdeas covers races, C1). Compute `pendingSites = new Set(ctx.neverDeployed).union(live sites with open entries on ctx0)` where ctx0 is the FIRST load (the read-only one); keep `liveEntries`/`liveSnapshots` from ctx0 and pass them to `recordSwapIdeas`. Simpler and correct: compute `liveCiting` and citing sets on ctx0 (the read pass needs them anyway); pass `pendingSites` computed from ctx0, `liveEntries` from ctx0 placements, `liveSnapshots` from ctx0 reads.
   h. Then existing flow on the second ctx: `collectPendingSwapIdeas(ctx, citingPagesFor, pendingSites)` → new-idea grouping loop over `ctx.neverDeployed` PLUS live citing sites — wait, no: grouping for live citers uses the same `citingPagesFor`/`groupCitingPages`/`coveredCitingSlugs` machinery; extend the newIdeas loop's site iteration to `[...ctx.neverDeployed, ...liveCiting]` in config order (live citing sites only — non-citing live sites get nothing). The selector, `selectSwapCandidates`, exhaustion halt and rewrites stay unchanged.
   i. `needsSwapWrite(ctx, ideas, byIndex, pendingSites)`.
   j. `recordSwapIdeas(ctx, {..., pendingSites, liveEntries, rewrites, notCovered: []})` — notCovered is now `[]` for swap (deployed sites no longer seed it; never-deployed closed-entry sites still join inside).
   k. Inside `recordSwapIdeas`' mutate callback (this is U2's own edit to recordSwapIdeas, but note the contract here): the locked recheck (C1) — for each `liveCiting` site, call `deployedEntryPlacement(current, ctx.networkId, siteId, liveSnapshots.get(siteId) ?? null)` inside the callback; it throws to veto. Implement this in recordSwapIdeas as: before the drain loop, `for (const siteId of opts.liveRecheckSites ?? []) deployedEntryPlacement(current, ctx.networkId, siteId, opts.liveSnapshots?.get(siteId) ?? null)` — combine `liveRecheckSites` (all live citing, including append sites) with `liveEntries` (the add/open/new rows). To keep it simple: pass `livePlacements: ReadonlyMap<string, {kind,...}>` for ALL live citing sites (append sites included, kind 'append'), and let recordSwapIdeas recheck every entry in the map, then use the `add`/`open`/`new` entries for row writes.
   l. Post-write: `receipt.unreplanned` halt only over entries where `!entry.cadence`; cadence entries stay in the receipt. `PREDEPLOY_NO_CANDIDATES` halt text unchanged.
   m. Receipt: swap prints `{...receipt, withdrawn_url: failedUrl, withdrawal_effect: 'permanent network-wide'}`. `affected_sites` comes from the receipt. The no-write early return prints the same fields: compute `affected_sites` on the reloaded ledger via `affectedSites` (import from update-cycle.ts), `written:false`, empty `ideas`/`drained`/`reshared`/`unreplanned`, `not_covered` from the same rule (never-deployed without open entry — compute from ctx0... actually from the second ctx's ledger: `ctx.neverDeployed.filter(s => openEntrySites absent)`) — match whatever recordSwapIdeas would produce.
   n. Header comment rewrite per D12: live coverage, permanent network-wide withdrawal, read-only refusals before the write (the planned docs test asserts `header contains 'live'`).
6. `rebalance-dilutors.ts`: pass `pendingSites = new Set(ctx.neverDeployed)` to `collectPendingSwapIdeas`, `needsSwapWrite`, `recordSwapIdeas`; pass no `livePlacements`/`liveSnapshots` (defaults empty). Its `not_covered` seed stays today's over-cap deployed carriers. Its receipt gains the new fields automatically — print receipt as today plus nothing extra needed (it prints the receipt object; new fields ride along; its no-write branch prints a hand-built object — add `drained: []`, `unreplanned: []`, `affected_sites`? Check: rebalance's no-write object currently lacks `drained`/`unreplanned` keys; keep its shape as today — only add nothing. Actually check the test suite: rebalance tests assert byte-identical live entries only. Keep the existing no-write object unchanged).
7. `update-cycle.ts`: `DrainedIdea` gains `slugs?: string[]`; `drainPendingIdeaUrls` populates `slugs: entry.idea.slugs` (only when `entry.idea.kind === 'dilutor_refresh'`, slugs is `entry.idea.slugs` which may be undefined — assign directly).
8. Docs (D12):
   a. `predeploy-dilutor-swap.ts` header comment: live coverage, permanent network-wide withdrawal, all read-only refusals before the first ledger write.
   b. `runbook.md` line 47 (`predeploy_dilutor_swap` paragraph): rewrite — live sites covered (citing live sites get open entries with deployed baselines + grouped ideas; withdrawal is permanent network-wide; resume order `/satellite-republish` every live upgrade target → swap → re-enter `--at content-review` → rerun the upgrade). The planned docs test asserts this paragraph contains 'live', '/satellite-republish' and 'content-review'. Must keep the still-true facts: dedupe by url, cycle_id on the record, drain+replan/halt endings, PREDEPLOY_NO_CANDIDATES detail shape, exhaustion order (citations refresh → dilutor-fit → topic-facts → rerun), human-gate reject halt. Remove "deployed networks keep publish cadence as their only swap path".
   c. Do NOT touch runbook line 49 (verify-network paragraph — U3's) or line 51 (rebalance paragraph — unchanged, still accurate for never-deployed... check line 51's last sentence "Deployed carriers stay uncovered: publish cadence is their only swap path." — that stays: rebalance still doesn't cover them; the swap is a different command).
   d. `check-dilutor-liveness.md` Halt Conditions bullet: change `run-drip-cadence covers deployed networks only` → name this command for live networks (the swap covers deployed/live networks; the planned docs test asserts the file contains 'predeploy-dilutor-swap.ts' and does NOT contain 'run-drip-cadence` covers deployed networks').
9. Locked recheck semantics (C1): `deployedEntryPlacement` throws inside `updateNetworkLedger`'s callback when a live citing site's ledger-side state changed between the read pass and the lock.

## 3. Read-first list

- `implementation/plan.md` in the leaf folder — the contract (D2, D5–D9, D11, D12 and Interfaces section). You cannot read the leaf folder? It is at `/home/ivan/Work/infra/tamdoma/framework/issues/open/live-dilutor-repair/deployed-dilutor-swap/plan.md` — read it.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — main.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — everything you change.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `DrainedIdea`, `drainPendingIdeaUrls`, `affectedSites`, `appendCycleIdeas`, `addOpenCycleSite`, `openUpdateCycle`.
- `.claude/skills/admin-satellite-republish/scripts/republish.ts` — the `deployedEntryPlacement` export you consume (U1 lands it; verify the signature before writing call sites).
- `.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts` — `currentSnapshot`, `SnapshotMeta`.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — second caller.
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — the `deployed-dilutor-swap live repair` describe is your contract (read the tests; do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — required reading before editing.

## 4. Change list and needed interfaces

Own:
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts`
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts`
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` (DrainedIdea.slugs only)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — DO NOT touch (U3 owns)
- `.claude/workspaces/seo/satellite-network/runbook.md` — line 47 paragraph only
- `.claude/skills/test-audit-satellite-network/subroutines/validation/check-dilutor-liveness.md` — the Halt Conditions bullet

Depends on U1: `deployedEntryPlacement(ledger, networkId, siteId, snapshot | null)` returning `{kind:'append'}|{kind:'add'}|{kind:'open',baseline}|{kind:'new',baseline}`, throwing REFUSED/MISSING/MISMATCH/BUSY. Import it from `'../../admin-satellite-republish/scripts/republish'` inside `predeploy-dilutor-swap.ts` and `dilutor-opener.ts` (recordSwapIdeas's locked recheck — cross-skill imports already exist in this codebase).

## 5. Do-not, reasons and exceptions

- Do not edit any test file — planned tests are committed; a wrong or red test is a mismatch returned to A, never a test fix. Exception: none.
- Do not touch `verify-network.ts` or runbook line 49 — U3 owns. Do not touch runbook line 51 — still accurate. Exception: none.
- Do not change never-deployed behavior: grouping, selector, tally, refusal codes, receipt fields for existing keys. Exception: `not_covered` for swap now excludes deployed sites per design C2 — that is required, not optional.
- Do not weaken the locked recheck or reorder reads/writes differently from criterion 5. Exception: a revised brief from A.
- Do not add new deps, files or exports beyond those named. Exception: a revised brief.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

Advisory: ~5 files, under 30 turns.

1. Read plan.md + all named sources + the live-repair test describe end to end.
2. `update-cycle.ts`: DrainedIdea.slugs + populate it.
3. `dilutor-opener.ts`: openEntrySites in context; collectPendingSwapIdeas/needsSwapWrite/recordSwapIdeas pendingSites + liveEntries/livePlacements/liveSnapshots opts + unreplanned cadence + affected_sites + drain scope + live row writes (append & create) + locked recheck.
4. `predeploy-dilutor-swap.ts`: the D2 order rewrite per criterion 5 + receipt fields + header comment.
5. `rebalance-dilutors.ts`: new args.
6. Docs: runbook line 47 rewrite; check-dilutor-liveness.md bullet.
7. Run the commands in section 7 until the whole swap test file is green, then the other two files.

## 7. Commands

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

- `bun test ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — must be fully green.
- `bun test ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts` — must be fully green (including the new live-entries test).
- `bun test ./.claude/skills/write-satellite-content/test/prepare-briefs.test.ts -t 'live republish-and-swap'` — the new test must be green.
- `bun test ./.claude/hooks/tests/republish.test.ts` — stays green (U1's file; confirm no regression).

## 8. Done-when, evidence and report

Done when all four commands above are green on your worktree HEAD commit and the docs reads pass (the docs test lives in the swap file).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
