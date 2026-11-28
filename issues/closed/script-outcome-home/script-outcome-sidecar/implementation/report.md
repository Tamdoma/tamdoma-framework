# Implementation report — script-outcome-sidecar

Base: `044c006479ff482638660a8b9fe87cd0c6edb4ff` (refreshed from `8b090776f7` at implement start; rebase onto `origin/main` clean, no conflicts). Head: see final section.

Delegated run (`implement: subagents`), three waves per plan.md. Red tests committed first (`a654bbf18e` after rebase; original `578ed0d06`/`4bf0449244` pre-rebase), implementation commits on top.

## Refresh log

- 2026-11-25 implement start: prior base `8b090776f7ebe12aaaf469a63f3f8a5b80143250`, new base `044c006479ff482638660a8b9fe87cd0c6edb4ff`; prior head `4bf0449244`, new head `a654bbf18e` (rebase, no conflicts, only the red test commit replayed).

## Wave 1 — U1 log-facts core

- Worker commit `24f22e0886f31c7f28508e60946796c19e8da81f`, cherry-picked as `fe4db3513f` (`feat(log-facts): script outcome facts live in a sidecar beside the card` — sidecar write/read/stamp/refusal, context `handoff_id`, contract regeneration).
- Files: `.claude/hooks/infrastructure/log-facts.ts`, `.claude/skills/_shared/log-facts-contract.md`, `.claude/hooks/tests/log-facts.test.ts` (planned D15 migration only).
- Evidence: `check lane-u1-verify: 0` — full log-facts.test.ts 48/48 on the lane (implementation/check-lane-u1-verify-1795647729824-1674704.log). Worker evidence: sidecar selection 8/8, full file 48/48, typecheck clean in owned files.
- A-authorized migration correction (worker question): the writer halt assertion at log-facts.test.ts:551 was impossible under the leaf's own brief outcome (facts live only in the sidecar; the log keeps only the free body) — migrated to read the sidecar with the same needle. Cited source: brief outcome; recorded in the commit's Test-Change trailer.
- Full worker return: implementation/worker-u1-report.md.

## Wave 2 — U2 hook consumers, U3 repair lane (parallel)

- U2 worker commit `94142f33749e71f92237fbe24555556acef8be6f`, cherry-picked onto the lane. Files: `skill-completion.ts` (isStaleLog sidecar mtime), `validate-log-route.ts` (sidecar skip), `pretool-skill.ts` (readLogFacts collision guard), `unit-outcomes.ts` (handoff_id context two-field). Full return: implementation/worker-u2-report.md. Evidence: completion 52/52, validate-log-route 24/24, pretool-skill 55/55 full files green in the worker.
- U3 worker commit `51a3099190`, cherry-picked as `c71d188407` (`feat(batch-lane): repair reads the gate outcome through the sidecar`). File: `batch-lane.ts` only. Full return: implementation/worker-u3-report.md. Evidence: adapter full file 56/56, 5/5 sidecar tests.
- U3 judgment call recorded under plan.md `## Implementation notes` (2026-11-26): D7's literal means (context-bound `readLogFacts` replacing the null-context body parse) cannot hold on the no-sidecar path because agent gate logs carry a different skill than the gate handoff; replaced with `validSidecarFacts` context-bound for the sidecar half, body parse unchanged. All stated results hold; evidence in the note.
- Lane verification after both picks: `check lane-wave2-verify: 0` (implementation/check-lane-wave2-verify-1795651247759-740174.log) — sidecar selections green across completion-result-notice, validate-log-route, pretool-skill, gate-repairs-adapter.

## Wave 3 — U4 script writers

