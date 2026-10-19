# Implementation report: cadence-ideation

Mode: subagents. Waves: W1 [U1 engine+contracts, U2 producer/admin docs] → W2 [U3 network-plan, U4 fixtures/replay/capture/STATUS]. Refresh: rebased `9174320a` → `5a37b06bd` (origin/main, 28 commits; clean). Base `5a37b06bd`, head `80f097664`.

Operator rule in effect: no `claude -p` runs, no live replays. All proof is offline; the live capture criterion is recorded as a limitation.

## Commits on the branch (base → head)

- `c79cb5b01` test — planned criterion tests (plan pass)
- `7e5dbb0d9` test — correct planned-test log parsing (A, M1 correction)
- `aa4f1e97d` feat — U1: proposal-boundary engine and contracts
- `8f3e972d0` docs — U2: proposal contract for producer and admin cadence
- `e263ce524` test — align retired-surface tests with the proposal contract (A)
- `caa30d630` feat — U3: consume bound `dilutor_fit` for appended pages
- `be025aa14` feat — U4: canonical fixtures and replay/capture for the proposal boundary
- `80f097664` fix — keep retired pool keys schema-optional for frozen configs (A)

## Changed files (reasons)

- `run-drip-cadence.ts` — ideation replaced by proposal load + D5 refusal pipeline; `suggestions_sha256` = sha256(stableJson(site entry)); `dilutor_refresh` carries `candidate_urls`; audit log gains `proposal_sha256`/`citation_sources`/`producer`, drops `last_curated_at`/`prompt_template_version`; no `09-maintenance` writes.
- `proposal-inputs.ts`, `proposal-context.ts` (new) — shared classification/trigger/recency/citations/proposal-load module; producer context printer.
- `cycle-commit.ts` — `applyCadenceCommit` appends handed-off `drip_history` inside the same ledger write.
- `data/drip-proposal.schema.json` (new), `data/approved-*-pool.schema.json` (deleted), `lib/network-paths.ts` (`networkProposalPath`), `schemas/ledger.schema.json` (`suggested_at`/`suggestions`), `schemas/satellite-network-config.schema.json` (pool keys retired to optional-deprecated).
- `link-allocator.ts` (`readRecordedDilutorFits`), `network-plan.ts` (appended `dilutors.json` from bound fit), `site-draws.ts` (preview counts from fit).
- All `write-satellite-publish-cadence` docs + `admin-satellite-publish-cadence` SKILL.md rewritten to the producer contract; `runbook.md`/`README.md` updated.
- `regenerate-fixture.ts` + committed fixture regenerated canonical; `run-fixture.ts`/`run-real-inputs.ts` author recorded proposals; `run-satellite-update-replay.ts`/`lib/satellite-replay-consumer.ts` lose canned seeding and pool preflights; `run-satellite-cadence-capture.ts` names pool files in `assertNoReplaySeams`, `--plant pool`; `gather-network-state.ts` + `run-fixtures.ts` read the proposal.
- Deleted: `fixture-inputs.ts`, `verify-canned-prompts.ts`, `verify-prompts.ts`, `kit/prompt-templates/`, both canned-llm-output trees, `subroutines/prep/load-approved-pools.md`, `subroutines/finalize/{atomic-write-per-site,append-log}.md`.
- Config fixtures: pool keys dropped everywhere except frozen bytes (`frozen-0-5-0`, pilot-trials snapshot — see schema tolerance below).
- Test repairs (A): `test-satellite-network-paths.ts` (proposal + audit-log assert), `validate-handoff-schema.test.ts` (`prep/load-proposal-context` row), `test-satellite-network-blueprint.ts` (probe literal), `fixtures-verify.test.ts` (proposal + canned-absence), `proposal-boundary.test.ts`, `recorded-cadence-chain.test.ts` (M1 log-parse fix).

## Commands and results

All via `akrogon run-check`; logs under `implementation/`.

- `check proposal-boundary: 0` — 12/12 pass (boundary matrix C2–C6)
- `check recorded-chain: 0` — 2/2 pass (recorded proposal replay, C7)
- `check appended-e2e: 0` — 4/4 pass incl. bound-fit case
- `check arch-plan-dir: 0` — 152/152 pass
- `check site-draws-preview: 0` — 6/6 pass
- `check drip-cadence-suite: 0` — `test:drip-cadence` (run-fixture + run-real-inputs + bun test dir) green
- `check verify-shape: 0` — 18 subroutines
- `check fixtures-verify: 0` — 6/6
- `check paths-scenario: 0` — 3 scenarios
- `u4-*` checks (U4 worktree): fixture smoke, real-inputs, capture 12/12, update-replay 26/26, drip tests 14/14, status fixtures 51, blueprint 16, typecheck — all 0
- `akrogon verify` — `verify cheap: 0`, leaf `80f097664` green

