# Implementation report: frozen-assignment

Base: `214021e27` after the 2026-10-18 check.fix refresh (`99543924c` at implement start; the first refresh was a no-op, the check.fix refresh rebased 7 commits cleanly onto current main). Prior reviewed base `99543924c`, prior reviewed head `1482b08fc`; handed-off base `214021e27`, handed-off head `8202f35bc`.

## check.fix pass (2026-10-18)

B's check.review returned `fix` (F1-F3); B repaired F1 in check.repair (`68129807c` reproduction, `4fcd47e53` fix: resolved-label validation on the validated candidate) and handed F2/F3 to A.

- F2 (`8202f35bc`): the explicit-label init test now calls real `pickHostingAccount` and `assignedHostingAccounts` on the emitted pair (site-1→account-b, site-2→account-a). Shown red first against a deliberate picker break (`hostingOverride` returning the last override's label): `check init.test.ts-break-consumer-override: 1 implementation/check-init.test.ts-break-consumer-override-1792285601387-4069743.log` — the four new consumer assertions fail.
- F3 deliberate breaks, run on committed head `8202f35bc` with `bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts`, source restored after each run:
  - Remove the candidate's distinct-account check (deleted the `groupByAccount(resolvedHosting)` collision loop): `check init.test.ts-break-no-distinct-check: 1 implementation/check-init.test.ts-break-no-distinct-check-1792285617713-4103105.log` — 'two labels on one account halt with no writes' and 'repeated pool labels resolving to one account halt with no writes' both red (init returns a ledger instead of halting).
  - Hash before writing labels (deleted the post-publish `configHash` reassignment, leaving the input hash): `check init.test.ts-break-hash-before-write: 1 implementation/check-init.test.ts-break-hash-before-write-1792285624534-4118415.log` — 'fresh init freezes one distinct label per site before hashing' red plus the pre-existing 'fresh init creates a 0.4.0 ledger', 'a rerun on the same config writes nothing', 'a rerun with a different config halts naming both hashes' and 'seeds without a ledger self-heal'.
- check.fix proof on `8202f35bc`: `check test:satellite-network-plan: 0 implementation/check-test%3Asatellite-network-plan-1792285643798-4126700.log` (152 pass), `check test:cf-pages-deploy: 0 implementation/check-test%3Acf-pages-deploy-1792285656899-4145445.log` (108 pass), `check test:cf-domain-purchase: 0 implementation/check-test%3Acf-domain-purchase-1792285657071-4150735.log`, `akrogon verify` → `verify cheap: 0 implementation/check-cheap-1792285688032-4151487.log`, `verify leaf 8202f35bc: green`.

The earlier Proof results section below reflects the implement-pass head `1482b08fc`; the corrected C6 entry is the check.fix block above, replacing the unsupported planned-reds claim.

## Changed files and reasons

- `3a0631659` `.claude/skills/arch-plan-satellite-network/test/init.test.ts` — planned criterion tests T1-T7 plus hash assertions moved to the written labeled config (plan.synthesis, Test-Change trailer).
- `b3535500e` `.claude/skills/arch-plan-satellite-network/scripts/init.ts` — worker U1: fresh-ledger label resolution (explicit override → reserve account → first unreserved pool entry in order), `INIT_HOSTING_POOL_EXHAUSTED`/`INIT_HOSTING_ACCOUNT_COLLISION`/`INVALID_HOSTING_LABEL` halts before any write, candidate schema validation, atomic config publish via `writeJsonAtomic`, hash of the labeled config; existing-ledger `INIT_HOSTING_SHARING` stderr diagnostic after the hash check.
- `b6724bb23` `.claude/skills/arch-plan-satellite-network/SKILL.md`, `.claude/workspaces/seo/satellite-network/runbook.md` — worker U2: Route init and Prerequisites prose for the freeze.
- `24ae4e00d` `examples/satellite-network-config.example.json` (pool 2→6), `arch-differentiate-satellite-anatomy/test/fixtures/page-records/control/satellite-network-config.json` (pool added, 5 entries) — A repair: fresh-init fixtures need ≥sites distinct accounts (Test-Change trailer on the fixtures path).
- `1482b08fc` `network-plan.test.ts`, `one-client-link-e2e-runner.ts` — A repair: probes/pool sizers now hash the post-init labeled config (`siteSeed` moves with the rewritten hash); the 21-site oversized test gets a 21-account pool; the e2e runner hashes labeled bytes and syncs the control-root copy for `runPlan` (Test-Change trailers).

## Wave and workers

Wave 1, two units, `implement: subagents`. U1 (init.ts) and U2 (docs) delegated in parallel, cherry-picked clean, worker worktrees removed. U1's return flagged the fixture-pool regression below; U2's docs were verified against the landed code.

## Red-check repairs (A, inline)

1. After the wave, `bun test ./.claude/skills/arch-plan-satellite-network/test/` showed 27 fail: `INIT_HOSTING_POOL_EXHAUSTED` on every real `runInit` fixture with >2 sites (example pool had 2). Fix `24ae4e00d` grew the shared example and the page-records config.
2. Same rerun then showed 20 fail: `PAGE_RECORD_POOL_TOO_SMALL` and one `CONFIG_HASH_MISMATCH`. Cause: fixture probes hash the pre-init config, but every plan draw seeds from `siteSeed` on the labeled config's hash. Fix `1482b08fc` made the probes read the post-init bytes. Rerun: `check satellite-plan-suite: 0 implementation/check-satellite-plan-suite-1792285237491-3898649.log` — 151 pass, 0 fail.

## Proof results

- C1/C2/C3/C4 (`init.test.ts` T1-T7): `check init.test.ts: 0 implementation/check-init.test.ts-1792285081122-3848222.log` — 24 pass on `b3535500e`.
- C5 `bun run test:satellite-network-plan`: `check satellite-plan-suite: 0 implementation/check-satellite-plan-suite-1792285237491-3898649.log` — 151 pass on `1482b08fc`.
- C5 `bun run test:cf-pages-deploy`: `check test:cf-pages-deploy: 0 implementation/check-test%3Acf-pages-deploy-1792285257762-3907393.log` — 108 pass on `1482b08fc`.
- C5 `bun run test:cf-domain-purchase`: `check test:cf-domain-purchase: 0 implementation/check-test%3Acf-domain-purchase-1792285259241-3912460.log` — fixtures + 32 unit pass on `1482b08fc`.
- C6 deliberate breaks: superseded by the check.fix block above — real break runs on `8202f35bc` red the collision tests (no-distinct-check) and the hash/rerun tests (hash-before-write).
- `akrogon verify` on `1482b08fc`: `verify cheap: 0 .../check-cheap-1792285290176-3912831.log`; `verify leaf 1482b08fc: green`. Wall time ≈2m40s.

## Known limitations

- `PLANNED_DOMAIN_UNBUILDABLE` fires after the config publish, so that halt leaves frozen labels in the config file (no ledger/seeds; rerun idempotent). Recorded in plan.md Implementation notes; the brief's byte-identical halts name only the hosting codes.
- No ledger-site `cf_hosting_label` write (D7): the frozen mapping lives only in `per_site_overrides`; consumers read it through the picker's override branch.
- `.claude/workspaces/seo/` is covered by `.git/info/exclude`; both files there are tracked and `git add -f` was required (same as U2 observed).

## Unverified criteria

None.

## Merge-rejection repairs (check.fix round 2, `2802b0112`)

The red merge run `d286ddf3` applied the stack onto `5319be650`, ran the merge-gate suites, and rejected with M1 (fixture networks without `cf_hosting_pool` halted `INIT_HOSTING_POOL_EXHAUSTED`) and M2 (a pool added to the committed page-records fixture shifted the hash so a negative's `need 36` expectation drifted to `need 44`).

- M2: reverted the committed page-records fixture config; `page-records-e2e.test.ts` and `appended-page-records-e2e.test.ts` inject the identical pool entries on their run copies at runtime, keeping the same parsed hash (and thus draws) while the committed file stays label-free for the negatives' unmodified build-pools boundary.
- M1: the shared `fixture-network` control config carries a 25-entry pool covering every consumer that clones it (up to 21 sites); the gate-time one-entry clobber was removed.
- Draw shift: frozen labels live in the hashed config by design, so all seeded draws moved once. The shared `pool-observations.json` article groups grew for the new draws; `contact-page-e2e` `CLONE_WORDS` grew to cover the larger clone base; `fixture-ctx.reconcileSiteContent` now runs on every built site (unaffected sites re-seed too) and synthesizes contact briefs for newly drawn contact slugs; `photo-gate` picks its target slug from the built sitemap; the photo lane grafts missing spec slugs onto a depth-1 leaf row (sitemap, content, schema, link-plan, chrome nav_labels renamed together); the frozen tight-list regex no longer matches `<link` as `<li`; the site-nav `layout_variance_seed_offset` was re-probed to 246 so every header row fits its root count.
- Merge-gate proof on `2802b0112`: `check test:satellite-network-plan: 0 .../check-test%3Asatellite-network-plan-1792312555232-3802595.log` (159 pass), `check test:cf-pages-deploy: 0 .../check-test%3Acf-pages-deploy-1792312570912-3814190.log` (144 pass), `check test:cf-domain-purchase: 0 .../check-test%3Acf-domain-purchase-1792312571082-3824591.log` (32 pass), `check test:satellite-anatomy: 0 .../check-test%3Asatellite-anatomy-1792311347576-2385446.log` (14 pass), `check test:entity-identity: 0 .../check-test%3Aentity-identity-1792311350469-2388140.log` (27 pass), `check test:satellite-content: 0 .../check-test%3Asatellite-content-1792312528543-3785449.log` (281 pass), `check test:render-satellite: 0 .../check-test%3Arender-satellite-1792312520553-3735626.log` (168 pass), `check cheap: 0 .../check-cheap-1792312764570-3920023.log`.

### Merge-rejection command and revision evidence (B clarification, 2026-10-18)

The memberless rejection that sent this leaf to check.fix was attempt `01dbd429-7123-4a4b-8b09-29c47f3e525e`, after the preceding stack rejection. Recorded aggregate command: `bun run framework:verify`, invoked by `akrogon verify --attempt 01dbd429-7123-4a4b-8b09-29c47f3e525e`. Rejected base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. Rejected head: `782eea56ffd7de8f17473f6c1317f77594670922`. Result: exit 1, retained log `implementation/check-verify-1792311058114-946165.log`.

The reproducing commands are the four narrower suite commands that actually failed inside that aggregate, using the existing runner. The implement-issue check.fix rule permits the narrowest reproducer rather than requiring the whole aggregate again. Their red results are recorded in the rejected aggregate log and B's memberless merge entry, with named tests and production errors:

| Reproducer on rejected head | Red outcome | Passing repair proof |
| --- | --- | --- |
| `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` | Renderer/contact fixtures stop at `INIT_HOSTING_POOL_EXHAUSTED`; subprocess results missing | `check test:render-satellite: 0 implementation/check-test%3Arender-satellite-1792312520553-3735626.log`, 168 pass |
| `bun test ./.claude/skills/arch-define-entity/test/` | Mixed five-site and oversized 21-site fixtures stop at `INIT_HOSTING_POOL_EXHAUSTED` | `check test:entity-identity: 0 implementation/check-test%3Aentity-identity-1792311350469-2388140.log`, 27 pass |
| `bun test --isolate ./.claude/skills/write-satellite-content/test/` | Live-plan prep and allowlist proof stop at `INIT_HOSTING_POOL_EXHAUSTED` | `check test:satellite-content: 0 implementation/check-test%3Asatellite-content-1792312528543-3785449.log`, 281 pass |
| `bun test ./.claude/skills/arch-differentiate-satellite-anatomy/test/` | Count negative expects `need 36`, gets `have 12 need 44` | `check test:satellite-anatomy: 0 implementation/check-test%3Asatellite-anatomy-1792311347576-2385446.log`, 14 pass |

Repair proof base: `5319be6502399d03d1aa668cfd3b963a0cb1afb2`. Repair head containing these fixture changes: `2802b01123eceefbe3ede294b8baf28d23b33e3b`. The individual kept runs above exercise each formerly failing unit; the ordinary leaf check on the committed repair head is independently recorded by `akrogon verify` as `check cheap: 0 implementation/check-cheap-1792312763810-3920117.log`. No full aggregate green is claimed for this head. Merge will run the aggregate on its applied top.

## Merge-rejection repairs (check.fix round 3)

Solo merge attempt `9ecc0a2c-924a-4b90-9fce-c54b64da6bd7` rebased the leaf onto `975f25d9c747f3dc9dacfeaf6d582ffc51879960` (resolved head `971877cf9`), ran the recorded aggregate `bun run framework:verify` and rejected red on four units, kept log `implementation/check-verify-1792328429508-3656860.log`. Rejected base/rebase target: `975f25d9c747f3dc9dacfeaf6d582ffc51879960`. Rejected tested head: `971877cf96778d2bbbc0513f6666695ba98b377c`. The opening Shared-context refresh was a no-op: origin/main already equaled `975f25d9c`.

Repair commits and their reproducing commands (each red on the rejected head per the rejected aggregate log, green on the repaired head):

| M# | Reproducing command | Red on rejected head | Repair | Green proof on `21a076554` |
| --- | --- | --- | --- | --- |
| M4 | `bun test ./.claude/skills/dev-render-satellite/test/site-nav-e2e.test.ts` | `ASSERT cap.header_1440:site-1 {"rows":1,"overflow_px":2}`; runner produced no result.json | `21a076554` — `layout_variance_seed_offset` 246→441 so every site's drawn root count fits its header row | `check test:render-satellite: 0 implementation/check-test%3Arender-satellite-1792329839450-944650.log` (168 pass, includes site-nav e2e); worker-cited `check site-nav-e2e: 0 implementation/check-site-nav-e2e-1792329779481-901906.log` |
| M5 | `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | `STEP_FAIL per-site-audit` ten site-1 `route_page_missing`, `SITEMAP_PAGE_MISSING` | `4fcb7c6aa` — recorded `fixture-network/sites/*/04-content` + `07-build` re-recorded through the live recipe (buildFixtureSites reconcile, renderSiteDist under ledger domains, planFavicons/commitFavicon, real build records, rebuilt weave manifests) | `check satellite-fixture-network-lane: 0 implementation/check-satellite-fixture-network-lane-1792329813287-937483.log` (18/18 steps, 0 mismatches); worker-cited `check satellite-fixture-network: 0 implementation/check-satellite-fixture-network-1792329375382-532217.log` |
| M6 | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | `expectation mismatch` on 8 versions + `CONTACT_PAIR_INVALID commercial` on 1.4.0–1.6.2 + source drift | `00acb114c` — `stageContactPairsFor` (version-scoped pair substitution mirroring `stagePersonasFor`) wired into `verifyVersion`/`recordExpectations`; all 13 expectations re-recorded via `--record` | `check renderer-expectations-lane: 0 implementation/check-renderer-expectations-lane-1792329816148-937485.log`; worker-cited `check renderer-expectations: 0 implementation/check-renderer-expectations-1792329275652-390982.log` |
| M7 | `bun test ./.claude/skills/arch-define-entity/test/` | `TypeError: word.toLowerCase` at `editorial-identity-e2e.fixtures.ts:185` (45-record base × 3 rounds + 7 group words exceeded 99-word list) | `5eb1882a6` — `CLONE_WORDS` grew to cover the enlarged clone base | `check entity-identity-rerun: 0 implementation/check-entity-identity-rerun-1792329809638-937486.log` (27 pass; first green `check entity-identity: 0 .../check-entity-identity-1792329034655-267964.log`) |

Three repair sub-briefs (M4/M5/M6) ran as one delegated wave, each in a detached worktree; commits cherry-picked clean, worker worktrees removed. M7 was a one-line-class repair edited and committed by A directly. Baseline-red logs cited by workers: `check-satellite-fixture-network-baseline-1792329204492-335157.log`, `check-renderer-expectations-1792329182690-314388.log`, `check-site-nav-baseline-1792329198735-318733.log` — each reproduces its rejected-head failure signature in the worker worktrees.

Post-repair proof on `21a076554bf52b1b13b779a681a3576c1ccd07bb` (rebase target unchanged `975f25d9c`): reproducer reruns above plus criterion re-runs `check init.test.ts: 0 implementation/check-init.test.ts-1792329861544-985092.log` (25 pass, C1–C4), `check test:satellite-network-plan: 0 implementation/check-test%3Asatellite-network-plan-1792329855925-974903.log` (159 pass), `check test:cf-pages-deploy: 0 implementation/check-test%3Acf-pages-deploy-1792329857245-974900.log` (144 pass), `check test:cf-domain-purchase: 0 implementation/check-test%3Acf-domain-purchase-1792329844887-974902.log` (32 pass), `akrogon verify` → `verify cheap: 0 implementation/check-cheap-1792329892025-985303.log`, `verify leaf 21a076554: green`. All runs `bun`/`akrogon`-hosted, no claude-backed sessions. Repair wall time ≈ 15 minutes including worker waves and suite reruns.

## F5 repair (check.fix round 4): real write-lane recording

F5 (review-B) rejected the M5 04-content re-record: `record-model-artifacts.ts` output carried `source: "session"` entries, invented `fixture-session-*`/`toolu-*` references and unconditional YES judgments over placeholder bodies. Repair commits `a14ba2784` + `6682d1750` replace that with output captured through the real production lane.

Capture provenance (one authorized claude-backed run for this pass): seeded run root `/tmp/f5-runroot` (fixture seedRun + hook-free settings, git stub), script steps network-init → per-site-image-bootstrap run by the real producers, then the production content lane:

- `prepare-briefs.ts fixture-network-2026-q1` (exit 0) → 75 briefs, `_content-manifest.yaml`, `_batch-assignments.yaml`, 11 round-1 handoffs under `.spec/workspaces/.../content-handoffs/round-1/`.
- 11 `write-satellite-batch` sessions (`claude -p`, model `claude-sonnet-5-5`, `--effort high`, one per emitted handoff, ≤5 parallel = the lane's `parallel_max`): each wrote bodies, evidence drafts and ran `assemble-page.ts` to `ASSEMBLY_OK` for every unit. Session-id convention per the recorded production precedent (`dispatch-1` fixture): `session_id` = handoff id / batch-scoped uuid, `tool_use_id` = `write-satellite-batch:<slug>`-family labels. Environment-note amendments carried production's three documented deviations verbatim: `injectDilutors` removed from the hash one-liner, full `page-evidence.schema.json` draft shape, batch-scoped ids.
- `chrome.json` per site written by the recorder's deterministic rule (`nav_labels` from section-root display titles ≤22 chars, site-specific not_found/footer) — chrome copy is recorder-side per `record-satellite-write-stage.ts`, not a model artifact; `check-chrome-set.ts` exit 0.
- `finalize-network.ts` exit 0 → real `weave-manifest.json`/`refusals.json`/`refusals-explained.md` from page evidence (first pass flagged chrome-copy repeats; not_found copy was diversified and verify re-run).
- `verify-network.ts fixture-network-2026-q1 <gate handoff>` exit 0, `repairs: []` — all 75 pages plus chrome passed the real verify gate.

Disclosure: one trivial `claude -p "say OK"` model-name probe ran before the capture (mechanics check, no artifacts); the capture itself is the single authorized final-evidence run.

Recording content: `04-content/` = prep-generated `briefs/` (all units), `chrome.json`, `pages/` (75 real bodies with truthful per-judgment links), `weave-manifest.json` + `refusals*` from `finalize-network`; `bodies/`/`evidence/` intermediates and plan-emitted `link-plan.json`/`dilutors.json` excluded (not part of the recorded contract). `07-build/` re-rendered through `renderSiteDist` under ledger domains + `planFavicons`/`commitFavicon` + real `writeBuildRecord`; `07-project/`, `08-domain/`, `control/`, `00-network/` byte-identical. `site-2/water-heater-installers` reshaped to the canonical `## ranked-list` heading (commit `6682d1750`): the fixture runner replays recorded bodies verbatim and the audit reads the first `*-ranked-list` h2, while the render suite's `reconcileSiteContent` strips the link-bearing ranked block and re-appends its own canonical form — the same block shape satisfies both consumers; manifest sha fields track the reshaped bytes.

Renderer expectations: all 13 re-recorded via `record-expectations.ts --record <v>` under the labeled-config inputs (chrome/body bytes moved).

Green on head `6682d175076beef811a7c16558bd0dfe768a502b` (base still `975f25d9c`):

| Command | Result |
| --- | --- |
| `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` | `check satellite-fixture-network-f5e: 0 implementation/check-satellite-fixture-network-f5e-1792332180614-2111921.log` (18 steps, contract-test hashes pass) |
| `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` | `check renderer-expectations-f5c: 0 implementation/check-renderer-expectations-f5c-1792332231763-2168471.log` |
| `bun run test:render-satellite` | `check test:render-satellite-f5c: 0 implementation/check-test%3Arender-satellite-f5c-1792332211967-2118400.log` (168 pass) |
| `bun test ./.claude/skills/arch-define-entity/test/` | `check entity-identity-f5: 0 implementation/check-entity-identity-f5-1792331918039-1985591.log` (27 pass) |
| `bun test ./.claude/skills/arch-plan-satellite-network/test/init.test.ts` | `check init.test-f5: 0 implementation/check-init.test-f5-1792331928043-1993545.log` (25 pass) |
| `bun run test:satellite-network-plan` | `check test:satellite-network-plan-f5b: 0 implementation/check-test%3Asatellite-network-plan-f5b-1792332260224-2171190.log` (159 pass) |
| `bun run test:cf-pages-deploy` | `check test:cf-pages-deploy-f5: 0 implementation/check-test%3Acf-pages-deploy-f5-1792332261607-2171045.log` (144 pass) |
| `bun run test:cf-domain-purchase` | `check test:cf-domain-purchase-f5: 0 implementation/check-test%3Acf-domain-purchase-f5-1792332249660-2171047.log` (32 pass) |
| `akrogon verify` | `verify cheap: 0 implementation/check-cheap-1792332291960-2176880.log`; `verify leaf 6682d1750: green` |

Known limitations: `session_id`/`tool_use_id` values are batch-scoped labels rather than runtime ids — the same convention the recorded production dispatch used (no runtime ids reach forked workers). The run root is disposable under /tmp; artifacts committed are the recording.

## Merge-rejection repairs (check.fix round 5): d871 handoff M8–M10

Rejected merge attempt `d8711e18-7532-4e6d-a9fa-f0bc21d6df6b` (kept log `implementation/check-verify-1792352881297-4154622.log`), tested head `8914b119e64e37f5998b0cff9422b06e1b5cee38` over base `07c25cf8a24ce252ac15bd6903bba6c0a6fbfef2`. Four suite commands failed; B grouped them under three findings. Repaired head: `1c14cb84c349bd62c8d24ce2a0057c118da6b375`. No claude-backed runs needed or launched — all repairs offline.

| Finding | Rejected command (red signature) | Repair | Green proof |
| --- | --- | --- | --- |
| M8 | `bun test --timeout=30000 --parallel=4 ./.claude/skills/dev-render-satellite/test/` → `PLAN_FIT_STALE: …/dilutor-eligibility.json: config differs` in the five-site and 15-site cases; `bun test ./.claude/skills/arch-define-entity/test/` → same refusal in the mixed-peer lane | `writeAllEligible` moved out of both `buildNetworkInputs` fixtures into a `seedEligible` helper called after `runInit` in the two call sites that reach the fit check; pool-halt tests (MISSING/TOO_SMALL/EXHAUSTED) halt before the fit read, so they need no artifact | `check test:render-satellite-m8m10: 0 implementation/check-test%3Arender-satellite-m8m10-1792353285123-445211.log` (159 pass); identity proof `check F6-identity: 0 implementation/check-F6-identity-1792353531165-578123.log` (`bun test ./.claude/skills/arch-define-entity/test/`, 27 pass) on `1c14cb84c` |
| M9 | `bun test ./.claude/skills/arch-plan-satellite-network/test/` → criterion 2 died at `DILUTOR_FIT_JUDGMENTS_INVALID: site-1/hose-bib-installation is not a planned page` | The judged pages were previewed pre-init; init freezes labels and reseeds the draw. Preview now runs between `runInit` and `writeEligibility`; every consequence assertion unchanged | `check F6-dilutor-fit: 0 implementation/check-F6-dilutor-fit-1792353533297-578648.log` (`bun test ./.claude/skills/arch-plan-satellite-network/test/dilutor-fit.test.ts`, 8 pass incl. criterion 2) on `1c14cb84c` |
| M10 | `bun .claude/skills/dev-render-satellite/test/record-expectations.ts` → expectation mismatches for versions 1.7.1–1.8.3 plus current-source drift | Those versions arrived on main after this leaf's re-record and consume the changed fixture inputs; re-recorded each via the existing `--record` writer | `check F6-renderer-expectations: 0 implementation/check-F6-renderer-expectations-1792353544435-579377.log` (`bun .claude/skills/dev-render-satellite/test/record-expectations.ts`, all 20 versions PASS plus current-source drift and named scenarios) on `1c14cb84c` |

Required leaf check on `1c14cb84c` over `07c25cf8a`: `akrogon verify` → `verify cheap: 0 implementation/check-cheap-1792353326175-493731.log`, `verify leaf 1c14cb84c: green`. This receipt runs cheap checks only, not the full merge aggregate. The real fit-current refusal (criterion 3's stale-axis cases), the distinct-account invariant and all earlier recording content are unchanged. F6 is closed by the three kept reproducer logs above, all captured via `akrogon run-check` on the unchanged repaired head `1c14cb84c`; head clean before and after capture, no code change in this round.

## Memberless merge repair M11 (2026-10-19)

Attempt 9c7215f5-11b7-452f-9270-b2cf43697255 on ea0d8a055769cb0e28af9056858bcfbcfca0b57c first verified 3ef9194a8df36265cbeb794afb0d60a366bd4902 red solely on renderer 1.8.4's stale fixture recording: implementation/check-verify-1792367326113-1884124.log. Existing offline writer `bun .claude/skills/dev-render-satellite/test/record-expectations.ts --record 1.8.4` regenerated its eight dist/token hashes with the frozen-label inputs: implementation/check-merge-9c72-record-184-1792367335844-2203062.log, exit 0. Commit 66e7b4c04a31f5295195fbd7b3d04d17d99f140b carries its Test-Change source trailer. Full `akrogon verify --attempt 9c7215f5-11b7-452f-9270-b2cf43697255` on that repaired head passed: implementation/check-verify-1792368097075-2204117.log, exit 0, all 21 versions and current-source/scenario checks green. Merge check accepted. No assertion, product behavior, renderer version or model pin changed, and no Claude-backed session ran. The prior stack's M12 belongs to its excluded member interaction.
