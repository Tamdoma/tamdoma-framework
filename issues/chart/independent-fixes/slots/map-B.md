# Opening map, chart independent-fixes, slot B
Read 2026-11-19 at HEAD 682e96b9e. Paths are relative to the framework repo. Facts were gathered by read-only sub-agents and the lines my picks depend on were re-read by me (marked "checked"). "BUF" is the Buffalo consumer repo, read only.

## Shared root cause
Four of the five reports have the same shape: a fact is known at one stage and the next stage cannot reach it, so a later check blocks or passes on the wrong thing.
- #705: which root a case owns is known to the helper and stored in process env, where any other case can overwrite it.
- #706: the probe knows "a script cannot tell", and the check stores it as "not live".
- #708: refine knows the writer file path (`content_path`), and resolve is given one root only.
- #716: the listing holds coordinates, and the record type drops them.
- #715 differs: no stage owns the fact (what each homepage photo shows, across sites).

## 1. Forks
### #705
- `createTempProjectRoot` saves the env values it finds, and `cleanup()` restores them without checking that env still points at its own root (`.claude/hooks/tests/harness/temp-project-root.ts:28-47`, checked). After a timeout the order is: case 2 saves case 1's root as "previous", case 1's late cleanup restores the pre-test value under case 2, and case 2's cleanup then sets env to case 1's deleted root for case 3.
- Importers: 122 files by grep. About 61 call it at module top level (one root per file), 44 in hooks, 14 in a test body (sub-agent grep, low confidence on the split).
- Production resolvers read env at call time and take no root argument (`.claude/skills/_shared/libraries/repo-paths/index.ts:64,146-151`). `publishSnapshot` resolves through them (`.claude/workspaces/seo/satellite-network/lib/deployed-snapshot.ts:111`), and the discard fixture calls it in-process (`.claude/skills/admin-satellite-discard/test/fixture.ts:237`, checked). Children get explicit env (`fixture.ts:424-434`).
- `createFixture` is awaited before each `try`, so a throw in setup never runs cleanup (`reject-branch.test.ts:276-300`).
- No bun doc states what happens to a timed-out body. The only evidence is the measurement in `issues/chart/verify-load-flakes/forks/repair-shape.md:22`. bun 1.4.4, `--isolate` is per file.

**Q705-1. Where does the fix sit?**
- O1 (pick): the helper owns env by identity. It records the pre-test values once per process and the current owner. `cleanup()` restores the pre-test values only when it is still the owner, and otherwise leaves env alone. It never saves another temp root as "previous". Cost: one file, no importer edit. Covers late cleanup and mid-setup throw for all 122 importers, because a leaked root can no longer be restored into env.
- O2: the helper stops writing env and returns the roots. Cost: about 100 importers and every in-process call that reads env. Rejected in `repair-shape.md:44` for size.
- O3: an async-context store in `repo-paths` that resolvers read before env. Cost: a test seam in production resolvers, and context does not carry from `beforeEach` into the case body, so env stays for 44 files. Two mechanisms for one fact.
- Reason for O1: the wrong value is created in `cleanup()`. O1 makes a stale restore impossible there.

**Q705-2. Does the lock cover what the timed-out body still does after the timeout?** Finding against the lock as written, at Fix bar:
- Fact: with O1 in place, the timed-out body keeps running and its remaining in-process calls resolve through env, which now names the next case's root. In `reject-branch.test.ts` L1 the remaining calls are `rebuildCycleSite` and `publishSnapshot`.
- Consequence: the old body writes a snapshot into the next case's root. The lock ("does not change the environment of the case that runs after it") is then met for process env and not for files.
- O1 (pick): the reproduced fixture stops resolving through env. `publishSnapshot` gets a core that takes the snapshot root, and the env-resolving function becomes a thin caller of it. The fixture calls the core with `project.root`. Cost: one production signature split, about 6 production callers unchanged.
- O2: record the limit and do nothing. Cost: the lock is not met for the reported suite.
- O3: explicit roots in every production path helper. Cost: 31 to 37 production files (sub-agent count, low confidence). Not justified by a failure that only follows a red run.
- Scope pick: the lock is proven for process env on all importers, and for file writes on the discard suite only. Other suites keep the residual and the leaf says so.

