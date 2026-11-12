# Replan contract: blind notes B

2026-11-11. HEAD d41fd0ce3f.
Read Question/Carries, scope Taken, and the named implementation surfaces.
No A notes or merged files read.

## Picks

D1. Q1: 1a, with a correction to its promise before the operator answers.
Keep the change report and one go/no-go before repeated paid work.
Reuse existing selective work where it exists.
Do not promise that every existing step reruns only changed page units.
Some steps operate on a site or network, and some have no change detector.
Those scopes and costs must appear in the report.
I reject a new general dependency/caching system to make the literal wording
true across the whole walk.

D2. Q2: 2a, with config, recorded seed and operator domain authority kept.
An explicit configured name remains an input, not a suggestion to override.
The route must allow current planner fixes to correct recorded values.

D3. Q3: 3b.
Reconstruct from current eligible, non-withdrawn citations.
Give up old replacement decisions rather than add a second replay system.
This costs any still-useful paid choices and potentially rewritten copy.
The operator must see that cost, not be told choices automatically survive.

These are recommendations for this fork, not operator decisions.

## Q1. What happens to work already written

### Pick, reason and cost

Pick 1a with D1's correction.
Current content unit tracking already detects changed brief bytes.
Photo and build freshness already supply their own protection.
Use those mechanisms instead of a second dependency ledger or extra checker.

The report and stop protect a different outcome: the operator seeing what
repeated work may cost before that work starts. The existing human gate
comes after writing, design and review, so it does not supply that decision.

Cost: report generation and a supported re-entry after go are new work.
Selection for demonstrated missing cases is also new work.
Copy review can cover a larger set than changed pages.
Build and rendered review can repeat at site/network scope.
Do not advertise this as exact minimal regeneration or a known dollar total.

### What the existing steps actually do

Paths in this section are under `.claude/skills/` unless stated otherwise.
“Affected” means the existing affectedSites selection. Without cycle history
it includes every config site, not a newly calculated changed-site set.

F1. Content prep, `write-satellite-content/scripts/prepare-briefs.ts::main`.
On the ordinary no-cycle path it computes briefs for every current page.
It also does that for an open idea-less cycle without a weave manifest.
It fingerprints the full unit/brief set and rewrites briefs if that request
changed. It prunes per-slug files outside the new keep-set.

`briefJson` includes title, subject, URL path, child routes, dilutors,
client-link instructions, provider context, voice and editorial direction.
A changed title, subject or link on the same slug changes its brief bytes.
The slug need not change for that page's work to become stale.

Limits:
The open-cycle path is idea-driven through resolveSiteIdeas.
Applied ideas emit no page work. Existing page fields can come from its old
frontmatter rather than the new sitemap. Merely entering prep does not turn
that path into a full first-build refresh.
The schema payload is referenced by a path string in the brief.
A schema-only byte change need not change that brief.
Shared provider context can change many briefs for one provider edit.
Thus declared-input changes and meaningful page changes are not identical sets.

F2. Writing, `_shared/scripts/batch-size-fit.ts::createBatchItems`,
`batch-lane.ts::create`, and `unit-outcomes.ts::unfinishedUnits`.
The batch layer emits unfinished units. `revisionsMatch` compares the
recorded output bytes and the input revision of each unit.
`inputPathsOf` reads spec_path and context_paths.
A changed same-path brief invalidates the old complete result.
An unchanged brief and current outputs can keep completion.
`write-satellite-batch/SKILL.md::Work` performs only the dispatched items.

Limits:
There is no automatic recursive dependency traversal.
A path mentioned inside a brief does not automatically bind that file's bytes.
If prep leaves a stale brief unchanged, or a consumed external file is not
in spec/context inputs, ordinary outcome tracking cannot discover its meaning.
Changing a prompt alone is not a changed recorded brief.
Reuse this existing input-revision mechanism for any demonstrated missing
binding. Do not create another stale-unit checker beside it.

F3. Finalize, `write-satellite-content/scripts/finalize-network.ts::main`.
It scans the affected sites' kept evidence and pages, rebuilds manifests and
refusal outputs, syncs unit status and records cycle outcomes.
If evidence lacks generation, it assembles the available draft.
If evidence already carries generation, that assembly branch skips it.

