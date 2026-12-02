# Slot B Rebuttal: satellite-truth

Date: 2026-12-02
Seat: B

Only disagreements, yields on the split points, and views on open questions against `satellite-truth-merged.md`. Agree with Q2 and Q4 as merged (including C's `!(now - completedAt <= ttlMs)` and leaving other default fields untouched per Signpost 1a).

## 1. Q1 · `PROVIDER_WEBSITE_LINKED` (split point 1): yield to C — delete it

- **Change**: Delete `PROVIDER_WEBSITE_LINKED`, `providerByWebsiteHost`, and `urlHost` from `content-weaver-contract.ts` (and `provider_website_linked` from `finding-records.ts`). Export the host-or-subdomain predicate directly from `build-providers.ts` (no new shared module), and leave the other client-host matchers (`verify-network.ts`, `link-payload-core.ts`, `audit-core.ts`) untouched.
- **Evidence**:
  - *Better-than-training* (direct code inspection, 2026-12-02): In `content-weaver-contract.ts` (`assertPageLinks`), `OUTBOUND_LINK_UNPLANNED` checks `allowedTargets = { ...dilutorUrls, clientUrl, ...providerByGbp }` on every page, including info pages where `provider_context` is `null` (`EMPTY_GEOGRAPHY`). Once `build-pools.ts` keeps provider-site URLs out of `citations.json`, a provider website or subdomain can never enter `dilutorUrls`, and `OUTBOUND_LINK_UNPLANNED` (plus `PROVIDER_LINK_WRONG_TARGET`) already blocks any writer-invented provider link regardless of geography.
  - *Operator* (2026-12-02, `INTAKE.md` `## Source: operator 2026-12-02 message 2`) and *Signposts* (`forks/signposts.md` `## Taken`): delete duplicate vetoes (2a) and reduce code first; no live reports target the other client-host matchers (1a).

## 2. Q1 · Old networks with frozen provider-site citations (split point 2): require BOTH `--check` refusal and append whole-list clean

- **Disagreement**: Disagree with C's "do not refuse frozen provider-site URLs in `build-pools.ts --check`." Especially if `PROVIDER_WEBSITE_LINKED` is deleted above, leaving `--check` silent means an already-frozen pre-fix network (like `nbco-academy-st-johns-fl-2026-12`) passes `--check` with competitor URLs intact unless someone happens to trigger a citation append.
- **Change**: Keep **both**:
  1. `build-pools.ts --check` refuses a frozen `citations.json` carrying any provider-site URL (`FROZEN_POOLS_INVALID`, naming the URL and matched provider).
  2. `mergedCitations` filters provider-site URLs out of **both** `frozen` and `fresh` **before** running that provider-site check on the merged result (and writes the cleaned file even when `fresh` is empty if any frozen URL was dropped), so an old network self-heals on rebuild/append and marks `dilutor-eligibility.json` and `topic-facts.json` `STALE citations`.
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): `build-pools.ts` (`mergedCitations`) currently calls `checkPoolFile(frozen, 'FROZEN_POOLS_INVALID')` before merging `fresh`. Ordering the whole-list filter before the provider-site check prevents `--check` hardening from blocking C's self-heal path.

## 3. Q1 · `providers.json` absent in `build-pools.ts`: do not halt when absent

- **Disagreement**: Disagree with C's pitfall mitigation "halt when `providers.json` is absent."
- **Change**: Read `00-network/providers.json` when present (halting if present and invalid), and always include `config.client.primary_site` regardless.
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): `skills/arch-discover-providers/test/build-pools.test.ts` exercises `build-pools.ts` without writing a `providers.json` file (referencing `/nonexistent/providers.json`), while `arch-discover-providers/SKILL.md` (`routes.default`, `routes.finalize`) always runs `build-providers-file` before `build-pools-file` in production.

## 4. Q1 · Open question on `excluded-providers.json`: no

- **Change**: Do not filter `excluded-providers.json` domains in `build-pools.ts`.
- **Evidence**: *Signposts* (`forks/signposts.md` `## Taken`, 2026-12-02): Signpost 1a keeps only live defects; no report or fixture shows an excluded provider entering `citations.json`.

## 5. Q3 · Unset `SATELLITE_REPLAY_TRAP_LOG`: yield to C — throw at preload load

- **Change**: Throw at module load in `satellite-replay-fetch-trap.ts` if `SATELLITE_REPLAY_TRAP_LOG` is unset.
- **Evidence**: *Better-than-training* (repo grep, 2026-12-02): zero tests or scripts load `satellite-replay-fetch-trap.ts` without `SATELLITE_REPLAY_TRAP_LOG`; failing on the first trapped `bun` spawn avoids burning an entire live replay before `checkTrap` catches the missing log.

## 6. Q3 · Open question on the other three runners: yes, enforce `armed >= 1` in all four

- **Change**: Have `run-satellite-update-replay.ts`, `run-satellite-cadence-capture.ts`, and `record-homepage-chain.ts` (alongside `run-satellite-live-replay.ts`) check `armed >= 1` via the shared `readTrapLog` helper when `consumer.trap_preload_flag !== ''`.
- **Evidence**: *Better-than-training* (direct code inspection, 2026-12-02): all three runners call `applyConsumerEnv` and spawn trapped bun subprocesses (`runBun`/`spawnBun`) — including `run-satellite-cadence-capture.ts`, which runs `applyConsumerEnv(ctx.consumer)` and invokes `runBun` for `enter-blueprint` and `runScript`.
