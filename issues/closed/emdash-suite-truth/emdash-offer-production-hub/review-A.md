# Review A: emdash-offer-production-hub

Base reviewed: `de118ad040` (origin/main at the implement refresh). Head reviewed: `0de07739d4`. Diff: 3 commits, 8 files, +120/−120.

## Verification evidence

- Base red first, before any harness edit: `check-base-offer-flow-red-1796120423286-2723401.log` — 107 pass, 9 fail, failures in the exact classes the brief names: FIRST_OFFER_CHANGED-class compare failures in end-offer, PREVIEW_MISMATCH navigation/scripts in preview compare and publish. The one count difference (116 tests at base vs 117 at head) is the resume-suite hook-failure artifact of the red base harness, explained in the implementation report; no case was added or removed by the leaf.
- Head green, serial, three consecutive runs on the final committed head, each through `akrogon run-check`: `check-final3-serial-1-…1260094.log` (117/0, 340 s), `check-final3-serial-2-…1312560.log` (117/0, 343 s), `check-final3-serial-3-…1368251.log` (117/0, 331 s).
- Head green, parallel: `check-final3-parallel-…1434004.log` (117/0, 179 s) — the `--parallel=4` form the criterion names.
- `akrogon verify` on the committed head: green; cheap receipt `check-cheap-1796137507946-1478370.log` exit 0.
- Cache-provider fail-before evidence exists in the leaf folder: `check-probe-entry-500-1796120849339-2974228.log` (`EMDASH_REQUEST_FAILED: POST /_emdash/api/content/autumn_promo status 500`) and the pre-fix `check-head-sitemap-targeted-1796120784221-2953063.log` red vs post-fix `check-head-sitemap-targeted2-1796122423429-3923029.log` green.
- Test-Change trailers: present, single-line, in the final trailer blocks of both commits touching test-matched paths; the five touched paths under `test/` are each cited. `fill-local.ts`, `local-dev.ts`, `cache-provider.ts` correctly carry none (no test-path segment).

## What the diff was judged against

The plan's D1–D12, the brief's done-criterion 1, the design's owned/unchanged surfaces and exclusions, live contracts in the kit docs.

## Correctness findings from the diff read

Read end to end. Positive observations: `restart()` is exactly one `startProductionEmDash` call on the pinned port and localId, so C1/C4 hold by construction; the token handout is the same dev-bypass row the design sanctioned, minted by fill-local's own dev boot — no new token path, no mock; `buildApprovedDist`'s NODE_ENV strip mirrors what `startProductionEmDash` already forced (its comment cites the same mechanism); the variants-marker test keeps its positive-control character (it fails red if the rebuild ever serves stale bytes); end-offer correctly restarts nowhere, matching the probe evidence that DB mutations are live on a built server. No caller of the deleted helpers (`waitForRestart`, `recaptureBefore`, `mintDevToken`, `launchHub`) remains anywhere in the repo.

## Findings

No Fixes.

### Nits

- **N1 — the design's "reused as they are; a change there needs its own leaf" exclusion for `local-dev.ts` was crossed by the log-tail commit (`0de07739d4`).** The change is diagnostic-only (the thrown error now embeds the log tail; success behavior is byte-identical, no interface change), so there is no behavioral consequence today. The consequence is process: the binding exclusion text says any change there needs its own leaf, and this leaf changed it anyway. Deferred because the change demonstrably served the leaf (two otherwise-undiagnosable deadline flakes motivated it) and weakens nothing at runtime; would be promoted to a Fix if the exclusion is judged to bind mechanically rather than behaviorally — that call belongs to the aggregate, and this line exists so it is not missed.
- **N2 — kit docs omit the new cache-provider tolerance branch.** `kit/README.md:478` and `kit/quickref.md:78` describe the provider as logging exactly one structured error when Cloudflare *refuses* a purge; the new behavior (a runtime without `cache.purge` at all logs and continues) is undocumented. Nothing in either sentence is false for deployed behavior, and the file's own header documents the branch, so the consequence is limited to someone debugging local-serve invalidation noise. Would promote to a Fix only if kit docs are read as a complete behavioral contract.
- **N3 — two report imprecisions.** (a) `implementation/report.md` says "add-offer-sitemap failed red inside this run as part of the total" for the base-red run; the base log shows the sitemap test passing — the plan anticipated this case and prescribes citing the charting record (suite-fixes.md F2) instead. (b) The fail-before citation "capture-probe-publish-debug era runs" names no artifact, although the concrete artifacts exist (`check-probe-entry-500-…log`). Neither error touches the criterion's proof chain, which is solid. Would promote if report accuracy is held to the same bar as the evidence it summarizes.

## Docs surface

No `AREA.md` in the diff. No doc references the hub internals (grep for `offer-hub`, `waitForRestart` across `docs/` and skill docs: nothing). The fill-local usage doc comment was updated with the new flag. Beyond N2, no documented behavior changed.

## Verdict

`nits` — the done-criterion is proven in its exact own-test form (base red first, three consecutive serial greens plus the parallel green, all on the committed head, compare scripts byte-unchanged), the product bug fix carries fail-before/pass-after evidence, and the three nits are record-level, not behavioral.