It does not generally compare the old generation with the current brief and
rewrite prose. `manifestEntry` can record the current planned dilutor even
when the body has not emitted it, leaving verify to flag the mismatch.
It is a collector/finalizer, not an independent regeneration selector.

F4. Copy review, `write-review-copy/SKILL.md::Step 4: Review in batches`,
`subroutines/lanes/satellite.md::Input`, Process and Re-entry.
The reviewer reads current briefs/body/evidence and groups sibling pages by
kind. It edits concrete defects, reassembles edited pages and finalizes.
There is no per-page changed-input dispatcher in this lane's implementation.
The sibling comparison itself can require unchanged pages as context.
It does not promise to reuse earlier judgments only because page bytes match.
The instructions forbid editing frontmatter titles, so it is not a remedy
for an unregenerated planned title by itself.

Content verify is a separate gate.
`write-satellite-content/scripts/verify-network.ts` checks current content,
bindings and links and emits actionable repair units.
Its copy cycle is keyed to phase-entry state and a bound verdict snapshot.
That machinery is useful existing protection, not proof that the earlier
copy-review session will run only changed pages after arbitrary replan.

F5. Photo gate, `dev-render-satellite/scripts/photo-gate.ts::runPhotoGate`.
It prepares all supplied site_ids, otherwise all affected sites.
It creates current sitemap folders and asks for done/skip/keep.
There is no global “unchanged site, skip the gate” input comparator.
With keep, existing placements are reused and revalidated.
Changed or unrecorded body hashes for inline placements halt PHOTO_BODY_CHANGED.
Non-inline placements can be rebound to current bodies without re-placement.
`buildPhotosDoc` and the renderer's loadPhotos validate current targets/routes.

Limits:
An unchanged body hash does not prove a photo fits a changed page subject.
Title/subject meaning is judged by the existing rendered photo review.
Do not add another semantic photo checker to the replan route.
Route the existing gate/review honestly when page meaning changes.

F6. Homepage design, `design-satellite-homepage/scripts/design-prep.ts`
site loop, readPackage, isUnbuilt, emitDisplayCopyHandoff and siteHandoff.
Admission is driven by missing package/unbuilt state, explicit redesign,
binding repair, review request or the special home-rebind trigger.
An existing valid package is otherwise kept.
Existing home-display copy is mostly an existence input to this admission.
Existing pending handoffs/specs are kept while their cycle/revision id matches.

It does not fingerprint all plan/body inputs to decide which saved packages
need redesign. A changed same-slug subject, brand or contact requirement can
therefore leave a saved package undispatched by prep.
The save check and renderer catch missing bindings/kinds or invalid forms.
They cannot prove that every old literal or illustration remains appropriate.
Rendered review supplies the existing judgment for valid-but-inappropriate work.

The network design-plan branch validates directions against current site/kind
requirements. That is not equivalent to invalidating every saved site's design
when one of its consumed inputs changes.

F7. Build, `dev-render-satellite/scripts/render-sites.ts::renderSites`
and renderSiteRecorded.
It renders each supplied target, otherwise every affected site, then audits
and compares the network. It does not use staleBuildInputs as an automatic
per-target skip cache in this loop.
`_shared/libraries/build-record.ts::currentBuildInputHashes` records the
current inputs, and staleBuildInputs protects subsequent audit/approval/deploy.

It sees schema, sitemap, body and site URL changes when actually run.
It does not rewrite stale written prose or redesign an inappropriate package.
Running it on unchanged targets can still write a new built_at/build record.
That can invalidate review-prep even when dist bytes happen to match.
Target selection is available. A universal build cache is not needed here.

F8. Rendered review prep,
`test-audit-satellite-network/scripts/prepare-rendered-review.ts`
prepareRenderedReview, requirementsFingerprint and peerCaptureCurrent.
One fingerprint includes all config sites' build record, dist, sitemap,
capture-manifest and package hashes plus measurement identity.
An unchanged request resumes and filters completed units.
A changed request captures every affected site again.
Only unaffected peers use peerCaptureCurrent to reuse current captures.
The variety review is network-wide when there are at least two sites.

