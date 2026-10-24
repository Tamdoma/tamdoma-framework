# Plan: homepage-chain-recording

Debate off (`debate: "no"`); synthesis is direct from brief and locked design.

## Decisions

- D1. One new capture command `.claude/workflow/scripts/record-homepage-chain.ts`, written in the `record-satellite-write-stage.ts` style: worktree-side driver, `createReplayConsumer` inside a `mkdtempSync` run root `homepage-variety-run-<random>`, `launchSkillSessionAsync` for every model launch, `checkChildTier` on every dispatch, cleanup-and-verify on success and failure.
- D2. The run seeds the consumer by copying a committed 2-site tree (`seed/`): the fixture-network site-1/site-2 artifacts (generated dirs `01-persona` `02-schema` `03-ia` `05-design-system` `06-images` plus recorded `04-content`, plus trimmed `00-network` artifacts) under a 2-site config with **site-2 first in `sites[]`** and a 2-site ledger/config. Probe result 2026-10-23: running init/plan over a trimmed 4-site config diverges (`ANCHOR_MIX_UNPLACEABLE`, different sitemap draws), so real producers cannot regenerate site artifacts for a 2-site run; a committed full seed is the only consistent seed. Seeded `photos.json` files carry `entries: []` (photo-gate `--reply skip` outcome), so the designs bind no photos. The seed enters at `network-homepage-design` through `enter-blueprint --at` (declared `entry_phase`) — no init/plan/content phases run in the consumer.
- D3. Why site-2-first is required, not cosmetic: `mergeVarietyFindings` (`verify-rendered-review.ts`) picks the earliest site in `findings.sites` order that still holds the repair allowance, and `findings.sites` is the model's echo of `variety-spec.json` site order, which is config order. Only config ordering makes "site-2's repair request" the deterministic verify outcome. If a recording lands where the request targets site-1 instead, the run stops and reports (no retry), per the grant's one-run bound.
- D4. Launch waves (rounds = launch waves; a round with several sessions runs them side by side, rounds run in order):
  - W1: network-plan handoff on a `design-satellite-homepage` slot (prep run 1 emits it when directions are absent). Display copy follows prep run 2's emission (sites lack `home-display.json`), so the two display-copy sessions run side by side before the site-design wave. This matches the brief's step 1/2 order within prep's staged emission; noted as a design-vs-brief reorder, prep's emission order governs.
  - W2: display-copy handoffs on `write-satellite-content` (its pin, direct skill launch like `runDesignPhase`'s `jobFor(PREP_SKILL, ...)`).
  - W3: site-1 design handoff on a `design-satellite-homepage` slot. The site-2 handoff prep emits is NOT dispatched: instead the command plants the look-alike (D6) and closes the phase on the manifest.
  - Build: `run-sites.ts --network <id> --upgrade 00-network/renderer-upgrade.json` inside the consumer (two passes: `--dev-source` dists for audit evidence sampling, then the audited build, same shape as live replay).
  - W4: `prepare-rendered-review.ts` (real browser capture of both homepages) then the review batch on `test-rendered-satellite-batch` slots (site reviews + `homepage-variety` unit in one batch), then real `verifyRenderedReview` issuing the site-2 `design-review-request.json`.
  - W5: re-enter `network-homepage-design`; prep sees the unconsumed request and emits the site-2 repair handoff; one design session repairs site-2.
  - Rebuild + recapture: second `run-sites.ts` pass for both sites, second `prepare-rendered-review.ts` (peer capture reuse rule keeps manifests valid only while build hashes match — rebuild forces recapture of both).
  - W6: second review batch (reviews re-judged + variety findings), then real `verifyRenderedReview` accepting both sites (`acceptance` written into both manifests).
  - Before each wave: sum `total_cost_usd` across every `result-<session>.json` in the consumer's `.temp/hook-capture`; stop when the sum passes USD 15. The spend ledger (`<runRoot>/spend.json`) is cross-checked each round: the run stops if the recorded ledger total is below the recomputed result-file sum (criterion 2's tamper line). `spend.json` holds `{rounds:[{wave, total_cost_usd, added}], cumulative}`.