### #706
- `checkDilutorLiveness` is the one decision point. It halts `DILUTOR_LIVENESS_UNVERIFIED` on `challenge` or `unverified` (`.claude/skills/test-audit-satellite-network/scripts/audit-core.ts:1216-1238`, checked). The render pre-pass calls the same check and already passes `ledger_path`, which the check does not read (`.claude/skills/dev-render-satellite/scripts/render-sites.ts:768-779`).
- `verified_at` in `04-content/dilutors.json` is stamped at plan time with no probe and no gate reads it (`arch-plan-satellite-network/scripts/link-allocator.ts:247`, `write-satellite-content/scripts/verify-network.ts:1230`). It cannot carry an attestation. Its schema is closed (`write-network-link-plan/dilutors.schema.json:39-44`).
- The swap takes `<network_id> <failed_url>` with no outcome, writes `withdrawn_dilutors` before it can halt `PREDEPLOY_NO_CANDIDATES`, and has no un-withdraw (`write-satellite-content/scripts/predeploy-dilutor-swap.ts:72,156-160,245`, `runbook.md:47`).
- No attestation or waiver record exists in the ledger. The nearest pattern is `purchase_approval`, written by `admin-satellite-approve/scripts/resolve-gate.ts`. The config already has `audit_evidence_ttl_days` (`satellite-ledger.ts:133`, checked).
- `.claude/workflow/orchestrator.md:72` forbids personal-browser tools and UA-spoofed fetches. My GET of both URLs on 2026-11-19T03:48Z returned `403` with `cf-mitigated: challenge`.

**Q706-1. What record says a challenged URL is kept, and who writes it?**
- O1 (pick): a ledger list `attested_dilutors: [{url, attested_at, probe_outcome, operator_words}]`, written by one operator command. The command probes the URL itself and refuses unless the outcome is `challenge` or `unverified`, so a dead or live URL can never be attested. `operator_words` is the operator's verbatim statement that the page loads. Cost: one script, one ledger field, one schema entry.
- O2: a field on the `dilutors.json` entry. Cost: per-site copies of a network fact, and the file is rewritten by three writers.
- O3: an automated browser check (blepsis) writes the proof. Cost: passing a Cloudflare challenge with an automated browser is the bypass the hard limit forbids.
- Proof a human saw it: the operator's recorded words. Nothing stronger exists without a browser.

**Q706-2. Expiry.**
- O1 (pick): the attestation holds for a fixed number of days from `attested_at`, a constant next to the probe code (I suggest 30). Cost: an update cycle on a long-lived network asks the operator again.
- O2: no expiry. Cost: a page that dies behind a challenge stays linked forever, because the probe can never see it.
- O3: bound to one update cycle. Cost: never-deployed networks have `cycle_id` null.

**Q706-3. How do the two readers use it?**
- O1 (pick): inside `checkDilutorLiveness`. A row whose outcome is `challenge` or `unverified` and whose URL has an unexpired attestation gets outcome `attested`, with the raw probe outcome kept in the row. Pass means every row is `live` or `attested`. `dead` is never covered. Both readers get it from the one function. Cost: the check reads the ledger.
- O2: a skip list passed to the pre-pass. Cost: the deploy audit still halts.

**Q706-4. Must the swap change?**
- O1 (pick): the swap keeps its behaviour, because withdrawing a challenged URL is still a valid operator choice. Two edits: it removes any attestation for the URL in the same ledger write, and the attest command refuses a withdrawn URL. The halt text, `check-dilutor-liveness.md:47` and the runbook name attestation as the remedy for `UNVERIFIED` and the swap for `FAILED`.
- O2: the swap probes and refuses non-dead URLs. Cost: a new gate (signpost 3a).
- O3: add un-withdraw. Cost: reopens the closed `dead-url-withdrawals` decision. Out of scope.