## Done-criteria proof

| # | Criterion | Proof | Result |
|---|-----------|-------|--------|
| 1 | Recorded chain through real consumers | `recorded-cadence-chain.test.ts` (replay through real engine + ledger consumers) + `appended-page-records-e2e` bound-fit case | green |
| 2 | Fit/candidates must be citations | `proposal-boundary` UNKNOWN_CANDIDATE cases | green |
| 3 | Missing/inconsistent inputs fail by name | `proposal-boundary` MISSING_INPUT/PROPOSAL_INVALID/PROPOSAL_BINDING_MISMATCH + capture pool-seam case | green |
| 4 | Domain/recency/identity boundary | `proposal-boundary` full matrix | green |
| 5 | Committed-suggestion recency; dry runs never advance | `proposal-boundary` recency + dry-run cases | green |
| 6 | Rationale + citation source recorded | `proposal-boundary` audit assertions | green |
| 7 | Offline replay of recorded output | `recorded-cadence-chain.test.ts` | green |

The plan's live capture run (C1's `replay:satellite-cadence` leg) is **deferred by operator rule**, not executed. Recorded evidence stands in; the live run remains for a later pass or merge-time decision.

## Known limitations

- `readRecordedDilutorFits` reads and verifies the proposal twice per plan run (preview + plan).
- Fit-vs-digest is per page: an appended page whose bound proposal lacks `dilutor_fit` keeps the digest draw (engine guarantees it for cadence cycles).
- `dilutor_count_range` is not enforced on `dilutor_fit` (drip config carries no such key; schema minItems 1 stands).
- `run-satellite-update-replay.test.ts`'s checkpoint allowlist still tolerates `drip-suggestions.json` names (test-owned file, harmless).
- Quarterly cadence is now advisory: the proposal decides the work; recency windows are the duplicate guard.
- Live admin→producer dispatch (U2 docs) is verified structurally (Skill lane, verify-shape, blueprint probe) but not executed.

## Worker notes folded in

- U1 deferred `fixture-inputs.ts`/`kit/prompt-templates/` deletions to U4 (consumers); landed in `be025aa14`.
- U3 surfaced the frozen-config schema break; resolved by keeping pool keys optional-deprecated (`80f097664`, plan note 2026-10-18).
- U2 reported resolver CLI takes the skill name positionally; docs use the canonical lane sentence.

## 2026-10-18 check.fix (A)

Reviews returned two Fixes (A: admin `drip_history` doc double-write, handed-off-only history loss) and B's own findings (F1 same history bug, F4 `dilutor_count_range` not enforced, F3 recorded-chain proof not a real capture, F2 operator action for live proof).

B's check.repair landed all doable repairs on the branch (rebases to `46bab2c5e`, `96dc0d78e`, `cb410964b`, `61ef173b0`, `9e0c6be22`):
- F1/A-Fix-2: `updateNetworkLedger` history-only branch for handed-off-only `--apply`; reproduction test red→green.
- A-Fix-1: admin SKILL.md step 6 removed; engine is sole `drip_history` writer.
- F4: `CAP_OVERFLOW` enforced on `dilutor_fit` against top-level `dilutor_count_range`; producer context + mapping/preflight docs carry the range; synthetic fixture declares `{min:1,max:4}`.

A refresh: rebased onto `origin/main` `1eb289ae2` (34 commits, clean). Evidence on `9e0c6be22`:
- `check checkfix-criteria: 0` (pre-rebase `cd05c7cb7`), `check checkfix-criteria-rebased: 0` — `test:drip-cadence` 16/16.
- `verify cheap: 0` — `verify leaf 9e0c6be22: green` (check-cheap-1792345804716).

**Not repaired — operator action gates (F2/F3).** F3's required repair is a real producer capture replayed through the consumers; it needs `bun run replay:satellite-cadence`, a live `claude -p` run. The standing operator rule for this leaf prohibits live runs, and readiness carries `grants: []`. No code change can substitute: B's finding names the missing provenance (capture command, source revision, session evidence) as the defect itself. A's remaining work is exactly that capture plus retaining its proposal and replaying it through engine/append/swap consumers. Everything else reviewable is done and green.