Consequently a one-site change does not currently guarantee one-site capture
and one-site paid review. Same-slug sitemap edits do change the fingerprint,
but an unchanged saved package/body can still be old work by meaning.
Do not promise per-page rendered review when the existing review unit is a site
and its variety unit compares the network.

F9. Result: the literal “each step redoes only units whose inputs changed”
does not describe HEAD.
It would be a larger change than wrapping network-plan.
Choose whether 1a means the existing natural unit scopes above or a new
cross-phase incremental execution system. I recommend the former.

### Does the per-site change list exist?

F10. No persisted before/after plan change list was found.
`network-plan.ts::planSites` builds outputBySite hashes in memory.
Its return value hashes that nested object into one outputHash.
`runPlan` stores that aggregate as phase_log.output_hash, with paths in
deliverables. It does not persist the individual per-file hashes.
The brief's parenthetical about phase-log hashes per file is inaccurate.

A per-site semantic change report is therefore new output.
Compare existing files with the already staged current result.
Show affected pages/identity/links and the downstream actions, not just a
changed-file count. A schema-only host correction should not be reported as
“rewrite every page” without a reason.
Prefer stdout/the existing phase result over a new persistent report file.
No plan-version marker or second inventory is needed for this comparison.

### Additions, existing catchers and remaining gaps

| Choice component | What it adds | Existing catcher and why no second one |
| --- | --- | --- |
| J1 change report | Comparison/output at the existing staging boundary. No new plan format or validator. | Current schemas validate the staged files. They do not explain which paid work may repeat. The report serves that missing operator decision. |
| J2 stop before repeated paid work | One route control point. The go applies to the shown work, not another unconditional stop at each step. | Human gate comes after that spend. Photo gate also follows page writing. Neither currently supplies this earlier decision. Reuse the existing checkpoint/entry mechanism if it can express it. Do not invent an approval store without first showing that it cannot. |
| J3 selective content work | Use existing brief/input revisions and unfinishedUnits. Add a missing binding only if the proof demonstrates one. | Existing unit-outcomes already catches changed declared inputs and changed outputs. A parallel per-page stale flag would duplicate it. |
| J4 design/review/build scope | Route changed work through existing site and network scopes. Missing admission/routing may need a targeted code change. | Save/render validity, photo-body freshness, build freshness and review checks already exist. Do not add duplicate validators or a general dependency graph. Report the broader rerun cost. |

No unchanged-plan downstream work should be required just because planning
logged another run. The report can state no changes and dispatch no rework.
That is work selection, not another blocking invariant.

### Rejected options

O1b. Reject no stop. It can repeat paid writing/review without showing the
operator the changed scope. Existing final approval arrives too late.

O1c. Reject deleting everything after plan. It destroys current paid work,
photos and operator design choices that existing input tracking can reuse.
It creates more work and more chances to change correct output.

O1d. Reject plan files plus wholly manual repair decisions.
It leaves the exact existing failure: a successful local replan with stale
dependent output and no supported continuation.
The operator should approve a concrete rework scope, not discover the
framework's missed dependencies by inspecting every file.

### Pitfalls and what removes each

R1. Report says two changed pages, actual walk rewrites/reviews the network.
Use the actual dispatch scopes in the report and the free path proof.
Do not count every local validation/read as paid regeneration.

R2. Fresh fit judgment is needed before plan can finish, but the stop is
promised before any paid work.
Current plan requires prospective eligibility, not a future guess.
Use existing previewSiteDraws for an honest prospective impact description
before that research call, or explicitly require already-current evidence.
Final link changes cannot be promised before that evidence exists.
The fork must not hide this ordering behind “replan, then approve”.

R3. Same-slug work remains complete because its brief stayed stale.
Prove current brief generation and existing inputRevision invalidation together.
Do not add a second validator where a missing declared dependency is the cause.

R4. Existing packages are admitted only on specific requests.
Prove a changed site receives the existing necessary redesign/binding request
when the change actually requires one. Generic HTML/CSS that still satisfies
the new inputs is a valid variation and should be kept.