### #708
- E4 was designed for the pair `["final.html", "<writer deliverable>"]` (recovered plan, `issues/open/lens-closure-verification/implementation/plan.md:76` at `deebd604d^`). It is vacuous for built sites, whose evidence names Astro sources only (`dev-build-astro/subroutines/targeted/apply-site-annotations.md:75`).
- Resolve has one root, from `--deliverable-dir` (`integrations/lens/commands/closure-proof-input.ts:72-85,120-131`, checked). `MockupReviewSession` has no content root and its schema is closed (`dev-lens-connector/scripts/libraries/review-state.ts:28-37`).
- The only mockup test builds the observed map by hand and reads `content/homepage.md`, a sibling of `deliverable/`, so it never runs containment (`integrations/tests/lens-closure-proof.test.ts:472-490`, checked). This is why the gap shipped.
- Refine receives `content_path` and resolves the writer file from it (`design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:16-18,180`). It writes one `applied_text` and `replaced_text` per annotation (`:181,207-208`). The writer sync replaces that one pair (`write-content/subroutines/targeted/apply-change.md:38`, same in `write-draft-landing-copy`).

**Q708-1. How does content evidence name the writer file?**
- O1 (pick): resolve on a mockup review requires a second input, `content_path`, the same value refine received, passed by the orchestrator as `--content-dir`. Rendered paths (`.html`) resolve under the deliverable root and non-rendered paths under the content root, each with its own containment check. A site review does not take the argument and is unchanged. The review kind comes from the session `$schema`, and a mockup resolve without `content_path` halts. Cost: `closure-proof-input.ts`, `resolve.ts`, `verify-closures.ts`, `resolve.md`, four blueprints' resolve dispatch.
- O2: the manifest round block records the content root. Cost: the model that wrote the evidence also chooses where it is read from, which removes containment.
- O3: refine copies the writer file into the mockup folder. Cost: two copies of one fact, and resolve would pass while the real writer file is unsynced.
- E4 for built sites is untouched in O1, because the rule and its code path do not change.

**Q708-2. Is the one-replacement manifest gap in scope?**
- O1 (pick): yes, as a second leaf. With one `absent` literal, resolve passes while 10 of 11 writer headings are unsynced, which is the state E4 exists to stop. Shape: `replacements: [{replaced_text, applied_text}]` replaces the single pair, `edit_evidence.absent` and `present` carry every literal, both `apply-change.md` files apply each one, and the old shape fails loud.
- O2: leave it. Cost: Q708-1 makes resolve reachable and it then closes annotations whose writer file is 1/11 synced.

### #715
- Rule 1.0.0 has one source and two checked copies (`_shared/libraries/satellite-review-records.ts:33,39`, `dev-render-satellite/subroutines/phases/photo-gate.md:54`, `test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:97`, drift check `test-audit-satellite-network/scripts/check-photo-relevance-rule.ts`). Its home sentence is "A home page shows a credible spa or business setting".
- Subjects are chosen per site: `00-network/photo-generation-plan.json` jobs carry `subject`, with no cross-site instruction (`photo-gate.md:42`). Operator-dropped photos have no subject record. `photos.json` has no scene field and is closed (`dev-render-satellite/schemas/photos.schema.json:17-18`).
- The only cross-site judge is the `network-variety` unit. It sees home captures, records pairs only, and `imagery` means "the photo or graphic treatment" (`rendered-satellite-variety.md:7-9,50-53,70`, checked). `same_design` pairs route to the design request, never to the photo gate (`rendered-review-verify.md:54-55`).
- The network directions plan already assigns one distinct direction per site before the photo gate, with no imagery field (`design-satellite-homepage/subroutines/units/network-plan.md:29,37`).

**Q715-1. Who judges subject sameness across the network?**
- O1 (pick): the `network-variety` unit, which is independent of the agent that chose the photos and already holds every home capture. It records one network-level block in `variety-findings.json`: per site, what the home photo shows, and a list of groups of sites whose home photos read as the same scene, each with a reason. An empty list is the recorded "no convergence" choice. Verify routes each group to the photo gate, the way it routes `same_design` to the design request. No count or threshold. Cost: schema, variety subroutine, verify routing, one fixture leg.
- O2: the placement agent judges its own choices at the photo gate. Cost: the same agent that converged is the judge, and it passed in the report.
- O3: site units compare `shows` lines. Cost: site units are forbidden to read each other (`test-rendered-satellite-batch/SKILL.md:57`).