- D5. Sessions carry the shared consumer root as working root, with a per-session log file `outputs.log_path`; the "own working root" reading is satisfied because each session's files/dispatches are isolated by session, and the run root itself is the throwaway working root the grant's cleanup marker names. Flagged for review: if B/A read criterion 1's "each session with its own working root" as requiring a distinct cwd per session, the run architecture does not change (all sessions of a round already run side by side in the one seeded network).
- D6. Planted look-alike rule (shared library `lib/homepage-lookalike.ts`, used by the command and the spine): copy the source design's `home.html`, `home.css`, and `fonts/` bytes verbatim; rewrite the manifest with a committed `planted/palette.json` (distinct values, same keys as the source manifest's palette) and `revision/ repairs_used/ acceptance` reset for a fresh placement; binding `{{id}}` names are design-authored so site-2's design spec must bind the same copy-group ids — the precondition is that both sites' home bodies carry the same section ids, checked before planting; a failure stops and reports (the grant forbids gate bypass). Font file sha256 entries are copied so `verifyDesignFonts` holds.
- D7. Manifest bookkeeping for the planted unit: `advance-phase --manifest` closes on `unit-outcomes` `unfinishedUnits`; the planted unit needs a recorded `complete` outcome. The driver records it through the same `evaluateAttempt(handoffPath, logPath)` entry the dispatch-completed wave uses, with the handoff's own `outputs.log_path` written by the driver (log-facts `result: done` for the unit, `kind` evidence = planted artifact). If `evaluateAttempt` refuses the planted unit, fallback is `advanceOrdinary` (in-process `advancePhase`) — both paths keep the manifest and emitted handoff as the evidence.
- D8. Recordings land under `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/`:
  - `seed/` — committed 2-site input tree (D2).
  - `planted/` — committed palette override + the instantiation rule's spec note.
  - `recordings/s1-display-copy/` — both sites' `home-display.json`, session records, transcripts, dispatches, `meta.json`.
  - `recordings/s2-network-design-plan/` — `homepage-directions.json`, session record, `meta.json`.
  - `recordings/s3-site-1-design/`, `recordings/s3-site-2-planted/`, `recordings/r4-site-2-repair/` — design dirs, manifests, request JSONs, session records, `meta.json`.
  - `recordings/s5-review-negative/` and `recordings/s5-review-accept/` — `variety-findings.json`, both `site-review.json`s, `repairs.json` envelopes, `design-review-request.json` (negative pass), `meta.json`.
  - Every `meta.json` carries `source_revision`, `recorded_at_utc`, `capture_command`, `grant`, `total_cost_usd`, `session_ids`, `claude_version` — mirroring `record-satellite-write-stage.ts` meta shape.
- D9. Spine: five new rows in `run-fixture-network.ts` `buildSteps()`, placed after `network-rendered-review` and before `network-preapproval-status`, operating on a second seeded network `homepage-chain-2026-q4` under the same `ctx.runRoot`:
  - `chain-per-site-display-copy` (model/recorded): copy recorded sidecars; consumer = real `check-home-display.ts` exit 0 per site.
  - `chain-network-design-plan` (model/recorded): copy recorded `homepage-directions.json`; consumer = real `check-homepage-directions.ts` exit 0.
  - `chain-per-site-homepage-design` (model/recorded): copy recorded site-1 design, instantiate the planted look-alike for site-2 via the shared rule (assert byte-equality with the recorded planted result); consumer = real `resolveHomepageDesign` + `verifyDesignFonts` over both sites.
  - `chain-per-site-homepage-render` (script/real): real render + build record + per-site audit + `captureSite` (stub mode `SATELLITE_REVIEW_CAPTURE_STUB=1`, same mechanism the fixture review uses) for both sites.
  - `chain-network-variety-review` (model/recorded): `prepareRenderedReview` emits the real variety-spec; replay negative reviews+findings (capture-manifest hashes recomputed to the fresh manifests), run real `verifyRenderedReview`, assert site-2 `design-review-request.json` naming the planted pair; replay repaired design + reviews + findings, rebuild, recapture, re-verify, assert both manifests carry `acceptance`.
  - `compareRuns` relSet is scoped to `seo/satellite-network/<NETWORK_ID>` (current regex admits any network dir; chain artifacts must not enter the D13 byte-compare).
- D10. `SATELLITE_REVIEW_CAPTURE_STUB=1` in the spine keeps captures inside the network trap (no browser, no network); `prepareRenderedReview`/`captureSite` still write real manifests bound to fresh build records. The run itself (D4) uses the real browser path — `blepsis`, `playwright`, Chromium verified on host.
- D11. Tamper-red criterion ("removing the planted pair turns the spine red") is proven by a `phases/` negative test that replays the S5 verify leg on a fresh seeded chain network with the planted pair deleted from the recorded findings; the step fails because no `design-review-request.json` is emitted. The positive assertion lives inside the S5 executor (fails when the request is absent), so the negative test only needs the verify leg, not a second full spine pass.
- D12. `Open for the plan:` none found in design.md. The remaining implementation choices resolved here: command name (D1), seed derivation (D2), recording layout (D8), spine placement (D9), stub captures (D10).
- D13. Repair scope restated: a bug found during the paid run is fixed in-branch only when no locked decision, feature, or acceptance rule changes; each such fix gets a fail-first test in the owning code's tests. A model-facing-input change invalidates the recordings it feeds and the leaf stops — no re-run under this grant.
- D14. Report (criterion 5) reads spend/elapsed from `spend.json` plus `meta.json` times, and states unproven: review judgment at 10 sites, any look-alike other than the planted one.

