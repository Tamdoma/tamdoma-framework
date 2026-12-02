# Implementation report: emdash-offer-production-hub

Reviewed base `de118ad040`. Initial implementation head `0de07739d4`. Slot B repair head `bf560e3e69`.

## What changed and why

| File | Change | Reason |
| --- | --- | --- |
| `.claude/skills/dev-build-emdash/test/helpers/offer-hub.ts` | Hub serves the production twin via `startProductionEmDash`; `restart()` member rebuilds/restarts on the same port and returns the live token; token is read back from fill-local's `--token-out`; `startUnclaimedHub` never starts dev at all | The brief: compares must read the production build, never `astro dev` |
| `.claude/skills/dev-build-emdash/test/helpers/offer-hub-publish.ts` | `waitForRestart` and `recaptureBefore` deleted; `hubLog` reads `.emdash/wrangler-dev.log`; `buildApprovedDist` drops the dev-era `is:inline` rewrite and spawns `astro build` with `NODE_ENV` unset | Dev-server restart watcher and per-start dev bytes are gone in production; the `is:inline` rewrite forced a permanent fingerprint mismatch; `bun test`'s `NODE_ENV=test` made svelte emit a dev client graph |
| `.claude/skills/dev-build-emdash/test/helpers/offer-hub-end.ts` | Same production start shape; cold-Vite warmup `captureSite` pass deleted; overlay 200-checks kept | The warmup existed only because a cold Vite dev server loaded different assets on first browser visit |
| `.claude/skills/dev-build-emdash/test/add-offer-publish.test.ts` | Restart call sites use `publishHub.hub.restart()`; the variants-marker test restarts instead of polling for hot reload | The built server serves source writes only after a rebuild |
| `.claude/skills/dev-build-emdash/test/add-offer-sitemap.test.ts` | Restart call site uses `hub.restart()` | Same |
| `.claude/skills/dev-build-emdash/scripts/fill-local.ts` | Opt-in `--token-out <path>` writes the dev-bypass token it already mints (mode 0600) | Removes the second dev boot per hub start; unchanged behavior without the flag |
| `.claude/skills/dev-build-astro/kit/emdash/cache-provider.ts` | Runtime without `cache.purge` (workerd `--local`) logs once per invalidation and continues | **Product bug fix:** every content write on the production twin answered 500 although the entry landed, because the invalidation path called a function workerd local mode does not implement |

`compareSites`/`comparePages`/`servedChecks` and the rest of `scripts/add-offer.ts` are byte-unchanged, per the brief.

## Done-criterion proof

Criterion: the four offer-flow files pass three runs in a row on the leaf head, one with `--parallel`; red on base first.

- **Original base red** (`01b06a57e2`, before any harness edit): `107 pass, 9 fail` in `check-base-offer-flow-red-1796120423286-2723401.log`. Add-offer, end-offer and publish had `FIRST_OFFER_CHANGED` and `PREVIEW_MISMATCH` failures. The sitemap case passed in this run. The charting record `forks/suite-fixes.md` F2 records its intermittent failure.
- **Reviewed base red** (`de118ad04097bd80233680d8288ba3305791d6b5`): `88 pass, 6 fail` across the four planned files in `check-repair-base-offer-flow-1796138936814-1996338.log`. The dev-served stylesheet caused `FIRST_OFFER_CHANGED` in add-offer, publish setup and sitemap. End-offer also failed its unchanged-route checks. The publish setup failure prevented its cases from running.
- **Head green, serial, three consecutive** (each on committed head after the refresh; commands through `akrogon run-check`):
  1. `117 pass, 0 fail` [340.67 s] — `check-final3-serial-1-1796136595642-1260094.log`
  2. `117 pass, 0 fail` [343.53 s] — `check-final3-serial-2-1796136948010-1312560.log`
  3. `117 pass, 0 fail` [331.87 s] — `check-final3-serial-3-1796137286883-1368251.log`
- **Head green, parallel**: `bun test --isolate --parallel=4` over the four files: `117 pass, 0 fail` [179.11 s] — `check-final3-parallel-1796137470073-1434004.log`

`akrogon verify` on committed head `0de07739d4`: green — setup `check-setup-…378522.log` exit 0, cheap `check-cheap-1796137507946-1478370.log` exit 0.

On slot B repair head `bf560e3e69`, three serial runs and the `--parallel=4` run each passed all 117 tests across the same four files. The repaired-head logs are listed under `2026-12-01 · check.repair` in `review-B.md`.

## Wall time for minute-sized commands

Each serial validation run ≈ 5.5–9.5 min (340–575 s across runs); the parallel run 179–434 s; `akrogon verify` ≈ 35 min wall including the fresh-checkout cheap suite; individual file runs: add-offer ≈ 184 s, end-offer ≈ 126–139 s, add-offer-publish ≈ 57–234 s, add-offer-sitemap ≈ 44 s.

## Bug fix fail-before/pass-after (cache-provider)