**Q715-2. Where is convergence prevented, not only caught?**
- O1 (pick): one sentence in `photo-gate.md` beside the existing tie-break: homepage subjects are chosen across the network so that sites do not share a scene type, in the plan and in placement. Guidance only. Cost: none in code.
- O2: a homepage scene field in the directions plan. Cost: a new per-site fact with a second consumer chain, and operator-dropped photos do not follow a plan.

**Q715-3. How does the rule leave room?**
- O1 (pick): rule 1.1.0 changes the home sentence to accept any scene with a visible business element: the setting, a consultation or front desk, equipment or product in use, a treatment in progress. The stock-as-staff ban stays. Pure lifestyle scenes still fail. Cost: version bump re-judges every photo on in-flight networks, because the prep fingerprint hashes the rule text (`rendered-review-prep.md:51`).
- O2: also accept lifestyle scenes. Cost: weakens relevance, and the report says they are not wanted.
- O3: leave the rule. Cost: the repair for a flagged group has nowhere to go except another interior.

### #716
- `Listing` drops coordinates, and `office_type` is already derived as `listing.address === null ? 'sab' : 'plb'` (`admin-add-business-records/scripts/build-gbp-profiles.ts:27-36,175`, checked).
- The committed fixtures hold coordinates for all three offices, and the Sanborn item has `address: null` with coordinates 42.896, -78.864 (`integrations/tests/fixtures/dataforseo/business-info-buffalo-exterminators-*.json`, same values in BUF `.spec/shared/dataforseo/business-info/`).
- `parseOffice` returns seven named fields and does not refuse unknown keys (`admin-add-business-records/scripts/business-facts.ts:97-118`).
- The planner has no coordinate source and no SAB rule for `geo`. The compact SAB set includes `geo` (`test-audit-technical-seo/subroutines/planning/schema-recommendation.md:133,166,181-182,220-223`). The builder already omits an optional property with no value (`dev-build-astro/libraries/schema-graph-rendering.md:47`).

**Q716-1. Record field.**
- O1 (pick): `offices[].coordinates: {latitude, longitude} | null` in `facts/gbp-profiles.yaml`, written by `build-gbp-profiles.ts`. `parseOffice` requires the key, so an old file fails loud and names the build to rerun from the saved responses, with no paid call.
- O2: `locations/<office>/info.md` (the BUF hand patch). Cost: prose, a second home for listing data.
- O3: copy into the page plan through IA. Cost: a second record of one fact.

**Q716-2. SAB placeholder rule.**
- O1 (pick): the build writes `coordinates: null` when `office_type` is `sab`, in the same expression that derives the type. The placeholder never enters a record. A storefront listing without coordinates also writes null (missing stays missing).
- O2: store them with a flag. Cost: every reader must remember the flag, forever.

