# Map B: satellite-ops-fixes (#725, #726, #727, #728)

Slot B, 2026-11-19, main at 34b0efd19. Read only. Paths are relative to the repo root.

Evidence tiers used: `[code]` = line read by me on main. `[agent]` = line read by a Haiku reader I briefed, spot-checked only where marked `[code]` too. `[inferred]` = derived from code, not run. `[model]` = model knowledge, nothing stronger found.

## 1. Leaves

| Leaf | Seed | Outcome | Files on main | Kind | Blocked by |
|---|---|---|---|---|---|
| L1 proposal-binding-scope | #725 | A cycle plans when the open cycle holds entries the proposal did not produce. Proposal edits to a bound entry still refuse. | `.claude/skills/arch-plan-satellite-network/scripts/link-allocator.ts` (`readRecordedDilutorFits`), callers `network-plan.ts:1189-1192` and `_shared/scripts/site-draws.ts:828-831`, tests under `arch-plan-satellite-network/test/` | Deterministic code | none |
| L2 redesign-reasons-in-spec | #726 | A fresh design unit over a saved package carries a `redesign` object in its spec: the operator's reason, the gate reasons prep already holds, and the replaced revision. | `.claude/skills/design-satellite-homepage/scripts/design-prep.ts`, `test/design-prep.test.ts`, `test/repair-regressions.test.ts` | Deterministic code. It changes model input data for redesign units only. | none |
| L3 redesign-worker-text | #726 | The site-design worker is told what a `redesign` object means: the saved package is replaced and the reasons say what must differ. The operator doc names the request file and its reason field. | `.claude/skills/design-satellite-homepage/subroutines/units/site-design.md`, `SKILL.md` subroutine table, `.claude/workspaces/seo/satellite-network/runbook.md` row at :74 | Model-facing text. Needs one re-record under grant N1. | L2 (consumes the spec field) |
| L4 status-path-doc | #727 | The gate doc names the paths the gate writes. | `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-verify.md:22` | Doc text, one line | none |
| L5 finish-domains-script | #728 | One committed command takes every `registered` new-mode site to `domain_ready` or reports it pending. The route text names the command. | new `.claude/skills/dev-cf-domain-purchase/scripts/<name>.ts` + test, `subroutines/phases/per-network.md:47-61`, `per-site.md:36`, `connectors/cf-zone-resolve.md`, `validation/verify-activation.md`, `validation/post-purchase.md`, pin tests `test/purchase-domains.test.ts:743-752` and `test/check-domains.test.ts:297-331` | Deterministic code plus the route text that calls it | none |

Split notes:

- #726 splits in two under 4a. L2 is provable on synthetic fixtures. L3 needs a paid run. A refused launch parks L3 only.
- #728 stays one leaf. The text change is "run this command", the pin test at `purchase-domains.test.ts:743-752` checks text and script together, and no live purchase run is allowed under the hard limits, so there is no re-record half to split off. #701 landed the same way: one leaf, script plus subroutine text (`issues/closed/ingest-runner/ingest-runner/`) `[agent]`.
- #727 needs no re-record. The gate phase is one script command (`rendered-review-verify.md:36`) and line 22 is an output description in front matter `[agent, :18-22 code]`.

## 2. Forks

### F1 (#725) Where the fix sits

Facts. `readRecordedDilutorFits` checks every proposal site that has an open-cycle entry (`link-allocator.ts:200-206`). The plan reads the returned fits only for `new_article` ideas, keyed by idea id (`network-plan.ts:1423-1431`, `site-draws.ts:1304-1305`). Four writers fill `suggestions_sha256`. Only one stores a proposal hash:

- drip apply: hash of the proposal entry (`run-drip-cadence.ts:605`)
- republish: `sha256({republish, baseline_revision})` (`republish.ts:96`)
- predeploy swap: `sha256('predeploy-dilutor-swap:' + failedUrl)` (`predeploy-dilutor-swap.ts:307`, written at `dilutor-opener.ts:962,970,1018,1026`)
- rebalance: `sha256('rebalance-dilutors')` (`rebalance-dilutors.ts:223`)

Only drip writes `new_article` ideas. Swap and rebalance write `dilutor_refresh` only (`predeploy-dilutor-swap.ts:298`, `rebalance-dilutors.ts:212`). Republish writes `ideas: []` (`republish.ts:99`).

