# Implementation report: purchase-facts

## Base and head

- Base (`AKROGON_BASE`): `8f3ea42a1c5bba03a5996e399f6876c90ef6105e`
- Committed head: `6483f3dfb` (verify receipt head `66dba0cf0` + trailer-only citation commit)
- Refresh: first pass found no move (base `00ea78f4c`); post-wave-2 refresh rebased 12 commits onto `8f3ea42a1` cleanly (prior head `89fe4d917` → `66dba0cf0`).

## Changed files and reasons

- `.claude/hooks/tests/capture-purchase-facts.test.ts` — criterion tests, committed red at plan time (`e9053eda1`, 9 pass / 17 fail, log `check-criterion-tests-1792315270208-1628067.log`); `829fd521d` folds case in the criterion-4 page-body assertion (A's cited correction: recorded output capitalizes values at sentence starts).
- `.claude/workspaces/website/blueprints/ecommerce-website.md` — D6: `purchase_facts` record shape in Phase 0 comment; Required-information bullet naming the three facts for every product + intake rules; Handoff Notes source-first finished-store update through `rewrite_unit_ids` (`48e82915d`, U1).
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md` — D1/D3/D6: product-record read, `inputs.purchase_facts` + `inputs.product_record_path` in the ecommerce template, Step 2.9 admission + validator call → `PURCHASE_FACT_MISMATCH` → PREP-FAILED UNITS (`48e82915d`, U1).
- `.claude/skills/write-content/subroutines/units/product-page.md` — D4: both fields required; `known` `value` stated verbatim before METADATA; `not_applicable` never surfaced (`fa9178983`, U2).
- `.claude/skills/write-content/kit/contracts.md` — D1/D3: ecommerce inputs schema + prep-failure line (`fa9178983`, U2).
- `.claude/skills/write-review-copy/subroutines/lanes/website.md` — D5: `inputs.purchase_facts` in Facts; step 7 by-meaning comparison (omit → insert `value`, contradict → correct to `value`, equivalent → pass) (`fa9178983`, U2).
- `.claude/skills/write-content/scripts/check-purchase-facts.ts` — D2: shared spec-vs-record validator, exit 0/1/2 (`6f5bcb982`, U3).
- `.claude/hooks/tests/fixtures/client-voice-spine/scripts/capture-shared.ts` — D8: `REPLAY_TEST_RELS` +1 line (`6f5bcb982`, U3).
- `scripts/capture-website.ts` — `factVerdict` case-folded (`829fd521d`): sentence-start capitalization still states the fact (locked design: judged by meaning); reworded wording still reports `absent`. Refines plan D10, recorded in plan.md `## Implementation notes`.
- Fixture inputs (`6f5bcb982`, U3): `business/products/sample-products/{cooler-tote,camp-kit}.md` + `records/{missing-fact,missing-record}/` resync — `sale_quantity` → `known` single-item values; `pages/contradict-fact/pantry-pack.md` + `pages/equivalent-fact/pantry-pack.md` planted; `ecommerce/README.md` recapture commands.
- Planting fixes: `pages/contradict-fact/pantry-pack.md` comment no longer carries the wrong literal inside the body region; `pages/equivalent-fact/pantry-pack.md` rebuilt as the post-review page with only the quantity reworded (`829fd521d`, `f6e07aacd`).
- Recordings (`48c3e2646`, `e57d8e964`, `966b90996`, `d7688baa8`, `5b2797f98`; citations `66dba0cf0`): `good`, `omit-fact`, `missing-record`, `missing-fact` re-recorded; `contradict-fact`, `equivalent-fact` recorded new.

## Commands run (A, via run-check unless exempt)

| Command | Head | Result |
|---|---|---|
| `bun test capture-purchase-facts.test.ts` (pf-wave1) | `439b0360e` | exit 1, 16p/10f — recording gaps only. `check-pf-wave1-criterion-tests-1792316683843-2584982.log` |
| `checks.cheap` | `439b0360e` | exit 0. `check-cheap-1792316714221-2586416.log` |
| `bun test capture-purchase-facts.test.ts` (pf-wave2) | `b32a78423` | exit 1, 22p/4f — case-fold sensor + planted-page defects. `check-pf-wave2-criterion-tests-1792317529176-3027645.log` |
| `bun test capture-purchase-facts.test.ts` (pf-criterion-final) | `89fe4d917` | exit 0, 26/26. `check-pf-criterion-final-1792318628613-3495579.log` |
| `akrogon verify` | `66dba0cf0` | green. `check-cheap-1792318688464-3500090.log` (exempt) |
| `bun test capture-purchase-facts.test.ts` (pf-criterion-rebased) | `66dba0cf0` | exit 0, 26/26. `check-pf-criterion-rebased-1792318691715-3520126.log` |

Worker-run captures (each `akrogon run-check`, exit 0; transcripts in the worktree sessions):

| Case | Check | Wall | Notes |
|---|---|---|---|
| good | `check-capture-ecom-good-1792317088918-2617255.log` | — | superseded by r2 below |
| good (r2) | `check-capture-ecom-good-r2-1792317862348-3051910.log` | 264,858 ms | on `e81e1e47b`; verdict all-present |
| omit-fact | `check-capture-ecom-omit-1792317425865-2857818.log` | — | pantry `sale_quantity` repaired, `present` |
| contradict-fact | `check-capture-ecom-contradict-1792317108293-2617193.log` | — | superseded (planted comment carried wrong literal) |
| contradict-fact (r2) | `check-capture-ecom-contradict-r2-1792318305494-3275455.log` | — | `case of 12` → `case of 24 pouches`; no `case of 12` in body |
| equivalent-fact | `check-capture-ecom-equivalent-1792317410390-2866633.log` | — | superseded twice (planted page invited unrelated edits) |
| equivalent-fact (r3) | `check-capture-ecom-equivalent-r3-1792318588931-3407272.log` | 335,963 ms | `after` == planted, zero pantry-pack.md edits |
| missing-record | `check-capture-ecom-missing-record-1792316862882-2616880.log` | — | pantry spec `failed`, `PRODUCT_RECORD_MISSING …?` |
| missing-fact | `check-capture-ecom-missing-fact-1792317027096-2664599.log` | — | pantry spec `failed`, `PURCHASE_FACT_MISSING … sale_quantity …?` |

Two earlier worker attempts exited nonzero on `dirty-worktree` (driver refuses uncommitted output between runs); resolved by committing/stashing before the second capture — recorded in worker returns, no product effect.

## Criteria → proof

| # | Proof | Result |
|---|-------|--------|
| 1 | blueprint info-gathering tests + `good` specs carry `purchase_facts` for all three products | green |
| 2 | `missing-record`/`missing-fact` pantry spec `status: failed` naming product/fact/question; siblings `pending`; `not_applicable` reasons and quantity-of-one `known` pass | green |
| 3 | `inputs.purchase_facts` deep-equals record + `product_record_path`; validator exit 0/1/2 on committed and synthetic inputs | green |
| 4 | `good` verdict all `present`; each `known` `value` (case-folded) in `review/after` body before METADATA | green |
| 5 | `omit-fact`/`contradict-fact` `## Edits` pantry rows + record `value` in `after`; `equivalent-fact` untouched, no pantry edit row | green |
| 6 | blueprint source-first update test | green |
| 7 | every case's `meta.json` carries `source_revision` (`e81e1e47b`/`2e105b0db` for r2/r3, `439b0360e` for the rest), `recorded_at`, `capture_command` | green |
| 8 | test file runs under `hooks:selftest` inside `framework:verify`; `akrogon verify` green on `66dba0cf0` | green |

## Wall time

- `checks.cheap`: minutes (~3 min, log timestamps).
- `akrogon verify`: minutes (~7 min wall in-session).
- Live captures: prep-only runs ~2-3 min each; full-chain runs ~4.5-5.6 min case wall (`meta.json` `case_wall_ms`: good r2 264,858; equivalent r3 335,963; the rest similar scale per worker reports).

## In-branch fixes during the slow-run stage

- `829fd521d`: `factVerdict` + criterion-4 assertion case-folded (recorded output showed verbatim values capitalized at sentence starts; meaning-first is the locked design); contradict-fact planted comment de-literalized; equivalent-fact planted page stripped of unsourced claims.
- `f6e07aacd`: equivalent-fact planting rebuilt as the canonical post-review page with only the quantity reworded — isolates criterion 5's pass case from unrelated review lenses.
- Reused stages: none (each capture is a fresh end-to-end run); the superseded recordings fed the planted-page fixes only.

## Known limitations

- `verdict.md` is case-folded verbatim containment: `equivalent-fact`'s reworded fact still reports `absent` — the honest gap plan D10 names; the lane check is the criterion-5 sensor.
- `ecommerce/broken/` fixture records still carry `not_applicable` `sale_quantity`; the pre-launch gate fails on `catalog-overview.md` before records are read (U3).
- `contradict-fact`'s `case of 12` survives only inside the `## Handoff Notes` METADATA block review must keep byte-identical (sa-9 F2).
- `omit-fact`'s `source_revision` cites an amended-away intermediate commit (worker amend artifact); the bytes are the run's, recorded here.

## Unverified criteria

None — all eight done-criteria have green proof on the rebased head.

## check.repair round 1 (review-B F1 + F2)

Reviewed head `6483f3dfb` on base `8f3ea42a1`. Review-A verdict nits; review-B verdict fix, both Fixes `Handed to A`. Repair head `d99eb0b47`.

- **F2 (writer contract):** `229c618da` restored plan D4's own-words rule in `subroutines/units/product-page.md` and corrected the criterion-4 proof in `capture-purchase-facts.test.ts` — a `known` fact is stated when the written page carries the `value` (folded, whitespace-normalized) or the review lane confirmed coverage by inserting no record value the page lacked; the verdict row must exist, `absent` kept honest for reworded coverage (D10). plan.md records the dated reversal.
- **F1 (missing replay case):** `b30fbb0c0` adds the ecommerce product-lane replay to `client-voice-spine.test.ts` on the runner and helpers B named — `sessionAt`/`childEntries`/`tierOf`/`tierCheck`, `recordLane`/`compareLane`, `createTempProjectRoot`, `runScript`, the read-hook harness, `ecommerceCaseDir`/`ecommerceRoot`. All six committed cases replay meta tiers and scripts.json; the recorded prep outputs drive real `batch-lane create` equal to the recorded handoff items (prep-only cases emit their manifest units); the emitted items feed `check-batch-reads` and the read hook (declared `source_paths` open, the undeclared product record refuses); `batch-lane sync` reproduces the recorded outcome-store statuses (planted pages report pending); the real `check-review-edit check` reproduces `check.json` and `compareLane` finds no invariant change; `verdict.md` pins the recorded head revision.
- **F1 red proof:** `check ecom-replay-red2: 1 .../check-ecom-replay-red2-1792319392180-3867125.log` — deliberately corrupted `_batch-assignments.yaml` (`camp-kit` → `camp-ktt`); the real create exited 1 `unmatched unit_ids`. Restored byte-identical; `check ecom-replay-create-green: 0`.
- **F2 re-records:** workers sa-10/u7 (`21021f87a`: good + omit-fact) and sa-11/u8 (`277ff88c8`: contradict-fact + equivalent-fact), each at `b30fbb0c0`, committed on owned dirs only; `Test-Change` citations in `d99eb0b47`. Worker notes: a shared `git stash` race between the two live worktrees left u8's contradict-fact output uncommitted inside u7 — A verified the stash was a strict subset of the committed recording and the foreign output identical to u8's commit before discarding both; both worktrees removed clean.
- **Proof after repair:** `check pf-criterion-f2-good: 0`, `check pf-criterion-f2-all: 0` (26 criterion + 15 capture-ecommerce tests on the re-recorded cases), `check spine-f2: 0` (175 tests incl. the 34 new ecommerce replays), `check ecom-replay-green2: 0`. `akrogon verify` follows on `d99eb0b47`.
- Nits touched incidentally: A's N2 (`omit-fact` `source_revision` stale commit) is gone — the re-record pins `b30fbb0c0`; A's N3 (`omit-fact` verdict predating case-fold) regenerated under the folded verdict; A's N1 (plan note says case-sensitive) is superseded by the dated check.repair plan note.

## check.repair round 2 (review-B F2 criterion-4 condition)

Reviewed head `d99eb0b47`. B's counterexample (`check-recheck-empty-copy-proof-1792320308196-152956.log`): every `good` before/after product page stripped to a heading + Add to Cart still passed the no-insertion condition — the formula accepted writer omission plus review omission.

- **Repair:** `3bc0f0153` replaces `before.includes(value) || !after.includes(value)` with affirmative evidence: every content token of the `known` `value` appears word-exact (case-folded) in the written page before `<!-- METADATA -->`. Verbatim values pass, equivalent wording keeping the tokens passes, omission fails regardless of the review. One added case applies the same check to the `equivalent-fact` planted page the live review judged equivalent ("24 pouches per case"). plan.md and the file header record the corrected rule.
- **Red proof:** `check empty-copy-red: 1 .../check-empty-copy-red-1792320495272-194103.log` — B's exact counterexample run in-tree: all five `known`-fact assertions fail on the stripped pages; the equivalent-wording case stays green. Pages restored byte-identical (`git checkout`).
- **Proof after repair:** `check pf-criterion-f2b: 0` — 42 tests (26 criterion + the new equivalent-wording case + 15 capture-ecommerce) green on `3bc0f0153`; the spine file is unchanged since `check spine-f2: 0`. `akrogon verify` green on `3bc0f0153`.

## check.repair round 3 (merge-attempt red, holder-caused M1)

Rejected run: merge attempt `685687f2-c9b4-4128-8e16-dae0a09eeeb5` (memberless), applied top `e7561eec626fb585b5341d0e2b656dbc1f0aeb75` built on `d29a596f02b5491dbddb44f5c8ad2da3cdf93b15`. The branch's post-rejection head after merge-issue restored it is `e7561eec6` (same tree, new SHAs from the stack rebase onto `d29a596f0`).

Reproducing command (the rejected configured command):
```sh
akrogon run-check --name 'verify' -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c '\''bun install --frozen-lockfile --backend=copyfile'\'' && akrogon guard own-modules && sh -c '\''bun run framework:verify'\'''
```
Red output: `verify verify: 1 .../check-verify-1792343956781-263194.log` — `input-manifest-vocabulary > live runner scripts carry no unlisted undeclared input reads` flagged `.claude/skills/write-content/scripts/check-purchase-facts.ts:purchase_facts`.

- **Cause:** the vocabulary scan's `<receiver>.inputs.<key>` pattern treated `spec.inputs` in the validator — parsed unit-spec data — as a handoff input read.
- **Repair:** `4be599a81` (this leaf's diff, atop `e7561eec6`). The scan captures the receiver chain and skips `spec` receivers; member/bracket/`Field` extraction, `?`-chain behavior and all 80 `KNOWN_RUNNER_KEY_DEFECTS` entries are preserved. The unit test gains the `spec.inputs` exclusion case; no public handoff key was added and the validator was not rewritten to evade the pattern (B's stated boundary).
- **Proof:** focused `check vocab-scan-fixed4: 0` — all 287 schema tests pass, no stale or unlisted entries.
- **Rejected-command rerun (M1 evidence):** ordinary `akrogon verify` runs `checks.cheap`; the rejected command is `merge_checks.verify`. The exact configured command above was rerun on the repaired committed head: `check verify: 0 .../check-verify-1792345234617-558856.log` — `framework:verify:fast` exit 0 (88.5s), `framework:verify:core` exit 0 (747.9s), no nonzero stage. Rejected run: base `d29a596f02b5491dbddb44f5c8ad2da3cdf93b15`, head `e7561eec626fb585b5341d0e2b656dbc1f0aeb75`, `verify verify: 1 .../check-verify-1792343956781-263194.log`. Rerun: same base, head `4be599a81b6dc1250eeb361d3f13e553ce6b250a`, exit 0. An earlier `akrogon verify` on `4be599a81` also ran `checks.cheap` green (`check-cheap-1792344275246-426160.log`); it does not cover the full `framework:verify` suite, so it is evidence of the leaf checks only, not the rejected command. M2 was member-caused and out of scope.
