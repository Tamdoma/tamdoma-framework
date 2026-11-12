# Opening map, chart review-records, slot A

Written 2026-11-12 at HEAD 07d7438ba6, before reading any peer map.

## 1. Verified at HEAD

- #611 true. `bun test ./.claude/skills/_shared/libraries/satellite-review-records.test.ts`: 19 pass, 23 fail. Cause is not a lost kind: dcf95e7bf8 (2026-10-27, all-kind-design-review U2, "P1-only site reviews") removed `assignment` from `ReviewFinding` and `parseFinding` on purpose. The test file last changed in 68556b1931 (2026-10-22, review-profile-teeth red tests) and still encodes `assignment` + `profile`. No script in `package.json` runs this test file, so neither `framework:verify:cheap` nor `framework:verify` saw it go red.
- #589 true. Writer `verify-rendered-review.ts` writes `path.join(gateRunDir(handoff), "repairs.json")`. `gateRunDir` (`_shared/scripts/gate-repairs.ts`) falls back run_dir, report_dir, `<deliverable_dir>/_variant-review`, `dirname(log_path)/<id>`. Three readers hardcode `<network_root>/08-review/repairs.json`: `satellite-review-records.ts` `reviewEnvelopePath` (used by `parseReviewEnvelope`, called by `admin-satellite-approve/scripts/resolve-gate.ts` `envelopeForApproval`), `cast-satellite-status-report/scripts/gather-network-state.ts` (its own `join(networkRoot,'08-review','repairs.json')`), and the acceptance stamp literal `review_record: "08-review/repairs.json"` in the same writer. A fourth reader, `workflow/scripts/advance-phase.ts`, scans `gateReceiptDirs(handoff)` (a different ordered list: report_dir first, then run_dir). Four places, three derivations of one path.
- #610 true. Envelope gets `repairs: [...repairs, ...designRepairs]`; the log stamp writes `repairs: repairs.length`. The gate hold reads the envelope (advance-phase), not the stamp. Nothing found that reads the stamp's `repairs` field.
- #614 true. `gatherSite` filters `ledger.phase_log` by `entry.site_id === site.site_id`, so a later `site_id: null` completion never supersedes. The status page re-derives "halt" from the log instead of reading one record.
- #615 true. `gatherSite` has no account field; the only account text comes from `09-deploy/deploy_log.json` `cf_account_label`. The approval derives accounts through `dev-cf-domain-purchase/libraries/purchase-approval.ts` `assignedHostingAccounts` (pickHostingAccount precedence, simulated round robin), which its comment calls "one deterministic map" for approval, staleness and purchase. The status page is the one consumer that skips it.
- #616 true as described. `test-rendered-satellite-batch/SKILL.md` Turn 1: a review unit reads its previous review "for context only, re-judge fresh, and overwrite it". `verify-rendered-review.ts` checks each photo verdict's asset ref, bytes and `rule_version`, then halts `PHOTO_REPAIR_REQUIRED` on any fail, with no memory of an earlier verdict for the same inputs.

## 2. Mechanism

Each review fact has more than one producer or more than one derivation: the envelope path is computed four ways, the repair count twice (envelope vs stamp), the halt state from the log instead of the ledger's latest phase outcome, the account by the purchase lane but not by the page that asks the operator to approve it, and a photo verdict is re-made every round from the same inputs. Tests that encode a removed contract stayed unrun because nothing wires library tests into verify by default.

## 3. Material forks

