# satellite-writer-contract — implement A report

## Grant count line

- Grant `fixture-weave re-record under the 2026-11-11 operator grant` (readiness.yaml); bound: one recorder invocation, unit `site-2/water-heater-installers`, ≤ 4 sessions, ~USD 2.30 typical / ~USD 4 ceiling.
- Invocation 1 of 1: `akrogon run-check --name c9-paid-recorder-run -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "<literal>" --units site-2/water-heater-installers --max-sessions 4` at commit `5c1fa2563d`. Result: **exit 1 before any session launch** — `CLAIM_BINDING_WRONG_PROVIDER: 356` inside `synthesizeEvidence` (record-fixture-weave.ts:836) during keep-set evidence synthesis, which precedes the batch-launch block (~L871). The run log shows no session lines; zero model sessions, USD 0 spend. Log: `implementation/check-c9-paid-recorder-run-1794407246801-3108592.log`.
- Per the binding rule, no second attempt was made.

## Operator blocker — the paid run cannot reach a session

The granted invocation fails deterministically in the recorder's keep-set evidence synthesis before any paid session launches. Root cause (verified free, against the base's own inputs):

1. `record-fixture-weave.ts` stages a scratch consumer, runs the real `execProviderBuild` over `fixture-network/00-network/provider-observations.json`, then synthesizes evidence for every keep-set page of site-2 and asserts each recorded body with `assertClaimBindings`.
2. Commit `8045efe1d6` (`providers-maps-read`, on the base before this leaf) added `google_business_profile` to every provider observation. The rebuilt dossier therefore resolves `google_review_count` bindings to GBP-profile credit: `sentenceCredit` accepts only a `google.com/maps` profile link.
3. The recorded keep-set bodies (e.g. `desert-line-plumbing.md`, `acoustic-vs-infrared-leak-detection.md`) credit `maps.example` hosts and carry no GBP link, so `covered()` fails → `CLAIM_BINDING_WRONG_PROVIDER: 356`.
4. The fault is independent of this leaf's diff — `covered()`/`sentenceCredit` are untouched; base code fails identically.
5. Both owning surfaces are excluded from this leaf (design exclusions: `record-fixture-weave.ts` and the fixture control inputs), so A cannot fix it in-leaf.

Operator action: fix the dossier/recordings drift (e.g. revert GBP from `provider-observations.json`, or re-record the keep-set bodies, whichever owners rule) and grant a fresh recorder run, or route the defect to its owning leaf. The leaf's free work (criteria 1–8, 10 pending rerun) is complete and green; criteria 9 and the site-2 re-render depend on the operator's answer.

## Checks kept

- `check-c9-paid-recorder-run-*.log` — the failed granted invocation.
- `check-u2-test-suite-green-*.log`, `check-u2-rerun-1-*.log`, `check-u2-rerun-2-*.log` — write-satellite-content suite: 14→1→0 fails; final run 810 pass / 0 fail.
- `check-u2-render-green-*.log` — dev-render-satellite render-page.test.ts green.
- `check-post-rebase-red-check-*.log`, `check-scan-shared-red-*.log` — post-rebase red confirmations of the planned test pins.
- `check-c1-methodology-red`, `check-c23-contracts-red`, `check-c4-slug-red`, `check-c6-verify-red`, `check-c2-e2e-red`, `check-c7-context-red` (plan.synthesis reds, kept from the planning pass).

## Resumed pass (2026-11-11, second sit)

Base moved to `5450d748cf`; upstream `df3d5a85a9` fixed the recorder defect (duplicate pre-launch claim-binding assert removed) and GBP credit handling landed, so the operator-blocker no longer exists. Rebases: onto `df3d5a85a9` (one import conflict, kept `findBodyHeadings` + `checkProviderRanking`; `93475295dd` product, `r3-suite-newbase` 814/0), then onto `5450d748cf` clean (`d5c346d75c` head).

### Paid run (counted invocation 1 of 1)

