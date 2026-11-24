# Session intake digest (2026-11-23)

Facts only, extracted from the mirrors under `issues/seeds/` (each "Unverified intake"). Causes are the reporters' hypotheses. Read the mirror itself before relying on a line.

## New seeds (34)

### Website build lane, Buffalo client review (decision-locked, #835-#846)
- #835 image-prop wiring writes page data after extraction recorded it; `unit-outcomes.ts` `artifact_revision` hashes the whole file, so units go pending and need a no-change agent run. Two steps own one file.
- #836 pretool `path-security.ts:54-56` `inputPath.includes('..')` refuses Astro `[...home].astro` route files as traversal; final audit never started.
- #837 content-extraction maps plain bullet lists to title-only cards and flattens H3 groups; shape mismatch is an advisory gap, never a halt.
- #838 compositions never read `media/web/photo-map.json`; client photos unused; `verify-local-business-coverage.ts:58` hard-codes 4 trades.
- #839 `image-slot-assignment.ts` treats any repeated image as a `shared_identity` gap; no shared-by-family form.
- #840 writer prose with H3 sub-headings has no library component (library built from the mockup).
- #841 mockup link style scoped to `.prose`; links elsewhere look like text.
- #842 section components do not own their container; site chrome mounted per page composition, not in the layout.
- #843 H1 planning has no family uniqueness rule; `meta-plan-summary.js` does not read H1s.
- #844 writer brief "Real links only" makes links bolted-on lines and allows meta-page copy.
- #845 shared-data prepass emits one `contact`; a multi-office business shows one address.
- #846 kit drawer mobile nav strategy has no styles or motion.
- Decision #835, #836: fix in the framework; cheaper and earlier, by removing or simplifying a step rather than adding another check. Decision #837-#846: verified on Buffalo during the client-review mini-blueprint, canonical in the framework; fix at the step that makes the defect, before the final browser review. No `Done when:` or `Not in scope:` in any.

### Satellite network lane
- #800 batch worker b9 overwrote 9 evidence files of b10/b11 with placeholders; b10 passed; `batch-lane.ts sync` marked them complete (`unitStatus` hashes current bytes, so placeholders read as current).
- #801 network-human-gate: UserPromptSubmit says run `admin-satellite-approve`; `user-phase-gate.ts` blocks that Skill; agent ran `resolve-gate.ts` directly.
- #802 network completed 17/17 with 410 files uncommitted; `held_files` root hold from a halted first foundation-init dispatch never released (`hook-state-checkpoint.ts` deleteBlueprintPhaseRecords).
- #803 network-build hung 33 min with no output (root node_modules missing, sharp wasm fallback); network-deploy halted NETWORK_INCOMPLETE (pages-wrangler not installed); `framework:update` installs neither.
- #852 `purchase-domains.ts:474` hard-codes `auto_renew: true`; approval models only first-year cost; logs omit renewal.
- #853 route never reaches `validation/preflight`; payment-method confirmation never collected; a declined card first shows as CF_REGISTRATION_REJECTED.
- #854 `verify-rendered-review.ts` writes its log only on success; a PHOTO_REPAIR_REQUIRED halt is recorded by the completion hook as NO_LOG killed run.
- #855 deployed satellites answer http:// 200 and www does not resolve; no step sets always_use_https or www; url-smoke checks https apex only.
- #856 network-research worker read sibling client networks in the parent folder; every check passed; operator caught it.
- #857 repair for "imagery reads alike" put grayscale filter on every photo; operator photo instructions never reach the designer; checks passed.
- #858 network-build worker's background `pgrep -f` wait loop matches itself; `recheck-completion.ts` waits on open background shells; operator TaskStop needed.
- #859 next-phase dispatch admitted while current phase open (`validate-phase-sequence.ts` admits on a DONE log); its completion passes but cannot advance later; phase rerun.
- #860 `finalize-network.ts` re-stamps every placed dilutor with run time and rewrites weave-manifest unconditionally; two-page edit makes all 10 sites' build inputs stale; full rebuild found identical dist.
- #861 network-review-verify and deploy readiness pass while build inputs are stale; only `admin-satellite-approve` `resolve-gate.ts` (`staleBuildInputs`) refuses, after the operator is asked.
- #862 `verify-rendered-review.ts` throws PHOTO_REPAIR_REQUIRED before merging design findings; header defects found in round 1 routed only in round 5 (phase file documents this order).
- #863 headers overflow at 360px on 7 of 10 sites after check-site-design passed; nothing measures phone width at save.

### Framework test and verify health
- #798 `deploy-core.test.ts` paid 105-128 s inside `expect().rejects`; rewrite (commit 83bee6e9, leaf deploy-core-waits) to try/catch cut it to 0.9 s; lesson 2026-11-21 async-expect exists.
- #849 hooks:selftest "a consumer repo with no framework objects > test:satellite-content exits 0" red in 21 merge runs, never at leaf scope; nested whole-suite rerun hits its limit; stopgap commit b6c3d733e1 raised the limit "until akrogon#148".
- #850 "capture plan > capture starts live collection..." red in 12 merge runs at 15000 ms, never at leaf scope; siblings time out too.
- #851 "seedTechPack materializes the slice pack" fails wherever bun is not in a system folder: test passes env {} and capture-audit spawns "bun" without PATH.
- #848 forked test-audit-deliverable run returned findings but wrote no log or QA report; completion hook recorded NO_LOG killed run (1 of 2 parallel runs).

### Consumer tooling and update
- #799 seo-spider pull has no list mode; a consumer's local `--list <file>` edit blocks `framework:update` as dirty (full diff in the issue).

## Already charted (33): see INTAKE.md `## Agent findings`

Six open charts of this door hold 15 of them, each waiting on a paid re-record grant or operator verification (CHART.md `wait:` lines): local-page-plan, independent-fixes, wireframe-brief-control, place-pages, writer-follows-spec, page-data-by-script. `~/.akrogon/config.yaml` `paid_budget` (30 sessions/day, 20 min) was approved 2026-11-23 ("operator, door t1xr: do your recommendations"); 16 sessions used today.

## Merge history since 2026-11-15 (issues/merge-attempts.jsonl, verify-runs.jsonl, git log)
- 329 merge attempts, 219 merged, 110 red; 2026-11-21 to 23: 77 merged, 73 red attempts. No leaf red-only.
- Recurring red names at merge: "test:satellite-content exits 0" (20), "chain recorded audit > ..." (13, 12), "run-effort-guard-live: nonzero stub exits..." (12), "capture plan > capture starts live collection..." (11), "(unnamed) hooks:selftest" (10), "(script) hooks:typecheck" (9).
- `akrogon flaky`: font-gate browser tests (7, 5, 3, 3, 2), capture load waits (10), `(script) test:variant-parity` (7), 35 "(log gone)".
- Areas fixed repeatedly since 11-15: dev-build-astro (16 fix commits), _shared (14), site-review-rerecord-by-unit (6), analytics-apply (6), test-verify (5). Reverts: f591fa9933/0ff35a6bdd (#631 anchor charge), 1f712d0464 (review pin). Commits changing limits/timeouts/waits: 18669087e4, b6c3d733e1, f0c8cf52de, 793f363567, bbc90fb60a, fc1283fb2e.