- O1 (pick). The reader binds only sites whose open entry holds a `new_article` idea, which are the only entries whose plan reads the proposal. Callers pass the open entry, not just the hash.
  - Reason: it removes the whole class. It covers republish, swap, rebalance and the stale-file case in F2 with one rule, and it fixes cycles already open on live networks with no ledger edit (6a: open cycles are covered, nothing is migrated).
  - Cost: one function and two call sites, plus tests.
  - Could break or invite: the field keeps two meanings on disk, so a later reader could repeat the mistake. A future non-drip writer that adds `new_article` ideas would refuse loud, which is correct because it would have no recorded fit.
- O2. Writers that have no proposal store null. The schema allows null. The reader already skips null (`link-allocator.ts:201`).
  - Cost: `ledger.schema.json:918-922,963-967`, the `CycleSite` type (`update-cycle.ts:22`), three writers, about 20 fixtures.
  - Could break: cycles already open keep their marker hashes and stay halted. The reporter's cycle `f53f2515` would need a hand edit of a live ledger. Discard and re-republish does not work, because a closed entry in an open cycle halts `REPUBLISH_CYCLE_BUSY` (`republish.ts:63-65`).
- O3. Split the field into a tagged source (`drip_proposal` with hash, or a named non-proposal source). Same open-cycle gap as O2, largest diff, and a ledger schema bump.

On 3a: the schema forces every writer to store some 64-character value (`ledger.schema.json:907,918-922`), so the wrong state is the reader's assumption that every entry is proposal-bound. O1 changes an existing refusal's scope. It adds no gate.

### F2 (#725) The mirror case

"Republish opens a cycle, a drip apply adds later" cannot happen. Drip apply refuses `UPDATE_CYCLE_OPEN` before it reads the proposal (`run-drip-cadence.ts:434-438`), `openUpdateCycle` halts the same way under the lock (`update-cycle.ts:181-186`), and the producer refuses to write a proposal under an open cycle (`write-satellite-publish-cadence/subroutines/validation/preflight.md:17`).

The real mirror is a stale proposal. The proposal file stays in place after commit (`write-satellite-publish-cadence/kit/quickref.md:38`), and it lists every engine-processed site, including idea-less ones (`run-drip-cadence.ts:506-508,518-533`: only sites with ideas become cycle members). So after any drip run, a later cycle opened by republish (`republish.ts:118-120`), swap or rebalance (`dilutor-opener.ts:1003-1035`) plans against the old file and halts on its first site `[inferred, not run]`. A swap that adds a row to an open drip cycle hits it too (`dilutor-opener.ts:957-975`).

- O1 (pick). L1's done-criteria name all three: republish add into a drip cycle, a non-drip cycle with a stale proposal present, and a swap add. One fix, three red-first cases.
- O2. Chart only the reported case. Cheaper by two tests. The other two halts come back as new seeds.
- O3. Also delete or archive the proposal when its cycle closes. This removes the stale file but changes a documented contract (`quickref.md:38`) and the status report reads the file (`cast-satellite-status-report/scripts/gather-network-state.ts:152`). Not needed once O1 of F1 lands.

### F3 (#726) Where the reason comes from

Facts. An operator redesign sets `repair = null` (`design-prep.ts:726-729`), so the handoff has no `inputs.repair` (`:342-344`) and the objective is the fixed string (`:353`). The request type holds only `operator_named_sites` (`:515`). Prep already reads the pending gate reasons (`reviewRequest.reasons`, `:610,:712-716`) and then consumes that request without passing them on (`:847-850`). A site past its repair allowance has its reasons in `00-network/homepage-design-blocked.json` rows `{site, revision, reasons, at}` (`:220-225,:743-746`).