R5. The documented re-entry does not resolve.
The runbook says --at network-plan, but the blueprint's declared entry_phases
list does not include network-plan or content-prep.
phase-actor.ts::resolveBlueprintEntryIndex returns undeclared for phases not
on that list. enterBlueprintChecked reports ENTRY_PHASE_NOT_DECLARED.
The supported route must name and prove its actual entry/continuation.
Fix the declaration needed by the chosen route. Do not add a bypass flag.

### Evidence, tier, source and date

E1. operator, 2026-11-11: scope Taken 1a/2a/3a.
Supported first-build replan, no converter, whole-network live exclusion,
redo list, free proof and #592 built-output acceptance.
Signposts require every touched blocking check to earn its place.

E2. better-than-training, inspected 2026-11-11: the functions in F1–F10.
Source is current at d41fd0ce3f. These are static behavior findings.
No paid writer, design or review session ran in this fork.

E3. better-than-training, inspected 2026-11-11:
runbook Rework/Commands, blueprint phases/entry_phases,
write-review-copy Step 4 and satellite lane Input/Process/Re-entry,
write-satellite-batch Work, resolveBlueprintEntryIndex/enterBlueprintChecked.
The runbook sections were already held from the opening investigation.

### Questions missing from the fork

Q1a. Does 1a accept site/network reruns where those are today's natural units,
or is exact changed-page execution a new requested product requirement?

Q1b. Does “before any paid step” include prospective fit/facts research before
plan completion? If yes, what is approved from the preview versus final plan?

Q1c. What existing workflow checkpoint/entry expresses go and binds it to the
shown scope? The next fork should settle that before creating a new file.

## Q2. What may change

### Pick, reason and cost

Pick 2a.
The operation is explicitly a first-build reconstruction using current
producers. Freezing every existing value prevents those producers from
delivering the very fixes the operator requested.

Same inputs and seed means the complete effective input set:
bound config/seed, current recorded research, relevant producer catalogs,
effective operator domain and the kept withdrawal policy.
The seed alone does not freeze every value when an input or rule changes.
Config stays byte-identical. No reset/re-hash of a customer's config is implied.

Cost: identity/title/page/link changes can invalidate much more than one file.
The report must show names and URLs in plain text, not only their hashes.
The operator's go covers that visible change before dependent paid work.

An explicit business_name_override and accepted working_title are current
planner inputs. 2a is not authority to disregard them.
The domain is an operator-selected ledger/config input, not a newly drawn
name. #592 requires schema to follow the effective selected domain, rather
than revert that domain to an old baked-in schema host.

### Byte stability today

F11. Measured on a prepared copy: all 14 plan files across two sites were
byte-identical on both unchanged reruns:

1. P1 same --now: differing plan files [].
2. P2 later --now: differing plan files [].
3. P3 ledger bytes changed because planning appended a phase entry.

The measured files were persona, persona-log, sitemap, schema, link-plan,
dilutors and slot-plan for each site.
The copied baseline passed before either rerun.
No new config/input/seed change occurred between those arms.

Setup reused the earlier free scope probe:
copied homepage-chain seed, locally rebuilt pools from recorded observations,
all-branded test anchor mix bound once before baseline, synthetic all-eligible
prospective evidence, isolated repo/spec roots.
Only the test setup changed the copied config hash.
No runInit, hosting/API/model call or deployment ran.
The Bun process exited 0. The temp root and script were deleted.

This proves byte stability for that current cycle-free fixture.
It does not prove all historical inputs or a new full-replan-with-repairs path.
It is not a zero-write/mtime guarantee: planSites still writes and renames
its staged files. The saved pair alone retains its recorded bytes on equality.

Source reason for stable stamps:
planPairEquals masks generated_at/verified_at and keeps recorded pair bytes
when the newly derived pair is semantically equal.
Other tested plan outputs are deterministic without a run-time stamp.
Phase-log timestamps and entries are operational records, separate from plan.
Evidence: network-plan.ts::maskPlanTimestamps, planPairEquals, planSites,
runPlan, generatePersona and planImageSlotsFromSources.

### Why an operator-selected name matters

F12. The business name affects the persona, home title, schema, page briefs,
proper-noun context and rendered site identity. Written prose, home-display,
logos and templates may already contain it.
Changing it can also make the purchased/planned domain look unrelated.
A later replan does not automatically change the domain to follow that name.
Source: previewSiteDraws name selection, projectEmittedTitles,
generatePersona, renderSiteSchema, briefJson and loadDesignFacts.