F1 · Where does the review envelope live? (#589)
- (pick) One function owns it: `reviewEnvelopePath(networkRoot)`; the writer uses it whatever the handoff says, and every reader (approve, status, acceptance stamp) imports it. advance-phase must still find it: either `gateReceiptDirs` gains the network's `08-review` for this gate, or the gate record names the envelope path it wrote. Cost: advance-phase touch. Breaks later: nothing if every reader imports the one function.
- Writer keeps `gateRunDir`; readers scan `gateReceiptDirs`. More moving parts; approval and status would depend on handoff fields.
- Require `report_dir` in the handoff (fail loud). Keeps two derivations agreeing by convention; a late halt.

F2 · What does the gate log say when repairs hold the gate? (#610)
- (pick) Stamp counts `envelope.repairs.length` (the same array written). Keep `result: DONE` because the run completed; the hold is the envelope's job. Or drop the count from the stamp entirely, since nothing reads it. Removal is "less", but the operator reads the log; the count is cheap if taken from the one array.

F3 · What decides a site's halt on STATUS? (#614)
- (pick) Latest entry per phase where a `site_id: null` entry applies to every site, so a later network-wide completion supersedes an earlier per-site failure. Open: does any phase log `site_id: null` failures that must not mark every site halted? Check the writers of phase_log.
- Read a ledger halt field: none exists per site at HEAD (`halt_reason` absent in the satellite ledger), so this adds a record.

F4 · How does STATUS get the account? (#615)
- (pick) Call `assignedHostingAccounts` for every site (or the sites needing purchase plus deploy-log accounts for deployed ones) and render label and account id beside the domain. One derivation; approval and page cannot disagree. Overlap: domain-lane may change `purchase-approval.ts`; the page must import, not copy.

F5 · Photo verdict reuse (#616)
- (pick) The prep script carries an earlier verdict, pass or fail, when the judgment inputs are unchanged: asset content hash, `rule_version`, page entry (url_path / page kind) and the photo's provenance record in `06-images/photos.json`. The reviewer is told to judge only photos without a carried verdict; verify accepts carried verdicts as-is. Model-facing text changes, so a paid recording may be needed under N1.
- Sticky pass only (a later fail of an earlier pass is ignored): asymmetric, hides real regressions when context changed.
- Script-only, no model change: verify replaces a new verdict with the earlier one for the same key. Cheaper but the model still spends tokens judging, and two verdicts exist.
- N4 says this removes a block source; still the operator's decision.

F6 · #611 repair and the unrun-test class
- (pick) Delete or rewrite the 23 tests that encode `assignment` against the P1-only contract (signpost 3a: a test that encodes a removed contract changes with the fix), and wire the file into an existing verify script so it cannot rot again. Wiring adds to what blocks at merge: N4 item.
- Repo-wide sweep for every unrun test file: wider class, not this chart's outcome; record only.

## 4. Practitioner questions and pitfalls

- LLM-judge variance on borderline items is a known effect; caching a verdict by its exact input set is the standard remedy (model-knowledge; no stronger source searched yet, peers may find one). Pitfall: a cache key that omits context (page kind, caption, surrounding copy) freezes a verdict whose meaning changed. Remove by keying on every declared judgment input.
- Pitfall: carried fail verdicts must still be repairable; a repair changes the asset hash, so the key changes and the photo is judged again.
- Pitfall: changing the writer's path breaks networks mid-build whose envelope sits in `_variant-review`; signpost 6a: fix forward, name the path to built networks (`framework:update` then a fresh verify run writes the new path).

## 5. Proposed split

One issue `review-records`, leaves in parallel unless noted:
1. `review-records-tests` (#611): tests match the P1-only contract and run in verify.
2. `envelope-path` (#589, #610): one envelope path for writer and every reader, advance-phase finds it, stamp count from the envelope.
3. `status-facts` (#614, #615): halt from latest phase outcome incl. network-wide entries, account from `assignedHostingAccounts`.
4. `photo-verdict-carry` (#616): unchanged photo inputs keep their verdict.
Leaves 2 and 3 both touch `gather-network-state.ts` (envelope path import vs site facts); file overlap only, no dependency.

## 6. Outside operations

- Leaf 4 only, if the reviewer text changes: one paid review-mode batch run on a recorded network fixture, inside N1. Free first: a replay of a recorded round with carried verdicts injected by the prep script, observing that the reviewer writes no verdict for carried photos.
- No other outside call; everything else is local file derivation.

## 7. Redundant parts that can go

- `gather-network-state.ts`'s own envelope path join; the acceptance literal `"08-review/repairs.json"`; `gateRunDir` use in the satellite verify writer; the doc line telling the orchestrator that `report_dir` "should" be set; the 23 obsolete `assignment` tests.
