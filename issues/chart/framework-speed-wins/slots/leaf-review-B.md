# Leaf review, slot B

## deploy-settle-flake

- DS1 `design.md:22`: wrong path. `captureSite` lives in `scripts/libraries/unchanged-output.ts:1181`. `deploy-core.ts` holds no service-worker code.
- DS2 `brief.md:13`: pins an unproven cause. Three red logs read `unfinished requests: …/rejected-beacon` with no `/sw.js`, in 100 to 379 ms (`technical-seo-spine/implementation/check-verify-1796544568090-3159898.log`). Registrations are recorded synchronously (`unchanged-output.ts:932`). Criterion: reproduce that message.

## cheap-nested-release

- CN1 `brief.md:14`: unprovable. The manifest assertion staying in `cheap` (`release-drop.test.ts:70-71`) catches that plant first, and the runner skips core after a red stage (`run-verify-stages.ts:259-262`).
- CN2 `brief.md:16`: `dropScoreboardRefs` drops only the `:cheap` token (`release-build.ts:79-83`). The new core token ships dangling to consumers. Add a criterion.
- CN3 `brief.md:9`: the skip claim is unsupported. The member's input is the whole shipped tree. Missing blocker: verify-lane-ledger (`design.md:68,70`).

## heavy-rejects-timing

- HR1 `design.md:22`: the sentinel thrown inside `try` lands in its own `catch`. 42 sites use `toThrow()`, `toBeInstanceOf` or `toBeDefined`, where it can pass. The history form differs (`2026-11-21-async-expect-browser-promise.md:13`).
- HR2 `brief.md:13`: unbounded. 389 sites in 74 files, 93 in workers deploy-core, six solo runs each. Bound it by test duration.

## satellite-render-pool

- SR1 `brief.md:14`: each site's audit appends to the shared ledger itself (`audit-core.ts:490,533`, called at `render-sites.ts:1012`). An identical ledger needs changes outside `render-sites.ts`. `brief.md:9` "writes only its own" is wrong.
- SR2 `brief.md:15`, `design.md:23`: serial breaks at the first failure (`render-sites.ts:976,1037`). At width 3 later sites write dist. The criterion covers ledger rows only, and "or records the difference" cannot fail.
- SR3 `brief.md:14`: needs `frozen_time_iso` (`render-sites.ts:936`).
- SR4 `brief.md:9`: the estimate is `map-C.md:50` and includes review prep and deploy.

## Pick

- P1 Taken Q1 (3): my rebuttal asked for one timed swap before any leaf (`speed-set-rebuttal-B.md:12`).