F13. Domain purchase has a concrete separate contract.
purchaseApprovalFor records each ledger domain name, mode and assigned account.
checkPurchaseApproval rejects a changed name/mode/account as stale.
runRendererPurchase buys/adopts exactly that planned domain and skips ready
domains. Spend caps and final availability are checked separately.
Source: dev-cf-domain-purchase/libraries/purchase-approval.ts.

Therefore a replan must never casually replace a ledger domain or its purchase
receipt because the display name changed. A purchased but never-deployed
domain is possible. The whole-network deployment boundary does not erase
that purchase or make it refundable.

The existing purchase/approval contract already catches unauthorized name
changes at purchase. Reuse it. Do not add another domain-approval validator.
Its guard does not judge whether a changed brand and unchanged domain make
sense together. That belongs in the visible report/operator decision.

### What 2a adds, and what already catches failures

J5. No new “name may change” checker or schema.
Reuse current producer/schema validation, collision rules and bound seed.
The new supported route exposes changed values in the report from J1.
Do not add a second uniqueness or config-hash check.

J6. #592 needs one effective domain source for generated site-owned schema
URLs. That is changed generation/binding, not a second host consistency check
beside every reader. The existing domain/approval checks retain authority.
Prove the built page once through its existing renderer contract.

### Rejected options

O2b. Reject always keeping business name, persona and domain as one frozen unit.
It prevents correcting wrong identity/voice/name records on a never-served
network. Keeping the effective operator domain as an input is different from
freezing an old schema payload's host.
If a specific operator-chosen identity must remain, record that input and
preserve it through the current producer contract. Do not freeze all persona
fields to protect that one choice.

O2c. Reject missing-fields-only changes.
Wrong titles, wrong URLs, bad allocation and changed subjects can all be
well-formed existing values. This option would keep those defects forever.
It cannot close #592's stale populated schema URLs.

### Pitfalls and what removes each

R6. Deterministic seed is mistaken for immutable output.
Show changed effective inputs/rules and before/after values. Keep fixed seeds
for comparability, rather than inventing a source-version migration ladder.

R7. Cosmetic/stamping drift triggers expensive rework.
Use semantic comparison where timestamp fields are only stamps, following the
existing pair comparison. Do not treat a new ledger entry as changed page work.
Retain byte-identical controls in the proof.

R8. Name change silently invalidates paid artifacts or domain choice.
List those downstream effects before go. Keep purchase records and the
operator's effective domain intact. Existing purchase approval remains binding.

### Evidence, tier, source and date

E4. operator, 2026-11-11: config/seed preservation carried from the earlier
config-evolution decision, and the chosen first-build scope.

E5. better-than-training, measured 2026-11-11:
the 14-file stability probe in F11, exit 0, scratch deleted.
It used HEAD producers and the existing fixture helper; topical quality was
not judged by the synthetic eligibility.

E6. better-than-training, inspected 2026-11-11:
previewSiteDraws name ordering, workingTitleRefusal, planPairEquals,
runPlan/config binding, purchaseApprovalFor, checkPurchaseApproval,
runRendererPurchase and build input hashing.

### Questions missing from the fork

Q2a. Are existing explicit name overrides the complete record of identity the
operator insists on keeping, or are there choices stored only in authored copy?

Q2b. Does the route include networks with already-purchased but undeployed
domains? I expect yes. That does not authorize changing or repurchasing them.

## Q3. Predeployment repair cycles

### Pick, reason and cost

Pick 3b.
Keep withdrawal policy as an input. Recompute the plan from current fit after
subtracting withdrawn URLs, and let normal allocation choose replacements.

Reason: replaying an old chosen replacement is not a field upgrade.
It carries page-group membership, body hashes, eligibility and capacity claims
about the earlier plan. A full replan can invalidate all of those.
The existing swap operation cannot overlay an arbitrary new plan.
Avoid building a second repair reconciliation system inside planning.