`akrogon run-check --name c9-paid-rerun -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "<literal>" --units site-2/water-heater-installers --max-sessions 4` — **2 sessions, USD 0.79**, inside bounds. 13 baseline `claim_binding_wrong_provider` findings on unnamed units (recorded baseline, accepted by the recorder post-fix). Committed `8c33432bd1` (replayed `309d70956d`).

### Criterion 9 — re-render + expectations

Staged `/tmp/site2-rerender` consumer tree reproduces every recorded `build-record.json` input hash byte-for-byte except `content`/`weave_manifest` (the leaf's recorded bytes) — keyed the staged chrome, copied committed `variant-assignment`/`favicon-assignment`, ran `coverSiteLinkGraph` (the recording's method; the appended home body is what `content` hashes over). `runFrozenBundle 1.11.3` then reproduced the committed dist exactly except `water-heater-installers/index.html` — copied back, `build-record.json` rewritten (frozen `built_at`, fresh `dist_tree_hash`/`input_hashes`). `test:renderer-expectations` needed site-2 re-records for 33 older versions + 1.11.3 via `record-expectations.ts --record`. Committed `174cfae41` (replayed `d5c346d75c`).

### Final checks (head `d5c346d75c`)

- `u4-consumer-rerun` `test:satellite-fixture-network` 0 fail
- `u4-expectations-3` `test:renderer-expectations` 0 fail
- `u4-render-satellite` `test:render-satellite` 273 pass / 0 fail
- `u4-satellite-content` `test:satellite-content` 843 pass / 0 fail
- `u4-recorder-tests-4` fixture-weave-recorder tests 29 pass / 0 fail
- `u4-recording-replay` `test:recording-replay` 16 pass / 0 fail
- `akrogon verify --sha HEAD` → **verify leaf d5c346d75c: green**

All criteria proven; no unverified items.

## Criterion 9 — recorded rule exercise (check.repair B, 2026-11-11)

Inspection of the committed `sites/site-2/04-content/pages/water-heater-installers.md`, its evidence and `recording-meta.json` at reviewed head `017246b851` establishes the scope of the completed recording from source revision `93475295dd0fb68f52fe430c18d72dc2b03b3fe8`:

- Exercised: the planned client link is in numbered rank item 1. The body credits rating and review-count figures for five providers with their Google profile links, and all ten bindings are `google_rating` or `google_review_count` sourced to www.google.com. A reader-facing method section explains the ranking. Real assembly, finalization and verification accepted the page in the recorded run.
- Not exercised by that body: an approved non-client profile/dilutor link inside a rank item, a plain-text web address, a figure in a heading, or a numeric fact credited to a third-party source host. The outbound dilutors are links with worded anchors, not source-host credit. Those acceptance branches rely on the free script/render proofs, not this model recording.
- The assembled evidence carries the brief's slug, but the saved final evidence does not establish whether the model's original draft omitted it. The slug-less/wrong-slug draft acceptance is proven by the assembly/finalizer tests.

## Criterion 10 — proof-command correction (check.fix A, 2026-11-11)

B found the planned D10 refresh proof (`staged run-sites.ts --sites site-2 --frozen-time … --audit-evidence-dir …`) missing from the artifact. A ran it against staged `/tmp/site2-d10` three times:

- `check-d10-refresh-route-1794410707281-3918214.log` — `HALT SITE_PACKAGE_MISSING`: resolved renderer 1.16.0 (not the recorded 1.11.3) requires `05-design-system/site-design`, which the staged copy lacked.
- `check-d10-refresh-route-2-1794410716835-3932983.log` — `HALT SITE_PACKAGE_MISSING` again after `07-build/build-record.json` was supplied; it pins resolution but the package file itself stays staged absent.
- `check-d10-refresh-route-3-1794410748330-3977220.log` — `HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit: exiftool` — `exiftool` is not installed on this host, so the proof command is red for an environmental cause outside the leaf.

