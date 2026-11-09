# Brief 1 — U1: shared mutable-pending re-share selector and ledger write path

## 1. Goal

Implement plan.md decisions D1, D2, D3, D4, D5, D6, D7, D9 of leaf `swap-candidate-reshare` (option 1a): pending `dilutor_refresh` ideas on never-deployed sites that hold no currently valid choice re-enter `selectSwapCandidates` beside new ideas under a tally rebuilt without their lists; their `candidate_urls` are rewritten in place under the one locked ledger write, keeping idea identity and `slugs`. You own the shared machinery in `dilutor-opener.ts`, `update-cycle.ts`, and `dilutor-contract.ts` only; wave-2 units wire it into `predeploy-dilutor-swap.ts` and `rebalance-dilutors.ts` on top of your committed interfaces.

## 2. Numbered acceptance criteria

1. `SwapCandidateIdea` accepts an optional `pending?: { entry_index: number }`; `selectSwapCandidates` returns `{ perIdea, exhausted, singleBlockers }` where every key of `perIdea` and `singleBlockers` is a `byIndex` key naming the owning open entry (`<site_id>/<entry_index>`) instead of `site_id`, and `exhausted` is a `Map<string, ExhaustionInfo>` keyed the same. All existing callers/tests that read `perIdea.get(site_id)`/`exhausted.get(site_id)` use the new keys (the key is `<site>/<index>` where index is the entry's position in `site.ideas`).
2. `collectPendingSwapIdeas(siteRows, openSites, network, deps)` collects a `SwapCandidateIdea` per open entry whose idea is `kind === 'dilutor_refresh'`, `outcome.status === 'pending'`, `recordWithdrawn` does not hold `idea.replace_url`, and the site has never been deployed, when `hasValidChoice` (probe below) is false; each carries `pending: { entry_index }` and `slugs` copied from the idea. A site carrying only mutable pendings and no new-idea URLs counts as having work.
3. `projectedDilutorTally(dilutorFiles, citingBySite, entriesBySite, opts?: { omit?: Iterable<string> })` subtracts `entriesBySite` URL sets as today, and additionally removes every URL of each open entry listed in `omit` (keyed `siteId/entryIndex`) — the mutable pendings — so the selector passes under a tally that no longer holds their lists.
4. `coveredCitingSlugs(byIndex, opts?: { coveringIds?: ReadonlySet<string> })` counts pending ideas as covering only when the entry's `byIndex` key is in `coveringIds` (the mutable set); fixed pendings keep covering as before. Default (no opts) = today's behavior.
5. `singleBlockers`: when a site's new idea dies only because a single fixed (valid-choice) pending's list occupies its pool, that pending's `byIndex` key is recorded so the caller's halt line can append `blocked_by=<key>`. When a mutable pending blocks, its slot is freed by the re-share so it is never the blocker.
6. `setIdeaCandidates(site, entry_index, candidate_urls, opts)` (in `update-cycle.ts`) rewrites `site.ideas[entry_index].idea.candidate_urls` in place — same object identity, `slugs` untouched — under the already-locked ledger write; refusal semantics identical to `appendCycleIdeas` (no write on refusal, including `REBALANCE_SAME_CANDIDATES` when `opts` carries rejected groups).
7. `recordSwapIdeas` gains `mutableKeys: ReadonlySet<string>` (or equivalent param): mutable ideas' chosen lists land via `setIdeaCandidates` rewrites on their `entry_index` (no new entry), new ideas append as today; receipt gains `reshared: { site, entry_index, replace_url, candidate_urls }[]`; a run whose every rewrite and append is empty writes nothing and reports `written: false`. A rewrite whose chosen list `toEqual`s the idea's current `candidate_urls` is omitted (no-op compare gate).
8. `openIdeasWork` (or whatever `loadSwapContext` uses today to skip URL-less sites) counts mutable pendings as work so a site with only re-shareable pendings enters the selector. Verify the current shape and extend minimally.

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/dilutor-opener.ts` — `loadSwapContext`, `selectSwapCandidates`, `coveredCitingSlugs`, `recordSwapIdeas`, `openIdeasWork`, `PendingRefusal`, `ExhaustionInfo`.
- `.claude/skills/write-satellite-content/scripts/update-units.ts` — `resolveDilutorEntry` (mutability probe: `choice === null` on the withdrawal-subtracted list) and `isValidChoiceFile` it wraps.
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `appendCycleIdeas`, `drainPendingIdeaUrls`, `UpdateIdea`, `UpdateCycleSite` (add `setIdeaCandidates` here).
- `.claude/skills/arch-plan-satellite-network/scripts/dilutor-contract.ts` — `projectedDilutorTally`, `maySiteTakeUrl`, `DILUTOR_MAX_SITES_PER_URL`.
- `.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` — existing selector tests (do not edit; they show call shapes).
- `.claude/workspaces/seo/satellite-network/scripts/satellite-ledger.ts` — `updateNetworkLedger` locking shape.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owns: `dilutor-opener.ts`, `update-cycle.ts`, `dilutor-contract.ts`. No other files.

- `selectSwapCandidates` signature may gain an options param if needed; keep call sites in this file compiling. `byIndex` keys: build a `Map<siteEntry, string>` or reuse the existing `entryKey`/`byIndex` pattern already in the file (check what `pendingIdeas`' `byIndex` does today — reuse it).
- Mutability probe: `resolveDilutorEntry({ network, site_id, cycle_id, entry })` returns `{ choice }`; mutable = `choice === null` AND `entry.outcome.status === 'pending'` AND `entry.idea.kind === 'dilutor_refresh'` AND `!entry.idea.slugs` OR `entry.idea.slugs` — no: `slugs` stays whatever the idea holds (copied through). `recordWithdrawn` check: skip pendings whose `replace_url` was already withdrawn (those drain elsewhere).
- `hasValidChoice` for D6: reuse `resolveDilutorEntry`'s verdict — `choice !== null` (a recorded positive or null dilutor_url choice file validates) means fixed. Confirm by reading `resolveDilutorEntry`.
- Do NOT modify `predeploy-dilutor-swap.ts` or `rebalance-dilutors.ts` (wave 2 wires them).
- Keep `perIdea`/`exhausted`/`singleBlockers` keyed by the full `<site>/<index>` string everywhere, including for new ideas whose `site_id` has exactly one entry — always include the `/<index>` suffix.

Interfaces wave 2 will call (export these exact names):

```ts
// update-cycle.ts
export function setIdeaCandidates(site: UpdateCycleSite, entryIndex: number,
  candidateUrls: string[], opts: { rejectedGroups?: RejectedGroupRef[]; /* whatever appendCycleIdeas uses */ }): void
```

```ts
// dilutor-opener.ts
export function collectPendingSwapIdeas(siteRows, openSites, network, deps): SwapCandidateIdea[]
// recordSwapIdeas accepts mutable pendings; SwapIdeaReceipt gains `reshared: ResharedIdea[]`
// selectSwapCandidates returns { perIdea, exhausted, singleBlockers } with byIndex keys
// coveredCitingSlugs(byIndex, opts?: { coveringIds?: ReadonlySet<string> })
// projectedDilutorTally(..., opts?: { omit?: Iterable<string> })
```

## 5. Do-not, reasons and exceptions

- Do not edit any test file or `predeploy-dilutor-swap.ts`/`rebalance-dilutors.ts`/runbook — wave 2 owns them; a planned test that stays red against your correct code returns as a mismatch with the failure output.
- Do not change `drainPendingIdeaUrls` or `repeatsRejectedCandidates` signatures; `setIdeaCandidates` reuses their machinery.
- Do not weaken the exhaustion counts or refusal semantics; new code paths must feed the same `PendingRefusal`/`HaltOpener` errors.
- Do not key `perIdea` by bare `site_id` — downstream wave-2 code needs entry-granular keys.
- Return a mismatch with evidence instead of changing an exported interface used by wave 2. Restating: any scope change, test edit, or interface change beyond §4 returns a mismatch to A; the exception is a revised brief.

## 6. Ordered steps

1. Read the read-first files; trace `selectSwapCandidates` and `recordSwapIdeas` end to end (criterion 1).
2. `SwapCandidateIdea.pending`, `byIndex` keys everywhere in `perIdea`/`exhausted`/`singleBlockers`; keep `exhausted` a `Map<string, ExhaustionInfo>` (criteria 1, 5).
3. `coveredCitingSlugs` `coveringIds` opt (criterion 4); `projectedDilutorTally` `omit` opt (criterion 3).
4. `collectPendingSwapIdeas` with the mutability probe (criterion 2); `openIdeasWork` counts them (criterion 8).
5. `setIdeaCandidates` in `update-cycle.ts` (criterion 6); `recordSwapIdeas` rewrites + `reshared` receipt + no-op gate (criterion 7).
6. Run the commands in §7; fix reds inside your owned files.

Advisory size: 3 files, under ~40 turns.

## 7. Commands

Run through `akrogon run-check --name <label> -- <cmd>` from your worktree root:

- `bun test ./.claude/skills/write-satellite-content/test/dilutor-opener-select.test.ts` — must stay green (keyed changes are additive).
- `bunx tsc --noEmit` or the repo's typecheck if faster-scoped: `bun run hooks:typecheck` only if it covers these files — otherwise `cd .claude/skills/write-satellite-content && bunx tsc -p . --noEmit` per that folder's tsconfig (check for one first).

Wave-2 test files (`predeploy-dilutor-swap.test.ts`, `rebalance-dilutors.test.ts`) exercise your code only after wave 2 wires the callers; do not expect them green now and do not edit them.

## 8. Done-when, evidence and report

Commit your chunk on the worktree's detached HEAD (`git add` only your three files; commit message `feat(swap-candidate-reshare): mutable pending re-share selector and write path`). Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