- O1. A reason per named site in the request file only.
- O2. Gate reasons only (the unconsumed review request after the dead-reason filter at `:714-716`, and the blocked row at the package's current revision).
- O3 (pick). Both, written to the spec as one `redesign` object: `{ replaces_revision, operator_reason, gate_reasons[] }`. The operator reason is required for a named site. Gate reasons are attached when present.
  - Reason: prep already holds the gate reasons and throws them away, and the reporter's fix needed "reason and guidance", which only the operator has.
  - Cost: L2 touches `design-prep.ts` and about ten fixtures that write the old request shape in `design-prep.test.ts` and `repair-regressions.test.ts`.
  - Could break: a request with a named site and no reason now fails loud (6a, no old-shape fallback). Stale gate reasons could steer a redesign, so the blocked row must match the package revision.

Shape sub-fork: keep `operator_named_sites: string[]` and add a sibling map `operator_reasons: { "<site_id>": "<text>" }` (pick), or change the list to objects. The plan has a second reader that filters the list to strings and would silently drop objects (`network-plan.ts:925-938`). The sibling map leaves that reader and its tests untouched. The cost is that "named without a reason" stays writable and prep must refuse it.

Carry the reasons in the spec, not the objective. The worker is told to read the spec (`site-design.md` § Inputs), and the repair path already works that way (`design-prep.ts:840`).

### F4 (#726) Must a fresh unit over a saved package be told to change it

Fact. `units/site-design.md` never mentions an existing package (whole file read). `repairs/site-design-repair.md` § Repair says "everything else stays". A fresh unit that finds a package in its output folder has no instruction either way. Two paths produce that state: the operator redesign (`design-prep.ts:726-729`) and moved plan inputs (`:735-737`).

- O1 (pick). `redesign` is present on every fresh unit where a package exists, from both paths. The worker text says the saved package is being replaced, is not a starting point, and the reasons say what must differ. The moved-inputs path carries `replaces_revision` and no reasons.
  - Cost: one paragraph in `site-design.md`, one re-record.
  - Could break: the text must pass `scripts/check-design-instructions.ts` and `test/design-instructions.test.ts` (not inspected).
- O2. Only operator-named redesigns carry it. The moved-inputs path keeps the same exposure.
- O3. Prep deletes the saved package before dispatch. It removes the ambiguity with no text, but a failed design run then leaves the site with no package, and deployed-site baselines may read it. Not picked.

No script should compare old and new package bytes to prove "it changed". That is a text match standing in for the designer's choice, with no one-right-answer source (standing-design script-check line). The rendered-review gate already judges the result.

### F5 (#727) Which side is right

The code is right and the doc is wrong on three counts `[agent, key lines code]`:

- The gate passes no `output_path` (`verify-rendered-review.ts:1309-1327`), so the status skill's default applies: `seo/satellite-network/<network_id>/STATUS.html` (`cast-satellite-status-report/scripts/lib/state-types.ts:149`).
- The sidecar is `<network_root>/08-review/logs/status-report.log.json` (`verify-rendered-review.ts:1319-1324`). No file named `.status-report.json` is written anywhere.
- `09-network/STATUS.html` appears once in `.claude`, on the doc line. The commit that added the doc (8169915b9) already had the script rendering to the root.

- O1 (pick). Fix the doc line to name both real paths. One line.
- O2. Move the render under `09-network/`. It breaks `run-network.ts:250`, the decommission proofs, the live-replay driver and the fixture (`run-fixture-network.ts:586,1416`), and the runbook's operator habit.

Recorded only, not charted: `cast-satellite-status-report/SKILL.md:83` lists `log_path` as required while the code treats it as optional (`state-types.ts:150`). The fixture writes its status log under `09-network/` (`run-fixture-network.ts:566-586`) while the gate writes it under `08-review/logs/`. Neither is in the seed.

### F6 (#728) What the script runs for the zone step

Facts. `purchase-domains.ts` stops at log `registered` and ledger `domain.status: purchased` `[agent: :279-288, :19-20]`. The five following steps are prose (`per-network.md:51-55` `[code]`). `cf-zone-resolve.md:10` tells the worker to "create an explicit same-account zone only if absent", but no zone-create call exists in the skill, and no other skill has one `[agent grep; my grep of non-test .ts for /zones found three files, all GET]`. The only zone code is `adoptExistingZone`: `GET /zones?account.id=<id>&name=<domain>`, require `status === "active"`, require resolved NS to equal the zone's nameservers (`domain-purchase-core.ts:426-466` `[code]`). No script calls it.

- O1 (pick). The script reuses `adoptExistingZone`. A missing zone halts with the existing `CF_ZONE_NOT_FOUND_IN_ASSIGNED_ACCOUNT`. No zone create.
  - Reason: a Cloudflare Registrar registration puts the domain's zone in the same account `[model]`, and the reporter's run reached 10 active zones. Zone create is a live mutating call that cannot be recorded or run under the hard limits.
  - Cost: none beyond the script.
  - Could break: if registration ever leaves no zone, the site halts and needs an operator step. Probe P1 settles this before the brief is written.
- O2. The script also creates a missing zone (`POST /zones`). New mutating call, no code, no recording, no way to prove it here.
- O3. Leave zone resolve model-run and script only the terminal write. Keeps the throwaway-script problem for the part that calls Cloudflare.

### F7 (#728) Waiting for activation

No interval, timeout or retry count for the nameserver check is named anywhere, and three texts describe it three ways (`per-network.md:52`, `verify-activation.md:7`, `SKILL.md:88` `[agent]`).

- O1 (pick). One pass per run, as `adoptExistingZone` already does. A site whose zone is not active or whose NS do not match is reported pending and left at `registered`. Exit 0 when every planned site is ready, a distinct exit code when any is pending. The worker reruns later. No invented bound.
- O2. Poll inside the script. Needs a wait bound, and none has a named source.
- O3. Extend `purchase-domains.ts` to continue to `domain_ready`. It holds the purchase lock during a wait that can take hours and mixes spend with waiting. Its stop point was a decision of leaf `domain-lane/purchase-command` `[agent]`.

Steps that stay model-run after L5: none of the five. The worker runs the command, reads the exit code, and reruns or stops. `write-site-state domain_ready` moves into the script through `writeSiteState` (`workspaces/seo/satellite-network/scripts/satellite-ledger.ts:422-435` `[agent]`). `post-purchase.md`'s checks (schema valid, ledger state, index rebuilt) all have one right answer and move in too.

### F8 (#728) Does the same script cover existing-mode adoption

`adoptExistingZone`, `buildAdoptionPurchaseLog` and `writeTerminalPurchaseState` have no script caller. `prep/adopt-existing-zone.md:32-36` is prose `[agent]`. Same defect class, not in the seed.

- O1 (pick). L5 covers new-mode `registered` sites only. Record the adoption gap in the chart as not charted.
- O2. One script for both modes. Small extra code, but it widens a seed with no operator decision.

## 3. Practitioner questions and pitfalls

| # | Question or pitfall | What removes it |
|---|---|---|
| P1 | #728: does a registered domain always have a zone in the same account before the script runs? | Charting probe under N3: `GET /zones?account.id&name=` for one of the reporter's ten domains, compare `created_on` with the registration time in its purchase log. Also read the consumer's session transcript for what the throwaway script called (read-only evidence). |
| P2 | #728: `writeTerminalPurchaseState` writes the index from the caller's array, so a one-site caller drops the other rows (`domain-purchase-core.ts:549-554` `[code]`). | Part of the option: the script rebuilds the index with `rebuildPurchaseIndex` (`:817` `[agent]`), which `purchase-domains.ts` already uses. Done-criterion: after one site finishes, every other site's index row is still present. |
| P3 | #728: `verify-activation.md:7` demands `ttl_seconds` per attempt. The resolver returns names only, and `adoptExistingZone` writes null TTLs (`:459-460` `[code]`). | Done-criterion: the rewritten text matches what the script records. The schema already allows null `[agent: purchase-log.schema.json:74-83]`. |
| P4 | #728: `purchase-domains.ts` reports `done` for a site that still owes zone and NS work `[agent: :398-401]`. | Done-criterion for L5: the route text says a `registered` site is finished only by the new command. Changing the purchase command's output is not in the seed. |
| P5 | #728: ledger addressing differs. `write-site-state` resolves by network id, `purchase-domains.ts` takes `ledger_path` from the handoff `[agent]`. | The model's recorded choice at planning: the new script takes the same handoff as `purchase-domains.ts`. |
| P6 | #728: the env-file launch rule test hardcodes the token-reading scripts (`check-domains.test.ts:297-331` `[agent]`). A new script is uncovered unless listed. | Done-criterion: the new script is in that list. |
| P7 | #725: an operator on a halted cycle today. | No operator step after L1 lands and the consumer updates. Until then the reporter's workaround (move the file aside) is safe only with no `new_article` idea in the cycle. |
| P8 | #725: a drip entry whose proposal was edited must still refuse. | Done-criterion: the existing negative stays red-first (`write-satellite-publish-cadence/test/run-fixture.ts:404` binds each drip entry; `arch-plan-satellite-network/test/dilutor-fit.test.ts:634` builds the bound proposal). |
| P9 | #725: the preview path uses a simulated ledger (`site-draws.ts:830`). Fixing one caller leaves the preview halting. | Done-criterion: the reproduction runs `network-plan.ts --preview`, the command in the seed. |
| P10 | #726: an operator does not know the request file exists. No `.md` in `.claude` names `homepage-design-request.json` or `operator_named_sites` (grep, zero doc hits). The runbook sends the operator to the phase only (`runbook.md:74`). | Part of L3: the runbook row and the skill text name the file, the field and the reason. |
| P11 | #726: an old-shape request file sitting in a consumer network. | 6a: prep refuses a named site with no reason, by name. The operator adds the reason. |
| P12 | #726: the worker keeps the old logo anyway. | The model's choice. The reviewing seat reads L3's one real run. The rendered-review gate judges each later run. No script check. |
| P13 | #726: the request is consumed per site and revision (`design-prep.ts:243-250,:612`). A second redesign of the same site needs a new reason. | Done-criterion in L2: a consumed request emits no unit, and a rewritten request at the new revision emits one with the new reason. |
| P14 | #727: operators trained on the wrong folder. | The doc fix. Nothing else. |

## 4. Suspected causes and "Not inspected" items on main

### #725

- Suspected cause holds. Two kinds of value share `suggestions_sha256` and the reader checks every open entry: `link-allocator.ts:192-209`, `republish.ts:96`, `run-drip-cadence.ts:605`. The reporter's line numbers match main.
- The seed names two writers. Main has four (F1).
- The brief names `cycle-commit.ts` as a `suggestions_sha256` writer. It is not. It applies the cycle built in `run-drip-cadence.ts` (`cycle-commit.ts:13-33`).
- Not inspected, mirror case: the stated mirror cannot occur. A wider one does (F2).
- Not inspected, test fixtures: no test plans a cycle that mixes a proposal with a non-drip entry. `hooks/tests/republish.test.ts` has 17 cases and none writes a proposal file (test titles at :164-429, and the file is absent from the grep for `drip-proposal`). `dilutor-fit.test.ts:615-660` has one drip-bound site only.
- #686 and #624 are closed (`issues/closed/snapshot-page-reuse/`, `issues/closed/live-dilutor-repair/` `[agent]`). #624's swap opener is one of the four writers and shares the defect.

### #726

- Suspected cause holds. The reporter's lines are offset from main: `repair = null` is at `design-prep.ts:726-729`, the objective string at `:353`, the request type at `:515`.
- Added on main: prep reads the gate reasons and consumes them unused (`:610,:847-850`).
- Not inspected, worker instructions: the gap is real. `units/site-design.md` says nothing about a saved package. Only its § Output contract mentions "operator-redesign", for `repairs_used: 0`.
- #427 and #429 are closed (`issues/closed/satellite-design-lane/`, six leaves `[agent]`). Different defects.

### #727

- Suspected cause holds: the doc line is stale and was wrong from its first commit (F5).
- Not inspected, `.status-report.json`: no such file. The gate's status log is `08-review/logs/status-report.log.json`.
- #614 and #615 are closed (`issues/closed/review-records/status-facts` `[agent]`). Content defects, not paths.

### #728

- Suspected cause holds. `scripts/` has `purchase-domains.ts` and `check-domains.ts` only `[agent]`. Steps 1 to 5 are prose (`per-network.md:51-55` `[code]`). `per-site.md:36` restates them in one sentence `[agent]`.
- Not inspected, connector and validation files: they are 7 to 12 lines each and name no method, path, interval or file, except the create-if-absent instruction that no code backs (`cf-zone-resolve.md:9-10` `[code]`). `data/empirical-verification-decisions.json:8-10` sets `auto_zone_branch` to `blocked_pending_smoke_test`, so the "explicit" branch is the live one today `[code]`.
- #701 is closed and merged (`issues/closed/ingest-runner/ingest-runner/`, script `test-audit-technical-seo/scripts/ingest-spider-findings.ts` `[agent]`). #506 has no leaf. It was closed on GitHub and its chart `renderer-purchase-lane` is closed `[agent]`.

### Open work that could collide

- No folder under `issues/open/` targets any file above. Hits are scan-log lines only `[agent]`.
- Charts without a Handed off, Closed or Held marker: `area-facts-in-context`, `humanizer-occurrence-count`, `independent-fixes`, `operator-network-spread`, `test-run-fixes`, and this one. None names these files in its `CHART.md` `[agent]`.
- Low confidence: `operator-network-spread` (#730, #732) may touch `network-plan.ts` or the purchase lane. Its map files were not read. A should check file overlap with L1 and L5 before handing off.

## 5. Proofs and external operations

### Proofs

| Leaf | Proof | Model or outside stage |
|---|---|---|
| L1 | Synthetic fixtures, red first. Case A: an open drip cycle with one bound `new_article` site, plus a second site added by the real `republishSite` (snapshot fixture as in `hooks/tests/republish.test.ts:164-186`), proposal listing both. `network-plan.ts --preview` passes and the bound site's recorded fit is used. Case B: a republish-opened cycle with a stale proposal on disk passes. Case C: a swap add row passes. Case D: an edited proposal entry for the bound site still refuses `PROPOSAL_BINDING_MISMATCH`. The proposal builder at `dilutor-fit.test.ts:615-660` is the pattern. | None. No recording changes. |
| L2 | Synthetic fixtures in `design-prep.test.ts`, extending the cases at `:384` and `:1683`. A named site with a reason and a pending review request emits a spec whose `redesign` holds both. A named site with no reason refuses. A moved-inputs unit carries `replaces_revision` only. A create unit has no `redesign`. | None. |
| L3 | One real redesign run over a saved package under grant N1, kept as the recording. The reviewing seat reads whether the package changed against the reasons. Charting probe: whether any existing recording holds a design session with a saved package (`workflow/scripts/record-homepage-chain.ts`, `workflow/scripts/fixtures/satellite-live-replay/`; not inspected). The default replay launches no design (`test/replay-no-design.test.ts:9-40`). Unproven without the grant: that the text changes the designer's behavior. | Design worker, re-recorded. |
| L4 | Read the line against `verify-rendered-review.ts:1309-1327` and `state-types.ts:149`. The existing assertion at `test-audit-satellite-network/test/run-fixtures.ts:5283` already proves the root path `[agent]`. | None. |
| L5 | Unit tests with the injected fetcher the skill already uses (`RunPurchaseOptions.fetcher`, `purchase-domains.test.ts:60-85`; its stub returns 404 for any zone URL today, so it needs a zone route `[agent]`). Cases: ready, zone missing, zone not active, NS mismatch, rerun after ready is a no-op, index keeps other rows, illegal state transition halts. One recorded real zone reply from probe P1, anonymized like `test/fixtures/recorded/README.md` describes. The existing zones fixture is documentation-shaped, not recorded (`data/empirical-verification-decisions.json:34` `[agent]`). Unproven: a live end-to-end run, which the hard limits forbid. | Cloudflare read replayed from one recording. No live mutating call. |

### External operations a brief would name (#728)

| Operation | Method and path | Existing code | Tests or recordings |
|---|---|---|---|
| Zone lookup by name | `GET https://api.cloudflare.com/client/v4/zones?account.id=<id>&name=<domain>` | `adoptExistingZone` at `domain-purchase-core.ts:427-428`, through `cfApiRequestWithRetry` (2 retries, 2 s first backoff) `[code]` | `test/run-fixtures.ts:326-378` with an inline fake fetcher. No recorded real reply `[agent]`. |
| Nameserver lookup | DNS `NS <domain>` through `cloudflareTransport().resolveNs`. This is the OS resolver, not the Cloudflare API. | `resolveNsDefault` at `domain-purchase-core.ts:147`, default argument of `adoptExistingZone` at `:426` `[agent, :426 code]` | Injected `resolveNs` in `run-fixtures.ts` `[agent]`. Chart `deploy-lane` recorded the OS-resolver choice (`issues/chart/deploy-lane/CHART.md:22,50` `[agent]`). |
| Zone create | `POST /zones` | None in any skill | None. Excluded by F6 O1. |
| Registrar calls | `POST .../registrar/domain-check`, `POST .../registrar/registrations`, `GET .../registration-status` | `purchase-domains.ts:430,474,113` `[agent]` | Already covered. The new script calls none of them. |
| Ledger site state | Local file write, not an outside call | `writeSiteState`, `satellite-ledger.ts:422-435`. Allowed from `planned`, `audited`, `approved`, `deploying`, `halted` (`lib/site-state.ts:18-28`) `[agent]` | Existing ledger tests. |

Credential names for N3 (names only): the per-account variable named by the pool entry's `api_token_env`, pattern `CF_<acct8>_API_TOKEN` (`per-network.md:39`), read through `_shared/libraries/secret-env/index.ts` `[agent]`. The zone lookup needs zone read scope on that token.

#725, #726 and #727 name no external operation.

## Not read

- `scripts/check-design-instructions.ts` and `test/design-instructions.test.ts` (rules the L3 text must pass).
- Existing design-session recordings.
- `operator-network-spread` map files.
- The #701 leaf beyond what the reader reported.
- Any consumer repo and any `.env` file.