## 2026-10-18 operator decision O1 — live proof accepted as absent

Operator decision: **no live run for this leaf; the missing live proof is accepted as is.**

B's F2 operator action (bounded `bun run replay:satellite-cadence` with the operator's local Claude Code login) is declined by this decision, and F3's missing provenance (capture command, source revision, session evidence) is accepted rather than repaired. What stands in its place, on the record:

- `recorded-cadence-chain.test.ts` replays a checked-in recorded proposal through the real engine and ledger consumers: cycles opened with every idea kind in place, `drip_history` appended for the handed-off site, audit log carries `proposal_sha256`/`citation_sources`/`producer`. 2/2 green on `9e0c6be22`.
- `appended-page-records-e2e` proves the bound `dilutor_fit` reaches `dilutors.json` through the real network-plan (4/4).
- `proposal-boundary` proves the refusal matrix at the real CLI (16/16 incl. B's two reproduction cases).
- `readiness.yaml` proofs[] already records two earlier live `claude -p` sessions on this host (Opus 5.5 medium research replay, Sonnet 5.5 high launch probe) — launch-path evidence, not a cadence proposal.

The criterion-7 gap that remains, stated plainly: the checked-in proposal is authored, not captured from a live producer session, so the admin→producer→engine chain has never been exercised end-to-end. Merging accepts that risk; a later live run can still produce the capture and re-exercise criterion 1's live leg.

Branch state at this decision: rebased on `origin/main` `1eb289ae2`, head `9e0c6be22`, `test:drip-cadence` 16/16, `verify leaf 9e0c6be22: green`.

## 2026-10-18 check.fix (A), round 2 — red merge repair

Rejected merge run: solo attempt `6f7789f8-3c12-41e8-af31-625210a28f3d`, base `8b7e0943951e004fee6267595cab71469833ee27`, head `be4673b30c8a6332b00f8141ba871d9f0392a00f` (see review-B.md).
Recorded command: `sh -c 'flock ... bun install --frozen-lockfile --backend=copyfile && akrogon guard own-modules && bun run framework:verify'` — red (`verify verify: 1`, check-verify-1792359719341).
Reproducing commands and red results on the rejected head:
- `bun run test:satellite-anatomy` — 2 fail: `PAGE_RECORD_POOL_TOO_SMALL site-5 topic_hub pool_size=2 required=4`; negative `need 39` vs actual `need 46` (`check m1-anatomy-repro: 1`).
- `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `STEP_FAIL per-site-audit` `route_page_missing` ×3+ (B's kept merge log).
- `bun test ./.claude/skills/dev-render-satellite/test/` — photo-gate/operator-photos/site-nav failures (`INPUT_MISSING` sitemap route, `cap.header_1440` assert) (B's kept merge log).

Root cause, one class: the leaf dropped the deprecated `approved_*_pool_path` keys from two **draw-seeded** control configs. Those bytes feed `configHash` → `${configHash}|${site_id}` seeds (build-pools `planSites`, init `siteSeed`), so removing them redrew every sitemap/pool against fixture trees recorded under the old seed. `page-records` and `fixture-network` configs were affected; `fixture-network`'s config is reused by dev-render fixtures, so all three groups share the root.

Repair (`9b7badd8b`): restored the two deprecated keys byte-identically in `page-records/control/satellite-network-config.json` and `fixture-network/control/satellite-network-config.json`. The keys are schema-optional and engine-ignored since `80f097664`/`affc7428d` (see D9 refinement), so restoring bytes preserves the recorded draw seeds with no production effect — distinct from restoring retired inputs. No expectation or fixture content changed; the previously-updated `need 39` assertion and seeded SHAs stay valid under the restored seed. All other dropped-key fixtures (unit-outcome, client-voice-spine, write-satellite-content, drip-cadence fixture, examples) keep the keyless form.

Rerun on repaired head `9b7badd8b` (base `8b7e094`):
- `check m1-anatomy-fixed: 0` — 14/14.
- `check m3-fixture-network: 0` — full run, determinism 364 files.
- `check m2-devrender: 0` — 162/162.
- `check checkfix2-criteria: 0` — `test:drip-cadence` 16/16.
- `check checkfix2-framework-verify: 0` — full `bun run framework:verify`, the reproducing command of the rejected run, exit 0 (705s).
- `verify cheap: 0` — `verify leaf 9b7badd8b: green`.

O1 stands: no live proof was run or added.