**Q716-3. How does schema planning read it?**
- O1 (pick): the planner reads `coordinates` from `gbp-profiles.yaml` under `business_data_path`, writes the values into the plan, and omits `geo` when it is null. The templates and kit say so, and `[LAT]`/`[LONG]` stop being open tokens in local plans. Cost: `schema-recommendation.md`, `kit/schema-recommendations-template.md`.
- O2: leave tokens for the builder to fill. Cost: the plan still lists an open item, which is the reported failure.
## 2. Practitioner questions
- P1 (#705): does bun 1.4.4 run `afterEach` for a timed-out case before or after its body ends? No outside source found. Answered only by a probe test.
- P3 (#706): is 30 days right? No outside source. Operator value.
- P4 (#708): do landing and pitch mockup reviews use the same resolve dispatch? Four blueprints dispatch resolve. Not read.
## 3. Pitfalls
- R1 (#705): a later helper edit brings back save-and-restore. Removed by the out-of-order test in section 4.
- R2 (#705): top-level callers share one root per file, so cases there already share state. The leaf states that this is outside the lock.
- R3 (#706): an attested URL dies. Removed by expiry, and by `dead` never being covered.
- R4 (#706): a URL is both attested and withdrawn. Removed by Q706-4 O1.
- R5 (#706): a headerless challenge lands in `unverified` (`audit-core.ts:1096`). Covered, because attestation accepts both outcomes.
- R6 (#708): a non-rendered path exists under both roots. Removed by the fixed rule (extension decides the root), with no lookup order.
- R7 (#708): in-flight mockup reviews hold manifests in the old single-pair shape. They fail loud and refine reruns (signpost 7a).
- R8 (#715): the repair loop does not converge, because the unit flags a new group each round. Removed by the unit's recorded reason and by rule 1.1.0 giving real alternatives. A cap is the operator's call at the human gate.
- R9 (#715): rule 1.1.0 re-judges every photo on in-flight networks once. Recorded cost, no fallback.
- R10 (#715): the rule text says "spa" in a library shared by all niches. The new sentence should name business elements, not spa ones.
- R12 (#716): BUF `locations/sanborn-ny/info.md:4` records a street address the listing hides, and it may reach `[Street]`. Not verified, outside #716, worth a seed.
## 4. Proof per leaf
- #705 (all script): (a) unit test, no timing: create A, create B, `A.cleanup()`, assert env still names B, `B.cleanup()`, assert env equals the pre-test values. (b) leak test: create A, never clean, create B and clean it, assert pre-test values. (c) one child `bun test` on a fixture file whose first case times out at 50 ms with a body that cleans up 300 ms later, and whose second case asserts its own root through `rootSpecDir()` for 600 ms. (d) the discard fixture calls the snapshot core with its own root. No model or outside run.
- #706 (all script): loopback `Bun.serve` returning 403 with `cf-mitigated: challenge`, as the existing tests do (`test-audit-satellite-network/test/dilutor-liveness.test.ts:21`). Cases: attested passes in both the audit and the pre-pass, expired halts, dead with an attestation halts `FAILED`, the attest command refuses live, dead and withdrawn URLs, the swap removes the attestation. No outside run.
- #708 leaf 1 (all script): the existing mockup test runs through `loadObservedContent` with the fixture's real `deliverable/` and `content/` folders. Cases: mockup with content root passes, mockup without it halts, a writer path that escapes the content root halts, the built-site cases pass unchanged. No Lens call.
- #708 leaf 2: script proof on a hand fixture with 11 replacements (manifest parse, old shape refused). The refine and apply-change text is model-facing. A real run is needed only if a committed recording of refine exists. The refine fixtures are hand-written (`design-create-mockup/test/refine-fixtures/`), so I expect none.
- #715: script proof for the schema, verify routing and the rule drift check, on a new hand-written review leg with one group. Model stage: the variety unit. One real variety-unit run on captures whose home photos converge is the only proof that the model flags it. This needs a leaf grant and a set of converged captures. The framework fixture network has none (its legs say "No photos on either"), so the source of those captures is an open need.
- #716 (all script): `ia-spine.test.ts` already runs the build on the three committed responses. Assert Buffalo and Niagara Falls coordinates and Sanborn null. `parseOffice` refuses a file without the key. The planner text is model-facing, and signpost 4a then asks for one re-record of the seo-planning stage if a recording of it is committed.
## 5. Proposed leaves
- `temp-root-owns-env` (#705): Q705-1 O1 and Q705-2 O1. Blocked by: none.
- `attested-dilutors` (#706): Q706-1 to Q706-4. Blocked by: none.
- `mockup-content-evidence-root` (#708): Q708-1 O1. Blocked by: none.
- `refine-records-every-replacement` (#708): Q708-2 O1. Blocked by: none. It does not consume the first leaf's output.
- `home-photo-subject-variety` (#715): Q715-1 to Q715-3 in one leaf, because the judge's repair needs the wider rule. Blocked by: none.
- `office-coordinates-record` (#716): Q716-1 to Q716-3. Blocked by: none.
## Finding against a lock
- Lock #705: see Q705-2 (fact, evidence, consequence, proposed reading). Lock #716: no finding.
## Not read
Bodies of `verify-rendered-review.ts`, `prepare-rendered-review.ts`, `verify-closures.ts`, the four blueprints' resolve dispatch, the 122 importers (grep only), bun runtime source, `.temp/`, every `slots/` folder but this file's brief.