## Read-first

- `.claude/workflow/scripts/record-satellite-write-stage.ts` — recorder pattern (consumer, scratch root, cleanup+verify, meta.json shape).
- `.claude/workflow/scripts/run-satellite-live-replay.ts` — exported helpers: `consumerPaths`, `bootstrapWorkspaceState`, `enterBlueprint`, `advanceOrdinary`, `advanceChecked`, `runBun`, `skillPrompt`, `runBatchChunk`, `runGatePhase`, `writeAuditEvidence`, `applyConsumerEnv`, `readPinnedTier`, `repoRel`.
- `.claude/workflow/scripts/lib/session-trace.ts` — `launchSkillSessionAsync`, `checkChildTier`, result-file path (`result-<session>.json` under `<consumer>/.temp/hook-capture`).
- `.claude/workflow/scripts/lib/satellite-replay-consumer.ts` — `createReplayConsumer` (dirty-tree refusal, trust write), `seedFixtureNetwork`, `scriptEnv`, `readTrapHits`.
- `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` — staged emission order (plan → display-copy → site handoffs), `design-review-request.json` consume rule, `DESIGN_REPAIR_ALLOWANCE`, manifest/renderer-upgrade writes.
- `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` + `verify-rendered-review.ts` — variety-spec emission, `mergeVarietyFindings` pick order, `verifyRenderedReview` acceptance write.
- `.claude/skills/_shared/libraries/satellite-review-records.ts` — `VarietyFindings` schema, `varietyCoverageComplete`, `writeVarietyFindings`.
- `.claude/skills/_shared/libraries/homepage-design.ts` + `.claude/skills/dev-render-satellite/scripts/homepage-design-render.ts` — manifest schema, `BINDING_RULE`, `resolveHomepageDesign`, `verifyDesignFonts`, `DESIGN_MIN_RENDERER`.
- `.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` — `buildSteps()` contract, `executeSteps`, `seedRun`, `compareRuns`.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/README.md` — D17 swap rule for the spine table.
- `.claude/skills/_shared/scripts/unit-outcomes.ts` — `evaluateAttempt`, `unfinishedUnits`, `revisionsMatch`.
- `issues/chart/satellite-homepage-design/forks/{design-step,variety-gate,cost-budget,split}.md` — the four locked fork records.

## Needed interfaces

- `lib/homepage-lookalike.ts` (new): `instantiatePlantedLookalike({srcDesignDir, dstDesignDir, manifestOverride, paletteOverride}) → { written: string[] }`.
- `record-homepage-chain.ts` exports for tests: `spendGate(captureDir, spendLedgerPath) → {ok, actual, recorded}` and `assertGrant(argv)`.
- `evaluateAttempt(handoffPath, logPath)` from `unit-outcomes.ts` for the planted unit's outcome record (D7).
- Slot pins: `design-satellite-homepage` and `test-rendered-satellite-batch` are `claude-opus-5-5/medium` (opus group via `slotGroupMembers`); `write-satellite-content` is `claude-sonnet-5-5/high` (direct skill launch, own pin).
- `grant literal`: `--grant "G1: the one two-site paid run plus the charting launch proof (2026-10-23)"`.

## File/criterion checklist (waves)

Wave 1:
- U1 `lib/homepage-lookalike.ts` + unit test + `planted/` spec — owns `lib/homepage-lookalike.ts`, `test/lib-homepage-lookalike.test.ts` (new, under the command's test area), `fixture-network/homepage-chain/planted/`.
- U2 `fixture-network/homepage-chain/seed/` — committed 2-site tree (control config site-2-first, `00-network` artifacts minus handoff outputs, site trees). Derivation: one 4-site fixture child run's generated dirs for site-1/site-2, then a committed static copy.

Wave 2:
- U3 `record-homepage-chain.ts` — owns the command; consumes U1's API and U2's seed.

Wave 3:
- U4 the paid run — executes the command once; outputs `recordings/*`, `spend.json`, `meta.json`. One-run grant bound; no partial reruns.

Wave 4:
- U5 spine — `run-fixture-network.ts` step rows + executors + `compareRuns` scoping, `phases/` negative test for the deleted-pair red, `test/fixture-network/README.md` step table rows. Depends on U1 (planted rule) + U4 (recordings).

Wave 5:
- U6 report + final proof — `implementation/report.md` spend/elapsed/unproven; rerun `bun run test:satellite-fixture-network` at final commit over the valid recordings.

Doc lines: `test/fixture-network/README.md` (5 step rows + seed/homepage-chain section). No other human/agent doc affected (skill docs unchanged; command self-documents via header + usage).

## Done-criterion verification

Criterion 1 (command mechanics): observation = the paid run's log + recordings; command `bun run record-homepage-chain --grant "<G1 literal>"` (hours, single paid run). Rerun trigger: any change to the command, the seeded inputs, or model-facing inputs of the recorded stages — needs a new operator grant before replaying.

Criterion 2 (deliberate breaks): fail-first tests committed pre-product:
- `test/record-homepage-chain.test.ts` — (a) no/wrong grant arg exits 2 before any `createReplayConsumer` call (spawn check: no consumer dir, no launches); (b) dirty worktree refuses (temp git repo with uncommitted file, preflight exit before launch); (c) `spendGate` fails when ledger < result-file sum and passes at equality, over a fabricated `.temp/hook-capture` dir. Sizes: seconds. Rerun trigger: any edit to preflight or spend code.
Criterion 3 (the one paid run): observation = committed recordings + `spend.json` showing W1–W6 completion, the site-2 `design-review-request.json` from the negative pass, both manifests' `acceptance` from the accept pass, `total_cost_usd` per meta. Command: the criterion-1 run; evidence command `test -f fixture-network/homepage-chain/recordings/s5-review-accept/meta.json && jq .total_cost_usd` (seconds). Rerun trigger: none without a new grant.
Criterion 4 (spine): observation = `bun run test:satellite-fixture-network` report rows for the five chain steps plus the phases negative test; command `bun .claude/workspaces/seo/satellite-network/test/run-fixture-network.ts` (minutes, inside `framework:verify`). Rerun trigger: any change to the recordings, the step executors, or consumer code paths the steps call.
Criterion 5 (report): observation = `implementation/report.md` present with spend/elapsed and the two unproven lines; command `grep -n 'total_cost_usd\|unproven' implementation/report.md` (seconds). Rerun trigger: none.

The spine run is the slow-run leaf's restart boundary: `run-fixture-network.ts` reruns whole; the paid run is not restartable (one-run bound).

## Plan-time test commits (fail-first, before product code)

Committed as `77c567b4f` on the leaf branch. Each was run red through `akrogon run-check`:

1. `.claude/workflow/scripts/test/record-homepage-chain.test.ts` — proves criterion 2's breaks. Red output: `Cannot find module '../record-homepage-chain'` (`check criterion-2-breaks: 1 implementation/check-criterion-2-breaks-1792782227520-3464394.log`).
2. `.claude/workflow/scripts/test/lib-homepage-lookalike.test.ts` — proves the planted-input rule used by criterion 3's planting and criterion 4's S3 replay. Red output: `Cannot find module '../lib/homepage-lookalike'` (`check planted-lookalike: 1 implementation/check-planted-lookalike-1792782227521-3464397.log`).
3. `.claude/workspaces/seo/satellite-network/test/homepage-chain-spine.test.ts` — proves criterion 4's stage registration. Red output: `toContain` fails, current step list printed with no `chain-*` rows (`check spine-steps: 1 implementation/check-spine-steps-1792782227524-3464399.log`).

Criterion 1's proof is the paid run itself (no unit test substitutes); criterion 5's proof is the report file's existence with the named fields.

## Human blockers

None. `akrogon status` shows no `Missing:` env lines; the grant (G1) is the readiness literal this command asserts; `blepsis`, `claude`, `playwright`/Chromium are installed on this host. The paid run happens at implementation under the recorded grant; a second run needs new operator approval.

## Risks for implement

- R1: `evaluateAttempt` on a driver-written log for the planted unit may classify differently than a dispatched unit (D7 fallback noted).
- R2: The model may emit display/design/variety outputs that fail a check (`check-home-display`, binding resolution, findings coverage); the run stops and reports per grant — the command must never retry or patch.
- R3: Variety findings `sites` order may diverge from spec order; verify then picks site-1 — run stops and reports (D3).
- R4: `run-sites.ts` inside the consumer needs `--upgrade` for `DESIGN_MIN_RENDERER` and real audit evidence (`--audit-evidence-dir` from `writeAuditEvidence`, which shells `blepsis`); host tools verified present.
- R5: Committing transcripts is the precedent (`record-satellite-write-stage` recordings carry `transcript.jsonl`); the design table's recording inventory matches that precedent. If size is a review finding, transcripts can be summarized without changing criteria.