Fail-before: production twin answered `POST /_emdash/api/content/autumn_promo` with HTTP 500 after applying the write. `check-probe-entry-trace3-1796121845076-3500038.log` records `TypeError: cache.purge is not a function` at the generated kit provider and the matching 500. Pass-after: all publish, sitemap and end-offer writes succeed in every green validation run above. A runtime lacking `cache.purge` logs and continues. Purge rejections still propagate.

Owning kit proof in `bf560e3e69`: the existing cache-provider test now covers the missing method. The new case alone failed with the base provider (`check-repair-kit-cache-red-1796138560887-2007997.log`, 6 pass, 1 fail). All seven cases passed with the reviewed provider (`check-repair-kit-cache-green-1796138620695-2054544.log`).

## Deviations and decisions refined

`plan.md` records the reuse of fill-local's token, the approved build's script and `NODE_ENV` changes, and the cache-provider product fix. In review repair, `5ed2cd84e6` restored the shared starters to the base version as required by the design's ownership boundary.

## Flake investigation record

Two deadline flakes hit mid-validation (`astro dev` did not listen within 240 s): `check-final-parallel-green-1796133351544-394728.log` (parallel, in the mint boot) and `check-final2-serial-3-1796135657160-928602.log` (serial, inside fill-local's boot). Probes showed isolated boots take 3–4 s, including with three running at once. Reusing the token from fill-local halves the number of dev boots per hub. Three serial runs and one parallel run passed after that change.

## Known limitations and unverified criteria

- `crawl-compare.test.ts` was rerun on `bf560e3e69` because conversion copies the changed kit provider into its production build. All 12 cases passed in `check-repair-crawl-compare-1796140563394-2150223.log`.
- On a more contended machine the fill-local dev boot could still approach its deadline.
- No credentials were needed; `EMDASH_TOKEN` is minted per hub at runtime, as the plan states.
- No worker sub-briefs: serial-solo per the plan (every wave one unit).


## check.fix round (2026-12-01, second pass)

### Refresh

The pass opened with the Shared context refresh: fetched origin, rebased the leaf branch onto `origin/main` `15ff5c808d` with no conflicts. Prior base `de118ad040`, prior head `0de07739d4`; new base `15ff5c808d`, head after rebase `f8cddc7150` (B's two repair commits replayed as `7ab9f371c8` and `f8cddc7150`). The rebase carried no content changes of its own.

### Finding repaired (review-B F1, Handed to A)

`--token-out` accepted any resolved path and wrote with `mode: 0o600` on creation only: a caller passing an existing group- or world-readable file would leave the dev-bypass admin token readable at that file's mode.

- Fail-first test commit `2b21d854fc` adds one case to `fill-local.test.ts` (an existing destination must be refused with TOKEN_OUT_EXISTS and left byte-unchanged), shown red on the unfixed head: output held `FILL_SEED_MISSING` and no refusal, exactly the missing mechanism.
- Fix commit `fe0d5917bc`: the parser refuses a pre-existing destination with `TOKEN_OUT_EXISTS` (exit 2, before any project work) and the write uses an exclusive create (`flag: "wx"`), so the token file is always created private. Green after: `(pass) fill-local refuses a --token-out path that already exists`.
- Diagnostic commit `d4c5c4176b`: fill-local embeds the `.astro/dev.log` tail in its dev-boot failure message — the owned-surface form of the evidence preservation B's F3 kept out of the shared starters. Green-path behavior unchanged.

### Proof rerun on the final head `d4c5c4176b` (all inputs changed by the repair)

| Proof | Result | Log |
| --- | --- | --- |
| fill-local.test.ts full file | 5 pass, 0 fail [91.74 s] | `check-checkfix-filllocal-full-1796140891641-2790471.log` |
| Four-file serial 1 | 117 pass, 0 fail [436.43 s] | `check-checkfix2-serial-1-1796144139317-269410.log` |
| Four-file serial 2 | 117 pass, 0 fail [376.55 s] | `check-checkfix2-serial-2-1796145136775-811185.log` |
| Four-file serial 3 | 117 pass, 0 fail [381.69 s] | `check-checkfix2-serial-3-1796145529915-1086582.log` |
| Four-file parallel `--parallel=4` | 117 pass, 0 fail [355.75 s] | `check-checkfix2-parallel-1796145898644-1205211.log` |
| `akrogon verify` on `d4c5c4176b` | green; cheap exit 0 | `check-cheap-1796146334978-1565384.log` |

One parallel run before the fill-local diagnostic commit went red on the fill-local dev boot deadline (`check-checkfix-parallel-1796142873417-3921030.log`) — the third sighting of the pre-existing boot flake; the retry passed and the flake's evidence-capture gap is exactly what `d4c5c4176b` closes. B's repair round had already rerun the criterion on `bf560e3e69` green (four runs, 117/0) plus crawl-compare (12/0); the final-head reruns above supersede those for the criterion.