- Worker commit `7b2587ef97715d75b6277abf18613677a0cbac05`, cherry-picked as `bb7043d8d0` (`feat(script-outcome): verify-network writes the outcome sidecar; every writer stamps its handoff id`). 25 files: verify-network sidecar write with facts.halt, verify.md sentence, every writeLogFacts caller passing its handoff id, contracts type additions, D15 test migrations.
- Worker evidence (all green in the worker, on the pre-rebase equivalent diff): sidecar selection 3/3, verify-network full 204/204, hooks:typecheck 0 errors, hooks:selftest 6165/6165, setup-core 30/30, workers deploy-core 467/467, test:cf-domain-purchase 92/92, test:cf-pages-deploy 237/237, run-fixtures 288 PASS 0 FAIL, audit-satellite-network:unit 341/341, test:satellite-content 949/949. Full return: implementation/worker-u4-report.md.
- Worker deviations A accepted (substance correct, recorded for B): (1) fixture handoff ids added in more test files than the four plan names — sanctioned by plan.md's "the caller suites' fixture handoffs gain `id` where absent" line; (2) the worker edited the red-committed chain test itself to seed the batch-lane worker fixture (SKILL.md + slot pool) the file's other repair runs seed — correct in substance, but it should have returned a mismatch since workers edit no tests; no alternative correct implementation exists, the omission was mine at test-writing time; (3) `writePrepHandoff` in setup-core stamps generated smoke handoffs `<parent id>:prep` — same derivation pattern as run-network's per-site ids, required for generated handoffs the deploy runner consumes; (4) two `logBody` test helpers dropped the legacy frontmatter strip since script logs are now the free body verbatim.

## Implement-end repair (A, after red akrogon verify)

First `akrogon verify` on head `bb7043d8d0` ran RED: skills:typecheck errors in `dev-build-emdash/end-offer.ts`/`launch-core.ts` (handoff literals missing the new required `BaseHandoff.id`) and `test:satellite-fixture-network` STEP_FAIL `per-site-deploy-preflight: log-facts-unresolved: handoff_id is missing` (fixture deploy-prep handoffs had no id). Cause fully inside the leaf's diff — repaired by A in commit `8dc640786d` (`fix(script-outcome): generated deploy handoffs carry deterministic ids`): deterministic ids from what each producer already holds. Proof of repair: `check fix-satellite-fixture-network: 0` (implementation/check-fix-satellite-fixture-network-1795655175597-2485600.log, full PASS suite) and the green verify below.

## Criterion proofs

All criterion proofs run on the rebased head `bb7043d8d0` (inputs unchanged by repair commit `8dc640786d`, which touches only end-offer.ts/launch-core.ts/run-fixture-network.ts — none of them inputs of these proofs; final head `8dc640786d` carries the green `akrogon verify`).

- Criterion 1 (fixture verify sidecar + agent-edit tolerance, repair dispatch, completion hook): `check proof-c1-chain: 0` — verify-network sidecar selection 3/3 (chain test with negative deletion variant, halt-sidecar test, static no-frontmatter test) (implementation/check-proof-c1-chain-1795654683427-2288066.log). Completion leg: `check proof-c123-hooks: 0` — completion-result-notice sidecar selection 3/3 incl. the residue/HALT-body passed completion (implementation/check-proof-c123-hooks-1795654672125-2282946.log). Size: minutes (chain) / seconds (hooks).
- Criterion 2 (FAILED sidecar refuses, id-mismatch names both ids, stale sidecar on retry): `check proof-c123-hooks: 0` — adapter sidecar 5/5, log-facts sidecar 8/8, completion sidecar 3/3 (incl. stale-retry case). Same log as criterion 1.
- Criterion 3 (free writes allowed with valid sidecar, DONE sidecar blocks re-dispatch): `check proof-c123-hooks: 0` — validate-log-route script-outcome-sidecar selection 4/4, pretool-skill sidecar 3/3. Same log.
- Criterion 4 (agent gate logs unchanged): `check proof-c4-fullfiles: 0` — gate-repairs-adapter full 56/56, log-facts full 48/48 (implementation/check-proof-c4-fullfiles-1795654680237-2284294.log). Size: minutes.
- Criterion 5 (no hand-written frontmatter, halt facts.halt, every caller stamps and reads back): `check proof-c5-callers: 0` — verify-network full 204/204, test:cf-pages-deploy 237/237, test:cf-workers-deploy 629/629 (implementation/check-proof-c5-callers-1795654761408-2289126.log); `check proof-c5-domain: 0` — test:cf-domain-purchase fixtures all PASS + unit 92/92 (implementation/check-proof-c5-domain-1795654783533-2325313.log); `check proof-c5-rendered: 0` — setup-core 30/30, audit-satellite-network:unit 347/347, audit fixtures 288 PASS 0 FAIL (implementation/check-proof-c5-rendered-1795654998826-2327507.log). Wall time (measured from consecutive run-check timestamps): proof-c5-callers (verify-network full, pages-deploy, workers-deploy) ~1.5 min total — the fixture suites replay recorded output, they do not re-render; proof-c5-domain ~22 s; proof-c5-rendered ~3.5 min; hook and adapter selections seconds each.
- Criterion 6 (verify.md sentence): present at `.claude/skills/write-satellite-content/subroutines/phases/verify.md` §4 Rerun line 88: "The script owns the run's outcome (result, coverage and halt) recorded beside the log; the agent's notes go in the log body." — never names the sidecar file. Reviewing seat reads the text per the brief.
- Full checks: `akrogon verify` on committed head `8dc640786d` — GREEN, `verify cheap: 0` (implementation/check-cheap-1795655213452-2492848.log).

