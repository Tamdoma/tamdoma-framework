# check.review: satellite-predeploy-dilutor-swap (slot A)

- Base: `965b2b47c` (rebase target); reviewed head: `1fffce22e` (11 commits, +1393/−154, 23 files)
- Verdict: **nits**

## Verification evidence

- `akrogon verify` on the reviewed head: green, receipt `c08317d5-16f3-404d-a240-7ed46fd81176` tree `41bbde8b…`. `merge_checks` (locked bun install + `akrogon guard own-modules` + `bun run framework:verify`) cover the full check set; no red checks observed, so no retry/known-red disposition needed.
- Implement-side suite evidence kept under `implementation/` (`postrebase-suites` 220 pass / 0 fail, `postrebase-deploy` 22 pass, `typecheck` clean); the verify receipt covers the current tree, so those logs corroborate rather than gate.
- `Test-Change:` trailers: 7 across the range (opener fixture arg order, update-units signature adaptation, verify-network criterion-4 fixture, redeploy-reconcile expectation, update-cycle pure-mutator returns, discard/reject red tests, schema red tests). Each cites its source; spot-checked `84a94934c` (flat `wrangler deploy` expectation) — plan text agrees, the seeded expectation was wrong.

## Criteria

1. Opener opens an update cycle in a never-deployed ledger with one open `baseline: 'none'` entry per never-deployed site; `predeploy-dilutor-swap.test.ts` covers create + append + non-citing entries. Pass.
2. Citing sites get one pending `dilutor_refresh` with the per-citing-page intersection minus failed and already-linked URLs; `PREDEPLOY_FIT_PAGE_MISSING`/`PREDEPLOY_NO_CANDIDATES` halt before the ledger write, `PLAN_FIT_STALE` via `assertFitCurrent`. Pass.
3. `update_cycles[].sites[]` accepts the union and `cycleBaseline` is the single reader; `dilutor-eligibility.json` is the candidate source; no `_schema_version` bump, no new `drip_*` keys. Pass.
4. `--at content-review` records `applied`/`NO_REPLACEMENT_CHOSEN` and assembly refuses rewrites of resolved ideas — the verify apply pass + `resolveDilutorEntry` + brief projection chain, proven by the appended `verify-network.test.ts` chain test and `update-units.test.ts` union cases. Pass.
5. First deploy of a no-baseline entry runs the flat `wrangler deploy` and closes the cycle entry (`cycleBaseline === null` falls through the hash-identical check; `redeploy-reconcile.test.ts` `openCycle: 'none'` case). Pass.
6. Human-gate reject writes `halt_sites` + `writeHaltReasons` for named no-baseline sites; direct discard halts `UPDATE_BASELINE_MISSING` before the snapshot read. Pass (`reject-branch.test.ts`, `discard-update.test.ts`).
7. Runbook paragraph and liveness-bullet added; both paths resolve (`predeploy-dilutor-swap.ts` exists, `applied_ideas` guard exists at assemble-page.ts:150/348). Pass.
8. No new CLI flags, no liveness probes; diff confirms. Pass.

## Doc-page check

`runbook.md` (predeploy paragraph), `check-dilutor-liveness.md` (swap-route bullet), `repair-links.md` (`applied_ideas` line) — every claim traced to live code; no changed behavior lacking a doc, no dead pointers. No `AREA.md` in the diff. No `learnings/LESSONS.md` removal.

## Seams reviewed

- `resolveDilutorEntry`/`choiceSourceState`: `swapped` (dilutor present AND replace absent) is checked before hash match, so a choice judged on an already-swapped body resolves applied; the `judged_sources.length > 0` applied guard is preserved.
- `applyDilutorResolutions`: dilutors.json → manifest → ledger write order, manifest schema validated before write, outcomes via `setIdeaOutcome` under the ledger lock; idempotent on rerun.
- `repairBrief` projects a resolved pending `dilutor_refresh` as `{status:'applied', slugs, dilutor_url}` — brief-side only, ledger untouched.
- Assemble manifest upsert (D9) mirrors finalize's rebuild; `iso_timestamp` preserved on `(site_id,page_slug,url)` match; `replaceCount === 0` skip scoped to the already-swapped rerun.
- Deployed lane untouched where it matters: `run-drip-cadence` still emits the deployed variant; the `oneOf` schema accepts it.

## Nits

- N1. `applyDilutorResolutions` stamps synthetic `dilutors.json` placeholder rows with `verified_at: <now>` for a URL not yet probed. Reproduction: a source page absent from `dilutors.json` whose judged sources all swapped — the placeholder row claims verification that has not happened. Deferred because no gate reads `verified_at` and the next build's liveness pass probes every listed URL, so the wrong value is never acted on; promotion evidence would be a consumer that trusts `verified_at` to skip probing.
- N2. `update-units.test.ts` still names its body-returning callback `hashOf` after the signature switched to bodies. Cosmetic, no behavioral consequence; promotion evidence would be a contributor misreading it as a hash contract and "fixing" call sites.

## Handoff

No Fixes, no operator actions, no process stops. Requesting `merge`; the command records the verdict and aggregates with B's blind review.
