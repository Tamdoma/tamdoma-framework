# Opening map, chart review-records, slot D

Read 2026-11-12 at HEAD 07d7438ba6. Paths are under `.claude/` unless they start with `issues/`. Abbreviations: `VRR` = `skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `PRR` = `.../prepare-rendered-review.ts`, `REC` = `skills/_shared/libraries/satellite-review-records.ts`, `GATHER` = `skills/cast-satellite-status-report/scripts/gather-network-state.ts`, `GR` = `skills/_shared/scripts/gate-repairs.ts`. Line numbers marked (H) came from a Haiku reader and were not all opened by me. Unmarked ones I ran or grepped.

## 1. Verified at HEAD

- V1 #611: true as a red, wrong on cause. `bun test REC.test.ts` gives 19 pass, 23 fail. The parser is current and the test file is stale. `dcf95e7bf8` (2026-10-27) removed the `assignment` kind and the `p2` field from REC and `site-review.schema.json`. The test file last changed 2026-10-22 (`68556b1931`). Failure split: 13 tests fail in `writeSiteReview` on "must NOT have additional properties" because the base fixture still carries `p2` (REC.test.ts:55-80), 8 fail on `unknown kind "assignment"`, 2 on related shape. The file is named in no `package.json` script and no `akrogon.yaml` check. The sibling suites that are run (`test:audit-satellite-network`, `hooks/tests/resolve-gate.test.ts`, `satellite-review-spine.test.ts`) pass 148 of 148.
- V2 #589: true. VRR:1127 writes `repairs.json` into `gateRunDir(handoff)` (GR:253-266 (H): `run_dir`, `report_dir`, `deliverable_dir/_variant-review`, `dirname(log_path)/<id>`). `reviewEnvelopePath` (REC:167 (H), not exported) is fixed at `<network_root>/08-review/repairs.json`. Nothing fills `outputs.report_dir`. The only instruction is "should" in `rendered-review-verify.md:18` (H).
- V3 #610: true. Envelope: `repairs: [...repairs, ...designRepairs]` (VRR:1120). Stamp: `repairs: repairs.length` (VRR:1208). `result: DONE` is a literal with no branch (VRR:1201). The phase close does not read the stamp: `advance-phase.ts:613` refuses on `envelope.repairs.length > 0`. No production code reads the stamp count. One fixture assertion does (`test-audit-satellite-network/test/run-fixtures.ts:5164` (H)).
- V4 #614: true. GATHER:223 keeps only entries with `entry.site_id === site.site_id`, then takes the last array index per phase (224-228). `network-plan.ts:765` logs completed with `site_id: null` and `:774` logs failed with the site id (H). GATHER never reads the per-site `halt_reason` that the ledger already holds (`satellite-ledger.ts:71,405`).
- V5 #615: true. `SiteState` has no account field. The blueprint promise is at `satellite-network-v2.md:119`.
- V6 #616: true, confirmed in the consumer repo by read-only `gh api`. Site-14 `/assets/home.bce3c858af89be90.webp`, rule 1.0.0: pass at f4098085f (session r4-b2), fail at 9d9a19d51 (r5-b2). `test-rendered-satellite-batch/SKILL.md:53` (H): "read it for context only, re-judge fresh, and overwrite it." No carry-forward exists anywhere (H).

Found beyond the reports:
- X1 More fixed-path readers than #589 names: GATHER:182 (STATUS shows empty review blocks when the envelope sits elsewhere), `admin-satellite-discard/scripts/discard-update.ts:133` (deletes the fixed path), VRR:1159 (writes the string `08-review/repairs.json` into each design manifest) (H).
- X2 The fallback chain exists three times with two orders: `gateRunDir` tries `run_dir` first, `gateReceiptDirs` (GR:198-248) tries `report_dir` first, and `workflow/scripts/lib/satellite-trial-ledger.ts:58-65` re-implements it (H).
- X3 STATUS after deploy never shows the account either. GATHER:43-45,239 reads `deployment_id` and `cf_account_label`. The deploy log contract writes `_deployment_id` and `cf_hosting_label` (`dev-cf-pages-deploy/scripts/libraries/contracts.ts:235,242`). Grep-verified, not run. The page prints "deployment on account".
- X4 Nine inline `phase_log` readers use four different selection rules and no shared helper (H: `resolve-gate.ts:43`, `run-network.ts:56,88`, `run-drip-cadence.ts:207`, `discard-update.ts:138`, `site-draws.ts:160`, `gate.ts:62`, `deployed-set.ts:17`, `preflight/index.ts:188`, GATHER:223).
- X5 After one site's repair, PRR recaptures every affected site and emits a unit for each (PRR:503-526 (H)). Site-14's `dist_tree_hash` and `capture_manifest_hash` both changed between r4 and r5, so per-site freshness would not have kept its verdicts.
- X6 `PHOTO_REPAIR_REQUIRED` reports the first photo finding of the first failing site only (VRR:572-579 (H)), which adds rounds.

## 2. Mechanisms

- M1 Each fact already has one record (the envelope, the ledger site row, the hosting resolver), but consumers do not read it through one function. They rebuild the fact from a second source: handoff `outputs`, a local array, `phase_log`, or the deploy log. Any change on one side then splits writer and reader silently.
- M2 A photo verdict has no identity of its own. It lives inside the per-site review, whose freshness is the whole site's build, so any rebuild throws away every verdict and a model re-judges unchanged inputs with normal run-to-run variance.
- M3 Nothing runs the test that pins the record shape, so the record changed for three weeks without the test objecting.

## 3. Material forks

- K1 Where does the envelope live?
  - O1 The gate writes `reviewEnvelopePath(networkRoot)` always (export it), and every reader in X1 imports it. The phase close gets that one path for this phase. Could break: a handoff that today points `report_dir` somewhere else on purpose (replay scripts all set `08-review`, so none found).
  - O2 The handoff resolver fills `outputs.report_dir`. Keeps the fallback chain and ties this chart to dispatch-contract.
  - O3 Readers follow the handoff. Every reader then needs the handoff, which adds parts.
  - Pick O1. The network root is known to the writer (VRR:776), so the location needs no handoff input at all.
- K2 What does the gate log say when repairs are held?
  - O1 Build the stamp from the envelope object (`envelope.repairs.length`), as stdout already does (VRR:1226).
  - O2 Drop the count from the stamp, since nothing reads it.
  - O3 Also change `result: DONE` when repairs exist. This changes what the completion hook sees, so it is an N4 item.
  - Pick O1. One line, and the log stays readable by a person. Ask the operator about O3 only if A wants the log to carry the hold.
- K3 Which record decides a site's halt on STATUS?
  - O1 Read the ledger site row (`current_state`, `halt_reason`) and delete the `phase_log` derivation. Could break: pre-pass failures that are logged but do not halt the site (`render-sites.ts:536-541` relies on STATUS reading failed entries).
  - O2 One helper in `satellite-ledger.ts`, "latest entry for phase P that covers site S", where a `site_id: null` entry covers every site. GATHER uses it. Could invite: a network-wide entry that should not clear a site failure. Checked writers: `network-plan`, `network-build`, `network-init`, `09-network-audit` completed entries all mean the whole network passed (H).
  - O3 Patch GATHER:223 inline. Leaves X4.
  - Pick O2, with GATHER as the only caller moved in this chart. The helper gives the other eight readers one place to move to later without widening this leaf.
- K4 What does the pre-gate page show for the account?
  - O1 GATHER calls `assignedHostingAccounts` (`purchase-approval.ts:94`).
  - O2 STATUS renders the output of `purchaseApprovalFor` (`purchase-approval.ts:119-127`), the same function `resolve-gate.ts:202` records at approval.
  - Pick O2. The page then shows exactly the pairs the approval stores, so they cannot differ. Sites that need no purchase show the O1 value.
- K5 How is a photo verdict reused? (N4 review-records item, operator decides)
  - O1 Script-side carry. The key is `asset_href` (content hash of the bytes), `url_path` and `rule_version`. The script fills verdicts that match the key from the previous `site-review.json`, and the reviewer is asked only about photos without one. Could break: a copy change on the same URL that affects the "page does not claim" clause keeps the old verdict.
  - O2 Verify-side only: ignore a new fail when a pass exists for the key. The reviewer still spends tokens re-judging, and two records disagree on disk.
  - O3 Add the built page hash to the key. Every rebuild changes it, so nothing is reused.
  - O4 Add the model id to the key. A model upgrade re-judges every photo on every live network.
  - Pick O1 without model id. A `rule_version` bump is the one deliberate way to re-judge. Carry fails too: an unchanged failed photo is still failed, and a re-placed photo has a new hash.
- K6 What happens to the stale test file?
  - O1 Drop `p2` from the base fixture (revives the 13 freshness and round-trip tests), delete the tests for the removed `assignment` profile, and add the file to the `test:audit-satellite-network` command.
  - O2 Restore `assignment` in the parser. This reverses a deliberate change (`dcf95e7bf8`).
  - Pick O1.

## 4. Practitioner questions and pitfalls

- Q1 Temperature 0 does not make a judge repeatable. Reported flip rates stay at 2.8% to 7.9% for binary verdicts, and one study reports non-reproducible output on a Claude Sonnet tier even with top_k=1. A stored verdict is the only stable one. Sources (tier: preprints, not peer reviewed, read 2026-11-12 through search summaries, originals not opened): https://arxiv.org/abs/2606.13685, https://huggingface.co/papers/2606.26185, https://arxiv.org/abs/2603.04417.
- Q2 Repeatable is not the same as correct. One preprint found stable judge verdicts that still disagreed with executed outcomes on 23.5% of tasks (https://www.preprints.org/manuscript/202610.0961, same tier and date). A carried wrong pass stays wrong, so the operator needs one way to force a re-judge: the `rule_version` bump.
- Q3 Cache keys must hold every input that can change the answer, and the usual list includes prompt version and model id (tier: practitioner article and one arXiv paper, read 2026-11-12 through search summaries: https://www.respan.ai/articles/cache-invalidation-llm-apps, https://arxiv.org/abs/2609.09180). K5 leaves model id out on purpose. The leaf design should record that choice.
- Q4 The photo rule reads page context for two clauses (REC:35: "identified setting or location section", "result the page does not claim"). The leaf should state which page change, if any, drops a carried verdict.
- Q5 The home-page clause is the unstable one: the same kitchen photo was "neutral reader scene" in r4 and "not a spa or business setting" in r5. Reuse hides the variance. It does not fix the wording. A tighter clause is a separate, model-facing change.
- Q6 A derived record written to disk (STATUS.html, the log stamp) goes stale when its source changes. Derived values should be computed at render from the record, never stored as a second copy.
- Q7 Client names in fixtures: the consumer history is the best fixture for #616 and needs N6 anonymizing.
- Q8 For A: are other `*.test.ts` files outside every run list? I did not count them. If many, that belongs to another chart, not here.

## 5. Proposed split

- L1 `records-tests-green` (#611, K6): the review-records test file passes and is in a run command. No dependency.
- L2 `envelope-one-path` (#589, #610, K1, K2, X1, X2): the gate writes the envelope at the one exported path whatever the handoff outputs hold, every reader imports that path, and the log stamp count equals the envelope count. No dependency.
- L3 `status-from-records` (#614, #615, K3, K4, X3): STATUS shows no halt when a later network-wide completion covers the phase, shows the account pairs the approval will record, and shows the real deploy account after deploy. No dependency.
- L4 `photo-verdict-carry` (#616, K5, X6): an unchanged photo under the same rule keeps its verdict and the reviewer is not asked about it. Depends on L2 (both edit VRR) and on the operator's N4 answer.

## 6. Outside operations and smallest proofs

- P1 L4, free first: replay the 10 real flips from the consumer history (read-only `gh api`, already working: 7 commits of site-14 `site-review.json` listed, both verdicts read) as an anonymized fixture, and show the script keeps each earlier verdict. No model call.
- P2 L4, paid, under N1: one `test-rendered-satellite-batch` review unit (opus, medium) on a fixture site with one carried and one new photo, to show the reviewer judges only the new one with the changed Turn 1 text. One run, one site.
- P3 L2, free: read the younger-you `network-review-verify` handoff by `gh api` to record which `outputs` keys it really had (the report did not inspect it), then use that shape as the fixture.
- P4 L3, free: a ledger fixture with the two #614 entries, plus a real `deploy_log.json` from a consumer repo read by `gh api` to confirm the field names in X3.
- L1 has no outside operation.

## 7. Redundant, can go with the fix

- D1 `gateRunDir` use in VRR and its comment at VRR:1124, the "should" sentence at `rendered-review-verify.md:18`, and the fixed-path string literals in GATHER:182, `discard-update.ts:133`, VRR:1159.
- D2 `gateRunDirOf` in `satellite-trial-ledger.ts:58-65`, if it can call the real function.
- D3 The inline halt derivation at GATHER:223-228 and the dead fields `deployment_id` and `cf_account_label` in GATHER and its fixtures.
- D4 The 8 or so tests of the removed `assignment` profile in REC.test.ts.
- D5 "re-judge fresh" for photos in `SKILL.md:53` and the matching line in `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:18`.
- D6 Not for removal: the independent rendered review of photos. The placement lane states the same rule, but it is the writer, so the review is not redundant.