Cost: old pending/applied replacement decisions cease to govern the new plan.
Some paid judgments and successful earlier edits are given up.
The report must name affected ideas/pages and the replacement work.
Do not describe this as preserving all recorded repair work.

### What the cycle records, and where

F14. Withdrawal is network policy outside the cycle's ideas.
ledger.withdrawn_dilutors records url, withdrawn_at and cycle_id or null.
predeploy-dilutor-swap.ts::main writes it before context/candidate selection,
so it survives subsequent refusal and even a run that creates no ideas.
update-cycle.ts::appendWithdrawal deduplicates by URL.

F15. The cycle is ledger.update_cycles[].
It has cycle_id, opened_at and gate_intent.
Each site row records baseline none, suggestions_sha256, state and ideas.
A new grouped dilutor_refresh idea records idea_id, replace_url,
candidate_urls and slugs. Each CycleIdea also records planned_slug and an
outcome: pending, applied with slugs/dilutor_url, or rejected with reason/detail.
recordSwapIdeas adds rows for all never-deployed sites, including idea-less
siblings. That is why a cycle flag is broader than “this site has a repair”.
Sources: update-cycle.ts types, dilutor-opener.ts::recordSwapIdeas.

F16. A chosen replacement is also stored outside the ledger:
`<site>/04-content/update-choices/<cycle>/<idea>.json`.
It records cycle/idea ids, the ordered candidate list, judged_sources with
slug/body_sha256, selected dilutor_url or null, and optional session/tool ids.
Prepared choice briefs live under 04-content/briefs.
Page evidence records applied_ideas and generation/body binding.
Finalize/verify translate resolved repair state into ledger outcomes and saved
dilutors. A pending ledger outcome can therefore coexist with an already
written valid choice that has not yet been applied to every body.
Sources: update-units.ts::ChoiceFile, resolveDilutorEntry,
prepare-briefs.ts::resolveSiteIdeas, finalize-network.ts::resolveCycleSite,
verify-network.ts::applyDilutorResolutions.

### What existing replay can and cannot do

F17. `effectiveIdeas` returns applied ideas from deployed cycle members and
non-rejected ideas from the latest open cycle.
`network-plan.ts::collectSwaps` takes applied dilutor_refresh outcomes.
For its current update path, saved dilutors are preserved first, so these
swaps operate on the old plan they were chosen against.

F18. `link-allocator.ts::applyDilutorSwaps` is narrow:
for each recorded page, if the chosen replacement is already there it skips.
Otherwise it finds replace_url and changes that URL.
If neither URL exists, it raises DILUTOR_SWAP_SOURCE_MISSING.
It does not insert a replacement into an unrelated fresh page, find a new
group, prove new fit/capacity or resolve deleted slugs.

Filtering withdrawn URLs before a fresh allocation makes absence of replace_url
normal. The same fresh draw might not contain the chosen URL either.
Calling applyDilutorSwaps afterward is therefore not a full replay solution.
It also changes URL alone, not a replacement's full title/provenance record.

F19. Choice validation already exists.
isValidChoiceFile checks cycle/idea/candidate identity, group membership and
judged body states. choiceSourceState permits unchanged or already-swapped
bodies and refuses unknown changed sources.
Prep can discard a stale choice and dispatch another choice unit.
Verify checks withdrawn targets and emits actionable repairs or its named halt.
Those checks should not be duplicated in a new replan overlay validator.

They also do not promise a valid old choice remains appropriate for a new
same-slug topic. A full rewrite changes the judged sources and should not
retain their authority just because the filename survives.

### What 3b adds, and what already catches failures

J7. A first-build route uses full-plan selection independently of old cycle
history. It removes the old baseline-none repair cycle's active authority
for this new plan. This is new route behavior, not a new schema version.

The simplest interpretation of 3b is to clear those never-deployed cycle
bindings from the ledger while retaining withdrawn_dilutors.
That explicitly gives up the old active repair/outcome history.
Old choice/evidence files need not be destroyed to make them inactive.
They must not be read as current completion for the new unit inputs.
Use existing input/outcome tracking for that boundary.

Do not merely close the last cycle and assume the ordinary path resumes:
affectedSites returns only its open members whenever cycle history exists.
A latest closed cycle yields no affected sites.
The route must either remove that active history or explicitly target the
whole eligible network. Pretending it is already handled would produce no work.