Under the plan-issue proof-command correction rule, the substitute proof is the `runFrozenBundle` staged re-render route (the repo's own frozen-bundle runner over the real producers), corrected and re-proven at head `ddade78908` / base `1a3c6108f2` after review's second F5 pass.

- Old command: `bun .claude/skills/dev-render-satellite/scripts/run-sites.ts --network fixture-network-2026-q1 --sites site-2 --frozen-time 2026-05-10T12:00:00.000Z --audit-evidence-dir <staged>` (D10 staged tree).
- New command: `bun <preserved script>` — the runnable source is kept at `implementation/proofs/rerender-site2-f5.ts`. It rebuilds the staged consumer tree with `buildFixtureSites` (the real producers that regenerate link-plan/dilutors/chrome deterministically and copy the committed `04-content`), copies committed `variant-assignment.json`/`favicon-assignment.json`, re-applies `coverSiteLinkGraph`, runs `runFrozenBundle("1.11.3", versionDirFor("1.11.3","site-2"), "site-2", siteRoot, "https://tucsonplumbingscout.example", sitemap.seed)`, then runs `runFrozenBundle` twice — once on a deliberately broken staged page, asserting its content hash and rendered dist are both rejected by `diff -r`/hash comparison, and once restored, asserting the staged dist is byte-identical to committed `07-build/dist` and every `currentBuildInputHashes` key matches the committed `build-record.json`. The script fails (nonzero) unless both hold.
- Reason: the D10 command halts twice for environment causes outside the leaf — `SITE_PACKAGE_MISSING` (the resolved renderer needs the design package absent from staging) and `audit: exiftool` (host lacks exiftool). The substitute observes the same result the D10 route exists to prove: refreshed 04-content inputs render under recorded renderer 1.11.3 and the emitted `dist/` + `build-record.json` input hashes match the committed bytes. No live/paid action is widened — it is free local rendering.
- Equivalence guard with kept output — `check cf5-f5-proof: 0` (`implementation/check-cf5-f5-proof-1794415658351-2753390.log`), run at base `1a3c6108f2`, head `ddade78908`. The preserved script (`implementation/proofs/rerender-site2-f5.ts`) runs both cases through the same real `runFrozenBundle` render and the same `currentBuildInputHashes`/`diff -r` comparisons, and exits non-zero unless the break is rejected and the restore accepted (earlier version `cf4-f5-proof` only printed diagnostics without rejecting; replaced by this record).
  - Deliberate-break rejection, real comparisons: a marker sentence appended to staged `home.md` rendered through `runFrozenBundle` produced `content` hash `434b28c2f534…` (vs committed `514975770…`) and a nonzero `diff -r` on the real rendered dist — both rejections asserted; either would abort the script.
  - Restored pass on the current recording: staged dist byte-identical to committed dist (asserted, diff status 0) and all 13 input-hash keys MATCH asserted — `content` and `weave_manifest` included, because the staged tree carries the grant-3 recording's own pages and restamped manifest plus the embed-fixed reconcile. (Earlier in the leaf the same route showed `water-heater-installers/index.html` as the sole diff — the non-recorded-input divergence the byte diff caught before copy-back.)

`07-build/RERECORD.md` records the environment halt and the substitute route.

This closes review B F6 / review A F3's missing exercised-rules statement for the completed recording. The subsequent F1/F4 instruction repairs change model-facing inputs, so the earlier recording is not claimed as fresh proof of the repaired guidance. Criterion 9 needs a fresh recording after the remaining instruction repairs, subject to the grant's explicit approval requirement for another invocation. Current unresolved findings and the operator action are recorded in `review-B.md`; the earlier “All criteria proven” statement applies only to the implementation's claim before review.

## check.fix A — OA1 granted recorder run (2026-11-11, counted invocation 2 of 2)

Rebase before the run: prior base `5450d748cf` → new base `1a3c6108f2`, prior head `9dab8385f2` → replayed head `651c807a6f`; two conflicts in `repair-paragraphs.md`/`repair-review.md` resolved keeping upstream's new `meta_description_repeat` line and the leaf's retired-`methodology_note_missing` line. Suite on the new base: `cf2-suite-newbase` `test:satellite-content` 876 pass / 0 fail.

Granted run (grant 2 in readiness.yaml, authorized by the operator watch session): `akrogon run-check --name c9-repair-record -- bun .claude/workflow/scripts/record-fixture-weave.ts --grant "fixture-weave re-record under the 2026-11-11 operator grant" --units site-2/water-heater-installers --max-sessions 4`, at head `651c807a6f`.

- Outcome — failed at the copy gate (check log `implementation/check-c9-repair-record-1794413223098-2698330.log`): `VERIFY_COPY_BOUND: round bound 2 reached` inside `content-verify-gate-4`. Residual f0: the session's new site-2/water-heater-installers body ("The one other detail the five have in common comes from maps.example, where every provider is listed under plumbing first and posts regular hours on weekdays.") keeps the same claim in the same shape as site-1/home ("Business listings for the Tucson providers compared on this site each name plumbing as a primary service category and show consistent weekday operating hours."); the first repair removed the verbatim nine-word run but kept the shape, so the second judged round hit the bound. The claim is unbound in `claim_bindings`/`topic_bindings` and is no supplied fact or quotation, so no exemption applies.
- Sessions and cost: the run consumed the create session, one repair session and the copy judgments before the bound stopped it (verify reached gate-4); the recorder wrote no `recording-meta.json` on failure, so no recorded USD total exists. `--max-sessions 4` was enforced by the recorder. Scratch root removed; cleanup checks report the scratch dir absent and 0 `~/.claude.json` trust keys.
- Fixture state: no write-back occurred — `git hash-object` on `sites/site-2/04-content/pages/water-heater-installers.md` equals the committed blob `3ffa48a8a2` (the flagged sentence never landed in the fixture), and `git status` under `.claude/workspaces` is clean.
- Paid-use standing: this is counted invocation 2 of 2 (first: 2 sessions, USD 0.791459, committed `309d70956d`/`c0d8f6b479`). Both granted invocations are consumed; the grant bound allows no further invocation without new operator approval.
- Operator action needed (grant stop_line: "when the run fails … stop and report to the operator"): choose between (a) authorizing a further bounded invocation that answers the residual — the verify decisions step accepts an operator `accept` decision with a reason — so the same sessions can close f0, or (b) a different instruction/fix grant if the copy-rule judgment is judged wrong (a `discard_state`-style path still needs a run to consume it), or (c) accepting the leaf with criterion 9's fresh recording unproven. A cannot answer the residual (operator-owned) and has no remaining granted invocation.

## check.fix A — grant-3 recorder run and refresh (2026-11-11, counted invocation 3 of 3)

Operator grant 3 prescribed two instruction edits before the run: `cross-site-copy-rule.md` now says swapped words/same claim/same structure is still a repeat and a colliding non-required sentence is dropped or its claim replaced; `repair-paragraphs.md` tells the repair writer to remove the colliding passage or replace its claim (check log `check-cf3-copy-rule-edits: 0`). Committed `2e176e3914`.

- Run: `akrogon run-check --name c9-repair-record-2` at head `2e176e3914` — accepted after 2 gate rounds, 2 sessions, USD 0.7167, cycle `fixture-weave-rerecord-2026-11-11T16-19-21-544Z`, source_revision `2e176e3914`. The fresh create output omits the colliding all-providers sentence from the failed grant-2 run. The sole copy judgment accepted it, and verification closed on the rerun. The two saved sessions contain no page-repair dispatch. Write-back committed `3776b25d48`; scratch removed, 0 trust keys.
- Re-render found a fixture-producer bug: `fixture-ctx.ts` `embedRankedClientLink` embedded only when a numbered item equalled the anchor verbatim, so the new body's `1. Name: blurb` items produced a second client-only `<ol>` and `test:satellite-fixture-network` failed `position_mismatch` (check `cf3-fixture-network: 1`). Reproduction committed first (`cf3-embed-red: 1`), then the embed matcher accepts the anchor followed by end-of-line or a description separator, never a longer provider name (`83208ef29e`, `cf3-embed-green: 0`).
- Refresh: rebuilt staged tree → `runFrozenBundle 1.11.3` → dist identical except `water-heater-installers/index.html` (now one ranked ol with the link inside item 1); `build-record.json` rewritten with frozen `built_at` (`841370fa9b`, corrected `b046f7c8ed`); the same 34 expectation files re-recorded (`cf3-exp-final: 0`).
- Consumers at `b046f7c8ed`: `cf3-fixture-network-2` 0 fail, `cf3-render-satellite` 275/0, `cf3-satellite-content` 876/0, `cf3-recorder-tests` 29/0, `cf3-recording-replay` 16/0. `akrogon verify --sha HEAD` → verify leaf `b046f7c8ed`: green.
- Paid-use standing: all three granted invocations consumed (0.791459 + failed run + 0.716701 USD recorded); the fresh recording is now at the fully repaired head, so criterion 9's freshness objection is discharged. Criterion 9 rule exercise for this body: client link inside rank item 1 (exercised), GBP profile-link credit (exercised), the drop-or-replace instruction delivered to the create writer (no successful model page-repair exercise is demonstrated by this recording); third-party source-host credit, heading figures, plain-text address and slug-less draft acceptance remain script-level proofs.

## Criterion 9 — successful capture scope correction (check.repair B, 2026-11-11)

The grant-3 capture at source revision `2e176e391455a4eb31cd9ea1a21aba85a9cbc740` contains one create session and one copy-judgment session. The recorder accepted after two gate calls: collect, then the accepted rerun after judgment. It contains no successful page-repair session. The accepted body's omission of the earlier all-providers summary proves that it was absent from this create output, not that a repair writer removed it. The failed grant-2 run exercised a repair that did not clear the copy finding; that evidence belongs to the failed run alone.

Both erroneous exercise statements in the grant-3 account above are corrected. This account also supersedes the unsupported repair-wave description in historical commit `3776b25d48`; commit history and the recording bytes are unchanged. The successful fresh create, client link inside rank item 1, profile credit and copy-judge acceptance remain valid observations. Third-party host credit, heading figures, plain-text-address acceptance and slug-less/wrong-slug draft handling retain their free script/render evidence. No additional paid invocation is required by this correction. F6 is repaired; F5's free proof-command correction remains with A.

## check.fix A — merge-attempt repair (2026-11-11)

Merge attempt `54c490b3-8fec-4df9-88cd-090f54d9d7c2` went red on the configured `bun run framework:verify` — one failing test at `finding-records.test.ts:113` ("every code keeps the kind the base table named it"): `methodology_note_missing kept its base kind review`, expected "review", received `undefined`. Recorded failing output: `check-verify-1794417042571-4184506.log`, rejected head `cf0dd4dddf`, base `1a3c6108f2`.

- Cause: upstream's new base-kind invariant demands every code remain; the leaf's authorized retirements (brief criteria 1–3) are the exception. The codes' deletion moved to `finding-records.ts` during B's conflict resolution; the test predates that move.
- Reproduction: `check merge-finding-records-red: 1` on the reproducing command B named, `bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts`, at rebased head `cf0dd4dddf` / `AKROGON_BASE 8f33da9f14`.
- Repair (test-expectation correction, cited): the invariant now exempts the three retired codes, asserts their absence, and still requires every other code to keep its base kind and forbids silent drops/re-kinds (`3da87a964`, `merge-finding-records-green: 0`).
- Refresh: `git fetch` showed no new upstream commits; `AKROGON_BASE 8f33da9f14` already current — no-op.
- Proofs at repaired head `3da87a964` (base `8f33da9f14`): reproducing command green (`merge-finding-records-green`), `merge-content-suite` `test:satellite-content` 901/0, `akrogon verify --sha HEAD` → **verify leaf 3da87a964: green**.

## check.fix A — F7 repair (2026-11-11)

B's re-check of the merge repair found F7: the fixed `RETIRED.size` subtraction breaks on a base that already contains the retirements (a post-merge `baseKinds()` read returns 61 codes with none retired, and the assertion demanded 58). Kept failing output B supplied: `check-review-b-merged-base-invariant-2` (11/1, expected 58/received 61).

- Red first on the post-retirement base: `check f7-head-base-red: 1` (`AKROGON_BASE=HEAD bun test --isolate ./.claude/skills/write-satellite-content/test/finding-records.test.ts`, 11/1) at head `3da87a964`.
- Repair (test-expectation correction, cited): the count compares against the base's retained codes (`base` keys minus the three retired), so it holds on both a pre-retirement and a post-retirement base; kept-kind and no-silent-drop loop over retained codes, retired-absent loop is unconditional (`55d5a6eaa`).
- Green on both bases per B's handoff: `check f7-real-base-green: 0` (`AKROGON_BASE=8f33da9f14`) and `check f7-head-base-green: 0` (`AKROGON_BASE=HEAD`), 12/12 each.
- `check f7-suite: 0` `test:satellite-content` 901/0; refresh no-op (base already `8f33da9f14`); `akrogon verify --sha HEAD` → **verify leaf 55d5a6eaa: green**.

## check.fix A — merge attempt cbd3cc24 repair round (2026-11-11)

Merge attempt `cbd3cc24` red on `bun run framework:verify`: `test:satellite-network` font-gate cases failed with browser/CDP errors (`send: Target page, context or browser has been closed`, `browser_already_running`, `Target.getTargets` timeout) — head `0e3d13a607`, target `46f03ccc3a`. Recorded failing outputs: `check-verify-1794418177734-1701554.log`, retry `check-verify-1794418584862-2445805.log`; known-red refused (`cae52e86`).

- Reproduction on the narrow command B named, `bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts`: `check merge-font-gate-red: 1` (fallback case, browser closed at 25.5s) and `check merge-font-gate-3: 1` after `blepsis quit` (glyph case CDP timeout + fallback browser closed). `merge-font-gate-2` showed the cascade — a leftover headless blepsis browser from a killed run made every subsequent launch fail `browser_already_running`, so isolated reruns are not independent.
- Causal judgment: no cause in the leaf diff — the font gate exercises `site-package-render` + `assertSiteFonts`/blepsis over unchanged homepage-chain inputs; my two commits touch one test file's expectation arithmetic. The failures are browser-lifecycle errors before any font verdict, under host load; `blepsis quit` cleared the leftovers.
- Green leaf checks at unchanged head: `akrogon verify --sha HEAD` at `0e3d13a60705ab49a208b81100b9080ba7751afd`, base `46f03ccc3ad2c6d556fe2b1f0ff8042ff0162b57`, produced receipt `26b29f0c-2513-451a-bd39-08ca16de2ed4` with setup 0 and `bun run framework:verify:cheap` exit 0 (`implementation/check-cheap-1794418907973-3561356.log`). That scope does not run `chain-capture-font-gate.test.ts` or `test:satellite-network`. It is not a green rerun of the rejected merge verification or its failing font unit. The narrow reproductions remain red: 8/1, 7/2 and 7/2 in the three recorded runs. The browser lifecycle cause remains unproven, and F8 still requires actual green evidence for the reproducing command or an accepted retry/known-red disposition.
- No product or test change was warranted; no commits added this pass.

## check.fix A — F8 verification remainder (2026-11-11)

B handed back the missing successful run of the narrow reproducing command; B also corrected my earlier claim that the cheap-scope verify ran the font gate (it does not run `test:satellite-network`).

- Command (B's handoff, setup under the install lock first): `akrogon run-check --name f8-font-proof -- sh -c 'flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c "bun install --frozen-lockfile --backend=copyfile" && bun test --isolate ./.claude/workspaces/seo/satellite-network/test/chain-capture-font-gate.test.ts'` at head `0e3d13a607`, base `46f03ccc3a`.
- Result: **`check f8-font-proof: 0` — 9 pass / 0 fail**, including both previously red browser cases (fallback 29.0s, glyph 1.5s). Log `implementation/check-f8-font-proof-1794419213104-4039790.log`. A preceding `blepsis quit` confirmed no leftover browser; the earlier reds correlate with leaked-browser launches and host-load CDP timeouts, no product cause. `blepsis quit` after the run left nothing running.
- Disposition: the red merge result had no cause in the leaf diff (font gate exercises unchanged homepage-chain inputs through blepsis/CDP); the same unit now completes green on the unchanged head, and B's prior known-red refusal/base-green judgment stands documented. No code, test, or proof-command change; no commits this pass.
