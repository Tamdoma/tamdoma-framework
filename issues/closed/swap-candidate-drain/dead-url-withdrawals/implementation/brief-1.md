# Worker brief 1 (unit U1): withdrawal ledger record, subtraction, and taint drain

## 1. Goal

Implement plan.md decisions D1-D9 for leaf `dead-url-withdrawals`: a network-level `withdrawn_dilutors` ledger list written only by `predeploy-dilutor-swap` before selection; `loadSwapContext` subtracts it once from `eligibleByKey`; tainted open `dilutor_refresh` ideas are drained in place inside `recordSwapIdeas`'s locked write; both callers' redundant post-selection `admitDilutorUrls` loops are deleted.

## 2. Numbered acceptance criteria

1. `predeploy-dilutor-swap <net> <url>` appends `{url, withdrawn_at, cycle_id}` to `withdrawn_dilutors` as the first ledger write of `main` (before `loadSwapContext`), deduped by url, creating no cycle; `cycle_id` = last open cycle's id or `null`. A rerun for an already withdrawn URL exits non-zero only on real outcomes (`PREDEPLOY_NO_CANDIDATES` / no-idea exit 0), never on `PREDEPLOY_URL_NOT_BOUND`, and appends no second entry.
2. `predeploy-dilutor-swap` halts `PREDEPLOY_URL_NOT_BOUND` only when `failed_url` is absent from the raw (unsubtracted) eligibility union.
3. Withdrawn URLs never reach `groupCitingPages`, `selectSwapCandidates`, `pendingIdeas` reservation lists, or `coveredCitingSlugs` coverage for either opener.
4. A pending `dilutor_refresh` on an open last-cycle entry whose `candidate_urls` holds a withdrawn URL is rewritten in place (same locked write) with those URLs removed — including a run that plans no new idea — keeping `slugs` and `outcome`. Drained-empty entries are persisted as `[]` and stop covering/reserving.
5. After the write, the caller halts `PREDEPLOY_NO_CANDIDATES`/`REBALANCE_NO_CANDIDATES` naming each drained-empty idea's site, replace_url and lost withdrawn URLs, unless a new appended `dilutor_refresh` covers that `replace_url` on that site.
6. A rerun with no new withdrawal or taint leaves the ledger byte-identical.
7. Exhaustion halt details append `withdrawn=<urls>` naming the URLs the idea's eligibility lost to withdrawal.
8. Planned tests pass: `test/predeploy-dilutor-swap.test.ts` (17 tests), `test/rebalance-dilutors.test.ts` (23 tests), `test/update-units.test.ts` (14 tests) — all already committed on the branch and currently red in the named cases.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `loadSwapContext`, `pendingIdeas`, `coveredCitingSlugs`, `siteIdeas`, `recordSwapIdeas`, `selectSwapCandidates`, `groupCitingPages`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`, `rebalance-dilutors.ts` — `main`, `ideas.length === 0` early returns, per-idea `admitDilutorUrls` loop to delete, exhaustion halt detail.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `withCycles`, `openUpdateCycle`, `updateOpenSite`, `updateIdea`, `UpdateIdea`.
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — root `properties`, `$defs` (`candidate_urls` has no minItems).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `NetworkLedger`, `updateNetworkLedger`.
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `eligibleBySlug`, `projectedDilutorTally`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.
- Plan: `/home/ivan/Work/infra/tamdoma/framework/issues/open/swap-candidate-drain/dead-url-withdrawals/plan.md` (decisions D1-D9 are the contract).

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — add root `withdrawn_dilutors` array property per plan D1 (url/withdrawn_at/cycle_id, additionalProperties false, required all three, `default: []`). Optional at root so 0.3.0/0.4.0 ledgers stay valid.
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `NetworkLedger` gains `withdrawn_dilutors?: WithdrawnDilutor[]` (import the type).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — export `interface WithdrawnDilutor { url: string; withdrawn_at: string; cycle_id: string | null }`; export `appendWithdrawal(ledger, url, nowIso)` (dedupe by url; `cycle_id` = last cycle id when any site open else null; returns same ledger object when already listed); export `drainPendingIdeaUrls(site: CycleSite, withdrawn: ReadonlySet<string>)` returning `{ site, drained: { idea_id, replace_url, lost: string[], remaining: string[] }[] }` — maps pending `dilutor_refresh` entries to candidates minus `withdrawn`, records every entry that lost ≥1 URL.
- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` —
  - `SwapContext` += `boundUrls: Set<string>`, `withdrawn: ReadonlySet<string>`, `withdrawnByKey: ReadonlyMap<string, string[]>`.
  - `loadSwapContext`: build `rawByKey = eligibleBySlug(eligibility)`; `boundUrls` = union of raw values; `withdrawn` = set of `ledger.withdrawn_dilutors` urls; `eligibleByKey` = raw minus `withdrawn`; `withdrawnByKey` = per-key removed urls.
  - `pendingIdeas(current, siteId, withdrawn: ReadonlySet<string> = new Set())`: return `dilutor_refresh` ideas with `candidate_urls` minus `withdrawn`.
  - `coveredCitingSlugs(current, siteId, replaceUrl, withdrawn: ReadonlySet<string> = new Set())`: skip `dilutor_refresh` ideas whose drained `candidate_urls` is empty (a slugs-less idea returns `'all'` only while candidates remain).
  - `recordSwapIdeas`: in the append branch, first `drainPendingIdeaUrls` every open site entry of the last cycle (all sites, not only `ctx.neverDeployed`) inside `updateNetworkLedger`'s mutate; collect `receipt.drained` `{site_id, idea_id, replace_url, lost}` and `receipt.unreplanned` — drained entries with `remaining.length === 0` on a `ctx.neverDeployed` site not covered by an appended `dilutor_refresh` for the same `replace_url` on that site. In the create branch, call `ideasFor` before `addOpenCycleSite` so per-site ideas still append to the new entry (capture the array, then pass it into the constructed `CycleSite`). The write proceeds even when every `ideasFor` returns `[]`. `SwapIdeaReceipt` gains `drained` and `unreplanned`.
- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` —
  - After arg validation, `await updateNetworkLedger(networkLedgerPath(ctxPath), (current) => appendWithdrawal(current, failedUrl, new Date().toISOString()))` (import `networkLedgerPath`, `updateNetworkLedger`, `appendWithdrawal`), then `loadSwapContext`.
  - Halt `PREDEPLOY_URL_NOT_BOUND` when `!ctx.boundUrls.has(failedUrl)`.
  - Plan-time callers of `pendingIdeas`/`coveredCitingSlugs`/`pendingBySite` pass `ctx.withdrawn`.
  - Early return only when `ideas.length === 0` AND no taint (taint = any open-cycle pending `dilutor_refresh` whose raw persisted `candidate_urls` differ from its drained list).
  - Delete the `admitDilutorUrls(ctx.tally, …)` loop and import.
  - After `recordSwapIdeas`: `receipt.unreplanned.length > 0` → `halt('PREDEPLOY_NO_CANDIDATES', …)` naming `site_id`, `replace_url`, `lost` urls.
  - Exhaustion detail appends `withdrawn=<urls>` from the idea's `withdrawnByKey` lookups for its slugs.
- `.claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts` — same D5/D7/D8 treatment with `REBALANCE_NO_CANDIDATES`; no withdrawal write.

In-mutate `ideasFor` callbacks pass the locked ledger's withdrawn set: `new Set((current.withdrawn_dilutors ?? []).map(e => e.url))`.

Taint check for the early-return gate: compute on `ctx.ledger` — open last-cycle site entries, pending `dilutor_refresh` entries where `candidate_urls.some(url => ctx.withdrawn.has(url))`.

## 5. Do-not, reasons and exceptions

- Do not write or edit any test file — planned tests are committed; a red or wrong planned test returns a mismatch with the failing output, never a test fix.
- Do not touch `dilutors.json` writers, `isValidChoiceFile`, `resolveDilutorEntry`, `projectedDilutorTally`, or the eligibility file — design leaves them unchanged.
- Do not drain `replace_url`s or rejected/applied ideas — only pending `dilutor_refresh` candidates (design rejects over-draining).
- Do not add a write-skip to `updateNetworkLedger` — a no-op mutate writes identical bytes; the byte-identical criterion holds without it.
- Do not change `siteIdeas` or `repeatsRejectedCandidates` — rejected lists are history, never drained.
- Interface changes beyond section 4 return a mismatch to A, not a workaround.

Restated: any conflict with this list returns a mismatch with evidence; the exception is a revised brief from A.

## 6. Ordered steps

1. `lib/update-cycle.ts`: `WithdrawnDilutor`, `appendWithdrawal`, `drainPendingIdeaUrls`.
2. `ledger.schema.json` + `satellite-ledger.ts`: schema property and `NetworkLedger` field.
3. `dilutor-opener.ts`: `loadSwapContext` subtraction + context fields; `pendingIdeas`/`coveredCitingSlugs` withdrawn parameter; `recordSwapIdeas` drain + receipt fields + create-branch `ideasFor` ordering.
4. `predeploy-dilutor-swap.ts`: withdrawal write, bound check, drained call sites, taint-gated early return, unreplaned halt, `withdrawn=` detail, `admitDilutorUrls` loop deletion.
5. `rebalance-dilutors.ts`: same minus the withdrawal write.
6. Install deps in this worktree: `bun install --frozen-lockfile --backend=copyfile --ignore-scripts` (the plain install fails on the ffmpeg-static postinstall, a GitHub 504 — ignore-scripts is fine, ffmpeg is unused here).
7. Run the commands in §7; iterate until green.

Advisory size: 6 files, under 40 turns.

## 7. Commands

Run through `akrogon run-check` from this worktree:

```text
akrogon run-check --name u1-predeploy -- bun test --isolate ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts
akrogon run-check --name u1-rebalance -- bun test --isolate ./.claude/skills/write-satellite-content/test/rebalance-dilutors.test.ts
akrogon run-check --name u1-update-units -- bun test --isolate ./.claude/skills/write-satellite-content/test/update-units.test.ts
akrogon run-check --name u1-tsc -- bunx tsc --noEmit --strict --target ES2022 --module ESNext --moduleResolution bundler --skipLibCheck --esModuleInterop --types bun .claude/skills/write-satellite-content/scripts/dilutor-opener.ts .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts .claude/skills/write-satellite-content/scripts/rebalance-dilutors.ts .claude/workspaces/seo/satellite-network/lib/update-cycle.ts .claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts
```

`tsc` may print pre-existing errors in untouched upstream files — only errors in your owned files count.

## 8. Done-when, evidence and report

All 54 planned tests green; no new tsc errors in owned files; one commit on the worktree's detached HEAD containing only owned paths. Report cites `check <label>:` lines.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