## Known limitations and unverified criteria

- No unverified criteria; no known limitations in the leaf's scope.
- Non-blocking observations for review: (a) U4's deviation list above; (b) the hooks:selftest root-state-guard SIGINT flake the worker saw once passes in isolation and in both later full runs — not a leaf regression (unrelated test); (c) brief-4 named two nonexistent commands (`run-network.test.ts`, `bun run hooks:tests`); the correct coverage lives in `network-deploy.test.ts` inside test:cf-pages-deploy and `hooks:selftest`, both run green.

## Final state

- Base: `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0` (refreshed twice: 8b090776f7 → 044c006479 at implement start → be02b87fab at implement end; both rebases clean, no conflicts).
- Head: `8dc640786d06f517ae62083bf08768dd751d2311`, six leaf commits: red tests, log-facts core, hook consumers, repair lane, script writers, generated-handoff ids.
- No worker worktrees remain; leaf worktree clean at handoff.

## check.fix round 1 (slot A repair of review-B F1 + F3)

Reviewed head before repair: `8dc640786d06f517ae62083bf08768dd751d2311`. Branch base unchanged (`be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0` — refresh found main unmoved). B repaired F2/F4 in check.repair (`9662193fbf`, `645634792a`) and handed F1 + F3 to A.

Reproduction tests written by A and committed red-first in `8ffbaaa8be` with Test-Change trailers; red evidence `implementation/check-checkfix-repro-red-1795656394770-2676310.log` (both reproductions fail on the pre-repair tree with exactly B's diagnostic shapes: `UnresolvedLogFacts: handoff_id is missing` in place of the INVALID_CONFIG halt for F1; the skill-only refusal naming neither id for F3).

Repairs, delegated wave of two (disjoint paths), briefs `implementation/brief-5.md` / `brief-6.md`, worker reports `implementation/worker-f1-report.md` / `worker-f3-report.md`:

- F1 `36e679522e` fix(script-outcome): smoke bring_up handoff carries the dispatch id — one line in setup-core.ts `runSmokeHandoff`, `id: \`${handoff.id}:bring-up\`` mirroring the prep derivation. Full setup-core file 31/31.
- F3 `bd7cae081d` fix(log-facts): the sidecar id comparison runs before validation — parseSidecarFacts compares the stamped id against the context before validateFactsMapping, so a cross-gate retry (different skill, different id) refuses naming both ids; same-id/different-skill still refuses on the skill, unchanged. Full log-facts file 49/49; adapter 56/56; validate-log-route 24/24.

Deviation accepted (U6, cosmetic): the brief pictured an `errors.length` throw and a `validation.ok` branch; the actual code throws directly, and the comparison was placed after the stamped-id presence check before validateFactsMapping, keeping the `context.handoff_id !== undefined` guard (dropping it would refuse writer round-trips whose dispatch handoffs carry no id field). All stated results hold.

Proofs on repair head `bd7cae081db429aa1dcababa2c953d46afa7a7c8`:
- `akrogon verify` green, receipt `implementation/check-cheap-1795656819442-2762469.log` (~13 min wall).
- Affected criterion proofs consolidated `implementation/check-checkfix-proofs-green-1795656842203-2779464.log`: both reproductions green; log-facts 49/49; adapter 56/56; validate-log-route 24/24; pretool 55/55; completion 52/52; setup-core 31/31.
- Criterion 1 chain (B's F2-repaired test) plus full verify-network file 204/204: `implementation/check-checkfix-chain-green-1795656855747-2784442.log`.

Repair diff for B's re-check: `8dc640786d06f517ae62083bf08768dd751d2311..bd7cae081db429aa1dcababa2c953d46afa7a7c8` — four commits: `8ffbaaa8be` reproduction reds, `36e679522e` F1, `bd7cae081d` F3, plus nothing else; no rebase occurred.

## check.fix round 2 (slot A repair of merge-exit finding F6)

B repaired F5 (renderer deploy fixture handoff id) in `1b98bc38aa` during check.repair after the red merge run `d3d7ad9d-d2df-4499-b362-903fc5fbba6d` and handed F6 to A. Branch base unchanged (`be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0` — refresh found main unmoved again).

- Red merge evidence (recorded in review-B.md): run `d3d7ad9d-d2df-4499-b362-903fc5fbba6d` on top `bd7cae081db429aa1dcababa2c953d46afa7a7c8`, attempt `4ed556ae-5a4a-472f-b45b-7c8c71743595`, base `be02b87fabe7afbe4cce0c09f4f2a0563fbb11b0`; failing output `implementation/check-verify-1795657519560-2868551.log` (renderer deploy preflight e2e).
- F6 reproduction test written by A red-first in `8b4b1f4d44` with Test-Change trailer. The test drives the real producer (`networkDeployHandoff`, exported for the test in the same commit — an export-only change, no behavior) through the pages offline CLI harness. Red evidence `implementation/check-checkfix-f6-repro-red2-1795658924223-3782738.log`: the CLI exits 1 with `UnresolvedLogFacts: handoff_id is missing` in the child stderr after the deploy work itself completed — the exact signature of B's offline diagnostic.
- F6 repair in `93b904c256` fix(script-outcome): replay reconciliation handoff carries its dispatch id — `networkDeployHandoff` returns `id: 'replay-network-deploy-' + tag` (the same id the session path uses), carried through the `writeJson` assembly. A first write-site variant was tried and moved into the producer return so the object carries its identity through every assembly; the test then passed unmodified. Full network-deploy file 17/17, replay unit file 36/36, skills:typecheck green.

Proofs on repair head `93b904c2563bca70c9dcffd8cf8a7ae078cbb265`:
- Recorded reproducing command rerun green: `bun run test:render-satellite -t '^dev-render-satellite e2e renderer deploy preflight passes and refuses each mutated input e2e$'` — 29 assertions pass, in `implementation/check-checkfix-f6-merge-rerun-1795659024420-3799531.log` together with the F6 reproduction green.
- `akrogon verify` green, receipt `implementation/check-cheap-1795659053958-3802297.log` (~13 min wall).
- Full pages suite: `implementation/check-checkfix-f6-pages-full-1795659095267-3821249.log`.

Repair diff for B's re-check: `bd7cae081db429aa1dcababa2c953d46afa7a7c8..93b904c2563bca70c9dcffd8cf8a7ae078cbb265` — B's `1b98bc38aa` plus A's `8b4b1f4d44` (reproduction red) and `93b904c256` (repair); no rebase occurred.