If historical cycle rows must remain as an audit record, settle that constraint
before implementation. Do not silently add an archive file or another history
schema. 3b should visibly state what history it gives up.

J8. Withdrawn URLs are excluded from allocation inputs.
Reuse the recorded withdrawn set and the existing eligible-page sets/cap
allocator. Include any newly consumed policy in the normal input hash.
No new “withdrawn URL present” checker is needed: verify already has it.
This selection change prevents generating known-bad work that the existing
late checker would otherwise send back for paid repair.
Existing allocation shortage errors handle exhaustion.

J9. Replacements are selected through ordinary fresh allocation, with current
per-page fit, count and overlap constraints. No saved-choice replay code,
new repair outcome or new replacement validator is required.
Existing typed/schema boundaries and existing content/verify checks remain.

### Rejected options

O3a. Reject unconditional replay of recorded replacements on the new plan.
It is more machinery than the option implies and can retain a choice for an
old page meaning. It requires new handling for absent source URLs/deleted
pages, rebinding groups and counts, capacity/eligibility, stale bodies and
already-applied outcomes. Existing applyDilutorSwaps is not that machinery.

A narrower future “keep an old choice only when its exact input contract
still holds” is possible, but that is an additional policy with an invalid
choice path. Do not smuggle it into 3a as free reuse.

O3c. Reject leaving predeploy cycles outside full replan.
It preserves the demonstrated cycle-history limitation and makes the route
stop working after an ordinary early repair. That conflicts with supporting
networks still being built, while the live-network exclusion already supplies
the intended safety boundary.

### Pitfalls and what removes each

R9. A withdrawn URL is selected anew and triggers another repair cycle.
Treat the withdrawal list as allocator input, preserve it across the reset,
and prove that a formerly withdrawn high-ranked candidate never lands.
Rely on the existing late verify rule as the remaining output catcher.

R10. Old active cycles suppress full content prep or restore old choices.
Prove the complete route after resetting active repair authority, including
pending choice, applied outcome, null choice and idea-less sibling rows.
The ordinary no-cycle prep path and changed spec bytes should control work.

R11. The change report hides that prior successful choices were discarded.
Name them and their affected pages before go. Do not quote a guaranteed cost
without measured sessions. Regeneration is a deliberate tradeoff of 3b.

R12. Historical repair data is deleted when the operator expected an audit trail.
Expose the reset meaning in the fork answer. If retaining all rows is required,
choose explicit full-plan targets with history made non-authoritative rather
than inventing an archive unnoticed by the operator.

### Evidence, tier, source and date

E7. operator, carried 2026-11-11: full predeployment route, byte-preserved live
refusal, existing predeploy repair/group contracts and no converter.
These do not yet decide retention of every old replacement or cycle record.

E8. better-than-training, inspected 2026-11-11:
update-cycle.ts types, appendWithdrawal, affectedSites and effectiveIdeas;
predeploy-dilutor-swap.ts::main; dilutor-opener.ts::loadSwapContext and
recordSwapIdeas; update-units.ts::isValidChoiceFile/resolveDilutorEntry;
network-plan.ts::collectSwaps/preservedDilutors;
link-allocator.ts::applyDilutorSwaps; prep/finalize/verify repair handling.
The swap-source refusal follows directly from the implementation.

E9. better-than-training, measured in the preceding scope fork on 2026-11-11:
synthetic baseline-none history kept an old citation title that the no-cycle
control refreshed. It did not prove a real chosen-replacement replay.
No additional full-cycle probe or paid session ran for this contract fork.

### Questions missing from the fork

Q3a. Does 3b explicitly permit giving up the active baseline-none cycle history,
or must its old rows remain inspectable in the ledger?

Q3b. Are there any never-deployed non-link ideas that must survive too?
The update schema admits refresh/internal-link/outbound/new-article ideas,
although the predeploy link opener itself creates dilutor_refresh.
Do not clear unrelated operator work without stating that scope.

Q3c. Does the report cover money already spent on the discarded decisions,
or only estimated future redo work? Existing session metadata is the source
for actual spend. An invented number is not required to make the tradeoff clear.
